import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ApiError, applyApiErrorToForm, formatApiErrorMessage } from '../api/client.js';
import {
  getBookingDetailApi,
  listBookingPaymentsApi,
  listBookingsApi,
  updateBookingApi,
  updateBookingFinalLinkApi,
} from '../api/bookings.js';
import { getScheduleResourcesApi } from '../api/schedule.js';
import ClashChecker from '../components/ClashChecker.jsx';
import { EmptyState, ErrorState, Loading } from '../components/StateViews.jsx';
import {
  formatCurrencyVnd,
  formatDateTimeVi,
  formatDateVi,
  formatTimeVi,
} from '../utils/formatters.js';
import { validateCancelReason, validateFinalLinkUrl } from '../utils/adminValidation.js';
import { isSafeHttpUrl } from '../utils/bookingRules.js';

const NETWORK_ERROR_MESSAGE = 'Không thể kết nối máy chủ. Vui lòng thử lại.';
const FINAL_LINK_FIELDS = new Set(['finalLink']);
const CANCEL_BOOKING_FIELDS = new Set(['cancelReason']);

const BOOKING_FILTER_OPTIONS = [
  { value: '', label: 'Tất cả' },
  { value: 'Chờ cọc 30%', label: 'Chờ cọc 30%' },
  { value: 'Đã đặt lịch', label: 'Đã đặt lịch' },
  { value: 'Hoàn thành', label: 'Hoàn thành' },
  { value: 'Đã hủy', label: 'Đã hủy' },
];

const PAYMENT_TYPE_LABELS = {
  deposit: 'Cọc 30%',
  remaining: 'Còn lại 70%',
};

const PAYMENT_TX_STATUS_LABELS = {
  pending: 'Đang chờ thanh toán',
  succeeded: 'Thành công',
  failed: 'Thất bại',
};

const EXTRA_LABELS = {
  'ext-makeup': 'Make-up chuyên nghiệp',
  'ext-outfit': 'Thuê trang phục',
};

function formatExtraLabel(extraId) {
  return Object.prototype.hasOwnProperty.call(EXTRA_LABELS, extraId)
    ? EXTRA_LABELS[extraId]
    : extraId;
}

function getBookingBadgeClass(status) {
  if (status === 'Đã đặt lịch' || status === 'Hoàn thành') return 'status agreed';
  return 'status';
}

function getPaymentBadgeClass(paymentStatus) {
  if (paymentStatus === 'Đã thanh toán đủ' || paymentStatus === 'Đã cọc 30%') {
    return 'status agreed';
  }
  return 'status';
}

