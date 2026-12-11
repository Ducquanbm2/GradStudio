import { useId } from 'react';
import { usePaymentCheckout } from '../hooks/usePaymentCheckout.js';
import { formatCurrencyVnd } from '../utils/formatters.js';

export default function PaymentAction({ booking, onRevalidate }) {
  const hintId = useId();
  const {
    paymentType,
    hasValidBookingId,
    isCreating,
    isCheckingPending,
    isBusy,
    errorMessage,
    statusMessage,
    needsRecoveryCheck,
    startPayment,
    checkPendingSession,
  } = usePaymentCheckout({ booking, onRevalidate });

  if (!booking) return null;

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

  const amount = paymentType === 'deposit' ? booking.depositAmount : booking.remainingAmount;
  const actionLabel =
    paymentType === 'deposit'
      ? `Thanh toán cọc 30% (${formatCurrencyVnd(amount)})`
      : `Thanh toán 70% còn lại (${formatCurrencyVnd(amount)})`;

  const pendingLabel =
    paymentType === 'deposit' ? 'Đang mở cổng cọc 30%…' : 'Đang mở cổng thanh toán 70%…';

  return (
    <div className="stack gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <button
          className="button"
          type="button"
          onClick={startPayment}
          disabled={isBusy || !hasValidBookingId}
          aria-describedby={!hasValidBookingId ? hintId : undefined}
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
