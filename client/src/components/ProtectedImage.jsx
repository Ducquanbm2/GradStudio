import { useEffect, useRef, useState } from 'react';
import {
  apiBlobClient,
  formatApiErrorMessage,
  isProtectedPreviewUrl,
} from '../api/client.js';

function requiresAuthenticatedBlobFetch(url) {
  return typeof url === 'string' && (isProtectedPreviewUrl(url) || url.startsWith('/api/'));
}

export default function ProtectedImage({
  src,
  alt,
  className = 'studio-photo',
  fallbackMessage = 'Không thể tải ảnh preview.',
  width,
  height,
  loading = 'lazy',
}) {
  const needsAuthFetch = requiresAuthenticatedBlobFetch(src);
  const fallbackMessageRef = useRef(fallbackMessage);
  fallbackMessageRef.current = fallbackMessage;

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
        if (!blob || blob.size === 0 || (blob.type && !blob.type.startsWith('image/'))) {
          throw new Error(fallbackMessageRef.current);
        }
        const nextObjectUrl = URL.createObjectURL(blob);
        if (!active) {
          URL.revokeObjectURL(nextObjectUrl);
          return;
        }
        createdObjectUrl = nextObjectUrl;
        setState({ objectUrl: createdObjectUrl, isLoading: false, errorMessage: null });
      })
      .catch((error) => {
        if (!active || controller.signal.aborted || error?.name === 'AbortError') return;
        setState({
          objectUrl: null,
          isLoading: false,
          errorMessage: formatApiErrorMessage(error, fallbackMessageRef.current),
        });
      });

    return () => {
      active = false;
      controller.abort();
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
        createdObjectUrl = null;
      }
    };
  }, [needsAuthFetch, src]);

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
      loading={needsAuthFetch ? 'eager' : loading}
      onError={() =>
        setState((prev) => ({
          ...prev,
          errorMessage: fallbackMessageRef.current,
        }))
      }
    />
  );
}
