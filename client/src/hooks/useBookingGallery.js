import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getBookingByIdApi,
  getBookingGalleryApi,
  receiveBookingPhotosApi,
  saveBookingSelectionApi,
} from '../api/bookings.js';
import { ApiError, formatApiErrorMessage } from '../api/client.js';
import { getPaymentsApi } from '../api/payments.js';
import { clearDepositClashReason, isValidBookingId } from '../utils/bookingRules.js';

const DETAIL_NETWORK_ERROR =
  'Không thể kết nối máy chủ để tải thông tin booking. Vui lòng thử lại.';
const GALLERY_NETWORK_ERROR =
  'Không thể kết nối máy chủ để tải thư viện ảnh. Vui lòng thử lại.';
const MUTATION_NETWORK_ERROR =
  'Mất kết nối khi lưu thao tác. Hệ thống đang đối soát lại dữ liệu từ máy chủ.';

function normalizeError(err, fallbackMessage, { includeFieldsInMessage = true } = {}) {
  if (err instanceof ApiError) {
    return {
      status: err.status,
      code: err.code,
      message: includeFieldsInMessage ? formatApiErrorMessage(err, fallbackMessage) : err.message,
      fields: err.fields || {},
      isAmbiguous: false,
    };
  }
  return {
    status: null,
    code: 'NETWORK_ERROR',
    message: err instanceof TypeError ? fallbackMessage : err?.message || fallbackMessage,
    fields: {},
    isAmbiguous: true,
  };
}

