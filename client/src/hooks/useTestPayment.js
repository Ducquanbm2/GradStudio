import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, formatApiErrorMessage } from '../api/client.js';
import { confirmPaymentApi, getPaymentByIdApi } from '../api/payments.js';
import {
  isValidPaymentId,
  sanitizePostPaymentRedirectUrl,
} from '../utils/bookingRules.js';

const PAYMENT_LOAD_NETWORK_ERROR =
  'Không thể kết nối máy chủ để tải phiên thanh toán. Vui lòng thử lại.';
const PAYMENT_CONFIRM_NETWORK_ERROR =
  'Mất kết nối khi xác nhận thanh toán. Hãy kiểm tra lại trạng thái phiên trước khi gửi lại.';

function normalizeError(err, fallbackMessage, { includeFieldsInMessage = false } = {}) {
  if (err instanceof ApiError) {
    return {
      status: err.status,
      code: err.code,
      message: includeFieldsInMessage ? formatApiErrorMessage(err, fallbackMessage) : err.message,
      fields: err.fields || {},
    };
  }
  return {
    status: null,
    code: 'NETWORK_ERROR',
    message: err instanceof TypeError ? fallbackMessage : err?.message || fallbackMessage,
    fields: {},
  };
}

export function useTestPayment(paymentId) {
  const isMissingId = !paymentId;
  const isValidId = Boolean(paymentId && isValidPaymentId(paymentId));

  const [state, setState] = useState(() => ({
    phase: isMissingId ? 'missing' : isValidId ? 'loading' : 'invalid-id',
    payment: null,
    booking: null,
    error: null,
    isRetrying: false,
  }));
  const [confirmState, setConfirmState] = useState({
    isConfirming: false,
    error: null,
    needsStatusCheck: false,
    result: null,
  });

  const isMountedRef = useRef(true);
  const loadCtrlRef = useRef({ inFlight: false, requestId: 0, controller: null });
  const confirmInFlightRef = useRef(false);

  const loadPayment = useCallback(
    async ({ isRetry = false } = {}) => {
      if (!paymentId) {
        setState({
          phase: 'missing',
          payment: null,
          booking: null,
          error: null,
          isRetrying: false,
        });
        return;
      }
      if (!isValidPaymentId(paymentId)) {
        setState({
          phase: 'invalid-id',
          payment: null,
          booking: null,
          error: null,
          isRetrying: false,
        });
        return;
      }

      const ctrl = loadCtrlRef.current;
      if (ctrl.inFlight) return;
      ctrl.inFlight = true;
      const requestId = ++ctrl.requestId;
      const controller = new AbortController();
      ctrl.controller = controller;

      setState((prev) => ({
        ...prev,
        phase: 'loading',
        error: null,
        isRetrying: isRetry,
      }));

      try {
        const response = await getPaymentByIdApi(paymentId, { signal: controller.signal });
        if (!isMountedRef.current || ctrl.requestId !== requestId) return;
        if (!response?.payment || !response?.booking) {
          throw new Error('Dữ liệu phiên thanh toán chưa hợp lệ.');
        }

        setState({
          phase: 'ready',
          payment: response.payment,
          booking: response.booking,
          error: null,
          isRetrying: false,
        });
        setConfirmState((prev) => ({
          ...prev,
          error: null,
          needsStatusCheck: false,
        }));
      } catch (error) {
        if (controller.signal.aborted || error?.name === 'AbortError') return;
        if (!isMountedRef.current || ctrl.requestId !== requestId) return;
        setState({
          phase: 'error',
          payment: null,
          booking: null,
          error: normalizeError(error, PAYMENT_LOAD_NETWORK_ERROR, {
            includeFieldsInMessage: true,
          }),
          isRetrying: false,
        });
      } finally {
        if (ctrl.requestId === requestId) {
          ctrl.inFlight = false;
        }
      }
    },
    [paymentId],
  );

  useEffect(() => {
    isMountedRef.current = true;
    setConfirmState({
      isConfirming: false,
      error: null,
      needsStatusCheck: false,
      result: null,
    });
    loadCtrlRef.current.controller?.abort();
    loadCtrlRef.current.inFlight = false;
    loadPayment({ isRetry: false });

    return () => {
      isMountedRef.current = false;
      loadCtrlRef.current.controller?.abort();
      loadCtrlRef.current.inFlight = false;
    };
  }, [loadPayment]);

  const reload = useCallback(() => {
    loadPayment({ isRetry: true });
  }, [loadPayment]);

  const confirmPayment = useCallback(
    async (payload) => {
      if (confirmInFlightRef.current || !isValidId) return null;
      confirmInFlightRef.current = true;
      setConfirmState((prev) => ({
        ...prev,
        isConfirming: true,
        error: null,
        needsStatusCheck: false,
      }));

      try {
        const response = await confirmPaymentApi(paymentId, payload);
        if (!isMountedRef.current) return null;
        if (!response?.payment || !response?.booking) {
          throw new Error('Phản hồi xác nhận thanh toán chưa hợp lệ.');
        }

        const safeRedirectUrl = sanitizePostPaymentRedirectUrl(
          response.redirectUrl || response.payment.redirectUrl,
        );

        setState((prev) => ({
          ...prev,
          phase: 'ready',
          payment: response.payment,
          booking: {
            ...(prev.booking || {}),
            ...response.booking,
          },
          error: null,
        }));

        const result = {
          payment: response.payment,
          booking: response.booking,
          redirectUrl: safeRedirectUrl,
        };
        setConfirmState({
          isConfirming: false,
          error: null,
          needsStatusCheck: false,
          result,
        });
        return result;
      } catch (error) {
        if (!isMountedRef.current) return null;
        const normalized = normalizeError(error, PAYMENT_CONFIRM_NETWORK_ERROR);
        const isAmbiguous = !(error instanceof ApiError);

        setConfirmState((prev) => ({
          ...prev,
          isConfirming: false,
          error: normalized,
          needsStatusCheck: isAmbiguous,
        }));

        if (error instanceof ApiError && error.status === 409) {
          loadPayment({ isRetry: false });
        }

        throw normalized;
      } finally {
        confirmInFlightRef.current = false;
      }
    },
    [isValidId, loadPayment, paymentId],
  );

  return {
    ...state,
    confirmState,
    reload,
    confirmPayment,
  };
}
