import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ApiError,
  DEFAULT_SESSION_EXPIRED_MESSAGE,
  apiBlobClient,
  apiClient,
  applyApiErrorToForm,
  configureApiClient,
  formatApiErrorMessage,
  formatSessionExpiredMessage,
  isProtectedPreviewUrl,
} from '../src/api/client.js';
import { loginApi, logoutApi } from '../src/api/auth.js';

function createMockResponse({ status = 200, body = '', contentType = 'application/json' } = {}) {
  const payload = typeof body === 'string' ? body : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ 'Content-Type': contentType }),
    async text() {
      return payload;
    },
    async blob() {
      return new Blob([payload], { type: contentType });
    },
  };
}

test('apiClient attaches Authorization Bearer token on protected endpoints and skips it on login', async () => {
  const originalFetch = globalThis.fetch;
  const captured = [];

  globalThis.fetch = async (path, init) => {
    captured.push({ path, headers: new Headers(init.headers), method: init.method || 'GET' });
    return createMockResponse({ status: 200, body: { ok: true } });
  };

  try {
    configureApiClient({ getToken: () => 'jwt-real-token-123' });

    await apiClient('/api/bookings');
    assert.equal(captured[0].headers.get('Authorization'), 'Bearer jwt-real-token-123');

    await loginApi({ email: 'linh@gradstudio.test', password: 'linh-demo' });
    assert.equal(captured[1].headers.get('Authorization'), null);

    await logoutApi();
    assert.equal(captured[2].headers.get('Authorization'), 'Bearer jwt-real-token-123');
  } finally {
    globalThis.fetch = originalFetch;
    configureApiClient({});
  }
});

test('apiClient and apiBlobClient invoke onUnauthorized on 401 except login and logout', async () => {
  const originalFetch = globalThis.fetch;
  const unauthorizedCalls = [];

  globalThis.fetch = async () =>
    createMockResponse({
      status: 401,
      body: {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.',
          fields: {},
        },
      },
    });

  try {
    configureApiClient({
      getToken: () => 'stale-jwt-from-old-secret',
      onUnauthorized: (err) => unauthorizedCalls.push(err),
    });

    await assert.rejects(apiClient('/api/bookings'), (err) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 401);
      assert.equal(err.code, 'UNAUTHORIZED');
      assert.equal(err.message, 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.');
      return true;
    });
    assert.equal(unauthorizedCalls.length, 1);

    await assert.rejects(
      apiBlobClient('/api/bookings/GS-1023/previews/PREV-1023-01/file'),
      (err) => err instanceof ApiError && err.status === 401,
    );
    assert.equal(unauthorizedCalls.length, 2);

    // Login 401 (wrong password) must NOT trigger session-expired handler
    await assert.rejects(
      loginApi({ email: 'linh@gradstudio.test', password: 'wrong-password' }),
      (err) => err instanceof ApiError && err.status === 401,
    );
    assert.equal(unauthorizedCalls.length, 2);

    // Logout 401 (e.g. server restarted with new JWT_SECRET) must NOT trigger session-expired handler
    await assert.rejects(
      logoutApi(),
      (err) => err instanceof ApiError && err.status === 401,
    );
    assert.equal(unauthorizedCalls.length, 2);
  } finally {
    globalThis.fetch = originalFetch;
    configureApiClient({});
  }
});

test('apiBlobClient sends Authorization Bearer header and returns Blob on 200', async () => {
  const originalFetch = globalThis.fetch;
  let capturedAuth = null;

  globalThis.fetch = async (_path, init) => {
    capturedAuth = new Headers(init.headers).get('Authorization');
    return createMockResponse({ status: 200, body: 'fake-jpeg-bytes', contentType: 'image/jpeg' });
  };

  try {
    configureApiClient({ getToken: () => 'jwt-preview-token' });
    const blob = await apiBlobClient('/api/bookings/GS-1023/previews/PREV-1023-01/file');
    assert.equal(capturedAuth, 'Bearer jwt-preview-token');
    assert.equal(blob.type, 'image/jpeg');
    assert.ok(blob.size > 0);
  } finally {
    globalThis.fetch = originalFetch;
    configureApiClient({});
  }
});

test('standard error helpers preserve exact server 400 field errors, 403, and 409 conflict reasons', () => {
  const validationErr = new ApiError({
    status: 400,
    code: 'VALIDATION_ERROR',
    message: 'Thông tin cập nhật booking chưa hợp lệ.',
    fields: {
      shootEnd: 'Giờ kết thúc chụp phải sau giờ bắt đầu.',
      action: 'Giá trị action phải là reschedule hoặc cancel.',
    },
  });

  const fieldCalls = [];
  const focusCalls = [];
  applyApiErrorToForm(validationErr, {
    setError: (field, payload) => fieldCalls.push({ field, payload }),
    setFocus: (field) => focusCalls.push(field),
    supportedFields: new Set(['shootEnd']),
  });

  assert.deepEqual(fieldCalls, [
    {
      field: 'shootEnd',
      payload: { type: 'server', message: 'Giờ kết thúc chụp phải sau giờ bắt đầu.' },
    },
    {
      field: 'root.server',
      payload: {
        type: 'server',
        message: 'Thông tin cập nhật booking chưa hợp lệ. Giá trị action phải là reschedule hoặc cancel.',
      },
    },
  ]);
  assert.deepEqual(focusCalls, ['shootEnd']);

  const conflictErr = new ApiError({
    status: 409,
    code: 'CONFLICT',
    message:
      'Khách hàng đang có phiên thanh toán chờ hoàn tất đến 14:15. Không thể hủy booking cho đến sau 14:15.',
    fields: {},
  });
  assert.equal(
    formatApiErrorMessage(conflictErr),
    'Khách hàng đang có phiên thanh toán chờ hoàn tất đến 14:15. Không thể hủy booking cho đến sau 14:15.',
  );

  const forbiddenErr = new ApiError({
    status: 403,
    code: 'FORBIDDEN',
    message: 'Bạn không có quyền xem booking của khách hàng khác.',
    fields: {},
  });
  assert.equal(
    formatApiErrorMessage(forbiddenErr),
    'Bạn không có quyền xem booking của khách hàng khác.',
  );
});

test('formatSessionExpiredMessage appends clear Vietnamese re-login guidance', () => {
  const err = new ApiError({
    status: 401,
    code: 'UNAUTHORIZED',
    message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.',
    fields: {},
  });
  assert.equal(
    formatSessionExpiredMessage(err),
    'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.',
  );
  assert.equal(formatSessionExpiredMessage(null), DEFAULT_SESSION_EXPIRED_MESSAGE);
});

test('isProtectedPreviewUrl matches protected preview file endpoints only', () => {
  assert.equal(
    isProtectedPreviewUrl('/api/bookings/GS-1023/previews/PREV-1023-01/file'),
    true,
  );
  assert.equal(isProtectedPreviewUrl('/api/assets/studio.webp'), false);
  assert.equal(isProtectedPreviewUrl('/api/mock-assets/sample.jpg'), false);
  assert.equal(isProtectedPreviewUrl('https://example.com/a.jpg'), false);
});
