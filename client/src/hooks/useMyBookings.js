import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getBookingsApi } from '../api/bookings.js';
import { ApiError, formatApiErrorMessage } from '../api/client.js';
import { getNotificationsApi } from '../api/notifications.js';

const BOOKINGS_NETWORK_ERROR = 'Không thể kết nối máy chủ để tải danh sách lịch chụp. Vui lòng thử lại.';
const NOTIFICATIONS_NETWORK_ERROR = 'Không thể kết nối máy chủ để tải nhắc lịch. Vui lòng thử lại.';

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

  const isMountedRef = useRef(true);
  const bookingsControl = useRef({ inFlight: false, requestId: 0, controller: null });
  const notificationsControl = useRef({ inFlight: false, requestId: 0, controller: null });

  const loadBookings = useCallback(async ({ isRetry = false, background = false } = {}) => {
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
      setBookingsState({
        phase: 'ready',
        data: response.bookings,
        error: null,
        isRetrying: false,
      });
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
  }, []);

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

  useEffect(() => {
    isMountedRef.current = true;
    Promise.allSettled([
      loadBookings({ isRetry: false }),
      loadNotifications({ isRetry: false }),
    ]);

    return () => {
      isMountedRef.current = false;
      bookingsControl.current.controller?.abort();
      bookingsControl.current.inFlight = false;
      notificationsControl.current.controller?.abort();
      notificationsControl.current.inFlight = false;
    };
  }, [loadBookings, loadNotifications]);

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

  const retryBookings = useCallback(() => {
    loadBookings({ isRetry: true });
  }, [loadBookings]);

  const retryNotifications = useCallback(() => {
    loadNotifications({ isRetry: true });
  }, [loadNotifications]);

  const revalidateAll = useCallback(() => {
    Promise.allSettled([
      loadBookings({ isRetry: false, background: true }),
      loadNotifications({ isRetry: false, background: true }),
    ]);
  }, [loadBookings, loadNotifications]);

  return {
    bookingsState,
    notificationsState,
    notificationsByBookingId,
    retryBookings,
    retryNotifications,
    revalidateAll,
  };
}