function FinalLinkFormCard({ booking, onUpdated }) {
  const inFlightRef = useRef(false);
  const alertRef = useRef(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { finalLink: booking?.finalLink || '' },
  });

  useEffect(() => {
    reset({ finalLink: booking?.finalLink || '' });
  }, [booking?.id, booking?.finalLink, reset]);

  const isCancelled = booking?.status === 'Đã hủy';

  const onSubmitFinalLink = async (values) => {
    if (inFlightRef.current || !booking) return;
    inFlightRef.current = true;
    clearErrors('root.server');

    try {
      const data = await updateBookingFinalLinkApi(booking.id, {
        finalLink: values.finalLink.trim(),
      });
      if (data?.booking) {
        onUpdated(
          { ...booking, ...data.booking },
          `Đã lưu link bộ ảnh hoàn chỉnh cho booking ${booking.id}.`,
        );
      }
    } catch (err) {
      applyApiErrorToForm(err, {
        setError,
        setFocus,
        supportedFields: FINAL_LINK_FIELDS,
        alertRef,
        fallbackMessage: NETWORK_ERROR_MESSAGE,
      });
    } finally {
      inFlightRef.current = false;
    }
  };

  return (
    <section className="surface stack" aria-labelledby={`final-link-heading-${booking.id}`}>
      <div className="panel-heading">
        <div className="stack" style={{ gap: '0.25rem' }}>
          <p className="eyebrow">BÀN GIAO ẢNH HOÀN CHỈNH (G10)</p>
          <h3 id={`final-link-heading-${booking.id}`}>Gắn link file ảnh cuối</h3>
        </div>
        <span className={booking.finalLink ? 'status agreed' : 'status'}>
          {booking.finalLink ? 'Đã gắn link giao ảnh' : 'Chưa có link giao ảnh'}
        </span>
      </div>

      <p className="muted">
        Admin chỉ có thể gắn đường dẫn tải bộ ảnh hoàn chỉnh khi booking đã{' '}
        <strong>Đã thanh toán đủ</strong> và công việc <strong>Chỉnh ảnh</strong> (<code>edit</code>
        ) đã <strong>Hoàn thành</strong>. Khách hàng chỉ bấm được <strong>Nhận ảnh</strong> khi
        booking đã <strong>Đã thanh toán đủ</strong> và đã có đường dẫn này.
      </p>

      {booking.finalLink && (
        <p>
          <strong>Link hiện tại:</strong>{' '}
          {isSafeHttpUrl(booking.finalLink) ? (
            <a href={booking.finalLink} target="_blank" rel="noopener noreferrer">
              {booking.finalLink}
            </a>
          ) : (
            <>
              <span>{booking.finalLink}</span>{' '}
              <span className="muted">(đường dẫn không hợp lệ, chỉ hỗ trợ http/https)</span>
            </>
          )}
        </p>
      )}

      <form className="stack" onSubmit={handleSubmit(onSubmitFinalLink)} noValidate>
        {errors.root?.server?.message && (
          <div ref={alertRef} className="form-alert" role="alert" tabIndex={-1}>
            <p>{errors.root.server.message}</p>
          </div>
        )}

        {isCancelled && (
          <div className="chat-info-box" role="status">
            <p>Booking này đã ở trạng thái Đã hủy nên không thể gắn đường dẫn bàn giao ảnh.</p>
          </div>
        )}

        <div className="form-field">
          <label htmlFor={`final-link-input-${booking.id}`}>
            <strong>Đường dẫn bộ ảnh hoàn chỉnh (URL)</strong>
          </label>
          <input
            id={`final-link-input-${booking.id}`}
            type="url"
            className="form-input"
            placeholder="https://drive.gradstudio.test/final/GS-1024"
            disabled={isCancelled || isSubmitting}
            aria-invalid={Boolean(errors.finalLink)}
            aria-describedby={errors.finalLink ? `final-link-error-${booking.id}` : undefined}
            {...register('finalLink', { validate: validateFinalLinkUrl })}
          />
          {errors.finalLink?.message && (
            <p id={`final-link-error-${booking.id}`} className="field-error" role="alert">
              {errors.finalLink.message}
            </p>
          )}
        </div>

        <div className="chat-form-actions">
          <button className="button" type="submit" disabled={isSubmitting || isCancelled}>
            {isSubmitting ? 'Đang lưu đường dẫn…' : 'Lưu link file cuối'}
          </button>
        </div>
      </form>
    </section>
  );
}

