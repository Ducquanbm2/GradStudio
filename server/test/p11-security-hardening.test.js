import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { after, beforeEach, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import app from '../src/app.js';
import env from '../src/config/env.js';
import { pool } from '../src/db/pool.js';
import { seedDatabase } from '../src/db/seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEMO_CREDENTIALS = Object.freeze({
  linh: { email: 'linh@gradstudio.test', password: 'linh-demo' },
  customer2: { email: 'customer2@gradstudio.test', password: 'customer2-demo' },
  thao: { email: 'thao@gradstudio.test', password: 'thao-demo' },
  mai: { email: 'mai@gradstudio.test', password: 'mai-demo' },
  tuan: { email: 'tuan@gradstudio.test', password: 'tuan-demo' },
  staff3: { email: 'staff3@gradstudio.test', password: 'staff3-demo' },
  superadmin: { email: 'superadmin@gradstudio.test', password: 'superadmin-demo' },
});

const HOLD_POLICY =
  'Lịch được giữ sau khi thanh toán cọc 30% thành công và hệ thống kiểm tra lại tài nguyên.';

const VNP_TEST_SECRET = env.VNP.hashSecret || 'test-only-vnpay-hash-secret';
const VNP_TEST_TMN_CODE = env.VNP.tmnCode || 'DEMO_TMN_CODE';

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

function encodeVnpValue(value) {
  return encodeURIComponent(String(value)).replace(/%20/g, '+');
}

function computeVnpSecureHash(params, secret = VNP_TEST_SECRET) {
  const keys = Object.keys(params)
    .filter(
      (k) =>
        k.startsWith('vnp_') &&
        k !== 'vnp_SecureHash' &&
        k !== 'vnp_SecureHashType' &&
        params[k] !== undefined &&
        params[k] !== null &&
        String(params[k]) !== '',
    )
    .sort();

  const signData = keys.map((k) => `${encodeVnpValue(k)}=${encodeVnpValue(params[k])}`).join('&');
  return crypto.createHmac('sha512', secret).update(Buffer.from(signData, 'utf8')).digest('hex');
}

function buildSignedVnpReturnParams(
  {
    txnRef,
    amountVnd,
    responseCode = '00',
    transactionStatus = '00',
    transactionNo = '14002026',
    bankCode = 'NCB',
    payDate = '20261023140500',
    orderInfo = 'ThanhToanGradStudio',
  },
  secret = VNP_TEST_SECRET,
) {
  const params = {
    vnp_Amount: String(amountVnd * 100),
    vnp_BankCode: bankCode,
    vnp_OrderInfo: orderInfo,
    vnp_PayDate: payDate,
    vnp_ResponseCode: responseCode,
    vnp_TmnCode: VNP_TEST_TMN_CODE,
    vnp_TransactionNo: transactionNo,
    vnp_TransactionStatus: transactionStatus,
    vnp_TxnRef: txnRef,
  };
  return {
    ...params,
    vnp_SecureHash: computeVnpSecureHash(params, secret),
  };
}

function assertCheckoutUrlMatchesPayment(checkoutUrl, expectedAmountVnd) {
  assert.equal(typeof checkoutUrl, 'string', 'checkoutUrl must be a string');
  const parsed = new URL(checkoutUrl);
  assert.equal(
    parsed.searchParams.get('vnp_Amount'),
    String(expectedAmountVnd * 100),
    `checkoutUrl vnp_Amount must be ${expectedAmountVnd * 100}`,
  );

  const txnRef = parsed.searchParams.get('vnp_TxnRef');
  assert.ok(txnRef && txnRef.trim().length > 0, 'checkoutUrl must include non-empty vnp_TxnRef');

  const secureHash = parsed.searchParams.get('vnp_SecureHash');
  assert.match(
    secureHash || '',
    /^[a-f0-9]{128}$/i,
    'checkoutUrl must include valid HMAC-SHA512 vnp_SecureHash',
  );

  const allParams = {};
  for (const [k, v] of parsed.searchParams.entries()) {
    allParams[k] = v;
  }
  const expectedHash = computeVnpSecureHash(allParams);
  assert.equal(
    secureHash.toLowerCase(),
    expectedHash.toLowerCase(),
    'checkoutUrl vnp_SecureHash must verify with VNP_HASH_SECRET',
  );

  return { parsed, txnRef };
}

async function loginToken(accountKey) {
  const creds = DEMO_CREDENTIALS[accountKey];
  assert.ok(creds, `Unknown demo account: ${accountKey}`);
  const res = await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send(creds);
  assert.equal(res.status, 200, `Login for ${accountKey} must succeed`);
  assert.equal(typeof res.body?.token, 'string');
  return res.body.token;
}

