import nodemailer from 'nodemailer';
import env from '../config/env.js';
import { query, withTransaction } from '../db/pool.js';

const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;
const TIMEZONE_SUFFIX_PATTERN = /(?:[Zz]|[+-]\d{2}:?\d{2})$/;
const NAIVE_MINUTE_PATTERN = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}$/;
const NAIVE_SECOND_PATTERN = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?$/;
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const SAFE_SMTP_ERROR_CODES = new Set([
  'ECONNECTION',
  'ECONNREFUSED',
  'ETIMEDOUT',
  'ESOCKET',
  'EAUTH',
  'EENVELOPE',
  'EDNS',
  'EMESSAGE',
]);

/**
 * Parses APP_NOW into a Date deterministically regardless of host timezone.
 * Timezone-less strings (e.g. "2026-10-23T14:00") are interpreted in Vietnam time (+07:00).
 */
export function parseAppNow(appNowValue = env.APP_NOW) {
  if (appNowValue instanceof Date && !Number.isNaN(appNowValue.getTime())) {
    return new Date(appNowValue.getTime());
  }

  if (typeof appNowValue !== 'string') {
    return new Date();
  }

  const trimmed = appNowValue.trim();
  if (!trimmed) {
    return new Date();
  }

  let normalized = trimmed;
  if (!TIMEZONE_SUFFIX_PATTERN.test(trimmed)) {
    if (NAIVE_MINUTE_PATTERN.test(trimmed)) {
      normalized = `${trimmed.replace(' ', 'T')}:00+07:00`;
    } else if (NAIVE_SECOND_PATTERN.test(trimmed)) {
      normalized = `${trimmed.replace(' ', 'T')}+07:00`;
    } else if (DATE_ONLY_PATTERN.test(trimmed)) {
      normalized = `${trimmed}T00:00:00+07:00`;
    }
  }

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return new Date();
  }

  return parsed;
}

/**
 * Formats a Date or ISO timestamp into YYYY-MM-DDTHH:mm:ss+07:00.
 * Returns null when value is null or undefined.
 */
