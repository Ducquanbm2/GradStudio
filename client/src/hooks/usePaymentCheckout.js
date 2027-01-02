import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, formatApiErrorMessage } from '../api/client.js';
import { createPaymentApi, getPaymentsApi } from '../api/payments.js';
import {
  findActivePendingPayment,
  getAvailablePaymentType,
  getRemainingPaymentBlockReason,
  isPendingPaymentUnexpired,
  isValidGatewayCheckoutUrl,
  isValidPaymentBookingId,
} from '../utils/bookingRules.js';

const CHECKOUT_NETWORK_ERROR =
  'Không thể xác nhận đã tạo phiên thanh toán do mất kết nối. Giao dịch không bị tự hủy — hãy kiểm tra phiên đang chờ trước khi thử lại.';
const CHECK_PENDING_NETWORK_ERROR =
  'Không thể kết nối máy chủ để kiểm tra phiên thanh toán đang chờ. Vui lòng thử lại.';

function defaultRedirectToUrl(url) {
  window.location.assign(url);
}

export function usePaymentCheckout({
  booking,
  payments = [],
  gallery = null,
  galleryPhase = 'ready',
  hasUnsavedSelection = false,
  onRevalidate,
  redirectToUrl = defaultRedirectToUrl,
} = {}) {
  const [isCreating, setIsCreating] = useState(false);
  const [isCheckingPending, setIsCheckingPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);
  const [needsRecoveryCheck, setNeedsRecoveryCheck] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const isMountedRef = useRef(true);
  const inFlightRef = useRef(false);
  const checkAbortRef = useRef(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      checkAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    setErrorMessage(null);
    setStatusMessage(null);
    setNeedsRecoveryCheck(false);
  }, [booking?.id, booking?.status, booking?.paymentStatus, booking?.depositReserved]);

  const paymentType = getAvailablePaymentType(booking);
  const hasValidBookingId = isValidPaymentBookingId(booking?.id);

  const activePendingPayment = useMemo(
    () => findActivePendingPayment(payments, booking?.id, paymentType, nowTick),
    [payments, booking?.id, paymentType, nowTick],
  );

  // Refresh local expiry clock right after the pending session expires so the UI transitions cleanly.
  useEffect(() => {
    if (!activePendingPayment?.expiresAt) return undefined;
    const expiresMs = Date.parse(activePendingPayment.expiresAt);
    if (Number.isNaN(expiresMs)) return undefined;
    const delayMs = expiresMs - Date.now() + 1000;
    if (delayMs <= 0) {
      setNowTick(Date.now());
      return undefined;
    }
    const timer = window.setTimeout(
      () => {
        setNowTick(Date.now());
        onRevalidate?.();
      },
      Math.min(delayMs, 2147483647),
    );
    return () => window.clearTimeout(timer);
  }, [activePendingPayment?.id, activePendingPayment?.expiresAt, onRevalidate]);

  const remainingBlockReason = useMemo(() => {
    if (paymentType !== 'remaining' || activePendingPayment) return null;
    return getRemainingPaymentBlockReason(booking, gallery, {
      galleryPhase,
      hasUnsavedSelection,
    });
  }, [activePendingPayment, booking, gallery, galleryPhase, hasUnsavedSelection, paymentType]);

  const startPayment = useCallback(async () => {
    if (inFlightRef.current) return;
    if (!paymentType || !hasValidBookingId) {
      setErrorMessage('Mã booking hoặc trạng thái hiện tại không hợp lệ để thanh toán.');
      return;
    }

    // Continue an active unexpired pending session directly instead of creating a duplicate one.
    if (activePendingPayment && isPendingPaymentUnexpired(activePendingPayment)) {
      if (!isValidGatewayCheckoutUrl(activePendingPayment.checkoutUrl)) {
        setErrorMessage('Đường dẫn cổng thanh toán của phiên đang chờ không hợp lệ.');
        return;
      }
      setErrorMessage(null);
      setStatusMessage(null);
      redirectToUrl(activePendingPayment.checkoutUrl);
      return;
    }

    if (activePendingPayment && !isPendingPaymentUnexpired(activePendingPayment)) {
      setNowTick(Date.now());
      const freshBlockReason =
        paymentType === 'remaining'
          ? getRemainingPaymentBlockReason(booking, gallery, {
              galleryPhase,
              hasUnsavedSelection,
            })
          : null;
      if (freshBlockReason) {
        setErrorMessage(freshBlockReason);
        onRevalidate?.();
        return;
      }
    }

    if (remainingBlockReason) {
      setErrorMessage(remainingBlockReason);
      return;
    }

    inFlightRef.current = true;
    setIsCreating(true);
    setErrorMessage(null);
    setStatusMessage(null);
    setNeedsRecoveryCheck(false);

    try {
      const response = await createPaymentApi({
        bookingId: booking.id,
        type: paymentType,
      });
      if (!isMountedRef.current) return;

      const checkoutUrl = response?.payment?.checkoutUrl;
      if (!isValidGatewayCheckoutUrl(checkoutUrl)) {
        setErrorMessage('Máy chủ trả về đường dẫn cổng thanh toán không hợp lệ.');
        return;
      }

      redirectToUrl(checkoutUrl);
    } catch (error) {
      if (!isMountedRef.current) return;
      if (error instanceof ApiError) {
        setErrorMessage(formatApiErrorMessage(error, CHECKOUT_NETWORK_ERROR));
        if (error.status === 409) {
          onRevalidate?.();
        }
        return;
      }

      setErrorMessage(CHECKOUT_NETWORK_ERROR);
      setNeedsRecoveryCheck(true);
    } finally {
      inFlightRef.current = false;
      if (isMountedRef.current) {
        setIsCreating(false);
      }
    }
  }, [
    activePendingPayment,
    booking,
    gallery,
    galleryPhase,
    hasUnsavedSelection,
    hasValidBookingId,
    onRevalidate,
    paymentType,
    redirectToUrl,
    remainingBlockReason,
  ]);

  const checkPendingSession = useCallback(async () => {
    if (inFlightRef.current || !hasValidBookingId || !paymentType) return;

    inFlightRef.current = true;
    setIsCheckingPending(true);
    setErrorMessage(null);
    setStatusMessage(null);

    const controller = new AbortController();
    checkAbortRef.current = controller;

    try {
      const response = await getPaymentsApi({
        bookingId: booking.id,
        status: 'pending',
        signal: controller.signal,
      });
      if (!isMountedRef.current) return;

      const list = Array.isArray(response?.payments) ? response.payments : null;
      if (!list) {
        setErrorMessage('Dữ liệu kiểm tra phiên thanh toán chưa hợp lệ.');
        return;
      }

      const matched = findActivePendingPayment(list, booking.id, paymentType);
      if (matched) {
        redirectToUrl(matched.checkoutUrl);
        return;
      }

      setNeedsRecoveryCheck(false);
      setStatusMessage(
        'Chưa có phiên thanh toán đang chờ còn hạn cho giao dịch này. Bạn có thể bấm nút thanh toán để tạo phiên mới.',
      );
      onRevalidate?.();
    } catch (error) {
      if (controller.signal.aborted || error?.name === 'AbortError') return;
      if (!isMountedRef.current) return;
      setErrorMessage(formatApiErrorMessage(error, CHECK_PENDING_NETWORK_ERROR));
    } finally {
      inFlightRef.current = false;
      if (isMountedRef.current) {
        setIsCheckingPending(false);
      }
    }
  }, [booking?.id, hasValidBookingId, onRevalidate, paymentType, redirectToUrl]);

  return {
    paymentType,
    activePendingPayment,
    remainingBlockReason,
    hasValidBookingId,
    isCreating,
    isCheckingPending,
    isBusy: isCreating || isCheckingPending,
    errorMessage,
    statusMessage,
    needsRecoveryCheck,
    startPayment,
    checkPendingSession,
  };
}
