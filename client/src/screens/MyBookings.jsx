import { Link, useLocation, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import PaymentAction from '../components/PaymentAction.jsx';
import { EmptyState, ErrorState, Loading } from '../components/StateViews.jsx';
import { useMyBookings } from '../hooks/useMyBookings.js';
import { getEmailStatusInfo, isValidBookingId } from '../utils/bookingRules.js';
import { formatCurrencyVnd, formatDateTimeVi, formatDateVi } from '../utils/formatters.js';

function ReminderItem({ notification }) {
  const emailInfo = getEmailStatusInfo(notification);

  return (
    <li className="rounded-lg border border-solid border-[var(--neutral-line)] bg-[var(--neutral)] p-3 stack gap-2">
      <div className="panel-heading">
        <strong>{notification.title}</strong>
        <span
          className={`status ${
            notification.emailStatus === 'sent'
              ? 'agreed'
              : notification.emailStatus === 'failed'
                ? 'bg-[var(--red-bg)] text-[var(--red-ink)]'
                : ''
          }`}
        >
          {emailInfo.label}
        </span>
      </div>
      <p>{notification.message}</p>
      <dl className="facts">
        <div className="fact">
          <dt>Mốc lịch sớm nhất</dt>
          <dd>
            <time dateTime={notification.milestoneAt}>
              {formatDateTimeVi(notification.milestoneAt)}
            </time>
          </dd>
        </div>
        <div className="fact">
          <dt>{emailInfo.timestampLabel}</dt>
          <dd>
            {emailInfo.timestamp ? (
              <time dateTime={emailInfo.timestamp}>{formatDateTimeVi(emailInfo.timestamp)}</time>
            ) : (
              '—'
            )}
          </dd>
        </div>
      </dl>
      {emailInfo.errorText && (
        <p className="field-error" role="status">
          Lý do gửi email thất bại: {emailInfo.errorText}
        </p>
      )}
    </li>
  );
}

function BookingCard({
  booking,
  payments,
  galleryEntry,
  depositClashReason,
  reminders,
  notificationsPhase,
  notificationsError,
  onRetryNotifications,
  isRetryingNotifications,
  isHighlighted,
  onRevalidate,
}) {
  const hasMakeup = Boolean(booking.makeupStart && booking.makeupEnd);
  const isWaitingDeposit =
    !booking.depositReserved &&
    (booking.status === 'Chờ cọc 30%' || booking.paymentStatus === 'Chờ cọc 30%');
  const needsGalleryForRemaining =
    booking.status === 'Đã đặt lịch' && booking.paymentStatus === 'Đã cọc 30%';
  const galleryPhase = galleryEntry?.phase || (needsGalleryForRemaining ? 'loading' : 'ready');

  return (
    <li
      className={`surface stack ${
        isHighlighted ? 'border-[var(--fresh-blue)] bg-[var(--blue-light)]' : ''
      }`}
      data-booking-id={booking.id}
    >
      <div className="panel-heading">
        <div className="stack gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="record-code">{booking.id}</span>
            {isHighlighted && <span className="status agreed">Đang xem từ liên kết</span>}
          </div>
          <h3>{booking.packageName}</h3>
          <p className="muted">{booking.shootType}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <p className={`status ${booking.status === 'Hoàn thành' ? 'agreed' : ''}`}>
            {booking.status}
          </p>
          <p className="status">{booking.paymentStatus}</p>
        </div>
      </div>

      <dl className="facts">
        <div className="fact">
          <dt>Ngày chụp</dt>
          <dd>
            <time dateTime={booking.date}>{formatDateVi(booking.date)}</time>
          </dd>
        </div>
        <div className="fact">
          <dt>Phòng studio</dt>
          <dd>{booking.roomName}</dd>
        </div>
        <div className="fact">
          <dt>Giờ make-up</dt>
          <dd>
            {hasMakeup
              ? `${booking.makeupStart}–${booking.makeupEnd}${booking.makeupStaffName ? ` · ${booking.makeupStaffName}` : ''}`
              : 'Không có make-up'}
          </dd>
        </div>
        <div className="fact">
          <dt>Giờ chụp</dt>
          <dd>
            {booking.shootStart}–{booking.shootEnd}
            {booking.photographerName ? ` · ${booking.photographerName}` : ''}
          </dd>
        </div>
        <div className="fact">
          <dt>Tổng gói</dt>
          <dd>{formatCurrencyVnd(booking.price)}</dd>
        </div>
        <div className="fact">
          <dt>Tiền cọc 30%</dt>
          <dd>{formatCurrencyVnd(booking.depositAmount)}</dd>
        </div>
        <div className="fact">
          <dt>Phần còn lại 70%</dt>
          <dd>{formatCurrencyVnd(booking.remainingAmount)}</dd>
        </div>
      </dl>

      {isWaitingDeposit && booking.holdPolicy && (
        <p className="rounded-lg bg-[var(--blue-light)] p-3 text-[var(--blue-ink)]">
          <strong>Lưu ý giữ lịch:</strong> {booking.holdPolicy}
        </p>
      )}

      {booking.status === 'Đã hủy' && booking.cancelReason && (
        <p className="rounded-lg bg-[var(--red-bg)] p-3 text-[var(--red-ink)]">
          <strong>Lý do hủy:</strong> {booking.cancelReason}
        </p>
      )}

      <div className="stack gap-3 border-0 border-t border-solid border-[var(--neutral-line)] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PaymentAction
            booking={booking}
            payments={payments}
            gallery={galleryEntry?.data || null}
            galleryPhase={galleryPhase}
            depositClashReason={depositClashReason}
            onRevalidate={onRevalidate}
          />
          <Link
            className="button button-secondary"
            to={`/bookings/${encodeURIComponent(booking.id)}/gallery`}
          >
            Xem thư viện ảnh <Icon name="arrow" />
          </Link>
        </div>
      </div>

      <section
        className="stack gap-2 border-0 border-t border-solid border-[var(--neutral-line)] pt-4"
        aria-labelledby={`reminders-title-${booking.id}`}
      >
        <h4 id={`reminders-title-${booking.id}`}>Nhắc lịch cho booking {booking.id}</h4>
        {notificationsPhase === 'loading' && (
          <p className="muted" role="status">
            Đang tải trạng thái nhắc lịch…
          </p>
        )}
        {notificationsPhase === 'error' && (
          <div className="stack gap-2" role="alert">
            <p className="field-error">{notificationsError?.message}</p>
            <button
              className="button button-secondary justify-self-start"
              type="button"
              onClick={onRetryNotifications}
              disabled={isRetryingNotifications}
            >
              {isRetryingNotifications ? 'Đang thử lại…' : 'Thử lại nhắc lịch'}
            </button>
          </div>
        )}
        {notificationsPhase === 'ready' && reminders.length === 0 && (
          <p className="muted">Chưa có nhắc lịch cho lịch chụp này.</p>
        )}
        {notificationsPhase === 'ready' && reminders.length > 0 && (
          <ul className="m-0 grid list-none gap-3 p-0">
            {reminders.map((notification) => (
              <ReminderItem key={notification.id} notification={notification} />
            ))}
          </ul>
        )}
      </section>
    </li>
  );
}

export default function MyBookings() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const {
    bookingsState,
    notificationsState,
    notificationsByBookingId,
    paymentsByBookingId,
    galleriesByBookingId,
    retryBookings,
    retryNotifications,
    revalidateAll,
  } = useMyBookings();

  const rawBookingIds = searchParams.getAll('bookingId');
  const requestedBookingId = rawBookingIds.length === 1 ? rawBookingIds[0] : null;
  const hasMultipleBookingQuery = rawBookingIds.length > 1;
  const hasValidRequestedId = requestedBookingId ? isValidBookingId(requestedBookingId) : false;

  const highlightedBookingExists =
    hasValidRequestedId &&
    bookingsState.phase === 'ready' &&
    bookingsState.data.some((b) => b.id === requestedBookingId);

  const paymentNotice = location.state?.paymentNotice || null;
  const locationClashReason = location.state?.depositClashReason || null;

  return (
    <div className="stack gap-6">
      <header className="workspace-heading">
        <div className="stack gap-2">
          <p className="eyebrow">KHÁCH HÀNG</p>
          <h1>Lịch chụp của tôi</h1>
          <p className="muted">
            Theo dõi trạng thái booking, thanh toán cọc 30% hoặc 70% còn lại, nhắc lịch email và mở
            thư viện ảnh.
          </p>
        </div>
        <div className="review-mark" aria-hidden="true">
          <Icon name="calendar" />
        </div>
      </header>

      {paymentNotice && (
        <div className="demo-announcement" role="status" aria-live="polite">
          <p>{paymentNotice}</p>
        </div>
      )}

      {hasMultipleBookingQuery && (
        <div className="form-alert" role="status">
          <p>
            Tham số mã lịch chụp bị lặp trong đường dẫn. Đang hiển thị toàn bộ danh sách lịch của
            bạn.
          </p>
        </div>
      )}

      {requestedBookingId && !hasValidRequestedId && (
        <div className="form-alert" role="status">
          <p>
            Mã lịch chụp trong đường dẫn không đúng định dạng. Đang hiển thị toàn bộ danh sách lịch
            của bạn.
          </p>
        </div>
      )}

      {hasValidRequestedId && bookingsState.phase === 'ready' && !highlightedBookingExists && (
        <div className="surface stack gap-2" role="status">
          <p>
            Không tìm thấy booking <strong>{requestedBookingId}</strong> trong tài khoản của bạn.
            Toàn bộ lịch chụp hiện có được hiển thị bên dưới.
          </p>
        </div>
      )}

      <section className="stack gap-4" aria-labelledby="bookings-list-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">BOOKING</p>
            <h2 id="bookings-list-title">Danh sách lịch chụp</h2>
          </div>
          <Link className="button button-secondary" to="/">
            Xem gói chụp trên trang chủ
          </Link>
        </div>

        {bookingsState.phase === 'loading' && (
          <Loading
            headingLevel={3}
            message={
              bookingsState.isRetrying
                ? 'Đang thử lại danh sách lịch chụp…'
                : 'Đang tải danh sách lịch chụp…'
            }
          />
        )}

        {bookingsState.phase === 'error' && (
          <ErrorState
            headingLevel={3}
            message={bookingsState.error?.message || 'Không thể tải danh sách lịch chụp.'}
            onRetry={retryBookings}
            isRetrying={bookingsState.isRetrying}
          />
        )}

        {bookingsState.phase === 'ready' && bookingsState.data.length === 0 && (
          <EmptyState
            headingLevel={3}
            message="Bạn chưa có lịch chụp nào được tạo. Hãy chọn gói trên trang chủ và liên hệ tư vấn với studio."
          />
        )}

        {bookingsState.phase === 'ready' && bookingsState.data.length > 0 && (
          <ul className="m-0 grid list-none gap-5 p-0">
            {bookingsState.data.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                payments={paymentsByBookingId.get(booking.id) || []}
                galleryEntry={galleriesByBookingId[booking.id] || null}
                depositClashReason={
                  booking?.depositClashReason ||
                  (locationClashReason?.bookingId === booking.id
                    ? locationClashReason.message
                    : null)
                }
                reminders={notificationsByBookingId.get(booking.id) || []}
                notificationsPhase={notificationsState.phase}
                notificationsError={notificationsState.error}
                onRetryNotifications={retryNotifications}
                isRetryingNotifications={notificationsState.isRetrying}
                isHighlighted={highlightedBookingExists && booking.id === requestedBookingId}
                onRevalidate={revalidateAll}
              />
            ))}
          </ul>
        )}
      </section>

      <section className="stack gap-4" aria-labelledby="notifications-summary-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">THÔNG BÁO</p>
            <h2 id="notifications-summary-title">Tổng hợp nhắc lịch và trạng thái email</h2>
          </div>
        </div>

        {notificationsState.phase === 'loading' && (
          <Loading
            headingLevel={3}
            message={
              notificationsState.isRetrying
                ? 'Đang thử lại danh sách nhắc lịch…'
                : 'Đang tải danh sách nhắc lịch…'
            }
          />
        )}

        {notificationsState.phase === 'error' && (
          <ErrorState
            headingLevel={3}
            message={notificationsState.error?.message || 'Không thể tải danh sách nhắc lịch.'}
            onRetry={retryNotifications}
            isRetrying={notificationsState.isRetrying}
          />
        )}

        {notificationsState.phase === 'ready' && notificationsState.data.length === 0 && (
          <EmptyState
            headingLevel={3}
            message="Chưa có nhắc lịch nào trong tài khoản. Nhắc lịch sẽ được tạo sau khi bạn đặt cọc 30% thành công."
          />
        )}

        {notificationsState.phase === 'ready' && notificationsState.data.length > 0 && (
          <ul className="m-0 grid list-none gap-3 p-0">
            {notificationsState.data.map((notification) => (
              <ReminderItem key={notification.id} notification={notification} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
