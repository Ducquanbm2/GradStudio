import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, afterEach, before, beforeEach, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import app from '../src/app.js';
import env from '../src/config/env.js';
import { pool } from '../src/db/pool.js';
import { seedDatabase } from '../src/db/seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_ROOT = path.resolve(__dirname, '..');
const SERVER_SRC_DIR = path.resolve(SERVER_ROOT, 'src');

const FIVE_MIB = 5 * 1024 * 1024; // 5,242,880 bytes
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_MAGIC = Buffer.from([0xff, 0xd8, 0xff]);

const DEMO_CREDENTIALS = Object.freeze({
  tuan: { email: 'tuan@gradstudio.test', password: 'tuan-demo' },
  mai: { email: 'mai@gradstudio.test', password: 'mai-demo' },
  staff3: { email: 'staff3@gradstudio.test', password: 'staff3-demo' },
  thao: { email: 'thao@gradstudio.test', password: 'thao-demo' },
  linh: { email: 'linh@gradstudio.test', password: 'linh-demo' },
  customer2: { email: 'customer2@gradstudio.test', password: 'customer2-demo' },
  superadmin: { email: 'superadmin@gradstudio.test', password: 'superadmin-demo' },
});

const REQUIRED_JOB_KEYS = Object.freeze([
  'id',
  'bookingId',
  'staffId',
  'staffName',
  'customerName',
  'taskType',
  'title',
  'date',
  'start',
  'end',
  'location',
  'status',
]);

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function assertNoStackLeak(body) {
  const serialized = JSON.stringify(body ?? {});
  assert.equal(Object.prototype.hasOwnProperty.call(body ?? {}, 'stack'), false);
  if (isPlainObject(body?.error)) {
    assert.equal(Object.prototype.hasOwnProperty.call(body.error, 'stack'), false);
  }
  assert.equal(/\n\s+at\s+/.test(serialized), false, 'Response must not expose stack traces');
  assert.equal(
    serialized.includes('node_modules'),
    false,
    'Response must not expose internal paths',
  );
}

function assertErrorShape(
  body,
  { expectedCode, requireFields = false, expectedFieldKeys = [], expectEmptyFields = false } = {},
) {
  assert.ok(isPlainObject(body), 'Error response body must be a JSON object');
  assert.ok(isPlainObject(body.error), 'Error response must contain an "error" object');

  const { code, message, fields } = body.error;
  assert.equal(typeof code, 'string', 'error.code must be a string');
  assert.match(code, /^[A-Z0-9_]+$/, 'error.code must be UPPER_SNAKE_CASE');

  if (expectedCode) {
    if (Array.isArray(expectedCode)) {
      assert.ok(
        expectedCode.includes(code),
        `Expected error.code to be one of ${expectedCode.join(', ')}, got ${code}`,
      );
    } else {
      assert.equal(code, expectedCode);
    }
  }

  assert.equal(typeof message, 'string', 'error.message must be a string');
  assert.ok(message.trim().length > 0, 'error.message must not be empty');
  assert.ok(isPlainObject(fields), 'error.fields must be a plain object');

  if (requireFields) {
    assert.ok(
      Object.keys(fields).length > 0,
      'error.fields must include field-level error messages',
    );
    for (const [key, val] of Object.entries(fields)) {
      assert.equal(typeof val, 'string', `error.fields.${key} must be a string`);
      assert.ok(val.trim().length > 0, `error.fields.${key} must not be empty`);
    }
  }

  for (const key of expectedFieldKeys) {
    assert.equal(
      typeof fields[key],
      'string',
      `Expected validation message for error.fields.${key}`,
    );
    assert.ok(fields[key].trim().length > 0, `error.fields.${key} must not be empty`);
  }

  if (expectEmptyFields) {
    assert.deepEqual(fields, {});
  }

  assertNoStackLeak(body);
}

function assertJobShape(job) {
  assert.ok(isPlainObject(job), 'Job must be a plain object');
  for (const key of REQUIRED_JOB_KEYS) {
    assert.equal(typeof job[key], 'string', `job.${key} must be a non-null string`);
    assert.ok(job[key].length > 0, `job.${key} must not be empty`);
  }
}

function assertPreviewShape(
  preview,
  { expectedBookingId, expectedMimeType, expectedUploadedBy, expectedSize } = {},
) {
  assert.ok(isPlainObject(preview), 'Preview must be a plain object');
  assert.equal(typeof preview.id, 'string');
  assert.match(preview.id, /^[A-Za-z0-9-]{1,40}$/);
  assert.equal(typeof preview.bookingId, 'string');
  if (expectedBookingId) {
    assert.equal(preview.bookingId, expectedBookingId);
  }
  assert.equal(typeof preview.fileName, 'string');
  assert.ok(preview.fileName.length >= 1 && preview.fileName.length <= 100);
  assert.equal(
    /[\\/]/.test(preview.fileName),
    false,
    'preview.fileName must not contain path separators',
  );
  assert.equal(typeof preview.mimeType, 'string');
  if (expectedMimeType) {
    assert.equal(preview.mimeType, expectedMimeType);
  }
  assert.equal(typeof preview.size, 'number');
  assert.ok(Number.isInteger(preview.size) && preview.size >= 1 && preview.size <= FIVE_MIB);
  if (expectedSize !== undefined) {
    assert.equal(preview.size, expectedSize);
  }
  assert.equal(typeof preview.imageUrl, 'string');
  assert.equal(preview.imageUrl, `/api/bookings/${preview.bookingId}/previews/${preview.id}/file`);
  assert.equal(typeof preview.uploadedBy, 'string');
  if (expectedUploadedBy) {
    assert.equal(preview.uploadedBy, expectedUploadedBy);
  }
  assert.equal(typeof preview.uploadedAt, 'string');
  assert.ok(
    !Number.isNaN(Date.parse(preview.uploadedAt)),
    'preview.uploadedAt must be a valid ISO timestamp',
  );
}

