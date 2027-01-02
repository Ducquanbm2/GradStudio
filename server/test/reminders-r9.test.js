import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import app from '../src/app.js';
import env from '../src/config/env.js';
import { pool } from '../src/db/pool.js';
import { seedDatabase } from '../src/db/seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_ROOT = path.resolve(__dirname, '..');

const HOLD_POLICY =
  'Lịch được giữ sau khi thanh toán cọc 30% thành công và hệ thống kiểm tra lại tài nguyên.';
const ISO_WITH_TZ_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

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

function decodeQuotedPrintable(input) {
  const unfolded = input.replace(/=\r?\n/g, '');
  const chunks = [];
  let i = 0;

  while (i < unfolded.length) {
    if (
      unfolded[i] === '=' &&
      i + 2 < unfolded.length &&
      /^[0-9A-Fa-f]{2}$/.test(unfolded.slice(i + 1, i + 3))
    ) {
      chunks.push(Buffer.from([Number.parseInt(unfolded.slice(i + 1, i + 3), 16)]));
      i += 3;
    } else {
      const codePoint = unfolded.codePointAt(i);
      const ch = String.fromCodePoint(codePoint);
      chunks.push(Buffer.from(ch, 'utf8'));
      i += ch.length;
    }
  }

  return Buffer.concat(chunks).toString('utf8');
}

function decodeMimeWords(value) {
  if (typeof value !== 'string' || !value.includes('=?')) {
    return value ?? '';
  }

  // RFC 2047: whitespace between adjacent encoded-words is ignored.
  const compacted = value.replace(/(\?=)[ \t]+(=\?[^?]+\?[BbQq]\?)/g, '$1$2');

  return compacted.replace(
    /=\?([^?]+)\?([BbQq])\?([^?]*)\?=/g,
    (_match, _charset, encoding, text) => {
      if (encoding.toUpperCase() === 'B') {
        return Buffer.from(text, 'base64').toString('utf8');
      }
      return decodeQuotedPrintable(text.replace(/_/g, ' '));
    },
  );
}

function parseMimeHeaders(headerBlock) {
  const unfolded = headerBlock.replace(/\r?\n[ \t]+/g, ' ');
  const headers = {};
  for (const line of unfolded.split(/\r?\n/)) {
    const colonIdx = line.indexOf(':');
    if (colonIdx <= 0) {
      continue;
    }
    const name = line.slice(0, colonIdx).trim().toLowerCase();
    const val = line.slice(colonIdx + 1).trim();
    headers[name] = headers[name] ? `${headers[name]}, ${val}` : val;
  }
  return headers;
}

function decodeMimeEntity(rawEntity) {
  const separatorMatch = /\r?\n\r?\n/.exec(rawEntity);
  if (!separatorMatch) {
    return { headers: {}, decodedBody: rawEntity };
  }

  const headerBlock = rawEntity.slice(0, separatorMatch.index);
  const rawBody = rawEntity.slice(separatorMatch.index + separatorMatch[0].length);
  const headers = parseMimeHeaders(headerBlock);
  const contentType = headers['content-type'] || 'text/plain; charset=utf-8';
  const transferEncoding = (headers['content-transfer-encoding'] || '7bit').trim().toLowerCase();

  const boundaryMatch = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(contentType);
  if (/multipart\//i.test(contentType) && boundaryMatch) {
    const boundary = boundaryMatch[1] || boundaryMatch[2];
    const parts = rawBody.split(`--${boundary}`);
    const decodedParts = [];
    for (const part of parts.slice(1)) {
      const trimmed = part.trim();
      if (!trimmed || trimmed === '--' || trimmed.startsWith('--')) {
        continue;
      }
      const normalizedPart = part.replace(/^\r?\n/, '');
      const decodedPart = decodeMimeEntity(normalizedPart);
      if (decodedPart.decodedBody) {
        decodedParts.push(decodedPart.decodedBody);
      }
    }
    return { headers, decodedBody: decodedParts.join('\n') };
  }

  let decodedBody = rawBody;
  if (transferEncoding === 'base64') {
    decodedBody = Buffer.from(rawBody.replace(/\s+/g, ''), 'base64').toString('utf8');
  } else if (transferEncoding === 'quoted-printable') {
    decodedBody = decodeQuotedPrintable(rawBody);
  }

  return { headers, decodedBody };
}

