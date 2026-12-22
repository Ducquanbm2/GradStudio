import { useEffect, useState } from 'react';
import {
  apiBlobClient,
  formatApiErrorMessage,
  isProtectedPreviewUrl,
} from '../api/client.js';

export default function ProtectedImage({
  src,
  alt,
  className = 'studio-photo',
  fallbackMessage = 'Không thể tải ảnh preview.',
  width,
  height,
  loading = 'lazy',
}) {
  const needsAuthFetch = isProtectedPreviewUrl(src);
  const [state, setState] = useState(() => ({
    objectUrl: null,
    isLoading: needsAuthFetch,
    errorMessage: null,
  }));

  useEffect(() => {
    if (!needsAuthFetch) {
      setState({ objectUrl: null, isLoading: false, errorMessage: null });
      return undefined;
    }

    const controller = new AbortController();
    let active = true;
    let createdObjectUrl = null;

    setState({ objectUrl: null, isLoading: true, errorMessage: null });

    apiBlobClient(src, { signal: controller.signal })
      .then((blob) => {
        if (!active) return;
        createdObjectUrl = URL.createObjectURL(blob);
        setState({ objectUrl: createdObjectUrl, isLoading: false, errorMessage: null });
      })
      .catch((error) => {
        if (!active || controller.signal.aborted || error?.name === 'AbortError') return;
        setState({
          objectUrl: null,
          isLoading: false,
          errorMessage: formatApiErrorMessage(error, fallbackMessage),
        });
      });

    return () => {
      active = false;
      controller.abort();
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [fallbackMessage, needsAuthFetch, src]);

  if (state.isLoading) {
    return (
      <div className="home-photo-fallback" role="status" aria-live="polite">
        <p className="muted">Đang tải ảnh preview…</p>
      </div>
    );
  }

  if (state.errorMessage) {
    return (
      <div className="home-photo-fallback" role="status">
        <p className="muted">{state.errorMessage}</p>
      </div>
    );
  }

  const resolvedSrc = needsAuthFetch ? state.objectUrl : src;
  if (!resolvedSrc) {
    return (
      <div className="home-photo-fallback" role="status">
        <p className="muted">{fallbackMessage}</p>
      </div>
    );
  }

  return (
    <img
      className={className}
      src={resolvedSrc}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      onError={() =>
        setState((prev) => ({
          ...prev,
          errorMessage: fallbackMessage,
        }))
      }
    />
  );
}
