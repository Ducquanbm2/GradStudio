import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import net from 'node:net';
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
const SERVER_ROOT = path.resolve(__dirname, '..');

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

function binaryParser(res, callback) {
  const chunks = [];
  res.on('data', (chunk) => {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  });
  res.on('end', () => {
    callback(null, Buffer.concat(chunks));
  });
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

function extractTxnRef(checkoutUrl) {
  assert.equal(typeof checkoutUrl, 'string', 'checkoutUrl must be a string');
  const parsed = new URL(checkoutUrl);
  const txnRef = parsed.searchParams.get('vnp_TxnRef');
  assert.ok(txnRef && txnRef.trim().length > 0, 'checkoutUrl must include non-empty vnp_TxnRef');
  return txnRef;
}

function extractAddress(commandLine) {
  const angleMatch = /<([^>]+)>/.exec(commandLine);
  if (angleMatch) {
    return angleMatch[1].trim();
  }
  const colonIdx = commandLine.indexOf(':');
  if (colonIdx === -1) {
    return '';
  }
  return commandLine
    .slice(colonIdx + 1)
    .trim()
    .split(/\s+/)[0]
    .replace(/^<|>$/g, '');
}

async function startLocalSmtpServer() {
  const messages = [];
  const sockets = new Set();

  const server = net.createServer((socket) => {
    sockets.add(socket);
    socket.setEncoding('utf8');

    let buffer = '';
    let inData = false;
    let mailFrom = '';
    let rcptTo = [];
    let dataLines = [];

    const writeLine = (line) => {
      if (!socket.destroyed && socket.writable) {
        socket.write(`${line}\r\n`);
      }
    };

    const resetEnvelope = () => {
      mailFrom = '';
      rcptTo = [];
      dataLines = [];
      inData = false;
    };

    writeLine('220 gradstudio.local ESMTP Test');

    socket.on('data', (chunk) => {
      buffer += chunk;

      while (true) {
        const newlineIdx = buffer.indexOf('\n');
        if (newlineIdx === -1) {
          break;
        }

        let line = buffer.slice(0, newlineIdx);
        buffer = buffer.slice(newlineIdx + 1);
        if (line.endsWith('\r')) {
          line = line.slice(0, -1);
        }

        if (inData) {
          if (line === '.') {
            messages.push({
              mailFrom,
              rcptTo: [...rcptTo],
              raw: dataLines.join('\r\n'),
            });
            resetEnvelope();
            writeLine('250 2.0.0 Ok: queued');
          } else {
            dataLines.push(line.startsWith('..') ? line.slice(1) : line);
          }
          continue;
        }

        const upper = line.toUpperCase();
        if (upper.startsWith('EHLO')) {
          writeLine('250-gradstudio.local');
          writeLine('250 8BITMIME');
        } else if (upper.startsWith('HELO')) {
          writeLine('250 gradstudio.local');
        } else if (upper.startsWith('MAIL FROM:')) {
          mailFrom = extractAddress(line);
          rcptTo = [];
          writeLine('250 2.1.0 Ok');
        } else if (upper.startsWith('RCPT TO:')) {
          rcptTo.push(extractAddress(line));
          writeLine('250 2.1.5 Ok');
        } else if (upper === 'DATA') {
          inData = true;
          dataLines = [];
          writeLine('354 End data with <CR><LF>.<CR><LF>');
        } else if (upper === 'RSET') {
          resetEnvelope();
          writeLine('250 2.0.0 Ok');
        } else if (upper === 'NOOP') {
          writeLine('250 2.0.0 Ok');
        } else if (upper === 'QUIT') {
          writeLine('221 2.0.0 Bye');
          socket.end();
          break;
        } else {
          writeLine('500 5.5.2 Command not recognized');
        }
      }
    });

    socket.on('error', () => {});
    socket.on('close', () => {
      sockets.delete(socket);
    });
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve();
    });
  });

  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;

  return {
    port,
    getMessages: () => [...messages],
    close: async () => {
      for (const sock of sockets) {
        sock.destroy();
      }
      sockets.clear();
      await new Promise((resolve) => server.close(() => resolve()));
    },
  };
}

