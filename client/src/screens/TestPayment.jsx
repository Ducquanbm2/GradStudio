import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import Icon from '../components/Icon.jsx';
import { ErrorState, Loading } from '../components/StateViews.jsx';
import { useTestPayment } from '../hooks/useTestPayment.js';
import {
  canConfirmPaymentSession,
  getPaymentIneligibleReason,
  getPaymentTypeLabel,
  sanitizePostPaymentRedirectUrl,
} from '../utils/bookingRules.js';
import { formatCurrencyVnd, formatDateTimeVi } from '../utils/formatters.js';

const SUPPORTED_CONFIRM_FIELDS = new Set(['outcome', 'failureReason']);

function getDefaultRedirectTarget(payment) {
  const safeResponseUrl = sanitizePostPaymentRedirectUrl(payment?.redirectUrl);
  if (safeResponseUrl) return safeResponseUrl;
  if (payment?.type === 'remaining' && payment?.bookingId) {
    return `/bookings/${encodeURIComponent(payment.bookingId)}/gallery`;
  }
  return payment?.bookingId
    ? `/my-bookings?bookingId=${encodeURIComponent(payment.bookingId)}`
    : '/my-bookings';
}

export default function TestPayment() {
  const { id: paymentId } = useParams();
  const {
    phase,
    payment,
    booking,
    error,
    isRetrying,
    confirmState,
    reload,
    confirmPayment,
  } = useTestPayment(paymentId);

  const serverAlertRef = useRef(null);
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    setFocus,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      outcome: 'success',
      failureReason: '',
    },
  });

  const selectedOutcome = watch('outcome');
  const isFormBusy = isSubmitting || confirmState.isConfirming;

  useEffect(() => {
    clearErrors('root.server');
  }, [paymentId, clearErrors]);

  const onSubmit = async (values) => {
    if (confirmState.isConfirming) return;
    clearErrors('root.server');

    const payload = { outcome: values.outcome };
    const trimmedReason = typeof values.failureReason === 'string' ? values.failureReason.trim() : '';
    if (values.outcome === 'failed' && trimmedReason) {
      payload.failureReason = trimmedReason;
    }

    try {
      await confirmPayment(payload);
    } catch (err) {
      const extraMessages = [];
      let firstField = null;

      Object.entries(err?.fields || {}).forEach(([field, message]) => {
        if (SUPPORTED_CONFIRM_FIELDS.has(field)) {
          setError(field, { type: 'server', message });
          if (!firstField) firstField = field;
        } else if (message) {
          extraMessages.push(message);
        }
      });

      const combinedMessage = [err?.message, ...extraMessages].filter(Boolean).join(' ');
      setError('root.server', { type: 'server', message: combinedMessage });

      if (firstField) {
        setFocus(firstField);
      } else {
        setTimeout(() => serverAlertRef.current?.focus(), 0);
      }
    }
  };

  const canConfirm = canConfirmPaymentSession(payment, booking);
  const ineligibleReason = getPaymentIneligibleReason(payment, booking);
  const returnTarget = getDefaultRedirectTarget(payment);
  const galleryTarget = payment?.bookingId
    ? `/bookings/${encodeURIComponent(payment.bookingId)}/gallery`
    : '/my-bookings';

  return (
    <div className="stack gap-6">
      <header className="workspace-heading">
        <div className="stack gap-2">
          <p className="eyebrow">THANH TOÁN THỬ NGHIỆM (PA#3)</p>
          <h1>Cổng thanh toán thử nghiệm</h1>
          <p className="muted">
            Mô phỏng xác nhận kết quả thanh toán cọc 30% hoặc 70% còn lại theo mã phiên giao dịch từ máy chủ.
          </p>
        </div>
        <div className="review-mark" aria-hidden="true">
          <Icon name="card" />
        </div>
      </header>

      {phase === 'missing' && (
        <section className="surface stack gap-4" role="status" aria-labelledby="missing-payment-title">
          <h2 id="missing-payment-title">Chưa có phiên thanh toán</h2>
          <p className="muted">
            Chưa có phiên thanh toán. Vui lòng chọn lịch cần thanh toán.
          </p>
          <div>
            <Link className="button" to="/my-bookings">
              Về lịch chụp của tôi
            </Link>
          </div>
        </section>
      )}

      {phase === 'invalid-id' && (
        <section className="surface stack gap-4" role="alert" aria-labelledby="invalid-payment-title">
          <h2 id="invalid-payment-title">Mã phiên thanh toán không hợp lệ</h2>
          <p>
            Mã giao dịch trên đường dẫn không đúng định dạng cho phép (1–40 ký tự chữ, số hoặc dấu gạch ngang).
          </p>
          <div>
            <Link className="button" to="/my-bookings">
              Về lịch chụp của tôi
            </Link>
          </div>
        </section>
      )}

      {phase === 'loading' && (
        <Loading
          headingLevel={2}
          message={
            isRetrying
              ? 'Đang kiểm tra lại thông tin phiên thanh toán…'
              : 'Đang tải thông tin phiên thanh toán…'
          }
        />
      )}

      {phase === 'error' && (
        <div className="stack gap-4">
          <ErrorState
            headingLevel={2}
            message={error?.message || 'Không thể tải thông tin phiên thanh toán.'}
            onRetry={error?.status === 404 || error?.status === 403 ? undefined : reload}
            isRetrying={isRetrying}
          />
          <div>
            <Link className="button button-secondary" to="/my-bookings">
              Về lịch chụp của tôi
            </Link>
          </div>
        </div>
      )}

      {phase === 'ready' && payment && booking && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
          <section className="surface stack gap-4" aria-labelledby="payment-summary-title">
            <div className="panel-heading">
              <div className="stack gap-1">
                <span className="record-code">{payment.id}</span>
                <h2 id="payment-summary-title">Thông tin giao dịch</h2>
              </div>
              <span
                className={`status ${
                  payment.status === 'succeeded'
                    ? 'agreed'
                    : payment.status === 'failed'
                      ? 'bg-[var(--red-bg)] text-[var(--red-ink)]'
                      : ''
                }`}
              >
                {payment.status === 'succeeded'
                  ? 'Đã thanh toán'
                  : payment.status === 'failed'
                    ? 'Thanh toán thất bại'
                    : 'Đang chờ xác nhận'}
              </span>
            </div>

            <dl className="facts">
              <div className="fact">
                <dt>Mã booking</dt>
                <dd>{payment.bookingId}</dd>
              </div>
              <div className="fact">
                <dt>Gói chụp</dt>
                <dd>{booking.packageName || payment.packageName}</dd>
              </div>
              <div className="fact">
                <dt>Loại thanh toán</dt>
                <dd>{getPaymentTypeLabel(payment.type)}</dd>
              </div>
              <div className="fact">
                <dt>Số tiền giao dịch</dt>
                <dd>{formatCurrencyVnd(payment.amount)}</dd>
              </div>
              <div className="fact">
                <dt>Trạng thái booking</dt>
                <dd>{booking.status}</dd>
              </div>
              <div className="fact">
                <dt>Trạng thái thanh toán</dt>
                <dd>{booking.paymentStatus}</dd>
              </div>
              {payment.paidAt && (
                <div className="fact">
                  <dt>Thời gian thanh toán</dt>
                  <dd>
                    <time dateTime={payment.paidAt}>{formatDateTimeVi(payment.paidAt)}</time>
                  </dd>
                </div>
              )}
            </dl>
          </section>

          <section className="surface stack gap-4" aria-labelledby="payment-action-title">
            <h2 id="payment-action-title">
              {canConfirm ? 'Xác nhận kết quả mô phỏng' : 'Trạng thái phiên giao dịch'}
            </h2>

            {!canConfirm ? (
              <div className="stack gap-4">
                {payment.status === 'succeeded' ? (
                  <div className="demo-announcement stack gap-2" role="status" aria-live="polite">
                    <p>
                      <strong>Thanh toán thành công!</strong> Giao dịch {payment.id} đã được ghi nhận với số tiền{' '}
                      {formatCurrencyVnd(payment.amount)}.
                    </p>
                    <p>
                      Booking {booking.id} hiện ở trạng thái <strong>{booking.status}</strong> ·{' '}
                      <strong>{booking.paymentStatus}</strong>.
                    </p>
                  </div>
                ) : (
                  <div className="form-alert stack gap-2" role="status" aria-live="polite">
                    <p>{ineligibleReason}</p>
                    {payment.status === 'failed' && (
                      <p>
                        Booking {booking.id} vẫn giữ nguyên trạng thái <strong>{booking.status}</strong> (
                        {booking.paymentStatus}). Bạn có thể quay lại để khởi tạo một phiên thanh toán mới.
                      </p>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap gap-3">
                  <Link
                    className="button"
                    to={returnTarget}
                    state={
                      payment.status === 'succeeded'
                        ? {
                            paymentNotice: `Thanh toán ${getPaymentTypeLabel(payment.type).toLowerCase()} cho booking ${booking.id} đã thành công.`,
                          }
                        : undefined
                    }
                  >
                    {payment.type === 'remaining' && payment.status === 'succeeded'
                      ? 'Về thư viện ảnh'
                      : 'Về lịch chụp của tôi'}
                  </Link>

                  {payment.type === 'remaining' && (
                    <Link className="button button-secondary" to="/my-bookings">
                      Danh sách lịch chụp
                    </Link>
                  )}

                  {payment.type === 'deposit' && booking.status === 'Đã đặt lịch' && (
                    <Link className="button button-secondary" to={galleryTarget}>
                      Mở thư viện ảnh
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <form className="stack gap-4" onSubmit={handleSubmit(onSubmit)} noValidate aria-busy={isFormBusy}>
                {errors.root?.server?.message && (
                  <div
                    ref={serverAlertRef}
                    className="form-alert stack gap-3"
                    role="alert"
                    tabIndex={-1}
                  >
                    <p>{errors.root.server.message}</p>
                    {confirmState.needsStatusCheck && (
                      <div>
                        <button
                          className="button button-secondary"
                          type="button"
                          onClick={reload}
                          disabled={isFormBusy}
                        >
                          Kiểm tra lại trạng thái phiên
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <fieldset disabled={isFormBusy} className="m-0 min-w-0 border-0 p-0 stack gap-3">
                  <legend className="font-bold">Kết quả mô phỏng</legend>

                  <div className="stack gap-2">
                    <label
                      htmlFor="outcome-success"
                      className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-solid border-[var(--neutral-line)] bg-[var(--neutral)] px-3 py-2"
                    >
                      <input
                        id="outcome-success"
                        type="radio"
                        value="success"
                        className="h-5 w-5"
                        aria-invalid={Boolean(errors.outcome)}
                        aria-describedby={errors.outcome ? 'outcome-error' : undefined}
                        {...register('outcome', {
                          required: 'Vui lòng chọn kết quả mô phỏng.',
                        })}
                      />
                      <span>Thành công</span>
                    </label>

                    <label
                      htmlFor="outcome-failed"
                      className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-solid border-[var(--neutral-line)] bg-[var(--neutral)] px-3 py-2"
                    >
                      <input
                        id="outcome-failed"
                        type="radio"
                        value="failed"
                        className="h-5 w-5"
                        aria-invalid={Boolean(errors.outcome)}
                        aria-describedby={errors.outcome ? 'outcome-error' : undefined}
                        {...register('outcome', {
                          required: 'Vui lòng chọn kết quả mô phỏng.',
                        })}
                      />
                      <span>Thất bại</span>
                    </label>
                  </div>

                  {errors.outcome?.message && (
                    <p id="outcome-error" className="field-error" role="alert">
                      {errors.outcome.message}
                    </p>
                  )}

                  <div className="form-field">
                    <label htmlFor="payment-failure-reason">
                      <strong>Lý do thất bại</strong>{' '}
                      <span className="muted">(tùy chọn khi chọn Thất bại, tối đa 200 ký tự)</span>
                    </label>
                    <input
                      id="payment-failure-reason"
                      className="form-input"
                      type="text"
                      placeholder="Ví dụ: Giao dịch bị hủy tại cổng thanh toán thử nghiệm."
                      disabled={selectedOutcome !== 'failed' || isFormBusy}
                      aria-invalid={Boolean(errors.failureReason)}
                      aria-describedby={errors.failureReason ? 'payment-failure-reason-error' : undefined}
                      {...register('failureReason', {
                        validate: (value) => {
                          if (selectedOutcome !== 'failed') return true;
                          if (typeof value === 'string' && value.trim().length > 200) {
                            return 'Lý do thất bại không được vượt quá 200 ký tự.';
                          }
                          return true;
                        },
                      })}
                    />
                    {errors.failureReason?.message && (
                      <p id="payment-failure-reason-error" className="field-error" role="alert">
                        {errors.failureReason.message}
                      </p>
                    )}
                  </div>
                </fieldset>

                <div className="flex flex-wrap gap-3">
                  <button className="button" type="submit" disabled={isFormBusy}>
                    {isFormBusy ? 'Đang xử lý giao dịch…' : 'Xác nhận kết quả'}
                  </button>
                  <Link className="button button-secondary" to="/my-bookings">
                    Quay lại lịch chụp
                  </Link>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