async function insertPendingBooking({
  id,
  conversationId = null,
  customerId = 'u-linh',
  date = '2026-10-25',
  makeupStart = null,
  makeupEnd = null,
  makeupStaffId = null,
  shootStart = '14:00',
  shootEnd = '16:00',
  photographerId = 'u-tuan',
  roomId = 'room-b',
  status = 'Chờ cọc 30%',
  paymentStatus = 'Chờ cọc 30%',
  depositReserved = false,
}) {
  await pool.query(
    `INSERT INTO bookings (
       id, conversation_id, customer_id, package_id, shoot_type, edited_photos_limit,
       price, deposit_amount, remaining_amount, booking_date,
       makeup_start, makeup_end, makeup_staff_id,
       shoot_start, shoot_end, photographer_id, room_id,
       status, payment_status, deposit_reserved, hold_policy, final_link, cancel_reason
     )
     VALUES (
       $1, $2, $3, 'pkg-grad-premium', 'Tốt nghiệp cá nhân', 30,
       1800000, 540000, 1260000, $4,
       $5, $6, $7,
       $8, $9, $10, $11,
       $12, $13, $14, $15, NULL, NULL
     )`,
    [
      id,
      conversationId,
      customerId,
      date,
      makeupStart,
      makeupEnd,
      makeupStaffId,
      shootStart,
      shootEnd,
      photographerId,
      roomId,
      status,
      paymentStatus,
      depositReserved,
      HOLD_POLICY,
    ],
  );
}

