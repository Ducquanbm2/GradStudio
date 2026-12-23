import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ApiError, formatApiErrorMessage } from '../api/client.js';
import { confirmPaymentApi, getPaymentByIdApi } from '../api/payments.js';
import Icon from '../components/Icon.jsx';
import { Loading } from '../components/StateViews.jsx';
import {
  clearDepositClashReason,
  extractGatewayReturnParams,
  getPaymentTypeLabel,
  sanitizePostPaymentRedirectUrl,
  saveDepositClashReason,
} from '../utils/bookingRules.js';
import { formatCurrencyVnd, formatDateTimeVi } from '../utils/formatters.js';

const CONFIRM_NETWORK_ERROR =
  'Không thể kết nối máy chủ để xác thực kết quả thanh toán. Giao dịch không bị tự hủy — vui lòng bấm "Thử lại xác thực" hoặc kiểm tra trong Lịch chụp của tôi.';

// Deduplicates in-flight confirmation calls across React StrictMode double-mounts for the exact same URL + attempt.
const inFlightConfirmations = new Map();

function confirmWithDeduplication(requestKey, paymentId, gatewayParams) {
  const existing = inFlightConfirmations.get(requestKey);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const response = await confirmPaymentApi(paymentId, { gatewayParams });
      const payment = response?.payment || null;
      const booking = response?.booking || null;
      const redirectUrl = sanitizePostPaymentRedirectUrl(response?.redirectUrl || payment?.redirectUrl);

      if (payment?.status === 'succeeded') {
        clearDepositClashReason(booking?.id || payment?.bookingId);
        return {
          outcome: 'succeeded',
          payment,
          booking,
          redirectUrl,
          message:
            payment.type === 'deposit'
              ? `Đã thanh toán cọc 30% (${formatCurrencyVnd(payment.amount)}) cho booking ${payment.bookingId}. Lịch chụp đã được giữ chỗ ở trạng thái Đã đặt lịch.`
              : `Đã thanh toán 70% còn lại (${formatCurrencyVnd(payment.amount)}) cho booking ${payment.bookingId}. Thanh toán 70% hoàn tất — trạng thái thanh toán của booking đã chuyển sang Đã thanh toán đủ.`,
          canRetry: false,
        };
      }

      if (payment?.status === 'failed') {
        return {
          outcome: 'failed',
          payment,
          booking,
          redirectUrl,
          message:
            payment.failureReason ||
            'Giao dịch không thành công hoặc đã bị hủy trên cổng thanh toán.',
          canRetry: false,
        };
      }

      return {
        outcome: 'error',
        payment,
        booking,
        redirectUrl,
        message: 'Phản hồi xác nhận thanh toán từ máy chủ chưa đầy đủ.',
        canRetry: true,
      };
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        let detail = null;
        try {
          detail = await getPaymentByIdApi(paymentId);
        } catch {
          detail = null;
        }

        const detailPayment = detail?.payment || null;
        const detailBooking = detail?.booking || null;
        const redirectUrl = sanitizePostPaymentRedirectUrl(detailPayment?.redirectUrl);
        const serverMessage = formatApiErrorMessage(
          error,
          'Giao dịch phát sinh xung đột khi xác nhận trên máy chủ.',
        );

        if (detailBooking?.depositReserved) {
          const targetBookingId = detailBooking.id || detailPayment?.bookingId;
          saveDepositClashReason(targetBookingId, serverMessage);
          return {
            outcome: 'deposit-reserved',
            payment: detailPayment,
            booking: detailBooking,
            redirectUrl,
            message: serverMessage,
            canRetry: false,
          };
        }

        if (detailPayment?.receivedAfterExpiry) {
          return {
            outcome: 'received-after-expiry',
            payment: detailPayment,
            booking: detailBooking,
            redirectUrl,
            message: serverMessage,
            canRetry: false,
          };
        }

        return {
          outcome: 'conflict',
          payment: detailPayment,
          booking: detailBooking,
          redirectUrl,
          message: serverMessage,
          canRetry: false,
        };
      }

      const isRetryable = !(error instanceof ApiError) || error.status >= 500;
      return {
        outcome: 'error',
        payment: null,
        booking: null,
        redirectUrl: null,
        message: formatApiErrorMessage(error, CONFIRM_NETWORK_ERROR),
        errorCode: error instanceof ApiError ? error.code : 'NETWORK_ERROR',
        canRetry: isRetryable,
      };
    }
  })().finally(() => {
    inFlightConfirmations.delete(requestKey);
  });

  inFlightConfirmations.set(requestKey, promise);
  return promise;
}

