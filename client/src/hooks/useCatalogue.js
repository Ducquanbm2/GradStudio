import { useCallback, useEffect, useRef, useState } from 'react';
import { getCatalogueApi } from '../api/catalogue.js';
import { formatApiErrorMessage } from '../api/client.js';

const CATALOGUE_NETWORK_ERROR =
  'Không thể kết nối máy chủ để tải danh mục dịch vụ. Vui lòng thử lại.';

export function useCatalogue() {
  const [catalogue, setCatalogue] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRetrying, setIsRetrying] = useState(false);
  const [error, setError] = useState(null);

  const isMountedRef = useRef(true);
  const inFlightRef = useRef(false);
  const requestIdRef = useRef(0);
  const abortControllerRef = useRef(null);

  const loadCatalogue = useCallback(async ({ isRetry = false } = {}) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;

    const requestId = ++requestIdRef.current;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setIsRetrying(isRetry);
    setError(null);

    try {
      const response = await getCatalogueApi({ signal: controller.signal });
      if (!isMountedRef.current || requestIdRef.current !== requestId) return;
      setCatalogue(response);
      setError(null);
    } catch (err) {
      if (controller.signal.aborted || err?.name === 'AbortError') return;
      if (!isMountedRef.current || requestIdRef.current !== requestId) return;
      setCatalogue(null);
      setError(formatApiErrorMessage(err, CATALOGUE_NETWORK_ERROR));
    } finally {
      if (requestIdRef.current === requestId) {
        inFlightRef.current = false;
      }
      if (isMountedRef.current && requestIdRef.current === requestId) {
        setIsLoading(false);
        setIsRetrying(false);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    loadCatalogue({ isRetry: false });

    return () => {
      isMountedRef.current = false;
      abortControllerRef.current?.abort();
      inFlightRef.current = false;
    };
  }, [loadCatalogue]);

  const retry = useCallback(() => {
    loadCatalogue({ isRetry: true });
  }, [loadCatalogue]);

  return {
    catalogue,
    isLoading,
    isRetrying,
    error,
    retry,
  };
}
