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

function decodeQuotedPrintable(input) {
  const unfolded = input.replace(/=\r?\n/g, '');
  const bytes = [];
  for (let i = 0; i < unfolded.length; i += 1) {
    if (unfolded[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(unfolded.slice(i + 1, i + 3))) {
      bytes.push(Number.parseInt(unfolded.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(unfolded.charCodeAt(i));
    }
  }
  return Buffer.from(bytes).toString('utf8');
}

function decodeRawEmailBody(raw) {
  const sepIdx = raw.search(/\r?\n\r?\n/);
  if (sepIdx === -1) {
    return raw;
  }
  const headers = raw.slice(0, sepIdx);
  const body = raw.slice(sepIdx).replace(/^\r?\n\r?\n/, '');
  const cteMatch = /^Content-Transfer-Encoding:\s*([^\r\n]+)/im.exec(headers);
  const encoding = cteMatch ? cteMatch[1].trim().toLowerCase() : '';
  if (encoding === 'base64') {
    return Buffer.from(body.replace(/\s+/g, ''), 'base64').toString('utf8');
  }
  if (encoding === 'quoted-printable') {
    return decodeQuotedPrintable(body);
  }
  return body;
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

async function confirmPaymentViaApi({
  token,
  bookingId,
  type = 'deposit',
  amountVnd = 540000,
  transactionNo = '14002026',
}) {
  const createPayRes = await request(app)
    .post('/api/payments')
    .set('Authorization', `Bearer ${token}`)
    .set('Content-Type', 'application/json')
    .send({ bookingId, type });
  assert.equal(
    createPayRes.status,
    201,
    `Payment (${type}) creation for ${bookingId} must return 201`,
  );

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

describe('PO Remaining Business-Rule Fixes (R1, R2, R4, R6, R7)', () => {
  beforeEach(async () => {
    await seedDatabase();
  });

  after(async () => {
    await pool.end();
  });

  test('R1 catalogue provides at least one package for class, graduation, and portrait', async () => {
    const res = await request(app).get('/api/catalogue');
    assert.equal(res.status, 200);

    const services = res.body?.services;
    const packages = res.body?.packages;
    assert.ok(Array.isArray(services), 'services must be an array');
    assert.ok(Array.isArray(packages), 'packages must be an array');

    const serviceIds = services.map((s) => s.id);
    for (const id of ['class', 'graduation', 'portrait']) {
      assert.ok(serviceIds.includes(id), `services must include ${id}`);
      const matching = packages.filter((p) => p.serviceId === id);
      assert.ok(
        matching.length >= 1,
        `Expected at least 1 package for service '${id}', found ${matching.length}`,
      );
    }

    const packageIds = new Set(packages.map((p) => p.id));
    for (const expectedPkgId of ['pkg-class-basic', 'pkg-grad-premium', 'pkg-portrait-cv']) {
      assert.ok(packageIds.has(expectedPkgId), `packages must include ${expectedPkgId}`);
    }

    for (const pkg of packages) {
      assert.ok(
        Number.isInteger(pkg.durationHours) && pkg.durationHours > 0,
        `${pkg.id} durationHours > 0`,
      );
      assert.ok(
        Number.isInteger(pkg.editedPhotosLimit) && pkg.editedPhotosLimit > 0,
        `${pkg.id} editedPhotosLimit > 0`,
      );
      assert.ok(Number.isInteger(pkg.price) && pkg.price > 0, `${pkg.id} price > 0`);
      assert.equal(
        pkg.depositAmount,
        Math.round(pkg.price * 0.3),
        `${pkg.id} depositAmount must equal 30% of price`,
      );
      assert.equal(
        pkg.remainingAmount,
        pkg.price - pkg.depositAmount,
        `${pkg.id} remainingAmount must equal price - depositAmount`,
      );
    }
  });

  test('R2 adding ext-outfit on agreed conversation preserves existing ext-makeup', async () => {
    const thaoToken = await loginToken('thao');
    const linhToken = await loginToken('linh');

    await agreeProposalOnConv1024(thaoToken, linhToken);

    const addOutfitRes = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({
        packageId: 'pkg-grad-premium',
        preferredDate: '2026-10-24',
        preferredTime: '09:00',
        extraIds: ['ext-outfit'],
        message: 'Mình muốn bổ sung thêm dịch vụ thuê trang phục cho buổi chụp này nhé.',
      });
    assert.equal(addOutfitRes.status, 200);

    const conv = addOutfitRes.body?.conversation;
    assert.equal(conv?.status, 'Đã chốt lịch');
    assert.ok(Array.isArray(conv?.extraIds), 'conversation.extraIds must be an array');
    assert.ok(
      conv.extraIds.includes('ext-makeup'),
      `Adding ext-outfit must preserve existing ext-makeup, got: ${JSON.stringify(conv.extraIds)}`,
    );
    assert.ok(
      conv.extraIds.includes('ext-outfit'),
      `conversation.extraIds must include ext-outfit, got: ${JSON.stringify(conv.extraIds)}`,
    );
  });

  test('R1 package-inherent makeup (pkg-grad-premium) requires makeup fields even when extraIds is empty', async () => {
    const thaoToken = await loginToken('thao');

    await pool.query(
      `UPDATE conversations
       SET extra_ids = '[]'::jsonb
       WHERE id = 'CONV-1024'`,
    );

    const missingMakeupRes = await request(app)
      .post('/api/conversations/CONV-1024/proposal')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({
        date: '2026-10-29',
        makeupStart: null,
        makeupEnd: null,
        makeupStaffId: null,
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
        note: 'Thử gửi đề xuất thiếu make-up cho gói pkg-grad-premium.',
      });
    assert.equal(
      missingMakeupRes.status,
      400,
      `Expected 400 VALIDATION_ERROR when pkg-grad-premium proposal omits makeup fields, got ${missingMakeupRes.status}`,
    );
    assertErrorShape(missingMakeupRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
    });
    const fieldKeys = Object.keys(missingMakeupRes.body.error.fields);
    assert.ok(
      fieldKeys.includes('makeupStaffId') || fieldKeys.includes('makeupStart'),
      `Expected field error on makeupStaffId or makeupStart, got: ${JSON.stringify(missingMakeupRes.body.error.fields)}`,
    );

    const validMakeupRes = await request(app)
      .post('/api/conversations/CONV-1024/proposal')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({
        date: '2026-10-29',
        makeupStart: '13:00',
        makeupEnd: '14:00',
        makeupStaffId: 'u-mai',
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
        note: 'Đề xuất đầy đủ make-up 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B.',
      });
    assert.equal(validMakeupRes.status, 200);
  });

  test('R4 bookings persist extraIds and expose editStaffId in serialized response', async () => {
    const thaoToken = await loginToken('thao');
    const linhToken = await loginToken('linh');

    const updateExtrasRes = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({
        packageId: 'pkg-grad-premium',
        preferredDate: '2026-10-24',
        preferredTime: '09:00',
        extraIds: ['ext-makeup', 'ext-outfit'],
        message: 'Mình muốn giữ make-up và thêm dịch vụ thuê trang phục nhé.',
      });
    assert.equal(updateExtrasRes.status, 200);

    await agreeProposalOnConv1024(thaoToken, linhToken);

    const createRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({
        conversationId: 'CONV-1024',
        editStaffId: 'u-staff3',
      });
    assert.equal(createRes.status, 201);

    const created = createRes.body?.booking;
    assert.equal(created?.price, 1800000);
    assert.equal(
      created?.editStaffId,
      'u-staff3',
      `Created booking must expose editStaffId === 'u-staff3', got: ${created?.editStaffId}`,
    );
    assert.ok(Array.isArray(created?.extraIds), 'Created booking must include extraIds array');
    assert.ok(
      created.extraIds.includes('ext-makeup'),
      'Created booking extraIds must include ext-makeup',
    );
    assert.ok(
      created.extraIds.includes('ext-outfit'),
      'Created booking extraIds must include ext-outfit',
    );

    const detailRes = await request(app)
      .get(`/api/bookings/${created.id}`)
      .set('Authorization', `Bearer ${linhToken}`);
    assert.equal(detailRes.status, 200);

    const fetched = detailRes.body?.booking;
    assert.equal(fetched?.editStaffId, 'u-staff3');
    assert.ok(Array.isArray(fetched?.extraIds), 'Fetched booking must include extraIds array');
    assert.ok(fetched.extraIds.includes('ext-makeup'));
    assert.ok(fetched.extraIds.includes('ext-outfit'));
  });

  test('R4 depositClashReason includes formatted VND amount alongside conflicting resource', async () => {
    const linhToken = await loginToken('linh');
    const customer2Token = await loginToken('customer2');

    await insertPendingBooking({
      id: 'GS-9301',
      customerId: 'u-linh',
      date: '2026-10-29',
      shootStart: '14:00',
      shootEnd: '16:00',
      photographerId: 'u-tuan',
      roomId: 'room-b',
    });
    await insertPendingBooking({
      id: 'GS-9302',
      customerId: 'u-customer2',
      date: '2026-10-29',
      shootStart: '14:00',
      shootEnd: '16:00',
      photographerId: 'u-tuan',
      roomId: 'room-b',
    });

    const first = await confirmPaymentViaApi({
      token: linhToken,
      bookingId: 'GS-9301',
      type: 'deposit',
      amountVnd: 540000,
      transactionNo: '14009301',
    });
    assert.equal(first.confirmRes.status, 200);
    assert.equal(first.confirmRes.body?.booking?.status, 'Đã đặt lịch');

    const second = await confirmPaymentViaApi({
      token: customer2Token,
      bookingId: 'GS-9302',
      type: 'deposit',
      amountVnd: 540000,
      transactionNo: '14009302',
    });
    assert.equal(second.confirmRes.status, 409);

    const detailRes = await request(app)
      .get('/api/bookings/GS-9302')
      .set('Authorization', `Bearer ${customer2Token}`);
    assert.equal(detailRes.status, 200);

    const booking = detailRes.body?.booking;
    assert.equal(booking?.depositReserved, true);
    assert.equal(typeof booking?.depositClashReason, 'string');
    assert.ok(
      booking.depositClashReason.includes('540.000'),
      `depositClashReason must contain formatted VND amount '540.000', got: ${booking.depositClashReason}`,
    );
    assert.match(
      booking.depositClashReason,
      /(Tuấn|Phòng B)/i,
      `depositClashReason must mention conflicting resource Tuấn or Phòng B, got: ${booking.depositClashReason}`,
    );
  });

  test('R7 conversation exposes bookingStatus for cancelled booking and notifications/email use DD/MM/YYYY', async () => {
    const thaoToken = await loginToken('thao');
    const linhToken = await loginToken('linh');

    // Positive: active unbooked CONV-1024 omits bookingStatus
    const unbookedRes = await request(app)
      .get('/api/conversations/CONV-1024')
      .set('Authorization', `Bearer ${linhToken}`);
    assert.equal(unbookedRes.status, 200);
    assert.equal(unbookedRes.body?.conversation?.bookingId, null);
    assert.equal(unbookedRes.body?.conversation?.bookingStatus, undefined);

    // Create GS-1024 from CONV-1024 and confirm deposit so a reminder due on 2026-10-23T14:00 is created
    await agreeProposalOnConv1024(thaoToken, linhToken);
    const createRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({ conversationId: 'CONV-1024' });
    assert.equal(createRes.status, 201);
    const bookingId = createRes.body?.booking?.id;
    assert.equal(bookingId, 'GS-1024');

    const { confirmRes } = await confirmPaymentViaApi({
      token: linhToken,
      bookingId: 'GS-1024',
      type: 'deposit',
      amountVnd: 540000,
      transactionNo: '14009303',
    });
    assert.equal(confirmRes.status, 200);
    assert.equal(confirmRes.body?.booking?.status, 'Đã đặt lịch');

    // Trigger reminders worker with local SMTP server for due booking on 2026-10-24
    const smtp = await startLocalSmtpServer();
    let decodedEmails = [];
    try {
      const workerResult = await runRemindersWorker(smtp.port, '2026-10-23T14:00');
      assert.equal(
        workerResult.status,
        0,
        `reminders worker must exit 0. stderr: ${workerResult.stderr}`,
      );
      decodedEmails = smtp.getMessages().map((m) => decodeRawEmailBody(m.raw));
    } finally {
      await smtp.close();
    }

    // Cancel GS-1024 as thao -> CONV-1024 stays 'Đã chốt lịch' and exposes bookingStatus: 'Đã hủy'
    const cancelRes = await request(app)
      .patch('/api/bookings/GS-1024')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({
        action: 'cancel',
        cancelReason: 'Khách yêu cầu hủy buổi chụp thử nghiệm.',
      });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body?.booking?.status, 'Đã hủy');

    const convAfterCancelRes = await request(app)
      .get('/api/conversations/CONV-1024')
      .set('Authorization', `Bearer ${linhToken}`);
    assert.equal(convAfterCancelRes.status, 200);
    assert.equal(convAfterCancelRes.body?.conversation?.status, 'Đã chốt lịch');
    assert.equal(
      convAfterCancelRes.body?.conversation?.bookingStatus,
      'Đã hủy',
      `Cancelled booking conversation must expose bookingStatus === 'Đã hủy', got: ${convAfterCancelRes.body?.conversation?.bookingStatus}`,
    );

    // Notifications for seeded GS-1023 must include booking ID and DD/MM/YYYY date
    const notifRes = await request(app)
      .get('/api/notifications?bookingId=GS-1023')
      .set('Authorization', `Bearer ${linhToken}`);
    assert.equal(notifRes.status, 200);
    assert.equal(notifRes.body?.notifications?.length, 1);
    const notifMessage = notifRes.body.notifications[0].message;
    assert.ok(
      notifMessage.includes('GS-1023') && notifMessage.includes('18/10/2026'),
      `GS-1023 notification message must include 'GS-1023' and '18/10/2026', got: ${notifMessage}`,
    );

    // Delivered email for GS-1024 must use DD/MM/YYYY ('24/10/2026') and not raw 'Ngày chụp: 2026-10-24'
    const gs1024Email = decodedEmails.find((text) => text.includes('GS-1024'));
    assert.ok(
      gs1024Email,
      `Expected delivered email for GS-1024, got ${decodedEmails.length} email(s)`,
    );
    assert.ok(
      gs1024Email.includes('24/10/2026'),
      `Delivered email for GS-1024 must include '24/10/2026', got:\n${gs1024Email}`,
    );
    assert.equal(
      gs1024Email.includes('Ngày chụp: 2026-10-24'),
      false,
      `Delivered email must not print raw 'Ngày chụp: 2026-10-24', got:\n${gs1024Email}`,
    );
  });

  test('R1 opening hours error message names the Vietnamese day of week', async () => {
    const thaoToken = await loginToken('thao');

    // Positive: valid slot inside 08:00-20:00 on Saturday 2026-10-24
    const openSlotRes = await request(app)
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
    assert.equal(openSlotRes.status, 200);
    assert.equal(openSlotRes.body?.hasClash, false);

    // Negative: exceeds opening hours on Saturday 2026-10-24 (19:00-21:00)
    const afterHoursRes = await request(app)
      .post('/api/schedule/clash-check')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({
        date: '2026-10-24',
        makeupStart: null,
        makeupEnd: null,
        makeupStaffId: null,
        shootStart: '19:00',
        shootEnd: '21:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(afterHoursRes.status, 200);
    assert.equal(afterHoursRes.body?.hasClash, true);

    const summaryText = String(afterHoursRes.body?.summary ?? '');
    const conflictReasons = Array.isArray(afterHoursRes.body?.conflicts)
      ? afterHoursRes.body.conflicts.map((c) => String(c?.reason ?? '')).join(' | ')
      : '';
    const combinedText = `${summaryText} | ${conflictReasons}`;
    assert.ok(
      combinedText.includes('Thứ Bảy'),
      `Opening hours error for Saturday 2026-10-24 must contain 'Thứ Bảy', got summary='${summaryText}' conflicts='${conflictReasons}'`,
    );
  });

  test('R6 seeded GS-1023 includes JOB-1023-EDIT so full G9-G10 flow succeeds', async () => {
    const thaoToken = await loginToken('thao');
    const linhToken = await loginToken('linh');
    const tuanToken = await loginToken('tuan');

    const jobsRes = await request(app)
      .get('/api/staff/jobs?date=2026-10-18')
      .set('Authorization', `Bearer ${thaoToken}`);
    assert.equal(jobsRes.status, 200);

    const jobs = jobsRes.body?.jobs;
    assert.ok(Array.isArray(jobs), 'jobs must be an array');
    const byId = new Map(jobs.map((j) => [j.id, j]));

    assert.ok(byId.has('JOB-1023-MAKEUP'), 'Must include JOB-1023-MAKEUP');
    assert.ok(byId.has('JOB-1023-SHOOT'), 'Must include JOB-1023-SHOOT');
    assert.ok(byId.has('JOB-1023-EDIT'), 'Seeded GS-1023 must include JOB-1023-EDIT');

    const editJob = byId.get('JOB-1023-EDIT');
    assert.equal(editJob.taskType, 'edit');
    assert.equal(editJob.status, 'Chưa thực hiện');
    assert.equal(editJob.staffId, 'u-tuan');
    assert.equal(editJob.start, '16:00');
    assert.equal(editJob.end, '17:00');

    // Linh saves photo selection
    const selectRes = await request(app)
      .put('/api/bookings/GS-1023/gallery/selection')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({ selectedPhotoIds: ['PREV-1023-01'] });
    assert.equal(selectRes.status, 200);

    // Linh pays and confirms 70% remaining
    const { confirmRes } = await confirmPaymentViaApi({
      token: linhToken,
      bookingId: 'GS-1023',
      type: 'remaining',
      amountVnd: 1260000,
      transactionNo: '14001023',
    });
    assert.equal(confirmRes.status, 200);
    assert.equal(confirmRes.body?.booking?.paymentStatus, 'Đã thanh toán đủ');

    // Tuan completes JOB-1023-EDIT
    const completeEditRes = await request(app)
      .patch('/api/staff/jobs/JOB-1023-EDIT')
      .set('Authorization', `Bearer ${tuanToken}`)
      .set('Content-Type', 'application/json')
      .send({ status: 'Hoàn thành' });
    assert.equal(completeEditRes.status, 200);
    assert.equal(completeEditRes.body?.job?.status, 'Hoàn thành');

    // Thao attaches final link
    const finalLinkRes = await request(app)
      .patch('/api/bookings/GS-1023/final-link')
      .set('Authorization', `Bearer ${thaoToken}`)
      .set('Content-Type', 'application/json')
      .send({ finalLink: 'https://drive.gradstudio.test/final/GS-1023' });
    assert.equal(finalLinkRes.status, 200);
    assert.equal(
      finalLinkRes.body?.booking?.finalLink,
      'https://drive.gradstudio.test/final/GS-1023',
    );

    // Linh receives photos -> Hoàn thành
    const receiveRes = await request(app)
      .post('/api/bookings/GS-1023/receive')
      .set('Authorization', `Bearer ${linhToken}`)
      .set('Content-Type', 'application/json')
      .send({});
    assert.equal(receiveRes.status, 200);
    assert.equal(receiveRes.body?.booking?.status, 'Hoàn thành');
  });
});