describe('P11 Security & Concurrency Hardening Regression Tests (R1, R4, R8, S2, S4)', () => {
  beforeEach(async () => {
    await seedDatabase();
  });

  after(async () => {
    await pool.end();
  });

  test('R1 schedule clash-check rejects non-staff user IDs as photographer or makeup artist', async () => {
    const thaoToken = await loginToken('thao');

    // Positive: valid staff members Mai (make-up) and Tuấn (photographer) on free afternoon slot
    const okRes = await request(app)
      .post('/api/schedule/clash-check')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({
        date: '2026-10-24',
        makeupStart: '13:00',
        makeupEnd: '14:00',
        makeupStaffId: 'u-mai',
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });

    assert.equal(okRes.status, 200, 'Valid staff clash-check must return 200');
    assert.equal(
      okRes.body?.hasClash,
      false,
      'Free afternoon slot on 2026-10-24 must have hasClash === false',
    );

    // Negative #1: customer account u-linh passed as photographerId must be rejected with 400 VALIDATION_ERROR
    const customerPhotoRes = await request(app)
      .post('/api/schedule/clash-check')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({
        date: '2026-10-24',
        makeupStart: '13:00',
        makeupEnd: '14:00',
        makeupStaffId: 'u-mai',
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-linh',
        roomId: 'room-b',
      });

    assert.equal(
      customerPhotoRes.status,
      400,
      'Passing a customer user ID as photographerId must return 400 VALIDATION_ERROR',
    );
    assertErrorShape(customerPhotoRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
      expectedFieldKeys: ['photographerId'],
    });

    // Negative #2: superadmin account u-superadmin passed as makeupStaffId must be rejected with 400 VALIDATION_ERROR
    const superadminMakeupRes = await request(app)
      .post('/api/schedule/clash-check')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({
        date: '2026-10-24',
        makeupStart: '13:00',
        makeupEnd: '14:00',
        makeupStaffId: 'u-superadmin',
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });

    assert.equal(
      superadminMakeupRes.status,
      400,
      'Passing a superadmin user ID as makeupStaffId must return 400 VALIDATION_ERROR',
    );
    assertErrorShape(superadminMakeupRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
      expectedFieldKeys: ['makeupStaffId'],
    });
  });

  test('R4 concurrent deposit confirmations on the same slot never double-book staff or room', async () => {
    const linhToken = await loginToken('linh');
    const customer2Token = await loginToken('customer2');

    // Insert 3 pending bookings competing for the exact same free slot on 2026-10-25 (14:00-16:00, u-tuan, room-b)
    const contenders = [
      { bookingId: 'GS-9101', customerId: 'u-linh', token: linhToken, transactionNo: '14009101' },
      {
        bookingId: 'GS-9102',
        customerId: 'u-customer2',
        token: customer2Token,
        transactionNo: '14009102',
      },
      { bookingId: 'GS-9103', customerId: 'u-linh', token: linhToken, transactionNo: '14009103' },
    ];

    for (const item of contenders) {
      await insertPendingBooking({
        id: item.bookingId,
        customerId: item.customerId,
        date: '2026-10-25',
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    }

    // Create deposit payment sessions and valid signed success gatewayParams for all 3
    const sessions = [];
    for (const item of contenders) {
      const createRes = await request(app)
        .post('/api/payments')
        .set('Authorization', `Bearer ${item.token}`)
        .set('Content-Type', 'application/json')
        .send({ bookingId: item.bookingId, type: 'deposit' });

      assert.equal(
        createRes.status,
        201,
        `Creating deposit session for ${item.bookingId} must succeed`,
      );
      const payment = createRes.body?.payment;
      const { txnRef } = assertCheckoutUrlMatchesPayment(payment.checkoutUrl, 540000);

      sessions.push({
        ...item,
        paymentId: payment.id,
        gatewayParams: buildSignedVnpReturnParams({
          txnRef,
          amountVnd: 540000,
          responseCode: '00',
          transactionStatus: '00',
          transactionNo: item.transactionNo,
        }),
      });
    }

    // Bind a shared HTTP server so all 3 concurrent confirm requests hit the same event loop simultaneously
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

    let responses;
    try {
      responses = await Promise.all(
        sessions.map((s) =>
          request(server)
            .post(`/api/payments/${s.paymentId}/confirm`)
            .set('Authorization', `Bearer ${s.token}`)
            .set('Content-Type', 'application/json')
            .send({ gatewayParams: s.gatewayParams })
            .then((res) => ({ bookingId: s.bookingId, res })),
        ),
      );
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }

    const winners = responses.filter((entry) => entry.res.status === 200);
    const losers = responses.filter((entry) => entry.res.status === 409);

    assert.equal(
      winners.length,
      1,
      `Exactly 1 concurrent deposit confirmation must succeed (200), got ${winners.length} winners (statuses: ${responses.map((r) => `${r.bookingId}:${r.res.status}`).join(', ')})`,
    );
    assert.equal(
      losers.length,
      2,
      `The other 2 concurrent deposit confirmations must return 409 CONFLICT, got ${losers.length}`,
    );

    // Positive: winning response transitions booking to Đã đặt lịch
    assert.equal(winners[0].res.body?.booking?.status, 'Đã đặt lịch');

    // Losers must have standard 409 CONFLICT shape and stay Chờ cọc 30% with deposit_reserved = true in DB
    for (const loser of losers) {
      assertErrorShape(loser.res.body, {
        expectedCode: 'CONFLICT',
        expectEmptyFields: true,
      });

      const { rows: loserRows } = await pool.query(
        'SELECT status, deposit_reserved FROM bookings WHERE id = $1',
        [loser.bookingId],
      );
      assert.equal(loserRows.length, 1);
      assert.equal(loserRows[0].status, 'Chờ cọc 30%');
      assert.equal(loserRows[0].deposit_reserved, true);
    }

    // Critical DB invariant: never more than 1 confirmed booking on the same date + photographer
    const { rows: confirmedRows } = await pool.query(
      `SELECT id
       FROM bookings
       WHERE booking_date = '2026-10-25'
         AND photographer_id = 'u-tuan'
         AND status = 'Đã đặt lịch'`,
    );
    assert.equal(
      confirmedRows.length,
      1,
      `Database must contain exactly 1 confirmed booking for u-tuan on 2026-10-25, found ${confirmedRows.length} (${confirmedRows.map((r) => r.id).join(', ')})`,
    );
  });

  test('R8 payment creation ignores untrusted X-Forwarded-For and failed confirmation rejects conflicting replay', async () => {
    const thaoToken = await loginToken('thao');
    const linhToken = await loginToken('linh');

    // Setup GS-1024 via full API workflow: thao proposal -> linh accept -> thao create booking
    const proposalRes = await request(app)
      .post('/api/conversations/CONV-1024/proposal')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({
        date: '2026-10-24',
        makeupStart: '13:00',
        makeupEnd: '14:00',
        makeupStaffId: 'u-mai',
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
        note: 'Đề xuất lịch chiều 24/10.',
      });
    assert.equal(proposalRes.status, 200, 'Proposal creation must succeed');

    const acceptRes = await request(app)
      .post('/api/conversations/CONV-1024/proposal/respond')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({
        decision: 'accepted',
        note: 'Mình đồng ý lịch này.',
      });
    assert.equal(acceptRes.status, 200, 'Customer proposal acceptance must succeed');

    const bookingRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({ conversationId: 'CONV-1024' });
    assert.equal(bookingRes.status, 201, 'Booking creation must succeed');
    assert.equal(bookingRes.body?.booking?.id, 'GS-1024');
    assert.equal(bookingRes.body?.booking?.status, 'Chờ cọc 30%');

    // Positive + Defect #1: oversized untrusted X-Forwarded-For must be ignored (201 Created, never 500)
    const bogusXff = 'a'.repeat(2000);
    const createRes1 = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .set('X-Forwarded-For', bogusXff)
      .send({ bookingId: 'GS-1024', type: 'deposit' });

    assert.equal(
      createRes1.status,
      201,
      `POST /api/payments with oversized X-Forwarded-For must return 201 Created, got ${createRes1.status}`,
    );
    const payment1 = createRes1.body?.payment;
    const { parsed: parsedUrl1, txnRef: txnRef1 } = assertCheckoutUrlMatchesPayment(
      payment1.checkoutUrl,
      540000,
    );
    const vnpIpAddr = parsedUrl1.searchParams.get('vnp_IpAddr');
    assert.ok(
      vnpIpAddr === '127.0.0.1' || vnpIpAddr === '::1',
      `vnp_IpAddr must be a valid local IP (127.0.0.1 or ::1), got "${vnpIpAddr?.slice(0, 60)}"`,
    );

    // Confirm payment1 with valid HMAC-SHA512 signed failure (vnp_ResponseCode: '24', vnp_TransactionNo: '14000024')
    const failParams24 = buildSignedVnpReturnParams({
      txnRef: txnRef1,
      amountVnd: 540000,
      responseCode: '24',
      transactionStatus: '02',
      transactionNo: '14000024',
    });

    const failConfirmRes = await request(app)
      .post(`/api/payments/${payment1.id}/confirm`)
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ gatewayParams: failParams24 });

    assert.equal(failConfirmRes.status, 200);
    assert.equal(failConfirmRes.body?.payment?.status, 'failed');

    // Positive: replaying the EXACT same failure must remain idempotent (200)
    const exactReplayRes = await request(app)
      .post(`/api/payments/${payment1.id}/confirm`)
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ gatewayParams: failParams24 });

    assert.equal(
      exactReplayRes.status,
      200,
      'Replaying the exact same failure payload must be idempotent (200)',
    );
    assert.equal(exactReplayRes.body?.payment?.status, 'failed');

    // Defect #2a: replaying a CONFLICTING failure (code '51', transactionNo '14000051') must return 409 CONFLICT
    const conflictingFailParams = buildSignedVnpReturnParams({
      txnRef: txnRef1,
      amountVnd: 540000,
      responseCode: '51',
      transactionStatus: '02',
      transactionNo: '14000051',
    });

    const conflictingReplayRes = await request(app)
      .post(`/api/payments/${payment1.id}/confirm`)
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ gatewayParams: conflictingFailParams });

    assert.equal(
      conflictingReplayRes.status,
      409,
      'Replaying a conflicting failure response code/transactionNo must return 409 CONFLICT',
    );
    assertErrorShape(conflictingReplayRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });

    // Defect #2b: auto-expired failed session (gateway_response_code = NULL, received_after_expiry = FALSE)
    // replaying a signed failure must return 409 CONFLICT (not 200)
    const createRes2 = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1024', type: 'deposit' });

    assert.equal(
      createRes2.status,
      201,
      'Creating 2nd deposit session after 1st failed must succeed',
    );
    const payment2 = createRes2.body?.payment;
    const { txnRef: txnRef2 } = assertCheckoutUrlMatchesPayment(payment2.checkoutUrl, 540000);

    await pool.query(
      `UPDATE payments
       SET expires_at = NOW() - INTERVAL '30 minutes',
           status = 'failed',
           gateway_response_code = NULL,
           gateway_transaction_no = NULL,
           received_after_expiry = FALSE
       WHERE id = $1`,
      [payment2.id],
    );

    const expiredFailReplayRes = await request(app)
      .post(`/api/payments/${payment2.id}/confirm`)
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({
        gatewayParams: buildSignedVnpReturnParams({
          txnRef: txnRef2,
          amountVnd: 540000,
          responseCode: '24',
          transactionStatus: '02',
          transactionNo: '14000025',
        }),
      });

    assert.equal(
      expiredFailReplayRes.status,
      409,
      'Replaying a signed failure against an auto-expired failed payment must return 409 CONFLICT',
    );
    assertErrorShape(expiredFailReplayRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });
  });

  test('S2 every environment variable read by config/env.js is documented in .env.example', async () => {
    const envJsPath = path.resolve(__dirname, '../src/config/env.js');
    const envExamplePath = path.resolve(__dirname, '../.env.example');

    const [envJsSource, envExampleSource] = await Promise.all([
      fs.readFile(envJsPath, 'utf8'),
      fs.readFile(envExamplePath, 'utf8'),
    ]);

    const readVars = new Set();
    const readTrimmedPattern = /readTrimmed\(\s*['"]([A-Z0-9_]+)['"]\s*\)/g;
    for (const match of envJsSource.matchAll(readTrimmedPattern)) {
      readVars.add(match[1]);
    }

    const documentedVars = new Set();
    for (const rawLine of envExampleSource.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const keyMatch = /^([A-Z0-9_]+)\s*=/.exec(line);
      if (keyMatch) {
        documentedVars.add(keyMatch[1]);
      }
    }

    // Positive: required core secrets/config exist in both env.js and .env.example
    assert.ok(readVars.has('JWT_SECRET'), 'config/env.js must read JWT_SECRET');
    assert.ok(readVars.has('DATABASE_URL'), 'config/env.js must read DATABASE_URL');
    assert.ok(documentedVars.has('JWT_SECRET'), '.env.example must document JWT_SECRET');
    assert.ok(documentedVars.has('DATABASE_URL'), '.env.example must document DATABASE_URL');

    // Defect check: no environment variable read by env.js may be missing from .env.example
    const missingVars = [...readVars].filter((name) => !documentedVars.has(name)).sort();
    assert.deepEqual(
      missingVars,
      [],
      `Every env var read by server/src/config/env.js must be documented in server/.env.example (missing: ${missingVars.join(', ')})`,
    );
  });

  test('S4 admin settings rejects unknown fields while preserving superadmin-only access', async () => {
    const superadminToken = await loginToken('superadmin');
    const thaoToken = await loginToken('thao');

    // Positive: superadmin valid PUT /api/admin/settings returns 200
    const validRes = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${superadminToken}`)
      .set('Content-Type', 'application/json')
      .send({
        openingHours: { start: '07:00', end: '21:00' },
        reminderHoursBefore: 12,
      });

    assert.equal(validRes.status, 200, 'Superadmin valid settings update must return 200');
    assert.deepEqual(validRes.body?.settings?.openingHours, { start: '07:00', end: '21:00' });
    assert.equal(validRes.body?.settings?.reminderHoursBefore, 12);

    // Positive (S4 role enforcement): regular admin thao must receive 403 FORBIDDEN
    const forbiddenRes = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({
        openingHours: { start: '08:00', end: '20:00' },
        reminderHoursBefore: 24,
      });

    assert.equal(
      forbiddenRes.status,
      403,
      'Admin thao calling PUT /api/admin/settings must receive 403',
    );
    assertErrorShape(forbiddenRes.body, {
      expectedCode: 'FORBIDDEN',
      expectEmptyFields: true,
    });

    // Defect #1: unknown top-level field extraFlag must be rejected with 400 VALIDATION_ERROR
    const extraTopRes = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${superadminToken}`)
      .set('Content-Type', 'application/json')
      .send({
        openingHours: { start: '07:00', end: '21:00' },
        reminderHoursBefore: 12,
        extraFlag: true,
      });

    assert.equal(
      extraTopRes.status,
      400,
      'Unknown top-level field extraFlag on PUT /api/admin/settings must return 400 VALIDATION_ERROR',
    );
    assertErrorShape(extraTopRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
      expectedFieldKeys: ['extraFlag'],
    });

    // Defect #2: unknown nested field openingHours.extraNested must be rejected with 400 VALIDATION_ERROR
    const extraNestedRes = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${superadminToken}`)
      .set('Content-Type', 'application/json')
      .send({
        openingHours: { start: '07:00', end: '21:00', extraNested: 'x' },
        reminderHoursBefore: 12,
      });

    assert.equal(
      extraNestedRes.status,
      400,
      'Unknown nested field openingHours.extraNested on PUT /api/admin/settings must return 400 VALIDATION_ERROR',
    );
    assertErrorShape(extraNestedRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
    });
    const nestedFields = extraNestedRes.body.error.fields;
    const hasNestedError =
      (typeof nestedFields.extraNested === 'string' &&
        nestedFields.extraNested.trim().length > 0) ||
      (typeof nestedFields['openingHours.extraNested'] === 'string' &&
        nestedFields['openingHours.extraNested'].trim().length > 0);
    assert.ok(
      hasNestedError,
      `Expected field error for extraNested or openingHours.extraNested, got keys: ${Object.keys(nestedFields).join(', ')}`,
    );
  });
});