function CancelBookingFormCard({ booking, onUpdated }) {
  const inFlightRef = useRef(false);
  const alertRef = useRef(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { cancelReason: '' },
  });

  useEffect(() => {
    reset({ cancelReason: '' });
  }, [booking?.id, reset]);

  const isLocked = booking?.status === 'Hoàn thành' || booking?.status === 'Đã hủy';

  const onSubmitCancel = async (values) => {
    if (inFlightRef.current || !booking) return;
    inFlightRef.current = true;
    clearErrors('root.server');

    try {
      const data = await updateBookingApi(booking.id, {
        action: 'cancel',
        cancelReason: values.cancelReason.trim(),
      });
      if (data?.booking) {
        reset({ cancelReason: '' });
        onUpdated(data.booking, `Đã hủy booking ${booking.id}.`);
      }
    } catch (err) {
      applyApiErrorToForm(err, {
        setError,
        setFocus,
        supportedFields: CANCEL_BOOKING_FIELDS,
        alertRef,
        fallbackMessage: NETWORK_ERROR_MESSAGE,
      });
    } finally {
      inFlightRef.current = false;
    }
  };

  return (
    <section
      className="surface stack admin-cancel-card"
      aria-labelledby={`cancel-booking-heading-${booking.id}`}
    >
      <div className="stack" style={{ gap: '0.25rem' }}>
        <p className="eyebrow">HỦY LỊCH CHỤP (G10)</p>
        <h3 id={`cancel-booking-heading-${booking.id}`}>Hủy booking</h3>
        <p className="muted">
          Hủy booking sẽ giải phóng lịch phân công nhân sự, phòng studio và loại các nhắc lịch chưa
          gửi của đơn này.
        </p>
      </div>

      {booking.cancelReason && (
        <p>
          <strong>Lý do đã hủy:</strong> {booking.cancelReason}
        </p>
      )}

      <form className="stack" onSubmit={handleSubmit(onSubmitCancel)} noValidate>
        {errors.root?.server?.message && (
          <div ref={alertRef} className="form-alert" role="alert" tabIndex={-1}>
            <p>{errors.root.server.message}</p>
          </div>
        )}

        {isLocked && (
          <div className="chat-info-box" role="status">
            <p>
              Booking đang ở trạng thái <strong>{booking.status}</strong> nên đã khóa thao tác hủy.
            </p>
          </div>
        )}

        <div className="form-field">
          <label htmlFor={`cancel-reason-input-${booking.id}`}>
            <strong>Lý do hủy booking (5–300 ký tự)</strong>
          </label>
          <textarea
            id={`cancel-reason-input-${booking.id}`}
            className="form-input chat-textarea"
            rows={2}
            placeholder="Ví dụ: Khách hàng báo bận đột xuất và yêu cầu hủy buổi chụp."
            disabled={isLocked}
            aria-invalid={Boolean(errors.cancelReason)}
            aria-describedby={errors.cancelReason ? `cancel-reason-error-${booking.id}` : undefined}
            {...register('cancelReason', { validate: validateCancelReason })}
          />
          {errors.cancelReason?.message && (
            <p id={`cancel-reason-error-${booking.id}`} className="field-error" role="alert">
              {errors.cancelReason.message}
            </p>
          )}
        </div>

        <div className="chat-form-actions">
          <button
            className="button button-danger"
            type="submit"
            disabled={isSubmitting || isLocked}
          >
            {isSubmitting ? 'Đang hủy booking…' : 'Xác nhận hủy booking'}
          </button>
        </div>
      </form>
    </section>
  );
}