function makePngBuffer(totalBytes = 102400) {
  const ihdr = Buffer.from([
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde,
  ]);
  const iend = Buffer.from([
    0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
  ]);
  const minBytes = PNG_MAGIC.length + ihdr.length + iend.length;
  assert.ok(totalBytes >= minBytes, `PNG buffer must be at least ${minBytes} bytes`);

  const buf = Buffer.alloc(totalBytes, 0);
  PNG_MAGIC.copy(buf, 0);
  ihdr.copy(buf, PNG_MAGIC.length);
  iend.copy(buf, totalBytes - iend.length);
  return buf;
}

function makeJpegBuffer(totalBytes = 2048) {
  const header = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01,
    0x00, 0x01, 0x00, 0x00,
  ]);
  const eoi = Buffer.from([0xff, 0xd9]);
  const minBytes = header.length + eoi.length;
  assert.ok(totalBytes >= minBytes, `JPEG buffer must be at least ${minBytes} bytes`);

  const buf = Buffer.alloc(totalBytes, 0x42);
  header.copy(buf, 0);
  eoi.copy(buf, totalBytes - eoi.length);
  return buf;
}

function buildRawMultipartFile({ boundary, fieldName = 'file', filename, contentType, content }) {
  const head = Buffer.from(
    `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="${fieldName}"; filename="${filename}"\r\n` +
      `Content-Type: ${contentType}\r\n\r\n`,
    'utf8',
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');
  return Buffer.concat([head, content, tail]);
}

function snapshotUploadFiles(rootDir = env.UPLOAD_DIR) {
  if (!fs.existsSync(rootDir)) {
    return [];
  }

  const files = [];
  function walk(currentDir) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else {
        files.push(path.relative(rootDir, fullPath));
      }
    }
  }

  walk(rootDir);
  files.sort();
  return files;
}

function cleanupCreatedUploadFiles(initialFilesSet) {
  if (!fs.existsSync(env.UPLOAD_DIR)) {
    return;
  }

  const currentFiles = snapshotUploadFiles(env.UPLOAD_DIR);
  for (const relPath of currentFiles) {
    if (!initialFilesSet.has(relPath)) {
      const fullPath = path.join(env.UPLOAD_DIR, relPath);
      fs.rmSync(fullPath, { force: true });
    }
  }
}