function getFallbackReturnTarget(payment, booking) {
  const bookingId = booking?.id || payment?.bookingId;
  if (payment?.type === 'remaining' && bookingId) {
    return `/bookings/${encodeURIComponent(bookingId)}/gallery`;
  }
  if (bookingId) {
    return `/my-bookings?bookingId=${encodeURIComponent(bookingId)}`;
  }
  return '/my-bookings';
}

function PaymentSummaryFacts({ payment, booking }) {
  if (!payment && !booking) return null;
  const bookingId = booking?.id || payment?.bookingId;

  return (
    <dl className="facts">
      {payment?.id && (
        <div className="fact">
          <dt>Mã giao dịch</dt>
          <dd>
            <span className="record-code">{payment.id}</span>
          </dd>
        </div>
      )}
      {bookingId && (
        <div className="fact">
          <dt>Mã booking</dt>
          <dd>
            <span className="record-code">{bookingId}</span>
          </dd>
        </div>
      )}
      {payment?.type && (
        <div className="fact">
          <dt>Đợt thanh toán</dt>
          <dd>{getPaymentTypeLabel(payment.type)}</dd>
        </div>
      )}
      {payment?.amount !== undefined && payment?.amount !== null && (
        <div className="fact">
          <dt>Số tiền giao dịch</dt>
          <dd>
            <strong>{formatCurrencyVnd(payment.amount)}</strong>
          </dd>
        </div>
      )}
      {booking?.status && (
        <div className="fact">
          <dt>Trạng thái booking</dt>
          <dd>{booking.status}</dd>
        </div>
      )}
      {booking?.paymentStatus && (
        <div className="fact">
          <dt>Trạng thái thanh toán booking</dt>
          <dd>{booking.paymentStatus}</dd>
        </div>
      )}
      {payment?.paidAt && (
        <div className="fact">
          <dt>Thời điểm thanh toán</dt>
          <dd>
            <time dateTime={payment.paidAt}>{formatDateTimeVi(payment.paidAt)}</time>
          </dd>
        </div>
      )}
      {payment?.expiresAt && !payment?.paidAt && (
        <div className="fact">
          <dt>Hạn phiên thanh toán</dt>
          <dd>
            <time dateTime={payment.expiresAt}>{formatDateTimeVi(payment.expiresAt)}</time>
          </dd>
        </div>
      )}
    </dl>
  );
}

