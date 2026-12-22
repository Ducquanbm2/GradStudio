import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError, formatApiErrorMessage } from '../api/client.js';
import { createPaymentApi, getPaymentsApi } from '../api/payments.js';
import {
  getAvailablePaymentType,
  isValidCheckoutUrl,
  isValidPaymentBookingId,
} from '../utils/bookingRules.js';

const CHECKOUT_NETWORK_ERROR =
  'Không thể xác nhận đã tạo phiên thanh toán do mất kết nối. Hãy kiểm tra phiên đang chờ trước khi thử lại.';
const CHECK_PENDING_NETWORK_ERROR =
  'Không thể kết nối máy chủ để kiểm tra phiên thanh toán đang chờ. Vui lòng thử lại.';

export function usePaymentCheckout({ booking, onRevalidate } = {}) {
  const navigate = useNavigate();
  const [isCreating, setIsCreating] = useState(false);
  const [isCheckingPending, setIsCheckingPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);
  const [needsRecoveryCheck, setNeedsRecoveryCheck] = useState(false);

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
  }, [booking?.id, booking?.status, booking?.paymentStatus]);

  const paymentType = getAvailablePaymentType(booking);
  const hasValidBookingId = isValidPaymentBookingId(booking?.id);

  const startPayment = useCallback(async () => {
    if (inFlightRef.current) return;
    if (!paymentType || !hasValidBookingId) {
      setErrorMessage('Mã booking hoặc trạng thái hiện tại không hợp lệ để thanh toán.');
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
      if (!isValidCheckoutUrl(checkoutUrl)) {
        setErrorMessage('Máy chủ trả về đường dẫn cổng thanh toán không hợp lệ.');
        return;
      }

      navigate(checkoutUrl);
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
  }, [booking?.id, hasValidBookingId, navigate, onRevalidate, paymentType]);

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

      const payments = Array.isArray(response?.payments) ? response.payments : null;
      if (!payments) {
        setErrorMessage('Dữ liệu kiểm tra phiên thanh toán chưa hợp lệ.');
        return;
      }

      const matched = payments.find(
        (item) => item?.type === paymentType && isValidCheckoutUrl(item?.checkoutUrl),
      );

      if (matched) {
        navigate(matched.checkoutUrl);
        return;
      }

      setNeedsRecoveryCheck(false);
      setStatusMessage(
        'Chưa có phiên thanh toán đang chờ cho giao dịch này. Bạn có thể bấm nút thanh toán để tạo phiên mới.',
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
  }, [booking?.id, hasValidBookingId, navigate, onRevalidate, paymentType]);

  return {
    paymentType,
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