function isPathInsideDir(targetPath, parentDir) {
  const resolvedParent = path.resolve(parentDir);
  const resolvedTarget = path.resolve(targetPath);
  const rel = path.relative(resolvedParent, resolvedTarget);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

async function loginToken(accountKey) {
  const creds = DEMO_CREDENTIALS[accountKey];
  assert.ok(creds, `Unknown demo account key: ${accountKey}`);
  const res = await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send(creds);
  assert.equal(res.status, 200, `Login for ${accountKey} must succeed`);
  assert.equal(typeof res.body?.token, 'string');
  return res.body.token;
}

async function getTokens(keys) {
  const entries = await Promise.all(keys.map(async (key) => [key, await loginToken(key)]));
  return Object.fromEntries(entries);
}

async function completeShootJob(jobId, token) {
  const startRes = await request(app)
    .patch(`/api/staff/jobs/${jobId}`)
    .set('Authorization', `Bearer ${token}`)
    .set('Content-Type', 'application/json')
    .send({ status: 'Đang thực hiện' });
  assert.equal(startRes.status, 200, `Expected 200 when starting ${jobId}, got ${startRes.status}`);
  assert.equal(startRes.body?.job?.status, 'Đang thực hiện');

  const doneRes = await request(app)
    .patch(`/api/staff/jobs/${jobId}`)
    .set('Authorization', `Bearer ${token}`)
    .set('Content-Type', 'application/json')
    .send({ status: 'Hoàn thành' });
  assert.equal(doneRes.status, 200, `Expected 200 when completing ${jobId}, got ${doneRes.status}`);
  assert.equal(doneRes.body?.job?.status, 'Hoàn thành');
}

describe('Staff Jobs & Secure Preview Uploads (S4 & S5)', () => {
  let initialUploadFiles;

  before(() => {
    initialUploadFiles = new Set(snapshotUploadFiles(env.UPLOAD_DIR));
  });

  beforeEach(async () => {
    await seedDatabase();
  });

  afterEach(() => {
    cleanupCreatedUploadFiles(initialUploadFiles);
  });

  after(async () => {
    cleanupCreatedUploadFiles(initialUploadFiles);
    await pool.end();
  });

  test('S4 staff jobs list and update enforce staff ownership and role boundaries', async () => {
    const tokens = await getTokens(['tuan', 'mai', 'staff3', 'thao', 'linh', 'superadmin']);

    // Positive: tuan sees only his own job on 2026-10-28 with all required fields
    const tuanListRes = await request(app)
      .get('/api/staff/jobs?date=2026-10-28')
      .set('Authorization', `Bearer ${tokens.tuan}`);

    assert.equal(tuanListRes.status, 200);
    assert.deepEqual(tuanListRes.body, {
      jobs: [
        {
          id: 'JOB-1021-SHOOT',
          bookingId: 'GS-1021',
          staffId: 'u-tuan',
          staffName: 'Tuấn',
          customerName: 'Linh',
          taskType: 'shoot',
          title: 'Chụp ảnh tốt nghiệp',
          date: '2026-10-28',
          start: '10:00',
          end: '12:00',
          location: 'Phòng B',
          status: 'Chưa thực hiện',
        },
      ],
    });

    // Positive: mai sees only JOB-1023-MAKEUP on 2026-10-18 (cannot see JOB-1023-SHOOT)
    const maiListRes = await request(app)
      .get('/api/staff/jobs?date=2026-10-18')
      .set('Authorization', `Bearer ${tokens.mai}`);

    assert.equal(maiListRes.status, 200);
    assert.deepEqual(maiListRes.body, {
      jobs: [
        {
          id: 'JOB-1023-MAKEUP',
          bookingId: 'GS-1023',
          staffId: 'u-mai',
          staffName: 'Mai',
          customerName: 'Linh',
          taskType: 'makeup',
          title: 'Make-up tốt nghiệp',
          date: '2026-10-18',
          start: '13:00',
          end: '14:00',
          location: 'Phòng B',
          status: 'Hoàn thành',
        },
      ],
    });

    // Positive: thao (admin) sees jobs across staff, sorted by date, start, id ascending
    const thaoListRes = await request(app)
      .get('/api/staff/jobs')
      .set('Authorization', `Bearer ${tokens.thao}`);

    assert.equal(thaoListRes.status, 200);
    assert.ok(Array.isArray(thaoListRes.body?.jobs));
    const adminJobIds = thaoListRes.body.jobs.map((j) => j.id);
    assert.ok(adminJobIds.includes('JOB-1021-SHOOT'), 'Admin must see JOB-1021-SHOOT');
    assert.ok(adminJobIds.includes('JOB-2001-SHOOT'), 'Admin must see JOB-2001-SHOOT');
    for (const job of thaoListRes.body.jobs) {
      assertJobShape(job);
    }
    const sortedExpected = [...thaoListRes.body.jobs].sort(
      (a, b) =>
        a.date.localeCompare(b.date) || a.start.localeCompare(b.start) || a.id.localeCompare(b.id),
    );
    assert.deepEqual(
      thaoListRes.body.jobs,
      sortedExpected,
      'Jobs must be sorted by date, start, id ascending',
    );

    // Positive: empty date returns { jobs: [] }
    const emptyDateRes = await request(app)
      .get('/api/staff/jobs?date=2099-01-01')
      .set('Authorization', `Bearer ${tokens.tuan}`);

    assert.equal(emptyDateRes.status, 200);
    assert.deepEqual(emptyDateRes.body, { jobs: [] });

    // Negative S4: mai and staff3 cannot update tuan's job -> 403 FORBIDDEN, DB unchanged
    for (const unauthorizedStaff of ['mai', 'staff3']) {
      const forbiddenPatch = await request(app)
        .patch('/api/staff/jobs/JOB-1021-SHOOT')
        .set('Authorization', `Bearer ${tokens[unauthorizedStaff]}`)
        .set('Content-Type', 'application/json')
        .send({ status: 'Đang thực hiện' });

      assert.equal(forbiddenPatch.status, 403);
      assertErrorShape(forbiddenPatch.body, {
        expectedCode: 'FORBIDDEN',
        expectEmptyFields: true,
      });

      const { rows } = await pool.query('SELECT status FROM staff_jobs WHERE id = $1', [
        'JOB-1021-SHOOT',
      ]);
      assert.equal(
        rows[0].status,
        'Chưa thực hiện',
        'Job status in DB must remain unchanged after 403',
      );
    }

    // Negative role boundaries: customer (linh) and superadmin -> 403 FORBIDDEN
    for (const forbiddenRole of ['linh', 'superadmin']) {
      const getForbidden = await request(app)
        .get('/api/staff/jobs')
        .set('Authorization', `Bearer ${tokens[forbiddenRole]}`);
      assert.equal(getForbidden.status, 403);
      assertErrorShape(getForbidden.body, {
        expectedCode: 'FORBIDDEN',
        expectEmptyFields: true,
      });

      const patchForbidden = await request(app)
        .patch('/api/staff/jobs/JOB-1021-SHOOT')
        .set('Authorization', `Bearer ${tokens[forbiddenRole]}`)
        .set('Content-Type', 'application/json')
        .send({ status: 'Đang thực hiện' });
      assert.equal(patchForbidden.status, 403);
      assertErrorShape(patchForbidden.body, {
        expectedCode: 'FORBIDDEN',
        expectEmptyFields: true,
      });
    }

    // Negative auth: unauthenticated GET and PATCH -> 401 UNAUTHORIZED
    const unauthGet = await request(app).get('/api/staff/jobs');
    assert.equal(unauthGet.status, 401);
    assertErrorShape(unauthGet.body, {
      expectedCode: 'UNAUTHORIZED',
      expectEmptyFields: true,
    });

    const unauthPatch = await request(app)
      .patch('/api/staff/jobs/JOB-1021-SHOOT')
      .set('Content-Type', 'application/json')
      .send({ status: 'Đang thực hiện' });
    assert.equal(unauthPatch.status, 401);
    assertErrorShape(unauthPatch.body, {
      expectedCode: 'UNAUTHORIZED',
      expectEmptyFields: true,
    });

    // Validation & S1 on GET /api/staff/jobs query
    const invalidQueryCases = [
      { url: '/api/staff/jobs?date=2026-02-30', field: 'date' },
      { url: '/api/staff/jobs?date=2026-10-28&date=2026-10-29', field: 'date' },
      { url: '/api/staff/jobs?foo=bar', field: 'foo' },
      { url: `/api/staff/jobs?date=${encodeURIComponent("' OR '1'='1")}`, field: 'date' },
    ];

    for (const testCase of invalidQueryCases) {
      const res = await request(app)
        .get(testCase.url)
        .set('Authorization', `Bearer ${tokens.tuan}`);

      assert.notEqual(res.status, 500, `Query must not return 500: ${testCase.url}`);
      assert.equal(res.status, 400, `Expected 400 for ${testCase.url}, got ${res.status}`);
      assertErrorShape(res.body, {
        expectedCode: 'VALIDATION_ERROR',
        requireFields: true,
        expectedFieldKeys: [testCase.field],
      });
    }

    // Validation on PATCH /api/staff/jobs/:id body
    const invalidStatusRes = await request(app)
      .patch('/api/staff/jobs/JOB-1021-SHOOT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'done' });
    assert.equal(invalidStatusRes.status, 400);
    assertErrorShape(invalidStatusRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
      expectedFieldKeys: ['status'],
    });

    const extraFieldRes = await request(app)
      .patch('/api/staff/jobs/JOB-1021-SHOOT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Đang thực hiện', staffId: 'u-mai' });
    assert.equal(extraFieldRes.status, 400);
    assertErrorShape(extraFieldRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
      expectedFieldKeys: ['staffId'],
    });

    // Non-existent job -> 404 NOT_FOUND
    const notFoundRes = await request(app)
      .patch('/api/staff/jobs/JOB-KHONG-TON-TAI')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Đang thực hiện' });
    assert.equal(notFoundRes.status, 404);
    assertErrorShape(notFoundRes.body, {
      expectedCode: 'NOT_FOUND',
      expectEmptyFields: true,
    });

    // State transitions (PO #7 Q8): jumping Chưa thực hiện -> Hoàn thành and reversing are allowed when unlocked
    const jumpRes = await request(app)
      .patch('/api/staff/jobs/JOB-1021-SHOOT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Hoàn thành' });
    assert.equal(jumpRes.status, 200);
    assertJobShape(jumpRes.body?.job);
    assert.equal(jumpRes.body.job.id, 'JOB-1021-SHOOT');
    assert.equal(jumpRes.body.job.status, 'Hoàn thành');

    // Reversing Hoàn thành -> Đang thực hiện is allowed before pending/paid 70%
    const reverseToInProgressRes = await request(app)
      .patch('/api/staff/jobs/JOB-1021-SHOOT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Đang thực hiện' });
    assert.equal(reverseToInProgressRes.status, 200);
    assertJobShape(reverseToInProgressRes.body?.job);
    assert.equal(reverseToInProgressRes.body.job.status, 'Đang thực hiện');

    // Repeating the same status remains idempotent 200 OK
    const repeatRes = await request(app)
      .patch('/api/staff/jobs/JOB-1021-SHOOT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Đang thực hiện' });
    assert.equal(repeatRes.status, 200);
    assert.equal(repeatRes.body?.job?.status, 'Đang thực hiện');

    // Reversing Đang thực hiện -> Chưa thực hiện is allowed
    const reverseToPendingRes = await request(app)
      .patch('/api/staff/jobs/JOB-1021-SHOOT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Chưa thực hiện' });
    assert.equal(reverseToPendingRes.status, 200);
    assertJobShape(reverseToPendingRes.body?.job);
    assert.equal(reverseToPendingRes.body.job.status, 'Chưa thực hiện');

    // Jump again Chưa thực hiện -> Hoàn thành, reverse directly Hoàn thành -> Chưa thực hiện, then complete
    const finishRes = await request(app)
      .patch('/api/staff/jobs/JOB-1021-SHOOT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Hoàn thành' });
    assert.equal(finishRes.status, 200);
    assert.equal(finishRes.body.job.status, 'Hoàn thành');

    const directReverseRes = await request(app)
      .patch('/api/staff/jobs/JOB-1021-SHOOT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Chưa thực hiện' });
    assert.equal(directReverseRes.status, 200);
    assert.equal(directReverseRes.body.job.status, 'Chưa thực hiện');

    const finalFinishRes = await request(app)
      .patch('/api/staff/jobs/JOB-1021-SHOOT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Hoàn thành' });
    assert.equal(finalFinishRes.status, 200);
    assertJobShape(finalFinishRes.body?.job);
    assert.equal(finalFinishRes.body.job.status, 'Hoàn thành');

    const { rows: finalJobRows } = await pool.query('SELECT status FROM staff_jobs WHERE id = $1', [
      'JOB-1021-SHOOT',
    ]);
    assert.equal(finalJobRows[0].status, 'Hoàn thành');
  });

  test('S4 preview upload and file download enforce booking ownership and authentication', async () => {
    const tokens = await getTokens(['tuan', 'thao', 'linh', 'staff3', 'customer2', 'superadmin']);
    const validPng = makePngBuffer(102400);

    // Precondition: while JOB-1021-SHOOT is still Chưa thực hiện, upload must return 409 CONFLICT
    const preUploadRes = await request(app)
      .post('/api/bookings/GS-1021/previews')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .attach('file', validPng, { filename: 'preview.png', contentType: 'image/png' });

    assert.equal(preUploadRes.status, 409);
    assertErrorShape(preUploadRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });

    // Advance JOB-1021-SHOOT to Đang thực hiện then Hoàn thành
    await completeShootJob('JOB-1021-SHOOT', tokens.tuan);

    // Positive: tuan (assigned staff) uploads valid PNG -> 201 Created
    const tuanUploadRes = await request(app)
      .post('/api/bookings/GS-1021/previews')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .attach('file', validPng, { filename: 'preview.png', contentType: 'image/png' });

    assert.equal(tuanUploadRes.status, 201);
    const uploadedPreview = tuanUploadRes.body?.preview;
    assertPreviewShape(uploadedPreview, {
      expectedBookingId: 'GS-1021',
      expectedMimeType: 'image/png',
      expectedUploadedBy: 'u-tuan',
      expectedSize: validPng.length,
    });
    assert.equal(uploadedPreview.fileName, 'preview.png');

    // Positive: thao (admin) can also upload a valid PNG to GS-1021 -> 201 Created
    const adminPng = makePngBuffer(16384);
    const adminUploadRes = await request(app)
      .post('/api/bookings/GS-1021/previews')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .attach('file', adminPng, { filename: 'admin-preview.png', contentType: 'image/png' });

    assert.equal(adminUploadRes.status, 201);
    assertPreviewShape(adminUploadRes.body?.preview, {
      expectedBookingId: 'GS-1021',
      expectedMimeType: 'image/png',
      expectedUploadedBy: 'u-thao',
      expectedSize: adminPng.length,
    });

    // Positive: linh (owning customer), tuan (assigned staff), and thao (admin) can download BOTH previews
    for (const allowedUser of ['linh', 'tuan', 'thao']) {
      const newFileRes = await request(app)
        .get(uploadedPreview.imageUrl)
        .set('Authorization', `Bearer ${tokens[allowedUser]}`)
        .buffer(true);

      assert.equal(
        newFileRes.status,
        200,
        `${allowedUser} must be able to download uploaded preview`,
      );
      assert.match(newFileRes.headers['content-type'] || '', /^image\/png\b/i);
      assert.ok(Buffer.isBuffer(newFileRes.body) && newFileRes.body.length > 0);
      assert.deepEqual(newFileRes.body.subarray(0, PNG_MAGIC.length), PNG_MAGIC);

      const seededFileRes = await request(app)
        .get('/api/bookings/GS-1023/previews/PREV-1023-01/file')
        .set('Authorization', `Bearer ${tokens[allowedUser]}`)
        .buffer(true);

      assert.equal(
        seededFileRes.status,
        200,
        `${allowedUser} must be able to download seeded preview`,
      );
      assert.match(seededFileRes.headers['content-type'] || '', /^image\/(jpeg|png)\b/i);
      assert.ok(Buffer.isBuffer(seededFileRes.body) && seededFileRes.body.length > 0);
    }

    // Negative S4: staff3 (not assigned to GS-1021) and linh (customer) cannot upload -> 403
    for (const forbiddenUploader of ['staff3', 'linh']) {
      const res = await request(app)
        .post('/api/bookings/GS-1021/previews')
        .set('Authorization', `Bearer ${tokens[forbiddenUploader]}`)
        .attach('file', validPng, { filename: 'preview.png', contentType: 'image/png' });

      assert.equal(res.status, 403);
      assertErrorShape(res.body, {
        expectedCode: 'FORBIDDEN',
        expectEmptyFields: true,
      });
    }

    // Negative auth: unauthenticated upload and file downloads -> 401
    const unauthUpload = await request(app)
      .post('/api/bookings/GS-1021/previews')
      .attach('file', validPng, { filename: 'preview.png', contentType: 'image/png' });
    assert.equal(unauthUpload.status, 401);
    assertErrorShape(unauthUpload.body, {
      expectedCode: 'UNAUTHORIZED',
      expectEmptyFields: true,
    });

    const unauthSeededDownload = await request(app).get(
      '/api/bookings/GS-1023/previews/PREV-1023-01/file',
    );
    assert.equal(unauthSeededDownload.status, 401);
    assertErrorShape(unauthSeededDownload.body, {
      expectedCode: 'UNAUTHORIZED',
      expectEmptyFields: true,
    });

    const unauthUploadedDownload = await request(app).get(uploadedPreview.imageUrl);
    assert.equal(unauthUploadedDownload.status, 401);
    assertErrorShape(unauthUploadedDownload.body, {
      expectedCode: 'UNAUTHORIZED',
      expectEmptyFields: true,
    });

    // Negative S4: customer2 and staff3 cannot download GS-1023 or GS-1021 previews -> 403
    for (const unauthorizedViewer of ['customer2', 'staff3']) {
      const seededForbidden = await request(app)
        .get('/api/bookings/GS-1023/previews/PREV-1023-01/file')
        .set('Authorization', `Bearer ${tokens[unauthorizedViewer]}`);
      assert.equal(seededForbidden.status, 403);
      assertErrorShape(seededForbidden.body, {
        expectedCode: 'FORBIDDEN',
        expectEmptyFields: true,
      });

      const uploadedForbidden = await request(app)
        .get(uploadedPreview.imageUrl)
        .set('Authorization', `Bearer ${tokens[unauthorizedViewer]}`);
      assert.equal(uploadedForbidden.status, 403);
      assertErrorShape(uploadedForbidden.body, {
        expectedCode: 'FORBIDDEN',
        expectEmptyFields: true,
      });
    }

    // Negative S4: superadmin cannot download GS-1023 preview -> 403
    const superadminForbidden = await request(app)
      .get('/api/bookings/GS-1023/previews/PREV-1023-01/file')
      .set('Authorization', `Bearer ${tokens.superadmin}`);
    assert.equal(superadminForbidden.status, 403);
    assertErrorShape(superadminForbidden.body, {
      expectedCode: 'FORBIDDEN',
      expectEmptyFields: true,
    });

    // Not found: GS-9999 on upload and PREV-KHONG-TON-TAI on download -> 404
    const missingBookingRes = await request(app)
      .post('/api/bookings/GS-9999/previews')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .attach('file', validPng, { filename: 'preview.png', contentType: 'image/png' });
    assert.equal(missingBookingRes.status, 404);
    assertErrorShape(missingBookingRes.body, {
      expectedCode: 'NOT_FOUND',
      expectEmptyFields: true,
    });

    const missingPreviewRes = await request(app)
      .get('/api/bookings/GS-1023/previews/PREV-KHONG-TON-TAI/file')
      .set('Authorization', `Bearer ${tokens.linh}`);
    assert.equal(missingPreviewRes.status, 404);
    assertErrorShape(missingPreviewRes.body, {
      expectedCode: 'NOT_FOUND',
      expectEmptyFields: true,
    });
  });

  test('S5 preview upload enforces magic bytes, size limit, safe UUID storage and image content-type', async () => {
    const tokens = await getTokens(['tuan', 'linh']);
    await completeShootJob('JOB-1021-SHOOT', tokens.tuan);

    // Positive (a): valid 100 KB PNG stored in env.UPLOAD_DIR (outside server/src/) under server-generated filename
    const png100Kb = makePngBuffer(102400);
    const pngRes = await request(app)
      .post('/api/bookings/GS-1021/previews')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .attach('file', png100Kb, { filename: 'preview.png', contentType: 'image/png' });

    assert.equal(pngRes.status, 201);
    assertPreviewShape(pngRes.body?.preview, {
      expectedBookingId: 'GS-1021',
      expectedMimeType: 'image/png',
      expectedUploadedBy: 'u-tuan',
      expectedSize: 102400,
    });

    const { rows: pngRows } = await pool.query(
      'SELECT stored_file_name FROM booking_previews WHERE id = $1',
      [pngRes.body.preview.id],
    );
    assert.equal(pngRows.length, 1);
    const pngStoredName = pngRows[0].stored_file_name;
    assert.equal(typeof pngStoredName, 'string');
    assert.ok(pngStoredName.length > 0);
    assert.notEqual(pngStoredName, 'preview.png', 'Stored filename must be server-generated');
    assert.equal(
      /[\\/]/.test(pngStoredName),
      false,
      'Stored filename must not contain path separators',
    );
    const pngDiskPath = path.resolve(env.UPLOAD_DIR, pngStoredName);
    assert.equal(
      isPathInsideDir(pngDiskPath, env.UPLOAD_DIR),
      true,
      'Stored file must reside inside env.UPLOAD_DIR',
    );
    assert.equal(
      isPathInsideDir(pngDiskPath, SERVER_SRC_DIR),
      false,
      'Stored file must be outside server/src/',
    );
    assert.equal(fs.existsSync(pngDiskPath), true, 'Stored PNG file must exist on disk');

    // Positive (b): exact boundary 5 MiB (5,242,880 bytes) valid PNG -> 201 Created
    const boundaryPng = makePngBuffer(FIVE_MIB);
    const boundaryRes = await request(app)
      .post('/api/bookings/GS-1021/previews')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .attach('file', boundaryPng, { filename: 'boundary.png', contentType: 'image/png' });

    assert.equal(boundaryRes.status, 201);
    assertPreviewShape(boundaryRes.body?.preview, {
      expectedBookingId: 'GS-1021',
      expectedMimeType: 'image/png',
      expectedUploadedBy: 'u-tuan',
      expectedSize: FIVE_MIB,
    });

    // Positive (c): real JPEG named "../../index.js" sent with image/jpeg -> sanitized, UUID-stored, safe download
    const traversalTargetPath = path.resolve(env.UPLOAD_DIR, '../../index.js');
    assert.equal(
      fs.existsSync(traversalTargetPath),
      false,
      'Precondition: traversal target ../../index.js must not already exist',
    );

    const realJpeg = makeJpegBuffer(2048);
    const traversalBoundary = '----GradStudioTraversalBoundary7MA4YWxkTrZu0gW';
    const rawTraversalBody = buildRawMultipartFile({
      boundary: traversalBoundary,
      fieldName: 'file',
      filename: '../../index.js',
      contentType: 'image/jpeg',
      content: realJpeg,
    });

    const traversalRes = await request(app)
      .post('/api/bookings/GS-1021/previews')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', `multipart/form-data; boundary=${traversalBoundary}`)
      .send(rawTraversalBody);

    assert.equal(traversalRes.status, 201);
    const traversalPreview = traversalRes.body?.preview;
    assertPreviewShape(traversalPreview, {
      expectedBookingId: 'GS-1021',
      expectedMimeType: 'image/jpeg',
      expectedUploadedBy: 'u-tuan',
      expectedSize: realJpeg.length,
    });
    assert.equal(
      fs.existsSync(traversalTargetPath),
      false,
      'Server must never write uploaded files outside env.UPLOAD_DIR',
    );

    const { rows: jpegRows } = await pool.query(
      'SELECT stored_file_name FROM booking_previews WHERE id = $1',
      [traversalPreview.id],
    );
    assert.equal(jpegRows.length, 1);
    const jpegStoredName = jpegRows[0].stored_file_name;
    assert.equal(typeof jpegStoredName, 'string');
    assert.ok(jpegStoredName.length > 0);
    assert.equal(
      /[\\/]|\.\./.test(jpegStoredName),
      false,
      'Stored filename must not contain path traversal',
    );
    assert.notEqual(jpegStoredName, 'index.js', 'Stored filename must be server-generated');
    const jpegDiskPath = path.resolve(env.UPLOAD_DIR, jpegStoredName);
    assert.equal(
      isPathInsideDir(jpegDiskPath, env.UPLOAD_DIR),
      true,
      'Stored JPEG must reside inside env.UPLOAD_DIR',
    );
    assert.equal(fs.existsSync(jpegDiskPath), true, 'Stored JPEG file must exist on disk');

    // Download the JPEG as linh -> 200 OK with Content-Type: image/jpeg (never text/html) and FF D8 FF bytes
    const downloadJpegRes = await request(app)
      .get(`/api/bookings/GS-1021/previews/${traversalPreview.id}/file`)
      .set('Authorization', `Bearer ${tokens.linh}`)
      .buffer(true);

    assert.equal(downloadJpegRes.status, 200);
    const jpegContentType = downloadJpegRes.headers['content-type'] || '';
    assert.match(jpegContentType, /^image\/jpeg\b/i);
    assert.equal(
      /text\/html/i.test(jpegContentType),
      false,
      'Preview must never be served as HTML',
    );
    assert.ok(
      Buffer.isBuffer(downloadJpegRes.body) && downloadJpegRes.body.length === realJpeg.length,
    );
    assert.deepEqual(downloadJpegRes.body.subarray(0, JPEG_MAGIC.length), JPEG_MAGIC);

    // Negative S5 checks — each must reject with 400 VALIDATION_ERROR (fields.file) and leave ZERO extra files
    const negativeCases = [
      {
        label: 'oversized PNG (5 MiB + 1 byte)',
        send: () =>
          request(app)
            .post('/api/bookings/GS-1021/previews')
            .set('Authorization', `Bearer ${tokens.tuan}`)
            .attach('file', makePngBuffer(FIVE_MIB + 1), {
              filename: 'too-large.png',
              contentType: 'image/png',
            }),
      },
      {
        label: 'HTML renamed to photo.jpg sent as image/jpeg',
        send: () =>
          request(app)
            .post('/api/bookings/GS-1021/previews')
            .set('Authorization', `Bearer ${tokens.tuan}`)
            .attach(
              'file',
              Buffer.from('<!doctype html><html><script>alert(1)</script></html>', 'utf8'),
              {
                filename: 'photo.jpg',
                contentType: 'image/jpeg',
              },
            ),
      },
      {
        label: 'spoofed bytes (spaces) named spoof.jpg sent as image/jpeg',
        send: () =>
          request(app)
            .post('/api/bookings/GS-1021/previews')
            .set('Authorization', `Bearer ${tokens.tuan}`)
            .attach('file', Buffer.alloc(1024, 0x20), {
              filename: 'spoof.jpg',
              contentType: 'image/jpeg',
            }),
      },
      {
        label: 'real PNG bytes sent with contradicting Content-Type image/jpeg',
        send: () =>
          request(app)
            .post('/api/bookings/GS-1021/previews')
            .set('Authorization', `Bearer ${tokens.tuan}`)
            .attach('file', makePngBuffer(1024), {
              filename: 'wrong-type.png',
              contentType: 'image/jpeg',
            }),
      },
      {
        label: 'PDF bytes named not-an-image.pdf sent as application/pdf',
        send: () =>
          request(app)
            .post('/api/bookings/GS-1021/previews')
            .set('Authorization', `Bearer ${tokens.tuan}`)
            .attach('file', Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n', 'utf8'), {
              filename: 'not-an-image.pdf',
              contentType: 'application/pdf',
            }),
      },
      {
        label: 'empty text field file=""',
        send: () =>
          request(app)
            .post('/api/bookings/GS-1021/previews')
            .set('Authorization', `Bearer ${tokens.tuan}`)
            .field('file', ''),
      },
      {
        label: 'missing file in multipart/form-data request',
        send: () => {
          const emptyBoundary = '----GradStudioEmptyMultipartBoundary';
          return request(app)
            .post('/api/bookings/GS-1021/previews')
            .set('Authorization', `Bearer ${tokens.tuan}`)
            .set('Content-Type', `multipart/form-data; boundary=${emptyBoundary}`)
            .send(`--${emptyBoundary}--\r\n`);
        },
      },
    ];

    for (const neg of negativeCases) {
      const beforeFiles = snapshotUploadFiles(env.UPLOAD_DIR);
      const res = await neg.send();

      assert.equal(res.status, 400, `Expected 400 for ${neg.label}, got ${res.status}`);
      assertErrorShape(res.body, {
        expectedCode: 'VALIDATION_ERROR',
        requireFields: true,
        expectedFieldKeys: ['file'],
      });

      const afterFiles = snapshotUploadFiles(env.UPLOAD_DIR);
      assert.deepEqual(
        afterFiles,
        beforeFiles,
        `Rejected upload (${neg.label}) must not leave any file on disk in env.UPLOAD_DIR`,
      );
    }
  });

  test('R6 makeup and shoot jobs lock during pending 70% payment and permanently after full payment', async () => {
    const tokens = await getTokens(['tuan', 'mai', 'thao']);

    // Positive baseline: while GS-1023 is only Đã cọc 30% with no pending 70% payment,
    // tuan can reverse shoot Hoàn thành -> Đang thực hiện and move back to Hoàn thành (PO #7 Q8)
    const revBeforePending = await request(app)
      .patch('/api/staff/jobs/JOB-1023-SHOOT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Đang thực hiện' });
    assert.equal(revBeforePending.status, 200);
    assert.equal(revBeforePending.body?.job?.status, 'Đang thực hiện');

    const restoreDone = await request(app)
      .patch('/api/staff/jobs/JOB-1023-SHOOT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Hoàn thành' });
    assert.equal(restoreDone.status, 200);
    assert.equal(restoreDone.body?.job?.status, 'Hoàn thành');

    // Lock 1a (PO #1 Q1, PO #3 Q1): active unexpired pending 70% payment locks BOTH shoot and makeup
    const futureExpiry = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    await pool.query(
      `INSERT INTO payments (
         id, booking_id, customer_id, payment_type, amount, status,
         checkout_url, redirect_url, gateway_txn_ref, expires_at
       ) VALUES (
         'PAY-1023-REM-LOCK', 'GS-1023', 'u-linh', 'remaining', 1260000, 'pending',
         '/pay', '/bookings/GS-1023/gallery', 'PAY-1023-REM-LOCK', $1
       )`,
      [futureExpiry],
    );

    const lockedShootRes = await request(app)
      .patch('/api/staff/jobs/JOB-1023-SHOOT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Đang thực hiện' });
    assert.equal(lockedShootRes.status, 409);
    assertErrorShape(lockedShootRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });
    assert.match(
      lockedShootRes.body.error.message,
      /\d{2}:\d{2}/,
      '409 lock message during pending 70% payment must include expiry time HH:MM',
    );

    const lockedMakeupRes = await request(app)
      .patch('/api/staff/jobs/JOB-1023-MAKEUP')
      .set('Authorization', `Bearer ${tokens.mai}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Đang thực hiện' });
    assert.equal(lockedMakeupRes.status, 409);
    assertErrorShape(lockedMakeupRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });
    assert.match(
      lockedMakeupRes.body.error.message,
      /\d{2}:\d{2}/,
      '409 lock message for makeup during pending 70% payment must include expiry time HH:MM',
    );

    const { rows: lockedDbJobs } = await pool.query(
      `SELECT id, status FROM staff_jobs WHERE id IN ('JOB-1023-SHOOT', 'JOB-1023-MAKEUP') ORDER BY id`,
    );
    assert.ok(
      lockedDbJobs.every((j) => j.status === 'Hoàn thành'),
      'Makeup and shoot jobs must remain Hoàn thành while 70% payment is pending',
    );

    // Once the pending 70% session expires, staff can reverse again (PO #1 Q1, PO #3 Q1)
    await pool.query(
      `UPDATE payments SET expires_at = NOW() - INTERVAL '1 minute' WHERE id = 'PAY-1023-REM-LOCK'`,
    );

    const unlockedAfterExpiry = await request(app)
      .patch('/api/staff/jobs/JOB-1023-SHOOT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Đang thực hiện' });
    assert.equal(unlockedAfterExpiry.status, 200);
    assert.equal(unlockedAfterExpiry.body?.job?.status, 'Đang thực hiện');

    // Lock 1b (PO #3 Q1, PO #7 Q8): after booking is fully paid (GS-1022: Đã thanh toán đủ),
    // makeup and shoot are permanently locked even for assigned staff and admin
    for (const [jobId, token, targetStatus] of [
      ['JOB-1022-SHOOT', tokens.tuan, 'Đang thực hiện'],
      ['JOB-1022-MAKEUP', tokens.mai, 'Chưa thực hiện'],
      ['JOB-1022-SHOOT', tokens.thao, 'Chưa thực hiện'],
    ]) {
      const paidLockRes = await request(app)
        .patch(`/api/staff/jobs/${jobId}`)
        .set('Authorization', `Bearer ${token}`)
        .set('Content-Type', 'application/json')
        .send({ status: targetStatus });
      assert.equal(paidLockRes.status, 409, `Expected 409 for ${jobId} after full 70% payment`);
      assertErrorShape(paidLockRes.body, {
        expectedCode: 'CONFLICT',
        expectEmptyFields: true,
      });
    }

    const { rows: gs1022Jobs } = await pool.query(
      `SELECT id, status FROM staff_jobs WHERE id IN ('JOB-1022-SHOOT', 'JOB-1022-MAKEUP')`,
    );
    assert.ok(gs1022Jobs.every((j) => j.status === 'Hoàn thành'));
  });

  test('R6 edit job requires photo selection and full 70% payment to start, and locks after finalLink', async () => {
    const tokens = await getTokens(['tuan', 'thao']);

    // Ensure edit jobs exist for GS-1023 (30% deposit only) and GS-1022 (paid 70% + selected photos)
    await pool.query(
      `INSERT INTO staff_jobs (
         id, booking_id, staff_id, task_type, title, job_date, start_time, end_time, location, status
       ) VALUES
         ('JOB-1023-EDIT', 'GS-1023', 'u-tuan', 'edit', 'Chỉnh ảnh tốt nghiệp', '2026-10-18', '14:00', '16:00', 'Phòng B', 'Chưa thực hiện'),
         ('JOB-1022-EDIT', 'GS-1022', 'u-tuan', 'edit', 'Chỉnh ảnh tốt nghiệp', '2026-10-10', '14:00', '16:00', 'Phòng B', 'Chưa thực hiện')
       ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status`,
    );

    // 1. GS-1023 has neither photo selection nor 70% payment -> edit cannot move to Đang thực hiện or Hoàn thành
    for (const targetStatus of ['Đang thực hiện', 'Hoàn thành']) {
      const earlyEditRes = await request(app)
        .patch('/api/staff/jobs/JOB-1023-EDIT')
        .set('Authorization', `Bearer ${tokens.tuan}`)
        .set('Content-Type', 'application/json')
        .send({ status: targetStatus });
      assert.equal(earlyEditRes.status, 409);
      assertErrorShape(earlyEditRes.body, {
        expectedCode: 'CONFLICT',
        expectEmptyFields: true,
      });
    }

    // 2. Even after customer selects photos on GS-1023, 70% is not paid yet -> still 409
    await pool.query(
      `INSERT INTO booking_photo_selections (booking_id, preview_id)
       VALUES ('GS-1023', 'PREV-1023-01')
       ON CONFLICT DO NOTHING`,
    );
    const unpaidAfterSelectRes = await request(app)
      .patch('/api/staff/jobs/JOB-1023-EDIT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Đang thực hiện' });
    assert.equal(unpaidAfterSelectRes.status, 409);
    assertErrorShape(unpaidAfterSelectRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });

    // 3. Even if booking payment_status is Đã thanh toán đủ, if no photos are selected -> still 409
    await pool.query(`DELETE FROM booking_photo_selections WHERE booking_id = 'GS-1023'`);
    await pool.query(
      `UPDATE bookings SET payment_status = 'Đã thanh toán đủ' WHERE id = 'GS-1023'`,
    );
    const paidNoSelectionRes = await request(app)
      .patch('/api/staff/jobs/JOB-1023-EDIT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Đang thực hiện' });
    assert.equal(paidNoSelectionRes.status, 409);
    assertErrorShape(paidNoSelectionRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });

    const { rows: gs1023EditDb } = await pool.query(
      `SELECT status FROM staff_jobs WHERE id = 'JOB-1023-EDIT'`,
    );
    assert.equal(gs1023EditDb[0].status, 'Chưa thực hiện');

    // 4. Positive: GS-1022 has photo selection (PREV-1022-01) AND Đã thanh toán đủ, finalLink is null
    // -> staff can freely move edit job across statuses
    const startEditRes = await request(app)
      .patch('/api/staff/jobs/JOB-1022-EDIT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Đang thực hiện' });
    assert.equal(startEditRes.status, 200);
    assertJobShape(startEditRes.body?.job);
    assert.equal(startEditRes.body.job.status, 'Đang thực hiện');

    const finishEditRes = await request(app)
      .patch('/api/staff/jobs/JOB-1022-EDIT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Hoàn thành' });
    assert.equal(finishEditRes.status, 200);
    assert.equal(finishEditRes.body?.job?.status, 'Hoàn thành');

    // Before finalLink is set, reversing edit job is still allowed
    const reverseEditRes = await request(app)
      .patch('/api/staff/jobs/JOB-1022-EDIT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Đang thực hiện' });
    assert.equal(reverseEditRes.status, 200);
    assert.equal(reverseEditRes.body?.job?.status, 'Đang thực hiện');

    const reFinishEditRes = await request(app)
      .patch('/api/staff/jobs/JOB-1022-EDIT')
      .set('Authorization', `Bearer ${tokens.tuan}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Hoàn thành' });
    assert.equal(reFinishEditRes.status, 200);
    assert.equal(reFinishEditRes.body?.job?.status, 'Hoàn thành');

    // 5. Once Admin attaches finalLink, edit job is permanently locked -> 409 CONFLICT (PO #7 Q8 & Q11)
    const setLinkRes = await request(app)
      .patch('/api/bookings/GS-1022/final-link')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .set('Content-Type', 'application/json')
      .send({ finalLink: 'https://drive.gradstudio.test/final/GS-1022' });
    assert.equal(setLinkRes.status, 200);

    for (const targetStatus of ['Đang thực hiện', 'Chưa thực hiện']) {
      const lockedAfterLinkRes = await request(app)
        .patch('/api/staff/jobs/JOB-1022-EDIT')
        .set('Authorization', `Bearer ${tokens.tuan}`)
        .set('Content-Type', 'application/json')
        .send({ status: targetStatus });
      assert.equal(lockedAfterLinkRes.status, 409);
      assertErrorShape(lockedAfterLinkRes.body, {
        expectedCode: 'CONFLICT',
        expectEmptyFields: true,
      });
    }

    const { rows: gs1022EditDb } = await pool.query(
      `SELECT status FROM staff_jobs WHERE id = 'JOB-1022-EDIT'`,
    );
    assert.equal(gs1022EditDb[0].status, 'Hoàn thành');
  });
});
