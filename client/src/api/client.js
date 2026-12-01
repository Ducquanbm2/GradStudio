export class ApiError extends Error {
  constructor({ status, code, message, fields = {} }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

let tokenGetter = () => null;
let unauthorizedHandler = null;

export function configureApiClient({ getToken, onUnauthorized } = {}) {
  tokenGetter = getToken || (() => null);
  unauthorizedHandler = onUnauthorized || null;
}

function parseResponseBody(rawBody) {
  if (!rawBody) return null;

  try {
    return JSON.parse(rawBody);
  } catch {
    return null;
  }
}

export async function apiClient(path, { body, headers, skipUnauthorizedHandler = false, ...options } = {}) {
  if (!path.startsWith('/api/')) {
    throw new Error('API requests must use a relative /api/... path.');
  }

  const requestHeaders = new Headers(headers);
  const token = tokenGetter();

  if (token && !requestHeaders.has('Authorization')) {
    requestHeaders.set('Authorization', `Bearer ${token}`);
  }

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isFormData && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json; charset=utf-8');
  }

  const response = await fetch(path, {
    ...options,
    headers: requestHeaders,
    body: body === undefined || isFormData || typeof body === 'string' ? body : JSON.stringify(body),
  });
  const data = parseResponseBody(await response.text());

  if (!response.ok) {
    const apiError = new ApiError({
      status: response.status,
      code: data?.error?.code || 'INTERNAL_ERROR',
      message: data?.error?.message || 'Đã xảy ra lỗi. Vui lòng thử lại.',
      fields: data?.error?.fields || {},
    });

    if (response.status === 401 && path !== '/api/auth/login' && !skipUnauthorizedHandler) {
      unauthorizedHandler?.(apiError);
    }

    throw apiError;
  }

  return data;
}