export function useBookingGallery(bookingId) {
  const validId = isValidBookingId(bookingId);

  const [bookingState, setBookingState] = useState(() => ({
    phase: validId ? 'loading' : 'invalid-id',
    data: null,
    error: null,
    isRetrying: false,
  }));
  const [galleryState, setGalleryState] = useState(() => ({
    phase: validId ? 'loading' : 'invalid-id',
    data: null,
    error: null,
    isRetrying: false,
  }));
  const [paymentsState, setPaymentsState] = useState(() => ({
    phase: validId ? 'loading' : 'invalid-id',
    data: [],
    error: null,
  }));
  const [mutationState, setMutationState] = useState({
    activeType: null, // 'selection' | 'receive' | null
    selectionNotice: null,
    receiveNotice: null,
    receiveError: null,
  });

  const isMountedRef = useRef(true);
  const bookingCtrlRef = useRef({ inFlight: false, requestId: 0, controller: null });
  const galleryCtrlRef = useRef({ inFlight: false, requestId: 0, controller: null });
  const paymentsCtrlRef = useRef({ inFlight: false, requestId: 0, controller: null });
  const mutationInFlightRef = useRef(false);

  const loadBooking = useCallback(
    async ({ isRetry = false, background = false } = {}) => {
      if (!isValidBookingId(bookingId)) {
        setBookingState({ phase: 'invalid-id', data: null, error: null, isRetrying: false });
        return;
      }

      const ctrl = bookingCtrlRef.current;
      if (ctrl.inFlight) return;
      ctrl.inFlight = true;
      const requestId = ++ctrl.requestId;
      const controller = new AbortController();
      ctrl.controller = controller;

      setBookingState((prev) =>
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
        const response = await getBookingByIdApi(bookingId, { signal: controller.signal });
        if (!isMountedRef.current || ctrl.requestId !== requestId) return;
        if (!response?.booking || typeof response.booking !== 'object') {
          throw new Error('Dữ liệu chi tiết booking chưa hợp lệ.');
        }
        if (!response.booking.depositReserved) {
          clearDepositClashReason(response.booking.id);
        }
        setBookingState({
          phase: 'ready',
          data: response.booking,
          error: null,
          isRetrying: false,
        });
      } catch (error) {
        if (controller.signal.aborted || error?.name === 'AbortError') return;
        if (!isMountedRef.current || ctrl.requestId !== requestId) return;
        setBookingState((prev) =>
          background && prev.phase === 'ready'
            ? prev
            : {
                phase: 'error',
                data: prev.data,
                error: normalizeError(error, DETAIL_NETWORK_ERROR),
                isRetrying: false,
              },
        );
      } finally {
        if (ctrl.requestId === requestId) {
          ctrl.inFlight = false;
        }
      }
    },
    [bookingId],
  );

  const loadGallery = useCallback(
    async ({ isRetry = false, background = false } = {}) => {
      if (!isValidBookingId(bookingId)) {
        setGalleryState({ phase: 'invalid-id', data: null, error: null, isRetrying: false });
        return;
      }

      const ctrl = galleryCtrlRef.current;
      if (ctrl.inFlight) return;
      ctrl.inFlight = true;
      const requestId = ++ctrl.requestId;
      const controller = new AbortController();
      ctrl.controller = controller;

      setGalleryState((prev) =>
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
        const response = await getBookingGalleryApi(bookingId, { signal: controller.signal });
        if (!isMountedRef.current || ctrl.requestId !== requestId) return;
        if (
          !response ||
          !Array.isArray(response.previews) ||
          !Array.isArray(response.selectedPhotoIds)
        ) {
          throw new Error('Dữ liệu thư viện ảnh chưa hợp lệ.');
        }
        setGalleryState({
          phase: 'ready',
          data: response,
          error: null,
          isRetrying: false,
        });
      } catch (error) {
        if (controller.signal.aborted || error?.name === 'AbortError') return;
        if (!isMountedRef.current || ctrl.requestId !== requestId) return;
        setGalleryState((prev) =>
          background && prev.phase === 'ready'
            ? prev
            : {
                phase: 'error',
                data: prev.data,
                error: normalizeError(error, GALLERY_NETWORK_ERROR),
                isRetrying: false,
              },
        );
      } finally {
        if (ctrl.requestId === requestId) {
          ctrl.inFlight = false;
        }
      }
    },
    [bookingId],
  );

  const loadPayments = useCallback(
    async ({ background = false } = {}) => {
      if (!isValidBookingId(bookingId)) {
        setPaymentsState({ phase: 'invalid-id', data: [], error: null });
        return;
      }

      const ctrl = paymentsCtrlRef.current;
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
        const response = await getPaymentsApi({ bookingId, signal: controller.signal });
        if (!isMountedRef.current || ctrl.requestId !== requestId) return;
        setPaymentsState({
          phase: 'ready',
          data: Array.isArray(response?.payments) ? response.payments : [],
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
                error: normalizeError(error, DETAIL_NETWORK_ERROR),
              },
        );
      } finally {
        if (ctrl.requestId === requestId) {
          ctrl.inFlight = false;
        }
      }
    },
    [bookingId],
  );

  useEffect(() => {
    isMountedRef.current = true;
    bookingCtrlRef.current.controller?.abort();
    bookingCtrlRef.current.inFlight = false;
    galleryCtrlRef.current.controller?.abort();
    galleryCtrlRef.current.inFlight = false;
    paymentsCtrlRef.current.controller?.abort();
    paymentsCtrlRef.current.inFlight = false;
    mutationInFlightRef.current = false;

    setBookingState({
      phase: validId ? 'loading' : 'invalid-id',
      data: null,
      error: null,
      isRetrying: false,
    });
    setGalleryState({
      phase: validId ? 'loading' : 'invalid-id',
      data: null,
      error: null,
      isRetrying: false,
    });
    setPaymentsState({
      phase: validId ? 'loading' : 'invalid-id',
      data: [],
      error: null,
    });
    setMutationState({
      activeType: null,
      selectionNotice: null,
      receiveNotice: null,
      receiveError: null,
    });

    if (validId) {
      Promise.allSettled([
        loadBooking({ isRetry: false }),
        loadGallery({ isRetry: false }),
        loadPayments({ background: false }),
      ]);
    }

    return () => {
      isMountedRef.current = false;
      bookingCtrlRef.current.controller?.abort();
      bookingCtrlRef.current.inFlight = false;
      galleryCtrlRef.current.controller?.abort();
      galleryCtrlRef.current.inFlight = false;
      paymentsCtrlRef.current.controller?.abort();
      paymentsCtrlRef.current.inFlight = false;
    };
  }, [bookingId, loadBooking, loadGallery, loadPayments, validId]);

  const retryBooking = useCallback(() => {
    loadBooking({ isRetry: true });
    loadPayments({ background: false });
  }, [loadBooking, loadPayments]);

  const retryGallery = useCallback(() => {
    loadGallery({ isRetry: true });
  }, [loadGallery]);

  const revalidateAll = useCallback(() => {
    if (!isValidBookingId(bookingId)) return;
    Promise.allSettled([
      loadBooking({ isRetry: false, background: true }),
      loadGallery({ isRetry: false, background: true }),
      loadPayments({ background: true }),
    ]);
  }, [bookingId, loadBooking, loadGallery, loadPayments]);

  const saveSelection = useCallback(
    async (selectedPhotoIds) => {
      if (mutationInFlightRef.current || !validId) return null;
      mutationInFlightRef.current = true;
      setMutationState((prev) => ({
        ...prev,
        activeType: 'selection',
        selectionNotice: null,
      }));

      try {
        const response = await saveBookingSelectionApi(bookingId, selectedPhotoIds);
        if (!isMountedRef.current) return null;
        if (!Array.isArray(response?.selectedPhotoIds)) {
          throw new Error('Phản hồi lưu lựa chọn ảnh chưa hợp lệ.');
        }

        setGalleryState((prev) => ({
          ...prev,
          data: prev.data
            ? {
                ...prev.data,
                editedPhotosLimit:
                  response.editedPhotosLimit ?? prev.data.editedPhotosLimit,
                selectedPhotoIds: response.selectedPhotoIds,
              }
            : prev.data,
        }));
        setMutationState((prev) => ({
          ...prev,
          activeType: null,
          selectionNotice: `Đã lưu ${response.selectedCount ?? response.selectedPhotoIds.length} ảnh chọn chỉnh sửa.`,
        }));
        return response;
      } catch (error) {
        if (!isMountedRef.current) return null;
        const normalized = normalizeError(error, MUTATION_NETWORK_ERROR, {
          includeFieldsInMessage: false,
        });
        setMutationState((prev) => ({
          ...prev,
          activeType: null,
        }));
        if (normalized.status === 409 || normalized.isAmbiguous) {
          revalidateAll();
        }
        throw normalized;
      } finally {
        mutationInFlightRef.current = false;
      }
    },
    [bookingId, revalidateAll, validId],
  );

  const receivePhotos = useCallback(async () => {
    if (mutationInFlightRef.current || !validId) return null;
    mutationInFlightRef.current = true;
    setMutationState((prev) => ({
      ...prev,
      activeType: 'receive',
      receiveNotice: null,
      receiveError: null,
    }));

    try {
      const response = await receiveBookingPhotosApi(bookingId);
      if (!isMountedRef.current) return null;
      if (!response?.booking || typeof response.booking !== 'object') {
        throw new Error('Phản hồi xác nhận nhận ảnh chưa hợp lệ.');
      }

      const compact = response.booking;

      setBookingState((prev) => ({
        ...prev,
        data: prev.data ? { ...prev.data, ...compact } : prev.data,
      }));
      setGalleryState((prev) => ({
        ...prev,
        data: prev.data
          ? {
              ...prev.data,
              status: compact.status,
              paymentStatus: compact.paymentStatus,
              finalLink: compact.finalLink,
              canReceive: false,
            }
          : prev.data,
      }));
      setMutationState((prev) => ({
        ...prev,
        activeType: null,
        receiveNotice: 'Bạn đã xác nhận nhận bộ ảnh hoàn chỉnh. Booking đã chuyển sang Hoàn thành.',
        receiveError: null,
      }));
      return response;
    } catch (error) {
      if (!isMountedRef.current) return null;
      const normalized = normalizeError(error, MUTATION_NETWORK_ERROR);
      setMutationState((prev) => ({
        ...prev,
        activeType: null,
        receiveError: normalized.message,
      }));
      if (normalized.status === 409 || normalized.isAmbiguous) {
        revalidateAll();
      }
      return null;
    } finally {
      mutationInFlightRef.current = false;
    }
  }, [bookingId, revalidateAll, validId]);

  return {
    validId,
    bookingState,
    galleryState,
    paymentsState,
    mutationState,
    retryBooking,
    retryGallery,
    revalidateAll,
    saveSelection,
    receivePhotos,
  };
}