export default function AdminBookings() {
  const { bookingId: routeBookingId } = useParams();
  const [searchParams] = useSearchParams();
  const statusFilter = searchParams.get('status') || '';

  const [bookings, setBookings] = useState([]);
  const [isListLoading, setIsListLoading] = useState(true);
  const [isListRetrying, setIsListRetrying] = useState(false);
  const [listError, setListError] = useState(null);

  const [activeBooking, setActiveBooking] = useState(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isDetailRetrying, setIsDetailRetrying] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [detailNotFound, setDetailNotFound] = useState(false);

  const [payments, setPayments] = useState([]);
  const [isPaymentsLoading, setIsPaymentsLoading] = useState(false);
  const [isPaymentsRetrying, setIsPaymentsRetrying] = useState(false);
  const [paymentsError, setPaymentsError] = useState(null);
  const [staffList, setStaffList] = useState([]);

  const [statusAnnouncement, setStatusAnnouncement] = useState('');
  const currentViewRef = useRef(null);
  currentViewRef.current = { statusFilter, bookingId: routeBookingId || activeBooking?.id };

  const listReqIdRef = useRef(0);
  const detailReqIdRef = useRef(0);
  const paymentsReqIdRef = useRef(0);

  const loadBookings = useCallback(
    async ({ isRetry = false, signal } = {}) => {
      const reqId = ++listReqIdRef.current;
      setListError(null);
      setIsListLoading(true);
      setIsListRetrying(isRetry);

      try {
        const data = await listBookingsApi({
          status: statusFilter || undefined,
          signal,
        });
        if (reqId !== listReqIdRef.current) return;
        setBookings(Array.isArray(data?.bookings) ? data.bookings : []);
      } catch (err) {
        if (err?.name === 'AbortError' || reqId !== listReqIdRef.current) return;
        setListError(formatApiErrorMessage(err, NETWORK_ERROR_MESSAGE));
      } finally {
        if (reqId === listReqIdRef.current) {
          setIsListLoading(false);
          setIsListRetrying(false);
        }
      }
    },
    [statusFilter],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadBookings({ isRetry: false, signal: controller.signal });
    return () => controller.abort();
  }, [loadBookings]);

  const targetBookingId = routeBookingId || bookings[0]?.id || '';

  const loadBookingDetail = useCallback(async (bId, { isRetry = false, signal } = {}) => {
    if (!bId) {
      setActiveBooking(null);
      setDetailError(null);
      setDetailNotFound(false);
      setIsDetailLoading(false);
      setIsDetailRetrying(false);
      return;
    }

    const reqId = ++detailReqIdRef.current;
    setDetailError(null);
    setDetailNotFound(false);
    setIsDetailLoading(true);
    setIsDetailRetrying(isRetry);

    try {
      const data = await getBookingDetailApi(bId, { signal });
      if (reqId !== detailReqIdRef.current) return;
      setActiveBooking(data?.booking || null);
    } catch (err) {
      if (err?.name === 'AbortError' || reqId !== detailReqIdRef.current) return;
      if (err instanceof ApiError && err.status === 404) {
        setActiveBooking(null);
        setDetailNotFound(true);
        setDetailError(formatApiErrorMessage(err, NETWORK_ERROR_MESSAGE));
      } else {
        setDetailError(formatApiErrorMessage(err, NETWORK_ERROR_MESSAGE));
      }
    } finally {
      if (reqId === detailReqIdRef.current) {
        setIsDetailLoading(false);
        setIsDetailRetrying(false);
      }
    }
  }, []);

  const loadBookingPayments = useCallback(async (bId, { isRetry = false, signal } = {}) => {
    if (!bId) {
      setPayments([]);
      setPaymentsError(null);
      setIsPaymentsLoading(false);
      setIsPaymentsRetrying(false);
      return;
    }

    const reqId = ++paymentsReqIdRef.current;
    setPaymentsError(null);
    setIsPaymentsLoading(true);
    setIsPaymentsRetrying(isRetry);

    try {
      const data = await listBookingPaymentsApi({ bookingId: bId, signal });
      if (reqId !== paymentsReqIdRef.current) return;
      setPayments(Array.isArray(data?.payments) ? data.payments : []);
    } catch (err) {
      if (err?.name === 'AbortError' || reqId !== paymentsReqIdRef.current) return;
      setPaymentsError(formatApiErrorMessage(err, NETWORK_ERROR_MESSAGE));
    } finally {
      if (reqId === paymentsReqIdRef.current) {
        setIsPaymentsLoading(false);
        setIsPaymentsRetrying(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!routeBookingId && isListLoading) return undefined;
    const controller = new AbortController();
    loadBookingDetail(targetBookingId, { isRetry: false, signal: controller.signal });
    loadBookingPayments(targetBookingId, { isRetry: false, signal: controller.signal });
    return () => controller.abort();
  }, [targetBookingId, routeBookingId, isListLoading, loadBookingDetail, loadBookingPayments]);

  useEffect(() => {
    if (!activeBooking?.editStaffId || activeBooking?.editStaffName || !activeBooking?.date) {
      return undefined;
    }
    const controller = new AbortController();
    getScheduleResourcesApi(activeBooking.date, { signal: controller.signal })
      .then((data) => {
        if (Array.isArray(data?.staff)) {
          setStaffList(data.staff);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [activeBooking?.editStaffId, activeBooking?.editStaffName, activeBooking?.date]);

  const applyInPlaceBookingUpdate = (updatedBooking, announcement) => {
    const view = currentViewRef.current;
    if (view.bookingId === updatedBooking.id) {
      setActiveBooking((previous) =>
        previous?.id === updatedBooking.id ? updatedBooking : previous,
      );
      if (announcement) setStatusAnnouncement(announcement);
    }
    setBookings((previous) =>
      [...previous.filter((item) => item.id !== updatedBooking.id), updatedBooking]
        .filter((item) => !view.statusFilter || item.status === view.statusFilter)
        .sort((left, right) => right.id.localeCompare(left.id)),
    );
  };

  const handleRescheduleSubmit = async (schedulePayload) => {
    if (!activeBooking) return;
    setStatusAnnouncement('');
    const data = await updateBookingApi(activeBooking.id, {
      action: 'reschedule',
      ...schedulePayload,
    });
    if (data?.booking) {
      applyInPlaceBookingUpdate(
        data.booking,
        `Đã cập nhật lịch mới ngày ${formatDateVi(data.booking.date)} (${data.booking.shootStart}–${data.booking.shootEnd}) cho booking ${data.booking.id}.`,
      );
    }
  };

  const rescheduleInitialValues = useMemo(() => {
    if (!activeBooking) return null;
    return {
      date: activeBooking.date,
      includeMakeup: Boolean(activeBooking.makeupStaffId),
      makeupStaffId: activeBooking.makeupStaffId || '',
      makeupStart: activeBooking.makeupStart || '13:00',
      makeupEnd: activeBooking.makeupEnd || '14:00',
      photographerId: activeBooking.photographerId || '',
      roomId: activeBooking.roomId || '',
      shootStart: activeBooking.shootStart || '14:00',
      shootEnd: activeBooking.shootEnd || '16:00',
      note: '',
    };
  }, [activeBooking]);

  const isBookingLockedForSchedule =
    activeBooking?.status === 'Hoàn thành' || activeBooking?.status === 'Đã hủy';

  const buildFilterHref = (filterValue) => {
    const basePath = routeBookingId ? `/admin/${routeBookingId}` : '/admin';
    if (!filterValue) return basePath;
    return `${basePath}?status=${encodeURIComponent(filterValue)}`;
  };

  const buildBookingHref = (bId) => {
    if (!statusFilter) return `/admin/${bId}`;
    return `/admin/${bId}?status=${encodeURIComponent(statusFilter)}`;
  };

  return (
    <div className="chat-page">
      <header className="surface stack chat-page-header">
        <p className="eyebrow">QUẢN LÝ VẬN HÀNH BOOKING &amp; BÀN GIAO ẢNH (G10)</p>
        <h1 id="admin-bookings-title">Quản lý Booking &amp; Thanh toán</h1>
        <p className="muted">
          Theo dõi trạng thái lịch chụp, đối soát giao dịch thanh toán cọc 30% và 70% còn lại, đổi
          lịch có kiểm tra trùng tài nguyên, hủy lịch và gắn link file ảnh hoàn chỉnh.
        </p>
      </header>

      <div className="chat-workspace">
        <div className="stack chat-sidebar">
          <section className="surface stack" aria-labelledby="admin-booking-list-title">
            <div className="panel-heading">
              <div className="stack" style={{ gap: '0.25rem' }}>
                <p className="eyebrow">DANH SÁCH ĐƠN CHỤP</p>
                <h2 id="admin-booking-list-title">Tất cả Booking</h2>
              </div>
              <span className="record-code">{bookings.length} đơn</span>
            </div>

            <nav aria-label="Lọc trạng thái booking" className="admin-filter-bar">
              {BOOKING_FILTER_OPTIONS.map((opt) => {
                const isActive = statusFilter === opt.value;
                return (
                  <Link
                    key={opt.value || 'all'}
                    to={buildFilterHref(opt.value)}
                    className={`button ${isActive ? '' : 'button-secondary'}`}
                    aria-current={isActive ? 'true' : undefined}
                  >
                    {opt.label}
                  </Link>
                );
              })}
            </nav>

            {isListLoading && (
              <Loading
                headingLevel={3}
                message={
                  isListRetrying ? 'Đang thử lại danh sách booking…' : 'Đang tải danh sách booking…'
                }
              />
            )}

            {!isListLoading && listError && (
              <div className="stack">
                <ErrorState
                  headingLevel={3}
                  message={listError}
                  onRetry={() => loadBookings({ isRetry: true })}
                  isRetrying={isListRetrying}
                />
                {statusFilter && (
                  <div>
                    <Link className="button button-secondary" to="/admin">
                      Xóa bộ lọc trạng thái
                    </Link>
                  </div>
                )}
              </div>
            )}

            {!isListLoading && !listError && bookings.length === 0 && (
              <EmptyState
                headingLevel={3}
                message={
                  statusFilter
                    ? `Hiện không có booking nào ở trạng thái "${statusFilter}".`
                    : 'Hệ thống hiện chưa có booking nào.'
                }
              />
            )}

            {!isListLoading && !listError && bookings.length > 0 && (
              <ul className="chat-conv-list" aria-label="Danh sách các booking">
                {bookings.map((b) => {
                  const isSelected = b.id === targetBookingId;
                  return (
                    <li key={b.id}>
                      <Link
                        to={buildBookingHref(b.id)}
                        className={`chat-conv-link ${isSelected ? 'is-active' : ''}`}
                        aria-current={isSelected ? 'page' : undefined}
                      >
                        <div className="chat-conv-top">
                          <span className="record-code">
                            {b.id} · {b.customerName}
                          </span>
                          <span className={getBookingBadgeClass(b.status)}>{b.status}</span>
                        </div>
                        <strong>{b.packageName}</strong>
                        <span className="muted">
                          Ngày chụp: {formatDateVi(b.date)} · {b.shootStart}–{b.shootEnd} (
                          {b.roomName})
                        </span>
                        <span className="muted">
                          Thanh toán: <strong>{b.paymentStatus}</strong> · Tổng{' '}
                          {formatCurrencyVnd(b.price)}
                        </span>
                        {b.depositReserved && b.status === 'Chờ cọc 30%' && (
                          <span className="status">Cọc 30% bảo lưu · cần đổi giờ</span>
                        )}
                        {Number(b.lateReceivedAmount) > 0 && (
                          <span className="field-error">
                            Nhận sau hạn: {formatCurrencyVnd(b.lateReceivedAmount)} (hoàn tiền ngoài
                            hệ thống)
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="stack chat-main-column">
          {detailNotFound ? (
            <section
              className="surface stack"
              aria-labelledby="booking-not-found-title"
              role="alert"
            >
              <p className="eyebrow">KHÔNG TÌM THẤY BOOKING</p>
              <h2 id="booking-not-found-title">Booking không tồn tại</h2>
              <p className="muted">{detailError || 'Mã booking bạn mở không tồn tại.'}</p>
              <div>
                <Link className="button" to="/admin">
                  Quay lại danh sách Booking
                </Link>
              </div>
            </section>
          ) : !targetBookingId && isListLoading ? (
            <Loading headingLevel={2} message="Đang tải thông tin booking…" />
          ) : !targetBookingId && listError ? (
            <ErrorState
              headingLevel={2}
              message={listError}
              onRetry={() => loadBookings({ isRetry: true })}
              isRetrying={isListRetrying}
            />
          ) : isDetailLoading ? (
            <Loading
              headingLevel={2}
              message={
                isDetailRetrying ? 'Đang thử lại chi tiết booking…' : 'Đang tải chi tiết booking…'
              }
            />
          ) : detailError ? (
            <ErrorState
              headingLevel={2}
              message={detailError}
              onRetry={() => loadBookingDetail(targetBookingId, { isRetry: true })}
              isRetrying={isDetailRetrying}
            />
          ) : !activeBooking ? (
            <EmptyState
              headingLevel={2}
              message="Chọn một booking trong danh sách để xem đối soát thanh toán, đổi lịch, hủy lịch hoặc gắn link ảnh cuối."
            />
          ) : (
            (() => {
              const latePayments = payments.filter((pay) => Boolean(pay?.receivedAfterExpiry));
              const latePaymentsTotal = latePayments.reduce(
                (sum, pay) => sum + (Number(pay.amount) || 0),
                0,
              );
              const lateReceivedAmount = Math.max(
                Number(activeBooking.lateReceivedAmount) || 0,
                latePaymentsTotal,
              );
              const hasLateReceived = lateReceivedAmount > 0 || latePayments.length > 0;
              const hasExtras =
                Array.isArray(activeBooking.extraIds) && activeBooking.extraIds.length > 0;

              return (
                <>
                  <section
                    className="surface stack"
                    aria-labelledby={`booking-detail-title-${activeBooking.id}`}
                  >
                    <div className="panel-heading">
                      <div className="stack" style={{ gap: '0.25rem' }}>
                        <p className="eyebrow">CHI TIẾT BOOKING · {activeBooking.id}</p>
                        <h2 id={`booking-detail-title-${activeBooking.id}`}>
                          {activeBooking.packageName} — {activeBooking.customerName}
                        </h2>
                      </div>
                      <div className="admin-filter-bar">
                        <span className={getBookingBadgeClass(activeBooking.status)}>
                          {activeBooking.status}
                        </span>
                        <span className={getPaymentBadgeClass(activeBooking.paymentStatus)}>
                          {activeBooking.paymentStatus}
                        </span>
                      </div>
                    </div>

                    {statusAnnouncement && (
                      <p className="demo-announcement" role="status" aria-live="polite">
                        {statusAnnouncement}
                      </p>
                    )}

                    {activeBooking.depositReserved && activeBooking.status === 'Chờ cọc 30%' && (
                      <div
                        className="rounded-lg border border-solid border-[var(--line)] bg-[var(--blue-light)] p-3 stack gap-1 text-[var(--blue-ink)]"
                        role="status"
                        data-admin-deposit-reserved-notice="true"
                      >
                        <strong>
                          Đã nhận cọc 30% bảo lưu ({formatCurrencyVnd(activeBooking.depositAmount)})
                          — Cần đổi giờ trống
                        </strong>
                        {activeBooking.depositClashReason && (
                          <p>
                            <strong>Lý do trùng lịch:</strong> {activeBooking.depositClashReason}
                          </p>
                        )}
                        <p>
                          Khung giờ ban đầu đã bị lịch khác đặt trước lúc xác nhận cọc nên booking
                          tạm giữ trạng thái <strong>Chờ cọc 30%</strong>. Khi Admin đổi sang khung
                          giờ trống bên dưới, hệ thống sẽ tự chuyển booking sang{' '}
                          <strong>Đã đặt lịch</strong> mà khách không phải thanh toán lại cọc.
                        </p>
                      </div>
                    )}

                    {hasLateReceived && (
                      <div
                        className="form-alert stack gap-1"
                        role="status"
                        data-admin-late-payment-notice="true"
                      >
                        <strong>
                          Khoản thanh toán nhận sau hạn: {formatCurrencyVnd(lateReceivedAmount)}
                        </strong>
                        <p>
                          Giao dịch nhận sau hạn không được tính vào số tiền đã thanh toán của
                          booking. Ghi chú xử lý: <strong>hoàn tiền ngoài hệ thống</strong> sau khi
                          đối soát với khách hàng.
                        </p>
                      </div>
                    )}

                    <dl className="facts">
                      <div className="fact">
                        <dt>Ngày chụp</dt>
                        <dd>{formatDateVi(activeBooking.date)}</dd>
                      </div>
                      <div className="fact">
                        <dt>Phòng studio</dt>
                        <dd>{activeBooking.roomName}</dd>
                      </div>
                      <div className="fact">
                        <dt>Khung giờ Make-up</dt>
                        <dd>
                          {activeBooking.makeupStaffName && activeBooking.makeupStart
                            ? `${activeBooking.makeupStart}–${activeBooking.makeupEnd} · ${activeBooking.makeupStaffName}`
                            : 'Không đăng ký Make-up'}
                        </dd>
                      </div>
                      <div className="fact">
                        <dt>Khung giờ Chụp ảnh</dt>
                        <dd>
                          {activeBooking.shootStart}–{activeBooking.shootEnd} ·{' '}
                          {activeBooking.photographerName}
                        </dd>
                      </div>
                      <div className="fact">
                        <dt>Tổng giá / Cọc 30% / Còn lại 70%</dt>
                        <dd>
                          {formatCurrencyVnd(activeBooking.price)} /{' '}
                          {formatCurrencyVnd(activeBooking.depositAmount)} /{' '}
                          {formatCurrencyVnd(activeBooking.remainingAmount)}
                        </dd>
                      </div>
                      <div className="fact">
                        <dt>Giới hạn ảnh chỉnh sửa</dt>
                        <dd>Tối đa {activeBooking.editedPhotosLimit} ảnh</dd>
                      </div>
                      {activeBooking.editStaffId && (
                        <div className="fact">
                          <dt>Nhân sự chỉnh ảnh</dt>
                          <dd>
                            {activeBooking.editStaffName ||
                              staffList.find((s) => s.id === activeBooking.editStaffId)?.name ||
                              activeBooking.editStaffId}
                          </dd>
                        </div>
                      )}
                      {hasExtras && (
                        <div className="fact">
                          <dt>Dịch vụ bổ sung</dt>
                          <dd>{activeBooking.extraIds.map(formatExtraLabel).join(', ')}</dd>
                        </div>
                      )}
                      {hasLateReceived && (
                        <div className="fact" data-admin-late-received-fact="true">
                          <dt>Khoản nhận sau hạn</dt>
                          <dd>
                            <strong>{formatCurrencyVnd(lateReceivedAmount)}</strong> · hoàn tiền
                            ngoài hệ thống
                          </dd>
                        </div>
                      )}
                    </dl>

                    <div className="stack">
                      <h3>Lịch sử giao dịch thanh toán</h3>
                      {isPaymentsLoading && (
                        <Loading
                          headingLevel={4}
                          message={
                            isPaymentsRetrying
                              ? 'Đang thử lại lịch sử giao dịch…'
                              : 'Đang tải lịch sử giao dịch…'
                          }
                        />
                      )}
                      {!isPaymentsLoading && paymentsError && (
                        <ErrorState
                          headingLevel={4}
                          message={paymentsError}
                          onRetry={() => loadBookingPayments(activeBooking.id, { isRetry: true })}
                          isRetrying={isPaymentsRetrying}
                        />
                      )}
                      {!isPaymentsLoading && !paymentsError && payments.length === 0 && (
                        <EmptyState
                          headingLevel={4}
                          message="Chưa có giao dịch thanh toán nào được khởi tạo cho booking này."
                        />
                      )}
                      {!isPaymentsLoading && !paymentsError && payments.length > 0 && (
                        <ul className="clash-resource-list" aria-label="Các giao dịch thanh toán">
                          {payments.map((pay) => (
                            <li
                              key={pay.id}
                              className="clash-resource-item"
                              data-payment-id={pay.id}
                              data-received-after-expiry={
                                pay.receivedAfterExpiry ? 'true' : 'false'
                              }
                            >
                              <div className="clash-resource-header">
                                <strong>
                                  {pay.id} · {PAYMENT_TYPE_LABELS[pay.type] || pay.type}
                                </strong>
                                <div className="flex flex-wrap gap-2">
                                  {pay.receivedAfterExpiry && (
                                    <span className="status bg-[var(--red-bg)] text-[var(--red-ink)]">
                                      Nhận sau hạn
                                    </span>
                                  )}
                                  <span
                                    className={
                                      pay.status === 'succeeded' ? 'status agreed' : 'status'
                                    }
                                  >
                                    {PAYMENT_TX_STATUS_LABELS[pay.status] || pay.status}
                                  </span>
                                </div>
                              </div>
                              <p className="muted">
                                Số tiền: <strong>{formatCurrencyVnd(pay.amount)}</strong>
                                {pay.paidAt
                                  ? ` · Thanh toán lúc ${formatDateTimeVi(pay.paidAt)}`
                                  : pay.status === 'pending' && pay.expiresAt
                                    ? ` · Hết hạn lúc ${formatTimeVi(pay.expiresAt)}`
                                    : ''}
                                {pay.failureReason ? ` · ${pay.failureReason}` : ''}
                              </p>
                              {pay.receivedAfterExpiry && (
                                <p className="field-error">
                                  Khoản nhận sau hạn ({formatCurrencyVnd(pay.amount)}): không tính
                                  vào booking — <strong>hoàn tiền ngoài hệ thống</strong>.
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </section>

                  <FinalLinkFormCard
                    booking={activeBooking}
                    onUpdated={applyInPlaceBookingUpdate}
                  />

                  <ClashChecker
                    idPrefix={`reschedule-${activeBooking.id}`}
                    title={`Đổi lịch chụp cho ${activeBooking.id}`}
                    eyebrow="ĐỔI LỊCH CÓ KIỂM TRA TRÙNG TÀI NGUYÊN (G10)"
                    headingLevel={2}
                    initialValues={rescheduleInitialValues}
                    resetKey={`${activeBooking.id}-${activeBooking.date}-${activeBooking.shootStart}-${activeBooking.makeupStart || 'no-mk'}`}
                    excludeBookingId={activeBooking.id}
                    showNoteField={false}
                    submitLabel="Lưu lịch chụp mới"
                    submittingLabel="Đang lưu lịch mới…"
                    submitDisabledReason={
                      isBookingLockedForSchedule
                        ? `Booking đang ở trạng thái ${activeBooking.status} nên đã khóa đổi lịch.`
                        : ''
                    }
                    onSubmitSchedule={handleRescheduleSubmit}
                  />

                  <CancelBookingFormCard
                    booking={activeBooking}
                    onUpdated={applyInPlaceBookingUpdate}
                  />
                </>
              );
            })()
          )}
        </div>
      </div>
    </div>
  );
}
