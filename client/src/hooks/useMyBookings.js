import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getBookingGalleryApi, getBookingsApi } from '../api/bookings.js';
import { ApiError, formatApiErrorMessage } from '../api/client.js';
import { getNotificationsApi } from '../api/notifications.js';
import { getPaymentsApi } from '../api/payments.js';
import { clearDepositClashReason, getAvailablePaymentType } from '../utils/bookingRules.js';

const BOOKINGS_NETWORK_ERROR =
  'Không thể kết nối máy chủ để tải danh sách lịch chụp. Vui lòng thử lại.';
const NOTIFICATIONS_NETWORK_ERROR = 'Không thể kết nối máy chủ để tải nhắc lịch. Vui lòng thử lại.';
const PAYMENTS_NETWORK_ERROR =
  'Không thể kết nối máy chủ để tải phiên thanh toán. Vui lòng thử lại.';

function normalizeError(err, fallbackMessage) {
  if (err instanceof ApiError) {
    return {
      status: err.status,
      code: err.code,
      message: formatApiErrorMessage(err, fallbackMessage),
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

export function useMyBookings() {
  const [bookingsState, setBookingsState] = useState({
    phase: 'loading',
    data: [],
    error: null,
    isRetrying: false,
  });
  const [notificationsState, setNotificationsState] = useState({
    phase: 'loading',
    data: [],
    error: null,
    isRetrying: false,
  });
  const [paymentsState, setPaymentsState] = useState({
    phase: 'loading',
    data: [],
    error: null,
  });
  const [galleriesByBookingId, setGalleriesByBookingId] = useState({});

  const isMountedRef = useRef(true);
  const bookingsControl = useRef({ inFlight: false, requestId: 0, controller: null });
  const notificationsControl = useRef({ inFlight: false, requestId: 0, controller: null });
  const paymentsControl = useRef({ inFlight: false, requestId: 0, controller: null });
  const galleriesControl = useRef({ requestId: 0, controller: null });

  const loadGalleriesForBookings = useCallback(async (bookings, { background = false } = {}) => {
    const remainingIds = bookings
      .filter((b) => getAvailablePaymentType(b) === 'remaining')
      .map((b) => b.id);

    galleriesControl.current.controller?.abort();
    const requestId = ++galleriesControl.current.requestId;

    if (remainingIds.length === 0) {
      setGalleriesByBookingId({});
      return;
    }

    const controller = new AbortController();
    galleriesControl.current.controller = controller;

    setGalleriesByBookingId((prev) => {
      const next = {};
      for (const id of remainingIds) {
        if (background && prev[id]?.phase === 'ready') {
          next[id] = prev[id];
        } else {
          next[id] = { phase: 'loading', data: prev[id]?.data || null };
        }
      }
      return next;
    });

    const settled = await Promise.all(
      remainingIds.map(async (id) => {
        try {
          const gallery = await getBookingGalleryApi(id, { signal: controller.signal });
          return { id, ok: true, data: gallery };
        } catch (error) {
          if (controller.signal.aborted || error?.name === 'AbortError') {
            return { id, aborted: true };
          }
          return { id, ok: false, data: null };
        }
      }),
    );

    if (!isMountedRef.current || galleriesControl.current.requestId !== requestId) return;

    setGalleriesByBookingId((prev) => {
      const next = { ...prev };
      for (const item of settled) {
        if (item.aborted) continue;
        if (item.ok && item.data) {
          next[item.id] = { phase: 'ready', data: item.data };
        } else if (!background || prev[item.id]?.phase !== 'ready') {
          next[item.id] = { phase: 'error', data: prev[item.id]?.data || null };
        }
      }
      return next;
    });
  }, []);

  const loadBookings = useCallback(
    async ({ isRetry = false, background = false } = {}) => {
      const ctrl = bookingsControl.current;
      if (ctrl.inFlight) return;
      ctrl.inFlight = true;
      const requestId = ++ctrl.requestId;
      const controller = new AbortController();
      ctrl.controller = controller;

      setBookingsState((prev) =>
        background && prev.phase === 'ready'
          ? prev
          : {
              ...prev,
              phase: 'loading',
              error: null,
              isRetrying: isRetry,
            },
      );

      try {
        const response = await getBookingsApi({ signal: controller.signal });
        if (!isMountedRef.current || ctrl.requestId !== requestId) return;
        if (!Array.isArray(response?.bookings)) {
          throw new Error('Dữ liệu danh sách lịch chụp chưa hợp lệ.');
        }

        for (const b of response.bookings) {
          if (b?.id && !b.depositReserved) {
            clearDepositClashReason(b.id);
          }
        }

        setBookingsState({
          phase: 'ready',
          data: response.bookings,
          error: null,
          isRetrying: false,
        });

        loadGalleriesForBookings(response.bookings, { background });
      } catch (error) {
        if (controller.signal.aborted || error?.name === 'AbortError') return;
        if (!isMountedRef.current || ctrl.requestId !== requestId) return;
        setBookingsState((prev) =>
          background && prev.phase === 'ready'
            ? prev
            : {
                phase: 'error',
                data: prev.data,
                error: normalizeError(error, BOOKINGS_NETWORK_ERROR),
                isRetrying: false,
              },
        );
      } finally {
        if (ctrl.requestId === requestId) {
          ctrl.inFlight = false;
        }
      }
    },
    [loadGalleriesForBookings],
  );

  const loadNotifications = useCallback(async ({ isRetry = false, background = false } = {}) => {
    const ctrl = notificationsControl.current;
    if (ctrl.inFlight) return;
    ctrl.inFlight = true;
    const requestId = ++ctrl.requestId;
    const controller = new AbortController();
    ctrl.controller = controller;

    setNotificationsState((prev) =>
      background && prev.phase === 'ready'
        ? prev
        : {
            ...prev,
            phase: 'loading',
            error: null,
            isRetrying: isRetry,
          },
    );

    try {
      const response = await getNotificationsApi({ signal: controller.signal });
      if (!isMountedRef.current || ctrl.requestId !== requestId) return;
      if (!Array.isArray(response?.notifications)) {
        throw new Error('Dữ liệu nhắc lịch chưa hợp lệ.');
      }
      setNotificationsState({
        phase: 'ready',
        data: response.notifications,
        error: null,
        isRetrying: false,
      });
    } catch (error) {
      if (controller.signal.aborted || error?.name === 'AbortError') return;
      if (!isMountedRef.current || ctrl.requestId !== requestId) return;
      setNotificationsState((prev) =>
        background && prev.phase === 'ready'
          ? prev
          : {
              phase: 'error',
              data: prev.data,
              error: normalizeError(error, NOTIFICATIONS_NETWORK_ERROR),
              isRetrying: false,
            },
      );
    } finally {
      if (ctrl.requestId === requestId) {
        ctrl.inFlight = false;
      }
    }
  }, []);

  const loadPayments = useCallback(async ({ background = false } = {}) => {
    const ctrl = paymentsControl.current;
    if (ctrl.inFlight) return;
    ctrl.inFlight = true;
    const requestId = ++ctrl.requestId;
    const controller = new AbortController();
    ctrl.controller = controller;

    if (!background) {
      setPaymentsState((prev) =>
        prev.phase === 'ready' ? prev : { ...prev, phase: 'loading', error: null },
      );
    }

    try {
      const response = await getPaymentsApi({ signal: controller.signal });
      if (!isMountedRef.current || ctrl.requestId !== requestId) return;
      if (!Array.isArray(response?.payments)) {
        throw new Error('Dữ liệu giao dịch thanh toán chưa hợp lệ.');
      }
      setPaymentsState({
        phase: 'ready',
        data: response.payments,
        error: null,
      });
    } catch (error) {
      if (controller.signal.aborted || error?.name === 'AbortError') return;
      if (!isMountedRef.current || ctrl.requestId !== requestId) return;
      setPaymentsState((prev) =>
        background && prev.phase === 'ready'
          ? prev
          : {
              phase: 'error',
              data: prev.data,
              error: normalizeError(error, PAYMENTS_NETWORK_ERROR),
            },
      );
    } finally {
      if (ctrl.requestId === requestId) {
        ctrl.inFlight = false;
      }
    }
  }, []);

  useEffect(() => {
    const bookingsCtrl = bookingsControl.current;
    const notificationsCtrl = notificationsControl.current;
    const paymentsCtrl = paymentsControl.current;
    const galleriesCtrl = galleriesControl.current;

    isMountedRef.current = true;
    Promise.allSettled([
      loadBookings({ isRetry: false }),
      loadNotifications({ isRetry: false }),
      loadPayments({ background: false }),
    ]);

    return () => {
      isMountedRef.current = false;
      bookingsCtrl.controller?.abort();
      bookingsCtrl.inFlight = false;
      notificationsCtrl.controller?.abort();
      notificationsCtrl.inFlight = false;
      paymentsCtrl.controller?.abort();
      paymentsCtrl.inFlight = false;
      galleriesCtrl.controller?.abort();
    };
  }, [loadBookings, loadNotifications, loadPayments]);

  const notificationsByBookingId = useMemo(() => {
    const grouped = new Map();
    for (const item of notificationsState.data) {
      if (!item?.bookingId) continue;
      const list = grouped.get(item.bookingId) || [];
      list.push(item);
      grouped.set(item.bookingId, list);
    }
    return grouped;
  }, [notificationsState.data]);

  const paymentsByBookingId = useMemo(() => {
    const grouped = new Map();
    for (const item of paymentsState.data) {
      if (!item?.bookingId) continue;
      const list = grouped.get(item.bookingId) || [];
      list.push(item);
      grouped.set(item.bookingId, list);
    }
    return grouped;
  }, [paymentsState.data]);

  const retryBookings = useCallback(() => {
    loadBookings({ isRetry: true });
    loadPayments({ background: false });
  }, [loadBookings, loadPayments]);

  const retryNotifications = useCallback(() => {
    loadNotifications({ isRetry: true });
  }, [loadNotifications]);

  const revalidateAll = useCallback(() => {
    Promise.allSettled([
      loadBookings({ isRetry: false, background: true }),
      loadNotifications({ isRetry: false, background: true }),
      loadPayments({ background: true }),
    ]);
  }, [loadBookings, loadNotifications, loadPayments]);

  return {
    bookingsState,
    notificationsState,
    paymentsState,
    notificationsByBookingId,
    paymentsByBookingId,
    galleriesByBookingId,
    retryBookings,
    retryNotifications,
    revalidateAll,
  };
}