export function formatVietnamIso(value) {
  if (value === null || value === undefined) {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const shifted = new Date(date.getTime() + VIETNAM_OFFSET_MS);
  return `${shifted.toISOString().slice(0, 19)}+07:00`;
}

function mapNotificationRow(row) {
  return {
    id: row.id,
    bookingId: row.booking_id,
    customerId: row.customer_id,
    title: row.title,
    message: row.message,
    milestoneAt: formatVietnamIso(row.milestone_at),
    remindAt: formatVietnamIso(row.remind_at),
    emailStatus: row.email_status,
    emailSentAt: formatVietnamIso(row.email_sent_at),
    emailError: row.email_error ?? null,
  };
}

/**
 * Strictly read-only query returning a customer's own notifications,
 * optionally filtered by bookingId, ordered by bookingId DESC, id ASC.
 */
export async function listCustomerNotifications({ customerId, bookingId }) {
  const params = [customerId];
  let sql = `
    SELECT
      id,
      booking_id,
      customer_id,
      title,
      message,
      milestone_at,
      remind_at,
      email_status,
      email_sent_at,
      email_error
    FROM notifications
    WHERE customer_id = $1
  `;

  if (bookingId) {
    params.push(bookingId);
    sql += ' AND booking_id = $2';
  }

  sql += ' ORDER BY booking_id DESC, id ASC';

  const { rows } = await query(sql, params);
  return rows.map(mapNotificationRow);
}

/**
 * Produces a concise, user-safe Vietnamese error message without stack traces or internal paths.
 */
export function sanitizeEmailError(err) {
  const responseCode =
    typeof err?.responseCode === 'number' &&
    Number.isInteger(err.responseCode) &&
    err.responseCode >= 100 &&
    err.responseCode <= 599
      ? err.responseCode
      : null;

  const errorCode =
    typeof err?.code === 'string' && SAFE_SMTP_ERROR_CODES.has(err.code) ? err.code : null;

  let message;
  if (errorCode === 'EAUTH') {
    message = 'Xác thực máy chủ SMTP thất bại.';
  } else if (responseCode !== null) {
    message = `Không thể gửi email nhắc lịch qua SMTP (mã ${responseCode}).`;
  } else if (
    errorCode === 'ECONNECTION' ||
    errorCode === 'ECONNREFUSED' ||
    errorCode === 'ETIMEDOUT' ||
    errorCode === 'ESOCKET' ||
    errorCode === 'EDNS'
  ) {
    message = `Không thể kết nối máy chủ SMTP (${errorCode}).`;
  } else if (errorCode) {
    message = `Không thể gửi email nhắc lịch qua SMTP (${errorCode}).`;
  } else {
    message = 'Không thể gửi email nhắc lịch qua SMTP.';
  }

  return message.slice(0, 500);
}

/**
 * Creates a nodemailer SMTP transport configured strictly from env.SMTP.
 */
export function createSmtpTransport() {
  const options = {
    host: env.SMTP.host || '127.0.0.1',
    port: env.SMTP.port,
    secure: env.SMTP.port === 465,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
  };

  if (env.SMTP.user || env.SMTP.pass) {
    options.auth = {
      user: env.SMTP.user,
      pass: env.SMTP.pass,
    };
  }

  return nodemailer.createTransport(options);
}

function formatDateDdMmYyyy(dateStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
  if (!match) {
    return String(dateStr || '').trim();
  }
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function buildReminderEmailText(row) {
  const earliestTime =
    row.makeup_start && row.makeup_start < row.shoot_start ? row.makeup_start : row.shoot_start;
  const milestoneIso = formatVietnamIso(row.milestone_at);

  const lines = [
    `Xin chào ${row.customer_name},`,
    '',
    `GradStudio nhắc bạn lịch chụp cho booking ${row.booking_id}:`,
    `- Ngày chụp: ${formatDateDdMmYyyy(row.booking_date)}`,
    `- Mốc có mặt sớm nhất: ${earliestTime} (${milestoneIso})`,
    `- Địa điểm: ${row.room_name}`,
    `- Chi tiết lịch: ${row.message}`,
    '',
    'Vui lòng có mặt đúng giờ. Cảm ơn bạn đã tin tưởng GradStudio!',
  ];

  return lines.join('\n');
}

/**
 * Finds all pending reminders for active confirmed bookings within the due window
 * (remind_at <= effectiveNow < milestone_at), claims each row via FOR UPDATE OF n SKIP LOCKED
 * to prevent overlapping-worker duplicates, sends via SMTP, and persists status atomically.
 */
export async function sendDueReminders({ now, transport } = {}) {
  const effectiveNow = parseAppNow(now ?? env.APP_NOW);
  const effectiveNowIso = effectiveNow.toISOString();

  const { rows: candidates } = await query(
    `SELECT n.id
     FROM notifications n
     INNER JOIN bookings b ON b.id = n.booking_id
     WHERE n.email_status = 'pending'
       AND b.status = 'Đã đặt lịch'
       AND n.remind_at <= $1
       AND n.milestone_at > $1
     ORDER BY n.remind_at ASC, n.id ASC`,
    [effectiveNowIso],
  );

  if (candidates.length === 0) {
    return { checked: 0, sent: 0, failed: 0 };
  }

  const mailer = transport ?? createSmtpTransport();
  const createdLocally = !transport;
  let checked = 0;
  let sent = 0;
  let failed = 0;

  try {
    for (const candidate of candidates) {
      const outcome = await withTransaction(async (client) => {
        const { rows } = await client.query(
          `SELECT
             n.id,
             n.booking_id,
             n.customer_id,
             n.title,
             n.message,
             n.milestone_at,
             n.remind_at,
             n.email_status,
             b.booking_date,
             b.makeup_start,
             b.shoot_start,
             b.status AS booking_status,
             u.name AS customer_name,
             u.email AS customer_email,
             r.name AS room_name
           FROM notifications n
           INNER JOIN bookings b ON b.id = n.booking_id
           INNER JOIN users u ON u.id = n.customer_id
           INNER JOIN rooms r ON r.id = b.room_id
           WHERE n.id = $1
             AND n.email_status = 'pending'
             AND b.status = 'Đã đặt lịch'
             AND n.remind_at <= $2
             AND n.milestone_at > $2
           FOR UPDATE OF n SKIP LOCKED`,
          [candidate.id, effectiveNowIso],
        );

        if (rows.length === 0) {
          return 'skipped';
        }

        const row = rows[0];
        const mailOptions = {
          from: env.SMTP.from,
          to: row.customer_email,
          subject: row.title,
          text: buildReminderEmailText(row),
        };

        let mailErr = null;
        try {
          await mailer.sendMail(mailOptions);
        } catch (err) {
          mailErr = err;
        }

        const processedAt = new Date().toISOString();
        if (!mailErr) {
          const result = await client.query(
            `UPDATE notifications
             SET email_status = 'sent',
                 email_sent_at = $1,
                 email_error = NULL,
                 updated_at = $1
             WHERE id = $2
               AND email_status = 'pending'`,
            [processedAt, row.id],
          );
          return result.rowCount === 1 ? 'sent' : 'skipped';
        }

        const safeError = sanitizeEmailError(mailErr);
        const result = await client.query(
          `UPDATE notifications
           SET email_status = 'failed',
               email_sent_at = NULL,
               email_error = $1,
               updated_at = $2
           WHERE id = $3
             AND email_status = 'pending'`,
          [safeError, processedAt, row.id],
        );
        return result.rowCount === 1 ? 'failed' : 'skipped';
      });

      if (outcome === 'sent') {
        checked += 1;
        sent += 1;
      } else if (outcome === 'failed') {
        checked += 1;
        failed += 1;
      }
    }
  } finally {
    if (createdLocally && typeof mailer.close === 'function') {
      mailer.close();
    }
  }

  return {
    checked,
    sent,
    failed,
  };
}

export default {
  parseAppNow,
  formatVietnamIso,
  listCustomerNotifications,
  sanitizeEmailError,
  createSmtpTransport,
  sendDueReminders,
};