function runRemindersWorker(smtpPort, appNow) {
  return new Promise((resolve, reject) => {
    const childEnv = {
      NODE_ENV: env.NODE_ENV,
      PORT: String(env.PORT),
      DATABASE_URL: env.DATABASE_URL,
      JWT_SECRET: env.JWT_SECRET,
      APP_NOW: appNow,
      SMTP_HOST: '127.0.0.1',
      SMTP_PORT: String(smtpPort),
      SMTP_USER: '',
      SMTP_PASS: '',
      MAIL_FROM: 'no-reply@gradstudio.local',
    };

    const child = spawn(process.execPath, ['src/jobs/reminders.js'], {
      cwd: SERVER_ROOT,
      env: childEnv,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });

    const timeout = setTimeout(() => {
      child.kill('SIGKILL');
      reject(
        new Error(`reminders worker timed out after 15s.\nstdout: ${stdout}\nstderr: ${stderr}`),
      );
    }, 15000);

    child.once('error', (err) => {
      clearTimeout(timeout);
      reject(err);
    });

    child.once('close', (code, signal) => {
      clearTimeout(timeout);
      resolve({ status: code, signal, stdout, stderr });
    });
  });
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

async function agreeProposalOnConv1024(thaoToken, linhToken) {
  const propRes = await request(app)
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
      note: 'Make-up 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B. Lịch chỉ giữ sau khi cọc 30%.',
    });
  assert.equal(propRes.status, 200, `Expected proposal 200, got ${propRes.status}`);

  const acceptRes = await request(app)
    .post('/api/conversations/CONV-1024/proposal/respond')
    .set('Authorization', `Bearer ${linhToken}`)
    .set('Content-Type', 'application/json')
    .send({
      decision: 'accepted',
      note: 'Mình đồng ý khung giờ chiều 24/10 nhé.',
    });
  assert.equal(acceptRes.status, 200, `Expected accept 200, got ${acceptRes.status}`);
  assert.equal(acceptRes.body?.conversation?.status, 'Đã chốt lịch');
  return acceptRes.body.conversation;
}

async function confirmDepositViaApi({
  token,
  bookingId,
  amountVnd = 540000,
  transactionNo = '14002026',
}) {
  const createPayRes = await request(app)
    .post('/api/payments')
    .set('Authorization', `Bearer ${token}`)
    .set('Content-Type', 'application/json')
    .send({ bookingId, type: 'deposit' });
  assert.equal(createPayRes.status, 201, `Deposit creation for ${bookingId} must return 201`);

  const payment = createPayRes.body?.payment;
  assert.ok(isPlainObject(payment));
  const txnRef = extractTxnRef(payment.checkoutUrl);

  const confirmRes = await request(app)
    .post(`/api/payments/${payment.id}/confirm`)
    .set('Authorization', `Bearer ${token}`)
    .set('Content-Type', 'application/json')
    .send({
      gatewayParams: buildSignedVnpReturnParams({
        txnRef,
        amountVnd,
        responseCode: '00',
        transactionStatus: '00',
        transactionNo,
      }),
    });

  return { payment, confirmRes };
}

async function insertPendingBooking({
  id,
  conversationId = null,
  customerId,
  date,
  makeupStart = null,
  makeupEnd = null,
  makeupStaffId = null,
  shootStart,
  shootEnd,
  photographerId,
  roomId,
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
       'Chờ cọc 30%', 'Chờ cọc 30%', FALSE, $12, NULL, NULL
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
      HOLD_POLICY,
    ],
  );
}

