import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, beforeEach, describe, test } from 'node:test';
import request from 'supertest';
import app from '../src/app.js';
import env from '../src/config/env.js';
import { pool } from '../src/db/pool.js';
import { seedDatabase } from '../src/db/seed.js';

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

const VNP_TEST_SECRET =
  env.VNP.hashSecret || process.env.VNP_HASH_SECRET || 'test-only-vnpay-hash-secret';
const VNP_TEST_TMN_CODE = env.VNP.tmnCode || process.env.VNP_TMN_CODE || 'DEMO_TMN_CODE';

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

/**
 * Canonical VNPay 2.1.0 HMAC-SHA512 signing helper (offline test double).
 */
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

  const expireDate = parsed.searchParams.get('vnp_ExpireDate');
  assert.match(expireDate || '', /^\d{14}$/, 'checkoutUrl must include 14-digit vnp_ExpireDate');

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

  return { parsed, txnRef, expireDate };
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
  id = 'GS-1024',
  conversationId = 'CONV-1024',
  customerId = 'u-linh',
  date = '2026-10-24',
  makeupStart = '13:00',
  makeupEnd = '14:00',
  makeupStaffId = 'u-mai',
  shootStart = '14:00',
  shootEnd = '16:00',
  photographerId = 'u-tuan',
  roomId = 'room-b',
  status = 'Chờ cọc 30%',
  paymentStatus = 'Chờ cọc 30%',
  depositReserved = false,
} = {}) {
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

async function insertCompetingConfirmedBooking({
  id = 'GS-9001',
  date = '2026-10-24',
  shootStart = '14:00',
  shootEnd = '16:00',
  photographerId = 'u-tuan',
  roomId = 'room-b',
} = {}) {
  await insertPendingBooking({
    id,
    conversationId: null,
    customerId: 'u-customer2',
    date,
    makeupStart: null,
    makeupEnd: null,
    makeupStaffId: null,
    shootStart,
    shootEnd,
    photographerId,
    roomId,
    status: 'Đã đặt lịch',
    paymentStatus: 'Đã cọc 30%',
    depositReserved: false,
  });

  await pool.query(
    `INSERT INTO schedule_blocks (
       block_date, start_time, end_time, resource_type, staff_id, room_id, booking_id, reason
     )
     VALUES
       ($1, $2, $3, 'staff', $4, NULL, $6, $7),
       ($1, $2, $3, 'room', NULL, $5, $6, $7)`,
    [date, shootStart, shootEnd, photographerId, roomId, id, `Booking ${id}`],
  );
}

async function selectPhotosInDb(bookingId, previewIds) {
  for (const previewId of previewIds) {
    await pool.query(
      `INSERT INTO booking_photo_selections (booking_id, preview_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [bookingId, previewId],
    );
  }
}

describe('Payments API (R3, R4, R6, R8 & S4)', () => {
  beforeEach(async () => {
    await seedDatabase();
  });

  after(async () => {
    await pool.end();
  });

  test('R3 deposit and remainder amounts come from the package', async () => {
    await insertPendingBooking({ id: 'GS-1024', conversationId: 'CONV-1024' });
    await selectPhotosInDb('GS-1023', ['PREV-1023-01', 'PREV-1023-02']);

    const linhToken = await loginToken('linh');

    // Client-supplied amount or price on deposit must be rejected (400 VALIDATION_ERROR per 06-payments.md)
    // and never persisted as a 1000 VND payment.
    for (const tamperedBody of [
      { bookingId: 'GS-1024', type: 'deposit', amount: 1000 },
      { bookingId: 'GS-1024', type: 'deposit', price: 1000 },
      { bookingId: 'GS-1023', type: 'remaining', amount: 1000 },
      { bookingId: 'GS-1023', type: 'remaining', price: 1000 },
    ]) {
      const badRes = await request(app)
        .post('/api/payments')
        .set('Authorization', `Bearer ${linhToken}`)
        .set('Content-Type', 'application/json')
        .send(tamperedBody);

      assert.equal(
        badRes.status,
        400,
        `Client-supplied money field must return 400 VALIDATION_ERROR for ${JSON.stringify(tamperedBody)}`,
      );
      const extraField = 'amount' in tamperedBody ? 'amount' : 'price';
      assertErrorShape(badRes.body, {
        expectedCode: 'VALIDATION_ERROR',
        requireFields: true,
        expectedFieldKeys: [extraField],
      });
    }

    const { rows: tamperedRows } = await pool.query('SELECT id FROM payments WHERE amount = 1000');
    assert.equal(
      tamperedRows.length,
      0,
      'No payment with client-supplied amount 1000 may exist in DB',
    );

    // Valid deposit for GS-1024 -> server calculates 30% = 540000 (vnp_Amount=54000000) and 15m expiresAt
    const depositRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1024', type: 'deposit' });

    assert.equal(depositRes.status, 201);
    const depPayment = depositRes.body?.payment;
    assert.ok(isPlainObject(depPayment), 'Response must include payment object');
    assert.equal(depPayment.bookingId, 'GS-1024');
    assert.equal(depPayment.customerId, 'u-linh');
    assert.equal(depPayment.type, 'deposit');
    assert.equal(depPayment.amount, 540000);
    assert.equal(depPayment.status, 'pending');
    assert.equal(depPayment.receivedAfterExpiry, false);
    assert.equal(typeof depPayment.createdAt, 'string');
    assert.equal(typeof depPayment.expiresAt, 'string');
    assert.equal(depPayment.paidAt, null);

    const depCreatedMs = Date.parse(depPayment.createdAt);
    const depExpiresMs = Date.parse(depPayment.expiresAt);
    assert.ok(!Number.isNaN(depCreatedMs) && !Number.isNaN(depExpiresMs));
    const depDiffMs = depExpiresMs - depCreatedMs;
    assert.ok(
      depDiffMs >= 14 * 60 * 1000 && depDiffMs <= 16 * 60 * 1000,
      `Deposit session expiresAt must be ~15 minutes after createdAt, got ${depDiffMs}ms`,
    );

    const { txnRef: depTxnRef } = assertCheckoutUrlMatchesPayment(depPayment.checkoutUrl, 540000);

    const { rows: depDbRows } = await pool.query(
      `SELECT id, amount, status, gateway_txn_ref, expires_at, received_after_expiry
       FROM payments
       WHERE id = $1`,
      [depPayment.id],
    );
    assert.equal(depDbRows.length, 1);
    assert.equal(depDbRows[0].amount, 540000);
    assert.equal(depDbRows[0].status, 'pending');
    assert.equal(depDbRows[0].gateway_txn_ref, depTxnRef);
    assert.ok(depDbRows[0].expires_at !== null, 'payments.expires_at must be stored in DB');
    assert.equal(depDbRows[0].received_after_expiry, false);

    // Duplicate active pending session for same booking & type must return 409 naming HH:MM expiry
    const dupDepositRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1024', type: 'deposit' });

    assert.equal(dupDepositRes.status, 409);
    assertErrorShape(dupDepositRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });
    assert.match(
      dupDepositRes.body.error.message,
      /\b(?:[01]\d|2[0-3]):[0-5]\d\b/,
      '409 message for active pending session must include expiry time in HH:MM format',
    );

    // Valid remainder for GS-1023 -> server calculates 70% = 1260000 (vnp_Amount=126000000)
    const remRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1023', type: 'remaining' });

    assert.equal(remRes.status, 201);
    const remPayment = remRes.body?.payment;
    assert.ok(isPlainObject(remPayment));
    assert.equal(remPayment.bookingId, 'GS-1023');
    assert.equal(remPayment.type, 'remaining');
    assert.equal(remPayment.amount, 1260000);
    assert.equal(remPayment.status, 'pending');
    assert.equal(typeof remPayment.expiresAt, 'string');
    assert.equal(remPayment.receivedAfterExpiry, false);

    const { txnRef: remTxnRef } = assertCheckoutUrlMatchesPayment(remPayment.checkoutUrl, 1260000);

    const { rows: remDbRows } = await pool.query(
      'SELECT amount, gateway_txn_ref, expires_at FROM payments WHERE id = $1',
      [remPayment.id],
    );
    assert.equal(remDbRows.length, 1);
    assert.equal(remDbRows[0].amount, 1260000);
    assert.equal(remDbRows[0].gateway_txn_ref, remTxnRef);
    assert.ok(remDbRows[0].expires_at !== null);
  });

  test('R4 successful deposit re-checks resources, books slot, assigns staff and creates reminder', async () => {
    const linhToken = await loginToken('linh');

    // --- Sub-case 1: Resources are free -> confirm books slot, assigns Mai & Tuấn, schedules 24h reminder ---
    await insertPendingBooking({ id: 'GS-1024', conversationId: 'CONV-1024' });

    const createRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1024', type: 'deposit' });

    assert.equal(createRes.status, 201);
    const payment = createRes.body.payment;
    const { txnRef } = assertCheckoutUrlMatchesPayment(payment.checkoutUrl, 540000);

    const confirmRes = await request(app)
      .post(`/api/payments/${payment.id}/confirm`)
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({
        gatewayParams: buildSignedVnpReturnParams({
          txnRef,
          amountVnd: 540000,
          responseCode: '00',
          transactionStatus: '00',
          transactionNo: '14001024',
        }),
      });

    assert.equal(confirmRes.status, 200);
    assert.equal(confirmRes.body?.payment?.status, 'succeeded');
    assert.equal(confirmRes.body?.payment?.receivedAfterExpiry, false);
    assert.equal(typeof confirmRes.body?.payment?.paidAt, 'string');
    assert.equal(confirmRes.body?.booking?.id, 'GS-1024');
    assert.equal(confirmRes.body?.booking?.status, 'Đã đặt lịch');
    assert.equal(confirmRes.body?.booking?.paymentStatus, 'Đã cọc 30%');
    assert.equal(confirmRes.body?.booking?.depositReserved, false);

    // Verify DB: payment, booking, schedule_blocks, staff_jobs, and 24h reminder before earliest milestone (13:00)
    const { rows: paidRows } = await pool.query(
      `SELECT status, gateway_transaction_no, gateway_response_code, paid_at, received_after_expiry
       FROM payments WHERE id = $1`,
      [payment.id],
    );
    assert.equal(paidRows[0].status, 'succeeded');
    assert.equal(paidRows[0].gateway_transaction_no, '14001024');
    assert.equal(paidRows[0].gateway_response_code, '00');
    assert.ok(paidRows[0].paid_at !== null);
    assert.equal(paidRows[0].received_after_expiry, false);

    const { rows: bookingRows } = await pool.query(
      'SELECT status, payment_status, deposit_reserved FROM bookings WHERE id = $1',
      ['GS-1024'],
    );
    assert.equal(bookingRows[0].status, 'Đã đặt lịch');
    assert.equal(bookingRows[0].payment_status, 'Đã cọc 30%');
    assert.equal(bookingRows[0].deposit_reserved, false);

    const { rows: blockRows } = await pool.query(
      `SELECT resource_type, staff_id, room_id, block_date, start_time, end_time
       FROM schedule_blocks
       WHERE booking_id = $1
       ORDER BY resource_type ASC, start_time ASC`,
      ['GS-1024'],
    );
    assert.equal(blockRows.length, 3, 'Must create 3 schedule_blocks (Mai, Tuấn, Phòng B)');
    assert.ok(
      blockRows.some(
        (b) =>
          b.resource_type === 'staff' &&
          b.staff_id === 'u-mai' &&
          b.block_date === '2026-10-24' &&
          b.start_time === '13:00' &&
          b.end_time === '14:00',
      ),
      'Must block Mai 13:00-14:00 on 2026-10-24',
    );
    assert.ok(
      blockRows.some(
        (b) =>
          b.resource_type === 'staff' &&
          b.staff_id === 'u-tuan' &&
          b.block_date === '2026-10-24' &&
          b.start_time === '14:00' &&
          b.end_time === '16:00',
      ),
      'Must block Tuấn 14:00-16:00 on 2026-10-24',
    );
    assert.ok(
      blockRows.some(
        (b) =>
          b.resource_type === 'room' &&
          b.room_id === 'room-b' &&
          b.block_date === '2026-10-24' &&
          b.start_time === '14:00' &&
          b.end_time === '16:00',
      ),
      'Must block Phòng B 14:00-16:00 on 2026-10-24',
    );

    const { rows: jobRows } = await pool.query(
      `SELECT staff_id, task_type, job_date, start_time, end_time, status
       FROM staff_jobs
       WHERE booking_id = $1
       ORDER BY task_type ASC`,
      ['GS-1024'],
    );
    assert.equal(jobRows.length, 3, 'Must create 3 staff_jobs (Mai makeup, Tuấn shoot, and edit)');

    const makeupJob = jobRows.find((j) => j.task_type === 'makeup');
    const shootJob = jobRows.find((j) => j.task_type === 'shoot');
    const editJob = jobRows.find((j) => j.task_type === 'edit');
    assert.ok(makeupJob, 'Must create makeup job when booking includes makeup');
    assert.ok(shootJob, 'Must create shoot job');
    assert.ok(editJob, 'Must create edit job when booking transitions to Đã đặt lịch (PO #7 Q11)');

    assert.deepEqual(
      {
        staff_id: makeupJob.staff_id,
        task_type: makeupJob.task_type,
        job_date: makeupJob.job_date,
        start_time: makeupJob.start_time,
        end_time: makeupJob.end_time,
        status: makeupJob.status,
      },
      {
        staff_id: 'u-mai',
        task_type: 'makeup',
        job_date: '2026-10-24',
        start_time: '13:00',
        end_time: '14:00',
        status: 'Chưa thực hiện',
      },
    );
    assert.deepEqual(
      {
        staff_id: shootJob.staff_id,
        task_type: shootJob.task_type,
        job_date: shootJob.job_date,
        start_time: shootJob.start_time,
        end_time: shootJob.end_time,
        status: shootJob.status,
      },
      {
        staff_id: 'u-tuan',
        task_type: 'shoot',
        job_date: '2026-10-24',
        start_time: '14:00',
        end_time: '16:00',
        status: 'Chưa thực hiện',
      },
    );
    assert.equal(
      editJob.staff_id,
      'u-tuan',
      'Edit job should be assigned to photographer by default',
    );
    assert.equal(editJob.status, 'Chưa thực hiện');
    assert.ok(editJob.start_time < editJob.end_time, 'Edit job must have valid time range');

    // Booking without makeup (PO #5 Q1): deposit confirmation creates only shoot + edit (2 jobs, no makeup)
    await insertPendingBooking({
      id: 'GS-1026',
      conversationId: null,
      customerId: 'u-linh',
      date: '2026-10-29',
      makeupStart: null,
      makeupEnd: null,
      makeupStaffId: null,
      shootStart: '14:00',
      shootEnd: '16:00',
      photographerId: 'u-tuan',
      roomId: 'room-b',
    });

    const noMakeupCreateRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1026', type: 'deposit' });
    assert.equal(noMakeupCreateRes.status, 201);
    const noMakeupPay = noMakeupCreateRes.body.payment;
    const { txnRef: noMakeupTxnRef } = assertCheckoutUrlMatchesPayment(
      noMakeupPay.checkoutUrl,
      540000,
    );

    const noMakeupConfirmRes = await request(app)
      .post(`/api/payments/${noMakeupPay.id}/confirm`)
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({
        gatewayParams: buildSignedVnpReturnParams({
          txnRef: noMakeupTxnRef,
          amountVnd: 540000,
          responseCode: '00',
          transactionStatus: '00',
          transactionNo: '14001026',
        }),
      });
    assert.equal(noMakeupConfirmRes.status, 200);

    const { rows: noMakeupJobs } = await pool.query(
      `SELECT task_type, staff_id, status FROM staff_jobs WHERE booking_id = $1 ORDER BY task_type ASC`,
      ['GS-1026'],
    );
    assert.deepEqual(
      noMakeupJobs.map((j) => j.task_type),
      ['edit', 'shoot'],
      'Booking without makeup must create only shoot and edit jobs (PO #5 Q1)',
    );
    assert.ok(noMakeupJobs.every((j) => j.status === 'Chưa thực hiện'));

    const { rows: notifRows } = await pool.query(
      `SELECT customer_id, title, message, milestone_at, remind_at, email_status
       FROM notifications
       WHERE booking_id = $1`,
      ['GS-1024'],
    );
    assert.equal(notifRows.length, 1, 'Must create 1 pending reminder notification for GS-1024');
    assert.equal(notifRows[0].customer_id, 'u-linh');
    assert.equal(notifRows[0].email_status, 'pending');
    assert.equal(
      Date.parse(notifRows[0].milestone_at),
      Date.parse('2026-10-24T13:00:00+07:00'),
      'Reminder milestone_at must be earliest milestone (make-up 13:00)',
    );
    assert.equal(
      Date.parse(notifRows[0].remind_at),
      Date.parse('2026-10-23T13:00:00+07:00'),
      'Reminder remind_at must be 24h before earliest milestone (2026-10-23T13:00+07:00)',
    );

    // --- Sub-case 2: Slot taken by another Đã đặt lịch booking before deposit confirm -> 409 + depositReserved ---
    await seedDatabase();
    await insertPendingBooking({ id: 'GS-1024', conversationId: 'CONV-1024' });

    const clashCreateRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1024', type: 'deposit' });
    assert.equal(clashCreateRes.status, 201);
    const clashPayment = clashCreateRes.body.payment;
    const { txnRef: clashTxnRef } = assertCheckoutUrlMatchesPayment(
      clashPayment.checkoutUrl,
      540000,
    );

    // Competing booking takes Tuấn & Phòng B at 14:00-16:00 on 2026-10-24 while Linh is paying
    await insertCompetingConfirmedBooking({
      id: 'GS-9001',
      date: '2026-10-24',
      shootStart: '14:00',
      shootEnd: '16:00',
      photographerId: 'u-tuan',
      roomId: 'room-b',
    });

    const clashConfirmRes = await request(app)
      .post(`/api/payments/${clashPayment.id}/confirm`)
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({
        gatewayParams: buildSignedVnpReturnParams({
          txnRef: clashTxnRef,
          amountVnd: 540000,
          responseCode: '00',
          transactionStatus: '00',
          transactionNo: '14009001',
        }),
      });

    assert.equal(clashConfirmRes.status, 409);
    assertErrorShape(clashConfirmRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });
    assert.match(
      clashConfirmRes.body.error.message,
      /(Tuấn|Phòng B|14:00)/i,
      '409 clash message must explain the conflicting resource/slot',
    );

    const { rows: clashPayDb } = await pool.query(
      'SELECT status, paid_at FROM payments WHERE id = $1',
      [clashPayment.id],
    );
    assert.equal(
      clashPayDb[0].status,
      'succeeded',
      'Payment succeeded at gateway must be recorded',
    );
    assert.ok(clashPayDb[0].paid_at !== null);

    const { rows: clashBookingDb } = await pool.query(
      'SELECT status, payment_status, deposit_reserved FROM bookings WHERE id = $1',
      ['GS-1024'],
    );
    assert.equal(clashBookingDb[0].status, 'Chờ cọc 30%');
    assert.equal(clashBookingDb[0].payment_status, 'Đã cọc 30%');
    assert.equal(clashBookingDb[0].deposit_reserved, true);

    const { rows: clashJobs } = await pool.query(
      'SELECT id FROM staff_jobs WHERE booking_id = $1',
      ['GS-1024'],
    );
    const { rows: clashBlocks } = await pool.query(
      'SELECT id FROM schedule_blocks WHERE booking_id = $1',
      ['GS-1024'],
    );
    const { rows: clashNotifs } = await pool.query(
      'SELECT id FROM notifications WHERE booking_id = $1',
      ['GS-1024'],
    );
    assert.equal(clashJobs.length, 0, 'Clashing deposit must not create staff_jobs');
    assert.equal(clashBlocks.length, 0, 'Clashing deposit must not create schedule_blocks');
    assert.equal(clashNotifs.length, 0, 'Clashing deposit must not create reminder notifications');

    // Cannot create another deposit session while deposit_reserved = true
    const reDepositRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1024', type: 'deposit' });
    assert.equal(reDepositRes.status, 409);
    assertErrorShape(reDepositRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });

    // --- Sub-case 3: Cancelled/failed deposit (vnp_ResponseCode = '24') changes nothing & allows retry ---
    await seedDatabase();
    await insertPendingBooking({ id: 'GS-1024', conversationId: 'CONV-1024' });

    const cancelCreateRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1024', type: 'deposit' });
    assert.equal(cancelCreateRes.status, 201);
    const cancelPayment = cancelCreateRes.body.payment;
    const { txnRef: cancelTxnRef } = assertCheckoutUrlMatchesPayment(
      cancelPayment.checkoutUrl,
      540000,
    );

    const cancelConfirmRes = await request(app)
      .post(`/api/payments/${cancelPayment.id}/confirm`)
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({
        gatewayParams: buildSignedVnpReturnParams({
          txnRef: cancelTxnRef,
          amountVnd: 540000,
          responseCode: '24',
          transactionStatus: '02',
          transactionNo: '0',
        }),
      });

    assert.equal(cancelConfirmRes.status, 200);
    assert.equal(cancelConfirmRes.body?.payment?.status, 'failed');
    assert.equal(cancelConfirmRes.body?.payment?.receivedAfterExpiry, false);
    assert.equal(cancelConfirmRes.body?.booking?.status, 'Chờ cọc 30%');
    assert.equal(cancelConfirmRes.body?.booking?.paymentStatus, 'Chờ cọc 30%');
    assert.equal(cancelConfirmRes.body?.booking?.depositReserved, false);

    const { rows: cancelBookingDb } = await pool.query(
      'SELECT status, payment_status, deposit_reserved FROM bookings WHERE id = $1',
      ['GS-1024'],
    );
    assert.equal(cancelBookingDb[0].status, 'Chờ cọc 30%');
    assert.equal(cancelBookingDb[0].payment_status, 'Chờ cọc 30%');
    assert.equal(cancelBookingDb[0].deposit_reserved, false);

    const { rows: cancelJobs } = await pool.query(
      'SELECT id FROM staff_jobs WHERE booking_id = $1',
      ['GS-1024'],
    );
    const { rows: cancelNotifs } = await pool.query(
      'SELECT id FROM notifications WHERE booking_id = $1',
      ['GS-1024'],
    );
    assert.equal(cancelJobs.length, 0);
    assert.equal(cancelNotifs.length, 0);

    // After failed/cancelled session, customer may immediately initiate a new session
    const retryCreateRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1024', type: 'deposit' });
    assert.equal(retryCreateRes.status, 201);
  });

  test('R6 remainder 70% can only be paid after shoot and photo choice', async () => {
    await insertPendingBooking({ id: 'GS-1024', conversationId: 'CONV-1024' });
    const linhToken = await loginToken('linh');

    // 1. Booking still in Chờ cọc 30% -> 409 CONFLICT
    const beforeDepositRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1024', type: 'remaining' });
    assert.equal(beforeDepositRes.status, 409);
    assertErrorShape(beforeDepositRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });

    // 2. Booking Đã đặt lịch (GS-1021), shoot job still Chưa thực hiện -> 409 CONFLICT
    const beforeShootRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1021', type: 'remaining' });
    assert.equal(beforeShootRes.status, 409);
    assertErrorShape(beforeShootRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });

    // 3. Booking Đã đặt lịch (GS-1021) with shoot job Đang thực hiện (not Hoàn thành) even with preview selected -> 409
    await pool.query(`UPDATE staff_jobs SET status = 'Đang thực hiện' WHERE id = 'JOB-1021-SHOOT'`);
    await pool.query(
      `INSERT INTO booking_previews (
         id, booking_id, file_name, stored_file_name, mime_type, file_size, image_url, uploaded_by
       )
       VALUES (
         'PREV-1021-01', 'GS-1021', 'gs1021-01.jpg', NULL, 'image/jpeg', 102400,
         '/api/bookings/GS-1021/previews/PREV-1021-01/file', 'u-tuan'
       )`,
    );
    await selectPhotosInDb('GS-1021', ['PREV-1021-01']);

    const inProgressShootRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1021', type: 'remaining' });
    assert.equal(inProgressShootRes.status, 409);
    assertErrorShape(inProgressShootRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });

    // 4. Booking Đã đặt lịch (GS-1023), shoot Hoàn thành, previews exist, but 0 photos selected -> 409 CONFLICT
    const beforeChoiceRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1023', type: 'remaining' });
    assert.equal(beforeChoiceRes.status, 409);
    assertErrorShape(beforeChoiceRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });

    // 5. After shoot Hoàn thành AND photos selected -> create remaining (1260000) & confirm succeeds
    await selectPhotosInDb('GS-1023', ['PREV-1023-01', 'PREV-1023-02']);

    const remCreateRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1023', type: 'remaining' });

    assert.equal(remCreateRes.status, 201);
    const remPayment = remCreateRes.body.payment;
    assert.equal(remPayment.amount, 1260000);
    assert.equal(remPayment.type, 'remaining');
    const { txnRef: remTxnRef } = assertCheckoutUrlMatchesPayment(remPayment.checkoutUrl, 1260000);

    const remConfirmRes = await request(app)
      .post(`/api/payments/${remPayment.id}/confirm`)
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({
        gatewayParams: buildSignedVnpReturnParams({
          txnRef: remTxnRef,
          amountVnd: 1260000,
          responseCode: '00',
          transactionStatus: '00',
          transactionNo: '14001023',
        }),
      });

    assert.equal(remConfirmRes.status, 200);
    assert.equal(remConfirmRes.body?.payment?.status, 'succeeded');
    assert.equal(remConfirmRes.body?.booking?.id, 'GS-1023');
    assert.equal(remConfirmRes.body?.booking?.status, 'Đã đặt lịch');
    assert.equal(remConfirmRes.body?.booking?.paymentStatus, 'Đã thanh toán đủ');

    const { rows: bookingDb } = await pool.query(
      'SELECT status, payment_status FROM bookings WHERE id = $1',
      ['GS-1023'],
    );
    assert.equal(bookingDb[0].status, 'Đã đặt lịch');
    assert.equal(bookingDb[0].payment_status, 'Đã thanh toán đủ');
  });

  test('R8 gateway confirmation rejects tampered results and is idempotent', async () => {
    await insertPendingBooking({ id: 'GS-1024', conversationId: 'CONV-1024' });
    const linhToken = await loginToken('linh');

    const createRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1024', type: 'deposit' });

    assert.equal(createRes.status, 201);
    const payment = createRes.body.payment;
    const { txnRef } = assertCheckoutUrlMatchesPayment(payment.checkoutUrl, 540000);

    // 1. Reject unsigned shortcut payload (e.g. { status: 'success' }) -> 400 VALIDATION_ERROR
    const unsignedShortcutRes = await request(app)
      .post(`/api/payments/${payment.id}/confirm`)
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'success' });
    assert.equal(unsignedShortcutRes.status, 400);
    assertErrorShape(unsignedShortcutRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
    });

    // 2. Reject missing vnp_SecureHash -> 400 (VALIDATION_ERROR or INVALID_SIGNATURE)
    const validParams = buildSignedVnpReturnParams({
      txnRef,
      amountVnd: 540000,
      responseCode: '00',
      transactionStatus: '00',
      transactionNo: '14008888',
    });
    const missingSigParams = { ...validParams };
    delete missingSigParams.vnp_SecureHash;

    const missingSigRes = await request(app)
      .post(`/api/payments/${payment.id}/confirm`)
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ gatewayParams: missingSigParams });
    assert.equal(missingSigRes.status, 400);
    assertErrorShape(missingSigRes.body, {
      expectedCode: ['VALIDATION_ERROR', 'INVALID_SIGNATURE'],
    });

    // 3. Reject forged/wrong vnp_SecureHash -> 400 INVALID_SIGNATURE
    const forgedSigRes = await request(app)
      .post(`/api/payments/${payment.id}/confirm`)
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({
        gatewayParams: {
          ...validParams,
          vnp_SecureHash: '0'.repeat(128),
        },
      });
    assert.equal(forgedSigRes.status, 400);
    assertErrorShape(forgedSigRes.body, {
      expectedCode: 'INVALID_SIGNATURE',
    });

    // 4. Reject tampered vnp_Amount (even if re-signed with valid HMAC) -> 409 or 400, DB untouched
    const tamperedAmountRes = await request(app)
      .post(`/api/payments/${payment.id}/confirm`)
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({
        gatewayParams: buildSignedVnpReturnParams({
          txnRef,
          amountVnd: 1000,
          responseCode: '00',
          transactionStatus: '00',
          transactionNo: '14009999',
        }),
      });
    assert.ok(
      tamperedAmountRes.status === 409 || tamperedAmountRes.status === 400,
      `Expected 409 or 400 for tampered vnp_Amount, got ${tamperedAmountRes.status}`,
    );
    assertErrorShape(tamperedAmountRes.body);

    // 5. Reject mismatched vnp_TxnRef -> 409 or 400, DB untouched
    const wrongTxnRefRes = await request(app)
      .post(`/api/payments/${payment.id}/confirm`)
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({
        gatewayParams: buildSignedVnpReturnParams({
          txnRef: 'WRONG-TXN-REF',
          amountVnd: 540000,
          responseCode: '00',
          transactionStatus: '00',
          transactionNo: '14009998',
        }),
      });
    assert.ok(
      wrongTxnRefRes.status === 409 || wrongTxnRefRes.status === 400,
      `Expected 409 or 400 for mismatched vnp_TxnRef, got ${wrongTxnRefRes.status}`,
    );
    assertErrorShape(wrongTxnRefRes.body);

    // Confirm DB is completely untouched after all tampered attempts
    const { rows: preValidPay } = await pool.query(
      'SELECT status, paid_at FROM payments WHERE id = $1',
      [payment.id],
    );
    const { rows: preValidBooking } = await pool.query(
      'SELECT status, payment_status FROM bookings WHERE id = $1',
      ['GS-1024'],
    );
    assert.equal(preValidPay[0].status, 'pending');
    assert.equal(preValidPay[0].paid_at, null);
    assert.equal(preValidBooking[0].status, 'Chờ cọc 30%');
    assert.equal(preValidBooking[0].payment_status, 'Chờ cọc 30%');

    // 6. Positive: valid HMAC-SHA512 confirmation succeeds (200 OK)
    const firstConfirmRes = await request(app)
      .post(`/api/payments/${payment.id}/confirm`)
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ gatewayParams: validParams });

    assert.equal(firstConfirmRes.status, 200);
    assert.equal(firstConfirmRes.body?.payment?.status, 'succeeded');
    assert.equal(firstConfirmRes.body?.booking?.status, 'Đã đặt lịch');
    assert.equal(firstConfirmRes.body?.booking?.paymentStatus, 'Đã cọc 30%');

    // 7. Idempotency: replaying the EXACT same valid VNPay payload a 2nd time returns 200 (never 500)
    // and does NOT duplicate staff_jobs, schedule_blocks, or notifications
    const secondConfirmRes = await request(app)
      .post(`/api/payments/${payment.id}/confirm`)
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ gatewayParams: validParams });

    assert.notEqual(secondConfirmRes.status, 500, 'Duplicate confirmation must never return 500');
    assert.ok(
      secondConfirmRes.status === 200 || secondConfirmRes.status === 409,
      `Expected 200 (or 409) for idempotent replay, got ${secondConfirmRes.status}`,
    );
    if (secondConfirmRes.status === 200) {
      assert.equal(secondConfirmRes.body?.payment?.status, 'succeeded');
      assert.equal(secondConfirmRes.body?.booking?.status, 'Đã đặt lịch');
      assert.equal(secondConfirmRes.body?.booking?.paymentStatus, 'Đã cọc 30%');
    }

    const { rows: jobsAfterReplay } = await pool.query(
      'SELECT COUNT(*)::int AS total FROM staff_jobs WHERE booking_id = $1',
      ['GS-1024'],
    );
    const { rows: blocksAfterReplay } = await pool.query(
      'SELECT COUNT(*)::int AS total FROM schedule_blocks WHERE booking_id = $1',
      ['GS-1024'],
    );
    const { rows: notifsAfterReplay } = await pool.query(
      'SELECT COUNT(*)::int AS total FROM notifications WHERE booking_id = $1',
      ['GS-1024'],
    );
    assert.equal(
      jobsAfterReplay[0].total,
      3,
      'Idempotent replay must not duplicate staff_jobs (makeup, shoot, edit)',
    );
    assert.equal(
      blocksAfterReplay[0].total,
      3,
      'Idempotent replay must not duplicate schedule_blocks',
    );
    assert.equal(
      notifsAfterReplay[0].total,
      1,
      'Idempotent replay must not duplicate notifications',
    );

    // 8. Late confirmation (received after expires_at) -> 409 CONFLICT, failed + received_after_expiry = true, booking unchanged
    await insertPendingBooking({
      id: 'GS-1025',
      conversationId: null,
      customerId: 'u-linh',
      date: '2026-10-29',
      makeupStart: '13:00',
      makeupEnd: '14:00',
      makeupStaffId: 'u-mai',
      shootStart: '14:00',
      shootEnd: '16:00',
      photographerId: 'u-tuan',
      roomId: 'room-b',
    });

    const lateCreateRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1025', type: 'deposit' });
    assert.equal(lateCreateRes.status, 201);
    const latePayment = lateCreateRes.body.payment;
    const { txnRef: lateTxnRef } = assertCheckoutUrlMatchesPayment(latePayment.checkoutUrl, 540000);

    // Force expires_at far in the past (before both APP_NOW and wall clock)
    await pool.query(`UPDATE payments SET expires_at = '2020-01-01T00:00:00Z' WHERE id = $1`, [
      latePayment.id,
    ]);

    const lateConfirmRes = await request(app)
      .post(`/api/payments/${latePayment.id}/confirm`)
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({
        gatewayParams: buildSignedVnpReturnParams({
          txnRef: lateTxnRef,
          amountVnd: 540000,
          responseCode: '00',
          transactionStatus: '00',
          transactionNo: '14007777',
        }),
      });

    assert.equal(lateConfirmRes.status, 409);
    assertErrorShape(lateConfirmRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });

    const { rows: latePayDb } = await pool.query(
      'SELECT status, received_after_expiry FROM payments WHERE id = $1',
      [latePayment.id],
    );
    assert.equal(latePayDb[0].status, 'failed');
    assert.equal(latePayDb[0].received_after_expiry, true);

    const { rows: lateBookingDb } = await pool.query(
      'SELECT status, payment_status, deposit_reserved FROM bookings WHERE id = $1',
      ['GS-1025'],
    );
    assert.equal(lateBookingDb[0].status, 'Chờ cọc 30%');
    assert.equal(lateBookingDb[0].payment_status, 'Chờ cọc 30%');
    assert.equal(lateBookingDb[0].deposit_reserved, false);

    // 9. Gateway cancel/failure does not mutate booking state in DB
    const failCreateRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1025', type: 'deposit' });
    assert.equal(failCreateRes.status, 201);
    const failPayment = failCreateRes.body.payment;
    const { txnRef: failTxnRef } = assertCheckoutUrlMatchesPayment(failPayment.checkoutUrl, 540000);

    const failConfirmRes = await request(app)
      .post(`/api/payments/${failPayment.id}/confirm`)
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({
        gatewayParams: buildSignedVnpReturnParams({
          txnRef: failTxnRef,
          amountVnd: 540000,
          responseCode: '24',
          transactionStatus: '02',
          transactionNo: '0',
        }),
      });

    assert.equal(failConfirmRes.status, 200);
    assert.equal(failConfirmRes.body?.payment?.status, 'failed');
    assert.equal(failConfirmRes.body?.payment?.receivedAfterExpiry, false);

    const { rows: afterFailBookingDb } = await pool.query(
      'SELECT status, payment_status, deposit_reserved FROM bookings WHERE id = $1',
      ['GS-1025'],
    );
    assert.equal(afterFailBookingDb[0].status, 'Chờ cọc 30%');
    assert.equal(afterFailBookingDb[0].payment_status, 'Chờ cọc 30%');
    assert.equal(afterFailBookingDb[0].deposit_reserved, false);
  });

  test('S4 customer2 cannot initiate or confirm payment for GS-1024', async () => {
    await insertPendingBooking({ id: 'GS-1024', conversationId: 'CONV-1024' });
    const [linhToken, customer2Token, thaoToken, maiToken] = await Promise.all([
      loginToken('linh'),
      loginToken('customer2'),
      loginToken('thao'),
      loginToken('mai'),
    ]);

    // 1. Unauthenticated initiate & list -> 401 UNAUTHORIZED
    const unauthCreateRes = await request(app)
      .post('/api/payments')
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1024', type: 'deposit' });
    assert.equal(unauthCreateRes.status, 401);
    assertErrorShape(unauthCreateRes.body, {
      expectedCode: 'UNAUTHORIZED',
      expectEmptyFields: true,
    });

    const unauthListRes = await request(app).get('/api/payments');
    assert.equal(unauthListRes.status, 401);
    assertErrorShape(unauthListRes.body, {
      expectedCode: 'UNAUTHORIZED',
      expectEmptyFields: true,
    });

    // 2. Wrong role boundaries -> 403 FORBIDDEN
    const adminCreateRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1024', type: 'deposit' });
    assert.equal(adminCreateRes.status, 403);
    assertErrorShape(adminCreateRes.body, {
      expectedCode: 'FORBIDDEN',
      expectEmptyFields: true,
    });

    const staffListRes = await request(app)
      .get('/api/payments')
      .set('Authorization', `Bearer ${maiToken}`);
    assert.equal(staffListRes.status, 403);
    assertErrorShape(staffListRes.body, {
      expectedCode: 'FORBIDDEN',
      expectEmptyFields: true,
    });

    // 3. customer2 cannot initiate payment for Linh's GS-1024 -> 403 or 404, DB untouched
    const customer2CreateRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${customer2Token}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1024', type: 'deposit' });
    assert.ok(
      customer2CreateRes.status === 403 || customer2CreateRes.status === 404,
      `Expected 403 or 404 when customer2 initiates GS-1024 payment, got ${customer2CreateRes.status}`,
    );
    assertErrorShape(customer2CreateRes.body, {
      expectedCode: ['FORBIDDEN', 'NOT_FOUND'],
      expectEmptyFields: true,
    });

    const { rows: gs1024PaysBefore } = await pool.query(
      'SELECT id FROM payments WHERE booking_id = $1',
      ['GS-1024'],
    );
    assert.equal(gs1024PaysBefore.length, 0, 'Unauthorized initiate must not create payment rows');

    // 4. Positive: Linh initiates deposit payment for GS-1024 -> 201 Created
    const linhCreateRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ bookingId: 'GS-1024', type: 'deposit' });
    assert.equal(linhCreateRes.status, 201);
    const linhPayment = linhCreateRes.body.payment;
    const { txnRef } = assertCheckoutUrlMatchesPayment(linhPayment.checkoutUrl, 540000);

    // Positive: Linh can inspect her own payment detail and list (scoped to u-linh)
    const linhGetRes = await request(app)
      .get(`/api/payments/${linhPayment.id}`)
      .set('Authorization', `Bearer ${linhToken}`);
    assert.equal(linhGetRes.status, 200);
    assert.equal(linhGetRes.body?.payment?.id, linhPayment.id);

    const linhListRes = await request(app)
      .get('/api/payments')
      .set('Authorization', `Bearer ${linhToken}`);
    assert.equal(linhListRes.status, 200);
    assert.ok(Array.isArray(linhListRes.body?.payments));
    assert.ok(linhListRes.body.payments.every((p) => p.customerId === 'u-linh'));
    assert.equal(
      linhListRes.body.payments.some((p) => p.id === 'PAY-2001-DEP'),
      false,
      'Linh must never see customer2 payments',
    );

    // 5. customer2 list must never include Linh's payments; detail & confirm must return 403/404
    const customer2ListRes = await request(app)
      .get('/api/payments')
      .set('Authorization', `Bearer ${customer2Token}`);
    assert.equal(customer2ListRes.status, 200);
    assert.ok(Array.isArray(customer2ListRes.body?.payments));
    assert.ok(customer2ListRes.body.payments.every((p) => p.customerId === 'u-customer2'));
    assert.equal(
      customer2ListRes.body.payments.some(
        (p) => p.bookingId === 'GS-1024' || p.id === 'PAY-1023-DEP',
      ),
      false,
      'customer2 must never see Linh payments in list',
    );

    const customer2GetRes = await request(app)
      .get(`/api/payments/${linhPayment.id}`)
      .set('Authorization', `Bearer ${customer2Token}`);
    assert.ok(
      customer2GetRes.status === 403 || customer2GetRes.status === 404,
      `Expected 403 or 404 when customer2 reads Linh payment, got ${customer2GetRes.status}`,
    );
    assertErrorShape(customer2GetRes.body, {
      expectedCode: ['FORBIDDEN', 'NOT_FOUND'],
      expectEmptyFields: true,
    });

    const validGatewayParams = buildSignedVnpReturnParams({
      txnRef,
      amountVnd: 540000,
      responseCode: '00',
      transactionStatus: '00',
      transactionNo: '14004444',
    });

    const customer2ConfirmRes = await request(app)
      .post(`/api/payments/${linhPayment.id}/confirm`)
      .set('Authorization', `Bearer ${customer2Token}`)
      .set('Content-Type', 'application/json')
      .send({ gatewayParams: validGatewayParams });
    assert.ok(
      customer2ConfirmRes.status === 403 || customer2ConfirmRes.status === 404,
      `Expected 403 or 404 when customer2 confirms Linh payment, got ${customer2ConfirmRes.status}`,
    );
    assertErrorShape(customer2ConfirmRes.body, {
      expectedCode: ['FORBIDDEN', 'NOT_FOUND'],
      expectEmptyFields: true,
    });

    // 6. Unauthenticated confirm -> 401 UNAUTHORIZED
    const unauthConfirmRes = await request(app)
      .post(`/api/payments/${linhPayment.id}/confirm`)
      .set('Content-Type', 'application/json')
      .send({ gatewayParams: validGatewayParams });
    assert.equal(unauthConfirmRes.status, 401);
    assertErrorShape(unauthConfirmRes.body, {
      expectedCode: 'UNAUTHORIZED',
      expectEmptyFields: true,
    });

    // Confirm GS-1024 payment and booking remain untouched in DB
    const { rows: payAfterS4 } = await pool.query(
      'SELECT status, paid_at FROM payments WHERE id = $1',
      [linhPayment.id],
    );
    const { rows: bookingAfterS4 } = await pool.query(
      'SELECT status, payment_status FROM bookings WHERE id = $1',
      ['GS-1024'],
    );
    assert.equal(payAfterS4[0].status, 'pending');
    assert.equal(payAfterS4[0].paid_at, null);
    assert.equal(bookingAfterS4[0].status, 'Chờ cọc 30%');
    assert.equal(bookingAfterS4[0].payment_status, 'Chờ cọc 30%');
  });
});
