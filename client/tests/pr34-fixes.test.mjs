import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  JOB_STATUSES,
  TASK_TYPE_LABELS,
  getTaskTypeLabel,
  nextJobStatus,
} from '../src/staff/validation.js';
import {
  ApiError,
  apiBlobClient,
  apiClient,
  configureApiClient,
  extractBearerToken,
  isValidImageBlob,
  shouldHandleUnauthorized,
} from '../src/api/client.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLIENT_ROOT = path.resolve(__dirname, '..');

function readClientFile(relPath) {
  return fs.readFileSync(path.join(CLIENT_ROOT, relPath), 'utf8');
}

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

test('R1: JOB_STATUSES, nextJobStatus, and getTaskTypeLabel work as expected', () => {
  assert.deepEqual(JOB_STATUSES, ['Chưa thực hiện', 'Đang thực hiện', 'Hoàn thành']);
  assert.equal(nextJobStatus('Chưa thực hiện'), 'Đang thực hiện');
  assert.equal(nextJobStatus('Đang thực hiện'), 'Hoàn thành');
  assert.equal(nextJobStatus('Hoàn thành'), null);
  assert.equal(nextJobStatus('invalid'), null);

  assert.deepEqual(TASK_TYPE_LABELS, {
    makeup: 'Trang điểm',
    shoot: 'Chụp ảnh',
    edit: 'Chỉnh ảnh',
  });
  assert.equal(getTaskTypeLabel('makeup'), 'Trang điểm');
  assert.equal(getTaskTypeLabel('shoot'), 'Chụp ảnh');
  assert.equal(getTaskTypeLabel('edit'), 'Chỉnh ảnh');
  assert.equal(getTaskTypeLabel('retouch'), 'retouch');
  assert.equal(getTaskTypeLabel('toString'), 'toString');
  assert.equal(getTaskTypeLabel('constructor'), 'constructor');
  assert.equal(getTaskTypeLabel(''), 'Không rõ');
  assert.equal(getTaskTypeLabel(null), 'Không rõ');
  assert.equal(getTaskTypeLabel(undefined), 'Không rõ');
});

test('M6: extractBearerToken and shouldHandleUnauthorized prevent stale-token 401 races', () => {
  assert.equal(extractBearerToken(new Headers({ Authorization: 'Bearer abc-123' })), 'abc-123');
  assert.equal(
    extractBearerToken(new Headers({ Authorization: 'bearer   spaced-token  ' })),
    'spaced-token',
  );
  assert.equal(extractBearerToken(new Headers({ Authorization: 'Bearer    ' })), null);
  assert.equal(extractBearerToken(new Headers({ Authorization: 'Basic abc' })), null);
  assert.equal(extractBearerToken(new Headers()), null);
  assert.equal(extractBearerToken(null), null);

  assert.equal(shouldHandleUnauthorized('tok-1', 'tok-1'), true);
  assert.equal(shouldHandleUnauthorized('  tok-1  ', 'tok-1'), true);
  assert.equal(shouldHandleUnauthorized('tok-new', 'tok-old'), false);
  assert.equal(shouldHandleUnauthorized(null, 'tok-old'), false);
  assert.equal(shouldHandleUnauthorized('   ', 'tok-old'), false);
  assert.equal(shouldHandleUnauthorized('tok-active', null), false);
  assert.equal(shouldHandleUnauthorized('tok-active', undefined), false);
  assert.equal(shouldHandleUnauthorized('tok-active', ''), false);
});