function parseCapturedSmtpMessage(raw, mailFrom, rcptTo) {
  const { headers, decodedBody } = decodeMimeEntity(raw);
  const subject = decodeMimeWords(headers.subject || '');
  return {
    mailFrom,
    rcptTo: [...rcptTo],
    headers,
    subject,
    decodedBody,
    decodedText: `${subject}\n${decodedBody}`,
    raw,
  };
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

/**
 * Lightweight offline SMTP server built with node:net on 127.0.0.1:0.
 * Supports EHLO/HELO, MAIL FROM, RCPT TO, DATA, RSET, NOOP, QUIT and a toggleable 550 failure mode.
 */
async function startLocalSmtpServer() {
  const messages = [];
  const sockets = new Set();
  let failMode = false;
  let connectionCount = 0;

  const server = net.createServer((socket) => {
    connectionCount += 1;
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
            const raw = dataLines.join('\r\n');
            if (failMode) {
              resetEnvelope();
              writeLine('550 5.1.1 Mailbox unavailable');
            } else {
              messages.push(parseCapturedSmtpMessage(raw, mailFrom, rcptTo));
              resetEnvelope();
              writeLine('250 2.0.0 Ok: queued');
            }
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
          if (failMode) {
            writeLine('550 5.1.1 Mailbox unavailable');
          } else {
            rcptTo.push(extractAddress(line));
            writeLine('250 2.1.5 Ok');
          }
        } else if (upper === 'DATA') {
          if (failMode) {
            writeLine('550 5.1.1 Mailbox unavailable');
          } else {
            inData = true;
            dataLines = [];
            writeLine('354 End data with <CR><LF>.<CR><LF>');
          }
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

    socket.on('error', () => {
      // Ignore client disconnects during tests.
    });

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
    getConnectionCount: () => connectionCount,
    setFailMode: (enabled) => {
      failMode = Boolean(enabled);
    },
    reset: () => {
      messages.length = 0;
      failMode = false;
      connectionCount = 0;
    },
    close: async () => {
      for (const sock of sockets) {
        sock.destroy();
      }
      sockets.clear();
      await new Promise((resolve) => server.close(() => resolve()));
    },
  };
}

function runRemindersWorker(smtpPort, appNow = '2026-10-23T14:00') {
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

async function loginAs(email, password) {
  const res = await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send({ email, password });

  assert.equal(res.status, 200, `Expected login to succeed for ${email}, got ${res.status}`);
  assert.equal(typeof res.body?.token, 'string');
  return res.body.token;
}

async function insertBookingWithReminder({
  id,
  customerId,
  status,
  paymentStatus = 'Đã cọc 30%',
  bookingDate,
  makeupStart = null,
  makeupEnd = null,
  makeupStaffId = null,
  shootStart,
  shootEnd,
  photographerId,
  roomId,
  cancelReason = null,
  notificationId,
  title,
  message,
  milestoneAt,
  remindAt,
  emailStatus = 'pending',
}) {
  await pool.query(
    `INSERT INTO bookings (
       id, conversation_id, customer_id, package_id, shoot_type, edited_photos_limit,
       price, deposit_amount, remaining_amount, booking_date,
       makeup_start, makeup_end, makeup_staff_id,
       shoot_start, shoot_end, photographer_id, room_id,
       status, payment_status, hold_policy, final_link, cancel_reason
     )
     VALUES (
       $1, NULL, $2, 'pkg-grad-premium', 'Tốt nghiệp cá nhân', 30,
       1800000, 540000, 1260000, $3,
       $4, $5, $6,
       $7, $8, $9, $10,
       $11, $12, $13, NULL, $14
     )`,
    [
      id,
      customerId,
      bookingDate,
      makeupStart,
      makeupEnd,
      makeupStaffId,
      shootStart,
      shootEnd,
      photographerId,
      roomId,
      status,
      paymentStatus,
      HOLD_POLICY,
      cancelReason,
    ],
  );

  await pool.query(
    `INSERT INTO notifications (
       id, booking_id, customer_id, title, message, milestone_at, remind_at,
       email_status, email_sent_at, email_error
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NULL, NULL)`,
    [notificationId, id, customerId, title, message, milestoneAt, remindAt, emailStatus],
  );
}

describe('Notifications & Reminders API + SMTP Worker (R9, S4)', () => {
  let smtpServer;

  before(async () => {
    smtpServer = await startLocalSmtpServer();
  });

  beforeEach(async () => {
    await seedDatabase();
    smtpServer.reset();
  });

  after(async () => {
    if (smtpServer) {
      await smtpServer.close();
    }
    await pool.end();
  });

  test('R9 sends due reminder email once via SMTP, syncs notifications, and skips cancelled bookings', async () => {
    await insertBookingWithReminder({
      id: 'GS-1024',
      customerId: 'u-linh',
      status: 'Đã đặt lịch',
      paymentStatus: 'Đã cọc 30%',
      bookingDate: '2026-10-24',
      makeupStart: '13:00',
      makeupEnd: '14:00',
      makeupStaffId: 'u-mai',
      shootStart: '14:00',
      shootEnd: '16:00',
      photographerId: 'u-tuan',
      roomId: 'room-b',
      notificationId: 'N-GS-1024-REMINDER',
      title: 'Nhắc lịch chụp GS-1024',
      message: 'Bạn có lịch make-up với Mai lúc 13:00, chụp với Tuấn lúc 14:00 tại Phòng B.',
      milestoneAt: '2026-10-24T13:00:00+07:00',
      remindAt: '2026-10-23T13:00:00+07:00',
      emailStatus: 'pending',
    });

    await insertBookingWithReminder({
      id: 'GS-1025',
      customerId: 'u-linh',
      status: 'Đã hủy',
      paymentStatus: 'Đã cọc 30%',
      bookingDate: '2026-10-24',
      makeupStart: null,
      makeupEnd: null,
      makeupStaffId: null,
      shootStart: '16:00',
      shootEnd: '18:00',
      photographerId: 'u-tuan',
      roomId: 'room-b',
      cancelReason: 'Khách đổi kế hoạch',
      notificationId: 'N-GS-1025-REMINDER',
      title: 'Nhắc lịch chụp GS-1025',
      message: 'Bạn có lịch chụp với Tuấn lúc 16:00 tại Phòng B.',
      milestoneAt: '2026-10-24T16:00:00+07:00',
      remindAt: '2026-10-23T13:00:00+07:00',
      emailStatus: 'pending',
    });

    // First worker run at APP_NOW=2026-10-23T14:00
    const firstRun = await runRemindersWorker(smtpServer.port, '2026-10-23T14:00');
    assert.equal(
      firstRun.signal,
      null,
      `Worker must exit cleanly without signal: ${firstRun.stderr}`,
    );
    assert.equal(firstRun.status, 0, `Worker must exit with code 0. stderr: ${firstRun.stderr}`);

    const sentEmails = smtpServer.getMessages();
    assert.equal(
      sentEmails.length,
      1,
      `Expected exactly 1 reminder email sent, got ${sentEmails.length}`,
    );

    const email = sentEmails[0];
    assert.ok(
      email.rcptTo.some((addr) => addr.toLowerCase() === 'linh@gradstudio.test'),
      `Expected recipient linh@gradstudio.test, got ${JSON.stringify(email.rcptTo)}`,
    );

    const content = email.decodedText;
    assert.ok(content.includes('GS-1024'), `Email must name booking GS-1024. Got:\n${content}`);
    assert.ok(
      content.includes('13:00') || content.includes('14:00') || content.includes('2026-10-24'),
      `Email must include booking time/date. Got:\n${content}`,
    );
    assert.ok(content.includes('Phòng B'), `Email must name location Phòng B. Got:\n${content}`);

    for (const forbiddenBookingId of ['GS-1025', 'GS-1023', 'GS-1022', 'GS-1021', 'GS-2001']) {
      assert.equal(
        content.includes(forbiddenBookingId),
        false,
        `Email must not belong to ${forbiddenBookingId}`,
      );
    }

    // Verify customer notification API reflects sent status
    const linhToken = await loginAs('linh@gradstudio.test', 'linh-demo');
    const getRes = await request(app)
      .get('/api/notifications?bookingId=GS-1024')
      .set('Authorization', `Bearer ${linhToken}`);

    assert.equal(getRes.status, 200);
    assert.ok(Array.isArray(getRes.body?.notifications));
    assert.equal(getRes.body.notifications.length, 1);

    const notif = getRes.body.notifications[0];
    assert.equal(notif.id, 'N-GS-1024-REMINDER');
    assert.equal(notif.bookingId, 'GS-1024');
    assert.equal(notif.customerId, 'u-linh');
    assert.equal(notif.emailStatus, 'sent');
    assert.equal(typeof notif.emailSentAt, 'string');
    assert.match(notif.emailSentAt, ISO_WITH_TZ_PATTERN);
    assert.ok(
      !Number.isNaN(Date.parse(notif.emailSentAt)),
      'emailSentAt must be a valid ISO timestamp',
    );
    assert.equal(notif.emailError, null);

    // Second worker run must be idempotent (0 duplicate emails)
    const secondRun = await runRemindersWorker(smtpServer.port, '2026-10-23T14:00');
    assert.equal(secondRun.signal, null);
    assert.equal(secondRun.status, 0, `Second worker run must exit 0. stderr: ${secondRun.stderr}`);
    assert.equal(
      smtpServer.getMessages().length,
      1,
      'Re-running reminders worker must not send duplicate emails',
    );

    // Verify cancelled GS-1025 did not transition to sent
    const { rows: cancelledRows } = await pool.query(
      'SELECT email_status, email_sent_at FROM notifications WHERE id = $1',
      ['N-GS-1025-REMINDER'],
    );
    if (cancelledRows.length > 0) {
      assert.notEqual(cancelledRows[0].email_status, 'sent');
      assert.equal(cancelledRows[0].email_sent_at, null);
    }

    // Verify past seeded GS-1023 remained pending (milestone 2026-10-18 < APP_NOW 2026-10-23)
    const { rows: pastRows } = await pool.query(
      'SELECT email_status, email_sent_at, email_error FROM notifications WHERE id = $1',
      ['N-GS-1023-REMINDER'],
    );
    assert.equal(pastRows.length, 1);
    assert.equal(pastRows[0].email_status, 'pending');
    assert.equal(pastRows[0].email_sent_at, null);
    assert.equal(pastRows[0].email_error, null);
  });

  test('R9 records sanitized emailError when SMTP fails and GET notifications stays read-only', async () => {
    await insertBookingWithReminder({
      id: 'GS-1024',
      customerId: 'u-linh',
      status: 'Đã đặt lịch',
      paymentStatus: 'Đã cọc 30%',
      bookingDate: '2026-10-24',
      makeupStart: '13:00',
      makeupEnd: '14:00',
      makeupStaffId: 'u-mai',
      shootStart: '14:00',
      shootEnd: '16:00',
      photographerId: 'u-tuan',
      roomId: 'room-b',
      notificationId: 'N-GS-1024-REMINDER',
      title: 'Nhắc lịch chụp GS-1024',
      message: 'Bạn có lịch make-up với Mai lúc 13:00, chụp với Tuấn lúc 14:00 tại Phòng B.',
      milestoneAt: '2026-10-24T13:00:00+07:00',
      remindAt: '2026-10-23T13:00:00+07:00',
      emailStatus: 'pending',
    });

    smtpServer.setFailMode(true);

    const workerRun = await runRemindersWorker(smtpServer.port, '2026-10-23T14:00');
    assert.equal(workerRun.signal, null);
    assert.equal(
      workerRun.status,
      0,
      `Worker must handle per-message SMTP error gracefully and exit 0. stderr: ${workerRun.stderr}`,
    );
    assert.equal(smtpServer.getMessages().length, 0, 'Failed SMTP delivery must not queue email');

    const linhToken = await loginAs('linh@gradstudio.test', 'linh-demo');

    // Verify GS-1024 recorded failed status with sanitized emailError
    const failedRes = await request(app)
      .get('/api/notifications?bookingId=GS-1024')
      .set('Authorization', `Bearer ${linhToken}`);

    assert.equal(failedRes.status, 200);
    assert.ok(Array.isArray(failedRes.body?.notifications));
    assert.equal(failedRes.body.notifications.length, 1);

    const failedNotif = failedRes.body.notifications[0];
    assert.equal(failedNotif.id, 'N-GS-1024-REMINDER');
    assert.equal(failedNotif.emailStatus, 'failed');
    assert.equal(failedNotif.emailSentAt, null);
    assert.equal(typeof failedNotif.emailError, 'string');
    assert.ok(failedNotif.emailError.trim().length > 0, 'emailError must be non-empty when failed');
    assert.ok(failedNotif.emailError.length <= 500, 'emailError must be <= 500 characters');
    assert.equal(
      failedNotif.emailError.includes('node_modules'),
      false,
      'emailError must not contain node_modules paths',
    );
    assert.equal(
      /\n\s*at\s+/.test(failedNotif.emailError) || /\bat\s+\S+\s*\(/.test(failedNotif.emailError),
      false,
      'emailError must not leak stack traces',
    );

    // Verify GET /api/notifications is strictly read-only (triggers 0 SMTP connections/emails)
    smtpServer.reset();

    const readOnlyRes = await request(app)
      .get('/api/notifications?bookingId=GS-1023')
      .set('Authorization', `Bearer ${linhToken}`);

    assert.equal(readOnlyRes.status, 200);
    assert.ok(Array.isArray(readOnlyRes.body?.notifications));
    assert.equal(readOnlyRes.body.notifications.length, 1);

    const gs1023 = readOnlyRes.body.notifications[0];
    assert.deepEqual(
      Object.keys(gs1023).sort(),
      [
        'bookingId',
        'customerId',
        'emailError',
        'emailSentAt',
        'emailStatus',
        'id',
        'message',
        'milestoneAt',
        'remindAt',
        'title',
      ],
      'Notification response must contain the exact 10 contract fields',
    );
    assert.equal(gs1023.id, 'N-GS-1023-REMINDER');
    assert.equal(gs1023.bookingId, 'GS-1023');
    assert.equal(gs1023.customerId, 'u-linh');
    assert.equal(gs1023.title, 'Nhắc lịch chụp GS-1023');
    assert.equal(
      gs1023.message,
      'Nhắc lịch GS-1023 ngày 18/10/2026: make-up 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B.',
    );
    assert.match(gs1023.milestoneAt, ISO_WITH_TZ_PATTERN);
    assert.equal(Date.parse(gs1023.milestoneAt), Date.parse('2026-10-18T13:00:00+07:00'));
    assert.match(gs1023.remindAt, ISO_WITH_TZ_PATTERN);
    assert.equal(Date.parse(gs1023.remindAt), Date.parse('2026-10-17T13:00:00+07:00'));
    assert.equal(gs1023.emailStatus, 'pending');
    assert.equal(gs1023.emailSentAt, null);
    assert.equal(gs1023.emailError, null);

    assert.equal(smtpServer.getMessages().length, 0, 'GET /api/notifications must send 0 emails');
    assert.equal(
      smtpServer.getConnectionCount(),
      0,
      'GET /api/notifications must not open SMTP connections',
    );

    // Confirm DB state remained untouched by GET calls
    const { rows } = await pool.query(
      `SELECT id, email_status, email_sent_at, email_error
       FROM notifications
       WHERE id = ANY($1::text[])
       ORDER BY id ASC`,
      [['N-GS-1023-REMINDER', 'N-GS-1024-REMINDER']],
    );
    assert.equal(rows.length, 2);
    assert.equal(rows[0].id, 'N-GS-1023-REMINDER');
    assert.equal(rows[0].email_status, 'pending');
    assert.equal(rows[0].email_sent_at, null);
    assert.equal(rows[0].email_error, null);
    assert.equal(rows[1].id, 'N-GS-1024-REMINDER');
    assert.equal(rows[1].email_status, 'failed');
    assert.equal(rows[1].email_sent_at, null);
    assert.ok(typeof rows[1].email_error === 'string' && rows[1].email_error.length > 0);
  });

  test('S4 notifications endpoint enforces customer ownership, role guard and strict query validation', async () => {
    const linhToken = await loginAs('linh@gradstudio.test', 'linh-demo');
    const customer2Token = await loginAs('customer2@gradstudio.test', 'customer2-demo');
    const tuanToken = await loginAs('tuan@gradstudio.test', 'tuan-demo');
    const thaoToken = await loginAs('thao@gradstudio.test', 'thao-demo');
    const superadminToken = await loginAs('superadmin@gradstudio.test', 'superadmin-demo');

    // Positive: Linh gets only her own notifications, sorted bookingId DESC, id ASC
    const linhAllRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${linhToken}`);

    assert.equal(linhAllRes.status, 200);
    assert.ok(Array.isArray(linhAllRes.body?.notifications));
    assert.deepEqual(
      linhAllRes.body.notifications.map((n) => n.id),
      ['N-GS-1023-REMINDER', 'N-GS-1022-REMINDER', 'N-GS-1021-REMINDER'],
    );
    assert.ok(linhAllRes.body.notifications.every((n) => n.customerId === 'u-linh'));
    assert.equal(
      linhAllRes.body.notifications.some((n) => n.id === 'N-GS-2001-REMINDER'),
      false,
      'Linh must never receive customer2 notifications',
    );

    // Positive filter: Linh filters by bookingId=GS-1023
    const linhFilteredRes = await request(app)
      .get('/api/notifications?bookingId=GS-1023')
      .set('Authorization', `Bearer ${linhToken}`);

    assert.equal(linhFilteredRes.status, 200);
    assert.deepEqual(
      linhFilteredRes.body.notifications.map((n) => n.id),
      ['N-GS-1023-REMINDER'],
    );

    // Positive empty: Linh filters by nonexistent bookingId=GS-9999
    const linhEmptyRes = await request(app)
      .get('/api/notifications?bookingId=GS-9999')
      .set('Authorization', `Bearer ${linhToken}`);

    assert.equal(linhEmptyRes.status, 200);
    assert.deepEqual(linhEmptyRes.body, { notifications: [] });

    // Negative S4: customer2 querying Linh's bookingId=GS-1023 gets empty list (no owner leak)
    const customer2CrossRes = await request(app)
      .get('/api/notifications?bookingId=GS-1023')
      .set('Authorization', `Bearer ${customer2Token}`);

    assert.equal(customer2CrossRes.status, 200);
    assert.deepEqual(customer2CrossRes.body, { notifications: [] });

    // Negative S4: customer2 listing notifications gets only u-customer2 records
    const customer2AllRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${customer2Token}`);

    assert.equal(customer2AllRes.status, 200);
    assert.deepEqual(
      customer2AllRes.body.notifications.map((n) => n.id),
      ['N-GS-2001-REMINDER'],
    );
    assert.ok(customer2AllRes.body.notifications.every((n) => n.customerId === 'u-customer2'));

    // Negative S4: staff, admin, superadmin -> 403 FORBIDDEN (One Error Shape, fields: {})
    for (const [label, token] of [
      ['staff (tuan)', tuanToken],
      ['admin (thao)', thaoToken],
      ['superadmin', superadminToken],
    ]) {
      const res = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${token}`);

      assert.equal(res.status, 403, `Expected 403 for ${label}, got ${res.status}`);
      assertErrorShape(res.body, {
        expectedCode: 'FORBIDDEN',
        expectEmptyFields: true,
      });
    }

    // Negative S4: unauthenticated -> 401 UNAUTHORIZED (One Error Shape, fields: {})
    const unauthRes = await request(app).get('/api/notifications');
    assert.equal(unauthRes.status, 401);
    assertErrorShape(unauthRes.body, {
      expectedCode: 'UNAUTHORIZED',
      expectEmptyFields: true,
    });

    // Strict query validation & S1
    const emptyBookingIdRes = await request(app)
      .get('/api/notifications?bookingId=')
      .set('Authorization', `Bearer ${linhToken}`);
    assert.equal(emptyBookingIdRes.status, 400);
    assertErrorShape(emptyBookingIdRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
      expectedFieldKeys: ['bookingId'],
    });

    const dupBookingIdRes = await request(app)
      .get('/api/notifications?bookingId=GS-1023&bookingId=GS-1021')
      .set('Authorization', `Bearer ${linhToken}`);
    assert.equal(dupBookingIdRes.status, 400);
    assertErrorShape(dupBookingIdRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
      expectedFieldKeys: ['bookingId'],
    });

    const unknownQueryRes = await request(app)
      .get('/api/notifications?customerId=u-linh')
      .set('Authorization', `Bearer ${linhToken}`);
    assert.equal(unknownQueryRes.status, 400);
    assertErrorShape(unknownQueryRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
      expectedFieldKeys: ['customerId'],
    });

    const sqliRes = await request(app)
      .get('/api/notifications?bookingId=%27%20OR%20%271%27%3D%271')
      .set('Authorization', `Bearer ${linhToken}`);
    assert.notEqual(sqliRes.status, 500, 'SQLi query parameter must never cause 500');
    assert.equal(sqliRes.status, 400);
    assertErrorShape(sqliRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
      expectedFieldKeys: ['bookingId'],
    });
  });
});