export default function PaymentResult() {
  const location = useLocation();
  const [retryCount, setRetryCount] = useState(0);
  const [state, setState] = useState({ phase: 'loading', result: null });

  const parsedReturn = useMemo(
    () => extractGatewayReturnParams(location.search),
    [location.search],
  );

  useEffect(() => {
    let active = true;

    if (!parsedReturn.hasParams) {
      setState({
        phase: 'done',
        result: {
          outcome: 'invalid',
          payment: null,
          booking: null,
          redirectUrl: null,
          message:
            'Thiếu tham số trả về từ cổng thanh toán. Hệ thống không tự xác nhận kết quả thanh toán khi thiếu dữ liệu xác thực có chữ ký từ cổng.',
          canRetry: false,
        },
      });
      return () => {
        active = false;
      };
    }

    if (!parsedReturn.paymentId) {
      setState({
        phase: 'done',
        result: {
          outcome: 'invalid',
          payment: null,
          booking: null,
          redirectUrl: null,
          message:
            'Tham số mã giao dịch (vnp_TxnRef) từ cổng thanh toán bị thiếu hoặc không hợp lệ. Hệ thống không tự xác nhận kết quả thanh toán.',
          canRetry: false,
        },
      });
      return () => {
        active = false;
      };
    }

    setState({ phase: 'loading', result: null });
    const requestKey = `${parsedReturn.paymentId}|${location.search}|${retryCount}`;

    confirmWithDeduplication(requestKey, parsedReturn.paymentId, parsedReturn.gatewayParams).then(
      (result) => {
        if (!active) return;
        setState({ phase: 'done', result });
      },
    );

    return () => {
      active = false;
    };
  }, [location.search, parsedReturn, retryCount]);

  const result = state.result;
  const bookingId = result?.booking?.id || result?.payment?.bookingId || null;
  const primaryReturnUrl =
    result?.redirectUrl || getFallbackReturnTarget(result?.payment, result?.booking);
  const galleryUrl = bookingId ? `/bookings/${encodeURIComponent(bookingId)}/gallery` : null;

  return (
    <div className="stack gap-6">
      <header className="workspace-heading">
        <div className="stack gap-2">
          <p className="eyebrow">KẾT QUẢ THANH TOÁN CỔNG SANDBOX</p>
          <h1>Xác thực giao dịch thanh toán</h1>
          <p className="muted">
            Hệ thống xác thực trực tiếp chữ ký và trạng thái giao dịch từ cổng thanh toán với máy
            chủ GradStudio trước khi cập nhật lịch chụp.
          </p>
        </div>
        <div className="review-mark" aria-hidden="true">
          <Icon name="card" />
        </div>
      </header>

      {state.phase === 'loading' && (
        <Loading
          headingLevel={2}
          message="Đang xác thực chữ ký và kết quả giao dịch với máy chủ…"
        />
      )}

      {state.phase === 'done' && result?.outcome === 'succeeded' && (
        <section
          className="surface stack gap-4"
          role="status"
          aria-live="polite"
          data-payment-outcome="succeeded"
        >
          <div className="panel-heading">
            <div className="stack gap-1">
              <p className="eyebrow">THANH TOÁN THÀNH CÔNG</p>
              <h2>Giao dịch đã được xác nhận</h2>
            </div>
            <span className="status agreed">Thành công</span>
          </div>

          <div className="demo-announcement">
            <p>{result.message}</p>
          </div>

          <PaymentSummaryFacts payment={result.payment} booking={result.booking} />

          <div className="flex flex-wrap items-center gap-3">
            <Link
              className="button"
              to={primaryReturnUrl}
              state={{ paymentNotice: result.message }}
            >
              {result.payment?.type === 'remaining'
                ? 'Về thư viện ảnh booking'
                : 'Về lịch chụp của tôi'}
            </Link>
            {galleryUrl && primaryReturnUrl !== galleryUrl && (
              <Link className="button button-secondary" to={galleryUrl}>
                Mở thư viện ảnh
              </Link>
            )}
          </div>
        </section>
      )}

      {state.phase === 'done' && result?.outcome === 'failed' && (
        <section
          className="surface stack gap-4"
          role="alert"
          data-payment-outcome="failed"
        >
          <div className="panel-heading">
            <div className="stack gap-1">
              <p className="eyebrow">THANH TOÁN CHƯA THÀNH CÔNG</p>
              <h2>Giao dịch đã bị hủy hoặc thất bại</h2>
            </div>
            <span className="status bg-[var(--red-bg)] text-[var(--red-ink)]">Thất bại</span>
          </div>

          <div className="form-alert stack gap-2">
            <p>
              <strong>Lý do từ cổng thanh toán:</strong> {result.message}
            </p>
            <p>
              Booking giữ nguyên trạng thái trước đó và chưa bị thay đổi. Bạn có thể quay lại để tạo
              phiên thanh toán mới ngay.
            </p>
          </div>

          <PaymentSummaryFacts payment={result.payment} booking={result.booking} />

          <div className="flex flex-wrap items-center gap-3">
            <Link className="button" to={primaryReturnUrl}>
              Quay lại thanh toán lại
            </Link>
            <Link className="button button-secondary" to="/my-bookings">
              Về lịch chụp của tôi
            </Link>
          </div>
        </section>
      )}

      {state.phase === 'done' && result?.outcome === 'deposit-reserved' && (
        <section
          className="surface stack gap-4"
          role="alert"
          data-payment-outcome="deposit-reserved"
        >
          <div className="panel-heading">
            <div className="stack gap-1">
              <p className="eyebrow">CỌC ĐƯỢC BẢO LƯU · CẦN ĐỔI GIỜ</p>
              <h2>Đã nhận cọc 30% nhưng khung giờ vừa bị đặt trước</h2>
            </div>
            <span className="status">Chờ cọc 30% · Đã bảo lưu cọc</span>
          </div>

          <div className="rounded-lg border border-solid border-[var(--line)] bg-[var(--blue-light)] p-4 stack gap-2 text-[var(--blue-ink)]">
            <p>
              <strong>Đã ghi nhận khoản cọc 30%:</strong>{' '}
              {formatCurrencyVnd(result.payment?.amount ?? result.booking?.depositAmount)}
            </p>
            <p>
              <strong>Lý do trùng lịch:</strong> {result.message}
            </p>
            <p>
              Booking tạm giữ trạng thái <strong>Chờ cọc 30%</strong> để bảo lưu khoản cọc đã thanh
              toán (bạn không cần thanh toán lại). <strong>Studio sẽ liên hệ đổi giờ</strong> chụp
              phù hợp cho bạn.
            </p>
          </div>

          <PaymentSummaryFacts payment={result.payment} booking={result.booking} />

          <div className="flex flex-wrap items-center gap-3">
            <Link
              className="button"
              to={
                bookingId
                  ? `/my-bookings?bookingId=${encodeURIComponent(bookingId)}`
                  : '/my-bookings'
              }
              state={
                bookingId
                  ? {
                      depositClashReason: {
                        bookingId,
                        message: result.message,
                      },
                    }
                  : undefined
              }
            >
              Xem booking trong Lịch chụp của tôi
            </Link>
          </div>
        </section>
      )}

      {state.phase === 'done' && result?.outcome === 'received-after-expiry' && (
        <section
          className="surface stack gap-4"
          role="alert"
          data-payment-outcome="received-after-expiry"
        >
          <div className="panel-heading">
            <div className="stack gap-1">
              <p className="eyebrow">GIAO DỊCH QUÁ HẠN PHIÊN</p>
              <h2>Khoản thanh toán nhận sau hạn phiên</h2>
            </div>
            <span className="status bg-[var(--red-bg)] text-[var(--red-ink)]">Nhận sau hạn</span>
          </div>

          <div className="form-alert stack gap-2">
            <p>{result.message}</p>
            <p>
              Khoản tiền nhận sau hạn{' '}
              <strong>({formatCurrencyVnd(result.payment?.amount)})</strong> không được tính vào
              trạng thái thanh toán của booking và sẽ được studio đối soát{' '}
              <strong>hoàn tiền ngoài hệ thống</strong>.
            </p>
          </div>

          <PaymentSummaryFacts payment={result.payment} booking={result.booking} />

          <div className="flex flex-wrap items-center gap-3">
            <Link className="button" to={primaryReturnUrl}>
              Quay lại lịch chụp để tạo phiên mới
            </Link>
            <Link className="button button-secondary" to="/my-bookings">
              Về lịch chụp của tôi
            </Link>
          </div>
        </section>
      )}

      {state.phase === 'done' &&
        (result?.outcome === 'conflict' ||
          result?.outcome === 'error' ||
          result?.outcome === 'invalid') && (
          <section
            className="surface stack gap-4"
            role="alert"
            data-payment-outcome={result.outcome}
          >
            <div className="panel-heading">
              <div className="stack gap-1">
                <p className="eyebrow">KHÔNG THỂ XÁC NHẬN GIAO DỊCH</p>
                <h2>
                  {result.outcome === 'conflict'
                    ? 'Xung đột trạng thái giao dịch'
                    : 'Xác thực thanh toán không thành công'}
                </h2>
              </div>
              {result.errorCode && <span className="record-code">{result.errorCode}</span>}
            </div>

            <div className="form-alert">
              <p>{result.message}</p>
            </div>

            <PaymentSummaryFacts payment={result.payment} booking={result.booking} />

            <div className="flex flex-wrap items-center gap-3">
              {result.canRetry && (
                <button
                  className="button"
                  type="button"
                  onClick={() => setRetryCount((count) => count + 1)}
                >
                  Thử lại xác thực
                </button>
              )}
              <Link className="button button-secondary" to={primaryReturnUrl}>
                Về lịch chụp của tôi
              </Link>
            </div>
          </section>
        )}
    </div>
  );
}