test('M6: apiClient and apiBlobClient pass { requestToken } as second argument to onUnauthorized on 401', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];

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
      getToken: () => 'session-token-xyz',
      onUnauthorized: (err, meta) => calls.push({ err, meta }),
    });

    await assert.rejects(
      apiClient('/api/bookings'),
      (err) => err instanceof ApiError && err.status === 401,
    );
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0].meta, { requestToken: 'session-token-xyz' });

    await assert.rejects(
      apiBlobClient('/api/bookings/GS-1023/previews/PREV-1/file'),
      (err) => err instanceof ApiError && err.status === 401,
    );
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[1].meta, { requestToken: 'session-token-xyz' });

    await assert.rejects(
      apiClient('/api/bookings', { headers: { Authorization: 'Bearer explicit-token' } }),
      (err) => err instanceof ApiError && err.status === 401,
    );
    assert.equal(calls.length, 3);
    assert.deepEqual(calls[2].meta, { requestToken: 'explicit-token' });

    await assert.rejects(
      apiClient('/api/bookings', { skipAuth: true }),
      (err) => err instanceof ApiError && err.status === 401,
    );
    assert.equal(calls.length, 3);

    await assert.rejects(
      apiBlobClient('/api/bookings/GS-1023/previews/PREV-1/file', { skipAuth: true }),
      (err) => err instanceof ApiError && err.status === 401,
    );
    assert.equal(calls.length, 3);

    await assert.rejects(
      apiClient('/api/bookings', { headers: { Authorization: 'Basic abc' } }),
      (err) => err instanceof ApiError && err.status === 401,
    );
    assert.equal(calls.length, 4);
    assert.deepEqual(calls[3].meta, { requestToken: null });
    assert.equal(shouldHandleUnauthorized('tok-active', calls[3].meta.requestToken), false);
  } finally {
    globalThis.fetch = originalFetch;
    configureApiClient({});
  }
});

test('M7: isValidImageBlob accepts non-empty image blobs and rejects empty/non-image blobs', () => {
  assert.equal(isValidImageBlob(new Blob(['png-bytes'], { type: 'image/png' })), true);
  assert.equal(
    isValidImageBlob(new Blob(['png-bytes'], { type: 'image/png; charset=binary' })),
    true,
  );
  assert.equal(isValidImageBlob(new Blob(['jpg-bytes'], { type: 'image/jpeg' })), true);
  assert.equal(isValidImageBlob(new Blob(['webp-bytes'], { type: 'IMAGE/WEBP' })), true);

  assert.equal(isValidImageBlob(null), false);
  assert.equal(isValidImageBlob(undefined), false);
  assert.equal(isValidImageBlob(new Blob([], { type: 'image/png' })), false);
  assert.equal(isValidImageBlob(new Blob(['bytes'], { type: '' })), false);
  assert.equal(isValidImageBlob(new Blob(['<svg></svg>'], { type: 'image/svg+xml' })), false);
  assert.equal(isValidImageBlob(new Blob(['<h1>err</h1>'], { type: 'text/html' })), false);
});

test('Structural regression checks for R1, R2, R3, M4, M5, M7, and M8', () => {
  const jobStatusForm = readClientFile('src/staff/JobStatusForm.jsx');
  assert.match(jobStatusForm, /JOB_STATUSES\.map\(/);
  assert.doesNotMatch(jobStatusForm, /if\s*\(\s*!next\s*\)\s*return/);

  const staffJobCard = readClientFile('src/staff/StaffJobCard.jsx');
  assert.match(staffJobCard, /getTaskTypeLabel\(job\.taskType\)/);

  const superadminPanel = readClientFile('src/screens/SuperadminPanel.jsx');
  assert.doesNotMatch(superadminPanel, /tự động tính lại thời điểm/);
  assert.match(superadminPanel, /giữ nguyên thời điểm hiện tại/);

  const mainJsx = readClientFile('src/main.jsx');
  assert.doesNotMatch(mainJsx, /TestPayment/);
  assert.doesNotMatch(mainJsx, /test-payment/);
  assert.equal(fs.existsSync(path.join(CLIENT_ROOT, 'src/screens/TestPayment.jsx')), false);
  assert.equal(fs.existsSync(path.join(CLIENT_ROOT, 'src/hooks/useTestPayment.js')), false);

  const adminBookings = readClientFile('src/screens/AdminBookings.jsx');
  assert.match(adminBookings, /isSafeHttpUrl\(booking\.finalLink\)/);
  assert.match(adminBookings, /rel="noopener noreferrer"/);
  assert.match(adminBookings, /Chỉnh ảnh/);

  const protectedImage = readClientFile('src/components/ProtectedImage.jsx');
  assert.match(protectedImage, /isProtectedPreviewUrl\(url\)/);
  assert.doesNotMatch(protectedImage, /url\.startsWith\('\/api\/'\)/);
  assert.match(protectedImage, /isValidImageBlob\(blob\)/);

  const bookingGallery = readClientFile('src/screens/BookingGallery.jsx');
  assert.match(bookingGallery, /hasUnsavedSelection=\{isDirty\}/);
});