describe('PO Business-Rule Alignment (R1, R2, R4, R7, R9 & S5)', () => {
  beforeEach(async () => {
    await seedDatabase();
  });

  after(async () => {
    await pool.end();
  });

  test('R9 reschedule preserves already-sent reminder history and creates a new pending reminder', async () => {
    const thaoToken = await loginToken('thao');
    const linhToken = await loginToken('linh');

    await agreeProposalOnConv1024(thaoToken, linhToken);

    const createBookingRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({ conversationId: 'CONV-1024' });
    assert.equal(createBookingRes.status, 201);
    assert.equal(createBookingRes.body?.booking?.id, 'GS-1024');

    const { confirmRes } = await confirmDepositViaApi({
      token: linhToken,
      bookingId: 'GS-1024',
      transactionNo: '14001024',
    });
    assert.equal(confirmRes.status, 200);
    assert.equal(confirmRes.body?.booking?.status, 'Đã đặt lịch');

    const smtp = await startLocalSmtpServer();
    try {
      const firstRun = await runRemindersWorker(smtp.port, '2026-10-23T14:00');
      assert.equal(
        firstRun.status,
        0,
        `First reminders run must exit 0. stderr: ${firstRun.stderr}`,
      );
      assert.equal(
        smtp.getMessages().length,
        1,
        'First reminders run must deliver exactly 1 email',
      );

      const notifBeforeRes = await request(app)
        .get('/api/notifications?bookingId=GS-1024')
        .set('Authorization', `Bearer ${linhToken}`);
      assert.equal(notifBeforeRes.status, 200);
      assert.equal(notifBeforeRes.body?.notifications?.length, 1);

      const originalNotif = notifBeforeRes.body.notifications[0];
      assert.equal(originalNotif.emailStatus, 'sent');
      assert.ok(originalNotif.emailSentAt !== null, 'Sent reminder must have non-null emailSentAt');
      assert.ok(
        originalNotif.message.includes('24/10/2026'),
        `Reminder message must include shoot date DD/MM/YYYY (24/10/2026), got: ${originalNotif.message}`,
      );

      const rescheduleRes = await request(app)
        .patch('/api/bookings/GS-1024')
        .set('Authorization', `Bearer ${thaoToken}`)
        .set('Content-Type', 'application/json')
        .send({
          action: 'reschedule',
          date: '2026-10-26',
          makeupStart: '13:00',
          makeupEnd: '14:00',
          makeupStaffId: 'u-mai',
          shootStart: '14:00',
          shootEnd: '16:00',
          photographerId: 'u-tuan',
          roomId: 'room-b',
        });
      assert.equal(rescheduleRes.status, 200);
      assert.equal(rescheduleRes.body?.booking?.date, '2026-10-26');

      const notifAfterRes = await request(app)
        .get('/api/notifications?bookingId=GS-1024')
        .set('Authorization', `Bearer ${linhToken}`);
      assert.equal(notifAfterRes.status, 200);

      const notifications = notifAfterRes.body?.notifications || [];
      assert.equal(
        notifications.length,
        2,
        `Rescheduling after sent reminder must preserve old sent row and create a new pending row (expected 2, got ${notifications.length})`,
      );

      const sentRow = notifications.find((n) => n.emailStatus === 'sent');
      const pendingRow = notifications.find((n) => n.emailStatus === 'pending');

      assert.ok(sentRow, 'Must preserve the previously sent reminder row');
      assert.equal(sentRow.emailSentAt, originalNotif.emailSentAt);
      assert.equal(sentRow.milestoneAt, '2026-10-24T13:00:00+07:00');

      assert.ok(pendingRow, 'Must create a new pending reminder row for the rescheduled milestone');
      assert.equal(pendingRow.emailSentAt, null);
      assert.equal(pendingRow.milestoneAt, '2026-10-26T13:00:00+07:00');
      assert.ok(
        pendingRow.message.includes('26/10/2026'),
        `New reminder message must include rescheduled date 26/10/2026, got: ${pendingRow.message}`,
      );

      const secondRun = await runRemindersWorker(smtp.port, '2026-10-25T14:00');
      assert.equal(
        secondRun.status,
        0,
        `Second reminders run must exit 0. stderr: ${secondRun.stderr}`,
      );
      assert.equal(
        smtp.getMessages().length,
        2,
        'Second reminders run must deliver only the new rescheduled reminder (total 2 emails, old sent reminder not resent)',
      );
    } finally {
      await smtp.close();
    }
  });

  test("R7 cancelled booking jobs appear in staff list with bookingStatus='Đã hủy' and reject updates", async () => {
    const tuanToken = await loginToken('tuan');
    const thaoToken = await loginToken('thao');

    const beforeJobsRes = await request(app)
      .get('/api/staff/jobs?date=2026-10-28')
      .set('Authorization', `Bearer ${tuanToken}`);
    assert.equal(beforeJobsRes.status, 200);
    const activeJob = beforeJobsRes.body?.jobs?.find((j) => j.id === 'JOB-1021-SHOOT');
    assert.ok(activeJob, 'JOB-1021-SHOOT must exist before cancellation');
    assert.equal(
      Object.prototype.hasOwnProperty.call(activeJob, 'bookingStatus'),
      false,
      'Active booking job must keep the 12-field schema without bookingStatus',
    );

    const cancelRes = await request(app)
      .patch('/api/bookings/GS-1021')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({
        action: 'cancel',
        cancelReason: 'Khách đổi kế hoạch chụp.',
      });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body?.booking?.status, 'Đã hủy');

    const afterJobsRes = await request(app)
      .get('/api/staff/jobs?date=2026-10-28')
      .set('Authorization', `Bearer ${tuanToken}`);
    assert.equal(afterJobsRes.status, 200);
    const cancelledJob = afterJobsRes.body?.jobs?.find((j) => j.id === 'JOB-1021-SHOOT');
    assert.ok(
      cancelledJob,
      'Cancelled booking job JOB-1021-SHOOT must still appear in GET /api/staff/jobs',
    );
    assert.equal(
      cancelledJob.bookingStatus,
      'Đã hủy',
      'Cancelled booking job must include bookingStatus="Đã hủy"',
    );

    const patchRes = await request(app)
      .patch('/api/staff/jobs/JOB-1021-SHOOT')
      .set('Authorization', `Bearer ${tuanToken}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Đang thực hiện' });
    assert.equal(patchRes.status, 409);
    assertErrorShape(patchRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });
  });

  test('S5 public catalogue sample asset /api/assets/studio.webp serves image/webp and blocks traversal', async () => {
    const assetRes = await request(app)
      .get('/api/assets/studio.webp')
      .buffer(true)
      .parse(binaryParser);

    assert.equal(
      assetRes.status,
      200,
      'Public sample asset /api/assets/studio.webp must return 200 OK',
    );
    assert.ok(
      String(assetRes.headers['content-type'] || '').startsWith('image/webp'),
      `Expected Content-Type starting with image/webp, got ${assetRes.headers['content-type']}`,
    );
    assert.equal(assetRes.headers['x-content-type-options'], 'nosniff');
    assert.ok(Buffer.isBuffer(assetRes.body), 'Asset response body must be binary Buffer');
    assert.ok(assetRes.body.length >= 12, 'WebP asset body must have valid header bytes');
    assert.equal(assetRes.body.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(assetRes.body.subarray(8, 12).toString('ascii'), 'WEBP');

    for (const badPath of ['/api/assets/..%2F..%2Fpackage.json', '/api/assets/nonexistent.webp']) {
      const badRes = await request(app).get(badPath);
      assert.equal(badRes.status, 404, `${badPath} must return 404 NOT_FOUND`);
      assertErrorShape(badRes.body, {
        expectedCode: 'NOT_FOUND',
        expectEmptyFields: true,
      });
    }
  });

  test('R2 completed conversation blocks new messages with 409 while active conversation accepts messages', async () => {
    const linhToken = await loginToken('linh');
    const thaoToken = await loginToken('thao');

    const activeMsgRes = await request(app)
      .post('/api/conversations/CONV-1024/messages')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ content: 'Mình xác nhận muốn đặt lịch chụp tốt nghiệp nhé.' });
    assert.equal(activeMsgRes.status, 201);

    const { rows: beforeCountRows } = await pool.query(
      'SELECT COUNT(*)::int AS count FROM messages WHERE conversation_id = $1',
      ['CONV-1023'],
    );
    const initialCount = beforeCountRows[0].count;

    const linhCompletedRes = await request(app)
      .post('/api/conversations/CONV-1023/messages')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ content: 'Cho mình nhắn thêm vào hội thoại đã hoàn thành.' });
    assert.equal(
      linhCompletedRes.status,
      409,
      'Customer posting to completed conversation CONV-1023 must return 409 CONFLICT',
    );
    assertErrorShape(linhCompletedRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });

    const thaoCompletedRes = await request(app)
      .post('/api/conversations/CONV-1023/messages')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({ content: 'Admin thử nhắn vào hội thoại đã hoàn thành.' });
    assert.equal(
      thaoCompletedRes.status,
      409,
      'Admin posting to completed conversation CONV-1023 must return 409 CONFLICT',
    );
    assertErrorShape(thaoCompletedRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });

    const { rows: afterCountRows } = await pool.query(
      'SELECT COUNT(*)::int AS count FROM messages WHERE conversation_id = $1',
      ['CONV-1023'],
    );
    assert.equal(
      afterCountRows[0].count,
      initialCount,
      'Messages count for completed conversation CONV-1023 must not increase',
    );
  });

  test('R1 ext-makeup requires makeup slot/staff on proposal & booking and catalogue exposes ext-outfit', async () => {
    const catalogueRes = await request(app).get('/api/catalogue');
    assert.equal(catalogueRes.status, 200);

    const extras = catalogueRes.body?.extras || [];
    const makeupExtra = extras.find((e) => e.id === 'ext-makeup');
    const outfitExtra = extras.find((e) => e.id === 'ext-outfit');
    assert.ok(makeupExtra, 'Catalogue must include ext-makeup');
    assert.ok(outfitExtra, 'Catalogue must include ext-outfit');
    assert.equal(outfitExtra.name, 'Thuê trang phục');
    assert.equal(outfitExtra.price, 0);
    assert.equal(outfitExtra.unit, '/lần');

    const thaoToken = await loginToken('thao');
    const linhToken = await loginToken('linh');

    // Negative: CONV-1024 has extra_ids: ['ext-makeup'], proposal omitting makeup must be rejected 400
    const noMakeupPropRes = await request(app)
      .post('/api/conversations/CONV-1024/proposal')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({
        date: '2026-10-24',
        makeupStart: null,
        makeupEnd: null,
        makeupStaffId: null,
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
        note: 'Đề xuất thiếu thông tin make-up dù khách đã chọn ext-makeup.',
      });
    assert.equal(
      noMakeupPropRes.status,
      400,
      'Proposal omitting makeup for conversation with ext-makeup must return 400 VALIDATION_ERROR',
    );
    assertErrorShape(noMakeupPropRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
    });
    assert.ok(
      Boolean(
        noMakeupPropRes.body.error.fields.makeupStaffId ||
        noMakeupPropRes.body.error.fields.makeupStart,
      ),
      'Error fields must mention makeupStaffId or makeupStart',
    );

    // Positive: valid proposal with Mai + Tuấn + Phòng B, Linh accepts -> Đã chốt lịch
    const agreedConv = await agreeProposalOnConv1024(thaoToken, linhToken);
    const acceptedProposalId = agreedConv.proposal?.id;
    assert.ok(acceptedProposalId);

    // Negative: defense-in-depth on POST /api/bookings when accepted proposal lacks makeup despite ext-makeup
    await pool.query(
      `UPDATE proposals
       SET makeup_start = NULL, makeup_end = NULL, makeup_staff_id = NULL
       WHERE id = $1`,
      [acceptedProposalId],
    );

    const noMakeupBookingRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({ conversationId: 'CONV-1024' });
    assert.equal(
      noMakeupBookingRes.status,
      400,
      'POST /api/bookings must return 400 VALIDATION_ERROR if conversation has ext-makeup but proposal lacks makeup',
    );
    assertErrorShape(noMakeupBookingRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
    });
    assert.ok(
      Boolean(
        noMakeupBookingRes.body.error.fields.makeupStaffId ||
        noMakeupBookingRes.body.error.fields.makeupStart,
      ),
      'Booking validation error fields must mention makeupStaffId or makeupStart',
    );

    // Restore valid makeup assignment on the accepted proposal
    await pool.query(
      `UPDATE proposals
       SET makeup_start = '13:00', makeup_end = '14:00', makeup_staff_id = 'u-mai'
       WHERE id = $1`,
      [acceptedProposalId],
    );

    // Positive (PO #3 Q3): adding ext-outfit with same package/date/time keeps 'Đã chốt lịch'
    const addOutfitRes = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({
        packageId: 'pkg-grad-premium',
        preferredDate: '2026-10-24',
        preferredTime: '09:00',
        extraIds: ['ext-makeup', 'ext-outfit'],
        message: 'Mình muốn bổ sung thêm dịch vụ thuê trang phục nhé.',
      });
    assert.equal(addOutfitRes.status, 200);
    assert.equal(
      addOutfitRes.body?.conversation?.status,
      'Đã chốt lịch',
      'Adding ext-outfit must keep conversation status as Đã chốt lịch',
    );
    assert.ok(addOutfitRes.body?.conversation?.extraIds?.includes('ext-outfit'));

    const bookingRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({ conversationId: 'CONV-1024' });
    assert.equal(bookingRes.status, 201);
    assert.equal(bookingRes.body?.booking?.price, 1800000);
    assert.equal(bookingRes.body?.booking?.makeupStaffId, 'u-mai');
  });

  test('R2 customer schedule change invalidates proposal with exact reason and blocks booking with exact message', async () => {
    const thaoToken = await loginToken('thao');
    const linhToken = await loginToken('linh');

    await agreeProposalOnConv1024(thaoToken, linhToken);

    const changeTimeRes = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({
        packageId: 'pkg-grad-premium',
        preferredDate: '2026-10-24',
        preferredTime: '16:00',
        extraIds: ['ext-makeup'],
        message: 'Mình có việc đột xuất, muốn đổi sang 16:00 chiều 24/10 nhé.',
      });
    assert.equal(changeTimeRes.status, 200);
    assert.equal(changeTimeRes.body?.conversation?.status, 'Đang tư vấn');
    assert.equal(changeTimeRes.body?.conversation?.proposal?.status, 'rejected');
    assert.equal(
      changeTimeRes.body?.conversation?.proposal?.invalidationReason,
      'customer_changed_schedule',
      'Invalidated proposal must expose invalidationReason="customer_changed_schedule"',
    );

    const blockedBookingRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({ conversationId: 'CONV-1024' });
    assert.equal(blockedBookingRes.status, 409);
    assertErrorShape(blockedBookingRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });
    assert.ok(
      blockedBookingRes.body.error.message.includes('Khách đã gửi yêu cầu đổi giờ'),
      `Expected booking block message to include "Khách đã gửi yêu cầu đổi giờ", got: ${blockedBookingRes.body.error.message}`,
    );

    // Admin superseding a pending proposal must mark previous proposal with admin_replaced_proposal
    const firstPropRes = await request(app)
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
        note: 'Đề xuất lần 1 sau khi khách xin đổi giờ.',
      });
    assert.equal(firstPropRes.status, 200);
    const firstPropId = firstPropRes.body?.conversation?.proposal?.id;
    assert.ok(firstPropId);
    assert.equal(firstPropRes.body?.conversation?.proposal?.status, 'pending');

    const secondPropRes = await request(app)
      .post('/api/conversations/CONV-1024/proposal')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({
        date: '2026-10-26',
        makeupStart: '13:00',
        makeupEnd: '14:00',
        makeupStaffId: 'u-mai',
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
        note: 'Đề xuất lần 2 thay thế đề xuất trước.',
      });
    assert.equal(secondPropRes.status, 200);
    assert.equal(secondPropRes.body?.conversation?.proposal?.status, 'pending');
    assert.notEqual(secondPropRes.body?.conversation?.proposal?.id, firstPropId);

    const { rows: supersededRows } = await pool.query(
      'SELECT status, invalidation_reason FROM proposals WHERE id = $1',
      [firstPropId],
    );
    assert.equal(supersededRows.length, 1);
    assert.equal(supersededRows[0].status, 'rejected');
    assert.equal(supersededRows[0].invalidation_reason, 'admin_replaced_proposal');
  });

  test('R4 deposit clash persists depositClashReason on booking and clears it after Admin reschedule recovery', async () => {
    const linhToken = await loginToken('linh');
    const customer2Token = await loginToken('customer2');
    const thaoToken = await loginToken('thao');

    // Note: 2026-10-27 14:00-16:00 already has seeded GS-2001 on room-b; use free slot 2026-10-29 14:00-16:00
    // so GS-9201 confirms cleanly (200) and GS-9202 clashes against GS-9201 (409 + depositReserved=true).
    await insertPendingBooking({
      id: 'GS-9201',
      customerId: 'u-linh',
      date: '2026-10-29',
      shootStart: '14:00',
      shootEnd: '16:00',
      photographerId: 'u-tuan',
      roomId: 'room-b',
    });
    await insertPendingBooking({
      id: 'GS-9202',
      customerId: 'u-customer2',
      date: '2026-10-29',
      shootStart: '14:00',
      shootEnd: '16:00',
      photographerId: 'u-tuan',
      roomId: 'room-b',
    });

    const firstConfirm = await confirmDepositViaApi({
      token: linhToken,
      bookingId: 'GS-9201',
      transactionNo: '14009201',
    });
    assert.equal(firstConfirm.confirmRes.status, 200);
    assert.equal(firstConfirm.confirmRes.body?.booking?.status, 'Đã đặt lịch');

    const secondConfirm = await confirmDepositViaApi({
      token: customer2Token,
      bookingId: 'GS-9202',
      transactionNo: '14009202',
    });
    assert.equal(secondConfirm.confirmRes.status, 409);
    assertErrorShape(secondConfirm.confirmRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });

    // Both customer2 and admin thao must see persisted depositClashReason on GS-9202
    for (const [label, token] of [
      ['customer2', customer2Token],
      ['thao', thaoToken],
    ]) {
      const detailRes = await request(app)
        .get('/api/bookings/GS-9202')
        .set('Authorization', `Bearer ${token}`);
      assert.equal(detailRes.status, 200, `GET /api/bookings/GS-9202 as ${label} must return 200`);
      const booking = detailRes.body?.booking;
      assert.equal(booking?.depositReserved, true);
      assert.equal(
        typeof booking?.depositClashReason,
        'string',
        `GET /api/bookings/GS-9202 as ${label} must persist depositClashReason string`,
      );
      assert.ok(booking.depositClashReason.trim().length > 0);
      assert.match(
        booking.depositClashReason,
        /(Tuấn|Phòng B)/i,
        `depositClashReason must mention conflicting resource Tuấn or Phòng B, got: ${booking.depositClashReason}`,
      );
    }

    // Positive: non-reserved booking GS-9201 does NOT include depositClashReason
    const cleanDetailRes = await request(app)
      .get('/api/bookings/GS-9201')
      .set('Authorization', `Bearer ${linhToken}`);
    assert.equal(cleanDetailRes.status, 200);
    assert.equal(cleanDetailRes.body?.booking?.depositReserved, false);
    assert.equal(
      Object.prototype.hasOwnProperty.call(
        cleanDetailRes.body?.booking || {},
        'depositClashReason',
      ),
      false,
      'Non-reserved booking GS-9201 must not expose depositClashReason',
    );

    // Admin reschedules GS-9202 to free slot 2026-10-28 14:00-16:00 -> recovers and clears depositClashReason
    const recoverRes = await request(app)
      .patch('/api/bookings/GS-9202')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({
        action: 'reschedule',
        date: '2026-10-28',
        makeupStart: null,
        makeupEnd: null,
        makeupStaffId: null,
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(recoverRes.status, 200);
    assert.equal(recoverRes.body?.booking?.status, 'Đã đặt lịch');
    assert.equal(recoverRes.body?.booking?.depositReserved, false);
    assert.equal(recoverRes.body?.booking?.depositClashReason, undefined);
  });

  test('R1 catalogue studio.openingHours dynamically reflects updated Superadmin system_settings', async () => {
    const initialRes = await request(app).get('/api/catalogue');
    assert.equal(initialRes.status, 200);
    assert.equal(initialRes.body?.studio?.openingHours, '08:00–20:00');

    const superadminToken = await loginToken('superadmin');
    const updateRes = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${superadminToken}`)
      .set('Content-Type', 'application/json')
      .send({
        openingHours: { start: '07:30', end: '21:00' },
        reminderHoursBefore: 24,
      });
    assert.equal(updateRes.status, 200);

    const afterRes = await request(app).get('/api/catalogue');
    assert.equal(afterRes.status, 200);
    assert.equal(
      afterRes.body?.studio?.openingHours,
      '07:30–21:00',
      'GET /api/catalogue studio.openingHours must dynamically reflect updated system_settings',
    );
  });

  test('R4 optional editStaffId on POST /api/bookings assigns edit job to chosen staff and rejects non-staff', async () => {
    const thaoToken = await loginToken('thao');
    const linhToken = await loginToken('linh');

    await agreeProposalOnConv1024(thaoToken, linhToken);

    // Negative: non-staff editStaffId ('u-linh' is a customer) must return 400 VALIDATION_ERROR on editStaffId
    const badEditStaffRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({
        conversationId: 'CONV-1024',
        editStaffId: 'u-linh',
      });
    assert.equal(badEditStaffRes.status, 400);
    assertErrorShape(badEditStaffRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
      expectedFieldKeys: ['editStaffId'],
    });
    assert.doesNotMatch(
      badEditStaffRes.body.error.fields.editStaffId,
      /không được hỗ trợ/i,
      'editStaffId must be validated as a staff account, not rejected as an unknown field',
    );

    // Positive: valid staff editStaffId ('u-staff3') creates booking and assigns edit job to u-staff3 upon deposit
    const createRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({
        conversationId: 'CONV-1024',
        editStaffId: 'u-staff3',
      });
    assert.equal(
      createRes.status,
      201,
      `Expected 201 Created with valid editStaffId, got ${createRes.status}`,
    );
    const bookingId = createRes.body?.booking?.id;
    assert.ok(bookingId);

    const { confirmRes } = await confirmDepositViaApi({
      token: linhToken,
      bookingId,
      transactionNo: '14009999',
    });
    assert.equal(confirmRes.status, 200);
    assert.equal(confirmRes.body?.booking?.status, 'Đã đặt lịch');

    const { rows: jobs } = await pool.query(
      `SELECT task_type, staff_id
       FROM staff_jobs
       WHERE booking_id = $1
       ORDER BY task_type ASC`,
      [bookingId],
    );
    const byType = new Map(jobs.map((j) => [j.task_type, j.staff_id]));
    assert.equal(byType.get('makeup'), 'u-mai');
    assert.equal(byType.get('shoot'), 'u-tuan');
    assert.equal(byType.get('edit'), 'u-staff3');
  });
});
