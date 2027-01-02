import { useId } from 'react';
import { usePaymentCheckout } from '../hooks/usePaymentCheckout.js';
import { readDepositClashReason } from '../utils/bookingRules.js';
import { formatCurrencyVnd, formatDateVi, formatTimeVi } from '../utils/formatters.js';

export default function PaymentAction({
  booking,
  payments = [],
  gallery = null,
  galleryPhase = 'ready',
  hasUnsavedSelection = false,
  depositClashReason = null,
  onRevalidate,
}) {
  const hintId = useId();
  const blockedReasonId = useId();
  const {
    paymentType,
    activePendingPayment,
    remainingBlockReason,
    hasValidBookingId,
    isCreating,
    isCheckingPending,
    isBusy,
    errorMessage,
    statusMessage,
    needsRecoveryCheck,
    startPayment,
    checkPendingSession,
  } = usePaymentCheckout({
    booking,
    payments,
    gallery,
    galleryPhase,
    hasUnsavedSelection,
    onRevalidate,
  });

  if (!booking) return null;

  // R4: Deposit succeeded on gateway, but slot was taken in the meantime -> keep Chờ cọc 30%, hide pay button.
  if (booking.depositReserved && booking.status === 'Chờ cọc 30%') {
    const paidDepositPayment = Array.isArray(payments)
      ? payments.find((item) => item?.type === 'deposit' && item?.status === 'succeeded')
      : null;
    const paidAmount = paidDepositPayment?.amount ?? booking.depositAmount;
    const fallbackClashReason = `Khung giờ dự kiến (${formatDateVi(booking.date)} · ${booking.shootStart}–${booking.shootEnd}${booking.roomName ? `, ${booking.roomName}` : ''}) vừa bị lịch khác đặt trước ngay thời điểm xác nhận cọc.`;
    const resolvedClashReason =
      booking?.depositClashReason ||
      depositClashReason ||
      readDepositClashReason(booking?.id) ||
      fallbackClashReason;

    return (
      <div
        className="rounded-lg border border-solid border-[var(--line)] bg-[var(--blue-light)] p-3 stack gap-2 text-[var(--blue-ink)]"
        role="status"
        data-deposit-reserved-notice="true"
      >
        <strong>
          Đã nhận cọc 30% ({formatCurrencyVnd(paidAmount)}) — Booking giữ trạng thái Chờ cọc 30%
        </strong>
        <p>
          <strong>Lý do trùng lịch:</strong> {resolvedClashReason}
        </p>
        <p>
          Khoản cọc 30% đã được ghi nhận bảo lưu (bạn không cần thanh toán lại).{' '}
          <strong>Studio sẽ liên hệ đổi giờ</strong> chụp phù hợp cho bạn.
        </p>
      </div>
    );
  }

  if (!paymentType) {
    let reason = 'Booking hiện không ở trạng thái cần thanh toán.';
    if (booking.status === 'Đã hủy') {
      reason = 'Booking đã hủy nên không thể khởi tạo thanh toán.';
    } else if (booking.status === 'Hoàn thành') {
      reason = 'Booking đã hoàn thành và thanh toán đầy đủ.';
    } else if (booking.paymentStatus === 'Đã thanh toán đủ') {
      reason = 'Booking đã thanh toán đủ 100%.';
    }

    return (
      <p className="muted" data-payment-status-reason>
        {reason}
      </p>
    );
  }

  const amount =
    activePendingPayment?.amount ??
    (paymentType === 'deposit' ? booking.depositAmount : booking.remainingAmount);
  const installmentLabel = paymentType === 'deposit' ? 'cọc 30%' : '70% còn lại';
  const expiryTimeLabel = activePendingPayment?.expiresAt
    ? formatTimeVi(activePendingPayment.expiresAt)
    : '';

  const actionLabel = activePendingPayment
    ? paymentType === 'deposit'
      ? `Tiếp tục thanh toán cọc 30% (${formatCurrencyVnd(amount)})`
      : `Tiếp tục thanh toán 70% còn lại (${formatCurrencyVnd(amount)})`
    : paymentType === 'deposit'
      ? `Thanh toán cọc 30% (${formatCurrencyVnd(amount)})`
      : `Thanh toán 70% còn lại (${formatCurrencyVnd(amount)})`;

  const pendingLabel =
    paymentType === 'deposit'
      ? 'Đang chuyển tới cổng cọc 30%…'
      : 'Đang chuyển tới cổng thanh toán 70%…';

  const savedPhotoCount = gallery?.selectedPhotoIds?.length ?? 0;
  const showUnsavedSelectionWarning =
    paymentType === 'remaining' &&
    booking.paymentStatus !== 'Đã thanh toán đủ' &&
    hasUnsavedSelection === true &&
    savedPhotoCount > 0;

  const isDisabled = isBusy || !hasValidBookingId || Boolean(remainingBlockReason);
  const describedByIds = [
    !hasValidBookingId ? hintId : null,
    remainingBlockReason ? blockedReasonId : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="stack gap-2">
      {activePendingPayment && (
        <div
          className="rounded-lg border border-solid border-[var(--line)] bg-[var(--blue-light)] p-3 stack gap-1 text-[var(--blue-ink)]"
          role="status"
          data-pending-payment-banner="true"
          data-pending-payment-id={activePendingPayment.id}
        >
          <strong>Đang có phiên thanh toán chờ hoàn tất ({activePendingPayment.id})</strong>
          <p>
            Giao dịch {installmentLabel} đang ở trạng thái <strong>Chờ thanh toán</strong>
            {expiryTimeLabel ? ` (hết hạn lúc ${expiryTimeLabel})` : ''}. Bạn có thể tiếp tục hoàn
            tất giao dịch này mà không cần tạo phiên mới.
          </p>
        </div>
      )}

      {showUnsavedSelectionWarning && (
        <p
          className="rounded-lg border border-solid border-[var(--line)] bg-[var(--red-bg)] p-3 text-[var(--red-ink)]"
          role="alert"
          data-unsaved-selection-warning="true"
        >
          Bạn có thay đổi chọn ảnh chưa lưu. Nếu thanh toán 70% ngay bây giờ, hệ thống sẽ khóa danh
          sách ảnh đã lưu gần nhất ({savedPhotoCount} ảnh).
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          className="button"
          type="button"
          onClick={startPayment}
          disabled={isDisabled}
          aria-describedby={describedByIds || undefined}
          data-payment-action={paymentType}
          data-payment-continue={activePendingPayment ? 'true' : 'false'}
        >
          {isCreating ? pendingLabel : actionLabel}
        </button>

        {needsRecoveryCheck && (
          <button
            className="button button-secondary"
            type="button"
            onClick={checkPendingSession}
            disabled={isBusy}
          >
            {isCheckingPending ? 'Đang kiểm tra phiên…' : 'Kiểm tra phiên đang chờ'}
          </button>
        )}
      </div>

      {remainingBlockReason && (
        <p id={blockedReasonId} className="muted" data-remaining-blocked-reason="true">
          {remainingBlockReason}
        </p>
      )}

      {!hasValidBookingId && (
        <p id={hintId} className="field-error" role="alert">
          Mã booking vượt quá giới hạn khởi tạo thanh toán (tối đa 20 ký tự hợp lệ).
        </p>
      )}

      {errorMessage && (
        <p className="field-error" role="alert">
          {errorMessage}
        </p>
      )}

      {statusMessage && (
        <p className="demo-announcement" role="status" aria-live="polite">
          {statusMessage}
        </p>
      )}
    </div>
  );
}
