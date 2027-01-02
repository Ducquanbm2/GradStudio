import crypto from 'node:crypto';
import { query, withTransaction } from '../db/pool.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/appError.js';
import { VNPAY_SESSION_TTL_MS, buildVnpayPaymentUrl, verifyVnpayReturn } from './paymentGateway.js';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export const PAYMENT_TYPES = Object.freeze(['deposit', 'remaining']);
export const PAYMENT_STATUSES = Object.freeze(['pending', 'succeeded', 'failed']);

function toVnIsoString(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const vn = new Date(date.getTime() + VN_OFFSET_MS);
  return `${vn.toISOString().slice(0, 19)}+07:00`;
}

function formatVnHHMM(value) {
  const date = value instanceof Date ? value : new Date(value);
  const vn = new Date(date.getTime() + VN_OFFSET_MS);
  const hh = String(vn.getUTCHours()).padStart(2, '0');
  const mm = String(vn.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatDateDdMmYyyy(dateStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
  if (!match) {
    return String(dateStr || '').trim();
  }
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function buildReminderMessage({
  bookingId,
  bookingDate,
  makeupStart,
  makeupEnd,
  makeupName,
  shootStart,
  shootEnd,
  photographerName,
  roomName,
}) {
  const dateLabel = formatDateDdMmYyyy(bookingDate);
  const body =
    makeupName && makeupStart && makeupEnd
      ? `Nhắc lịch ${bookingId} ngày ${dateLabel}: make-up ${makeupStart}–${makeupEnd} với ${makeupName}, chụp ${shootStart}–${shootEnd} với ${photographerName} tại ${roomName}.`
      : `Nhắc lịch ${bookingId} ngày ${dateLabel}: chụp ${shootStart}–${shootEnd} với ${photographerName} tại ${roomName}.`;
  return body.slice(0, 500);
}

function nextReminderId(bookingId, existingIds) {
  const used = new Set(existingIds || []);
  const idStr = String(bookingId);
  const baseCandidate = `N-${idStr}-REMINDER`;
  if (baseCandidate.length <= 40 && !used.has(baseCandidate)) {
    return baseCandidate;
  }

  if (baseCandidate.length <= 38) {
    for (let n = 2; n < 1000000; n += 1) {
      const candidate = `${baseCandidate}-${n}`;
      if (candidate.length > 40) break;
      if (!used.has(candidate)) {
        return candidate;
      }
    }
  }

  const prefix = `N-${idStr.slice(0, 24)}-R`;
  for (let n = 2; n < 1000000; n += 1) {
    const candidate = `${prefix}-${n}`;
    if (candidate.length <= 40 && !used.has(candidate)) {
      return candidate;
    }
  }
  throw new Error(`Unable to allocate unique reminder notification ID for booking ${idStr}`);
}

function serializePayment(row) {
  return {
    id: row.id,
    bookingId: row.booking_id,
    customerId: row.customer_id,
    packageName: row.package_name,
    type: row.payment_type,
    amount: Number(row.amount),
    status: row.status,
    checkoutUrl: row.checkout_url,
    redirectUrl: row.redirect_url,
    failureReason: row.failure_reason ?? null,
    expiresAt: row.expires_at ? toVnIsoString(row.expires_at) : null,
    receivedAfterExpiry: Boolean(row.received_after_expiry),
    createdAt: toVnIsoString(row.created_at),
    paidAt: row.paid_at ? toVnIsoString(row.paid_at) : null,
  };
}

function serializeBookingSummaryForDetail(row) {
  return {
    id: row.booking_id,
    packageName: row.package_name,
    status: row.booking_status,
    paymentStatus: row.booking_payment_status,
    depositReserved: Boolean(row.booking_deposit_reserved),
    price: Number(row.booking_price),
    depositAmount: Number(row.booking_deposit_amount),
    remainingAmount: Number(row.booking_remaining_amount),
  };
}

function serializeBookingSummaryForConfirm(bookingRow) {
  return {
    id: bookingRow.id,
    status: bookingRow.status,
    paymentStatus: bookingRow.payment_status,
    depositReserved: Boolean(bookingRow.deposit_reserved),
  };
}

function intervalsOverlap(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

function buildGatewayFailureMessage(responseCode) {
  if (responseCode === '24') {
    return 'Khách hàng hủy giao dịch trên cổng thanh toán VNPay (mã 24).';
  }
  return `Giao dịch không thành công từ cổng thanh toán VNPay (mã ${responseCode}).`;
}

function buildRedirectUrl(bookingId, paymentType) {
  return paymentType === 'deposit'
    ? `/my-bookings?bookingId=${bookingId}`
    : `/bookings/${bookingId}/gallery`;
}

async function generatePaymentId(client, bookingId, paymentType) {
  const { rows } = await client.query(`SELECT nextval('seq_payment_num') AS seq`);
  const seq = String(rows[0].seq).padStart(3, '0');
  const bookingToken = bookingId.replace(/[^A-Za-z0-9]/g, '').slice(-8) || 'BK';
  const typeCode = paymentType === 'deposit' ? 'DEP' : 'REM';
  const randHex = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `PAY-${bookingToken}-${typeCode}-${seq}-${randHex}`;
}

async function detectDepositClashes(client, booking) {
  const clashes = [];

  // Load names of resources involved in this booking so clash reasons are clear and specific.
  const staffIds = [booking.photographer_id];
  if (booking.makeup_staff_id) {
    staffIds.push(booking.makeup_staff_id);
  }

  const [{ rows: staffRows }, { rows: roomRows }] = await Promise.all([
    client.query('SELECT id, name FROM users WHERE id = ANY($1::varchar[])', [staffIds]),
    client.query('SELECT id, name FROM rooms WHERE id = $1', [booking.room_id]),
  ]);

  const staffNameById = new Map(staffRows.map((r) => [r.id, r.name]));
  const roomName = roomRows[0]?.name || booking.room_id;

  // 1. Check schedule_blocks (both manual busy intervals with booking_id IS NULL and active Đã đặt lịch bookings)
  const { rows: blockRows } = await client.query(
    `SELECT sb.resource_type, sb.staff_id, sb.room_id, sb.start_time, sb.end_time, sb.reason
     FROM schedule_blocks sb
     LEFT JOIN bookings ob ON ob.id = sb.booking_id
     WHERE sb.block_date = $1
       AND (sb.booking_id IS NULL OR (sb.booking_id <> $2 AND ob.status = 'Đã đặt lịch'))`,
    [booking.booking_date, booking.id],
  );

  const seenClashes = new Set();
  const addClash = (key, text) => {
    if (!seenClashes.has(key)) {
      seenClashes.add(key);
      clashes.push(text);
    }
  };

  const checkAgainstInterval = (resourceType, resourceId, busyStart, busyEnd) => {
    if (
      resourceType === 'staff' &&
      booking.makeup_staff_id &&
      booking.makeup_start &&
      booking.makeup_end &&
      resourceId === booking.makeup_staff_id &&
      intervalsOverlap(booking.makeup_start, booking.makeup_end, busyStart, busyEnd)
    ) {
      const name = staffNameById.get(booking.makeup_staff_id) || booking.makeup_staff_id;
      addClash(
        `staff:${resourceId}:${busyStart}-${busyEnd}`,
        `${name} bận ${busyStart}–${busyEnd}`,
      );
    }

    if (
      resourceType === 'staff' &&
      resourceId === booking.photographer_id &&
      intervalsOverlap(booking.shoot_start, booking.shoot_end, busyStart, busyEnd)
    ) {
      const name = staffNameById.get(booking.photographer_id) || booking.photographer_id;
      addClash(
        `staff:${resourceId}:${busyStart}-${busyEnd}`,
        `${name} bận ${busyStart}–${busyEnd}`,
      );
    }

    if (
      resourceType === 'room' &&
      resourceId === booking.room_id &&
      intervalsOverlap(booking.shoot_start, booking.shoot_end, busyStart, busyEnd)
    ) {
      addClash(
        `room:${resourceId}:${busyStart}-${busyEnd}`,
        `${roomName} bận ${busyStart}–${busyEnd}`,
      );
    }
  };

  for (const block of blockRows) {
    const resourceId = block.resource_type === 'staff' ? block.staff_id : block.room_id;
    checkAgainstInterval(block.resource_type, resourceId, block.start_time, block.end_time);
  }

  // 2. Also cross-check confirmed bookings directly on the same date (defensive against missing schedule_blocks)
  const { rows: confirmedBookings } = await client.query(
    `SELECT id, makeup_staff_id, makeup_start, makeup_end, photographer_id, shoot_start, shoot_end, room_id
     FROM bookings
     WHERE booking_date = $1
       AND id <> $2
       AND status = 'Đã đặt lịch'`,
    [booking.booking_date, booking.id],
  );

  for (const other of confirmedBookings) {
    if (other.makeup_staff_id && other.makeup_start && other.makeup_end) {
      checkAgainstInterval('staff', other.makeup_staff_id, other.makeup_start, other.makeup_end);
    }
    checkAgainstInterval('staff', other.photographer_id, other.shoot_start, other.shoot_end);
    checkAgainstInterval('room', other.room_id, other.shoot_start, other.shoot_end);
  }

  return {
    clashes,
    staffNameById,
    roomName,
  };
}

async function createBookingOperationalRecords(client, booking, { staffNameById, roomName }) {
  const bookingSuffix = booking.id.startsWith('GS-') ? booking.id.slice(3) : booking.id;

  // 1. Schedule blocks (idempotent guard)
  const { rows: existingBlocks } = await client.query(
    'SELECT COUNT(*)::int AS total FROM schedule_blocks WHERE booking_id = $1',
    [booking.id],
  );

  if (existingBlocks[0].total === 0) {
    if (booking.makeup_staff_id && booking.makeup_start && booking.makeup_end) {
      await client.query(
        `INSERT INTO schedule_blocks (
           block_date, start_time, end_time, resource_type, staff_id, room_id, booking_id, reason
         )
         VALUES ($1, $2, $3, 'staff', $4, NULL, $5, $6)`,
        [
          booking.booking_date,
          booking.makeup_start,
          booking.makeup_end,
          booking.makeup_staff_id,
          booking.id,
          `Booking ${booking.id}`,
        ],
      );
    }

    await client.query(
      `INSERT INTO schedule_blocks (
         block_date, start_time, end_time, resource_type, staff_id, room_id, booking_id, reason
       )
       VALUES
         ($1, $2, $3, 'staff', $4, NULL, $6, $7),
         ($1, $2, $3, 'room', NULL, $5, $6, $7)`,
      [
        booking.booking_date,
        booking.shoot_start,
        booking.shoot_end,
        booking.photographer_id,
        booking.room_id,
        booking.id,
        `Booking ${booking.id}`,
      ],
    );
  }

  // 2. Staff jobs (anti-duplicate check per booking_id + task_type)
  const { rows: existingJobRows } = await client.query(
    'SELECT task_type FROM staff_jobs WHERE booking_id = $1',
    [booking.id],
  );
  const existingTaskTypes = new Set(existingJobRows.map((r) => r.task_type));

  if (
    booking.makeup_staff_id &&
    booking.makeup_start &&
    booking.makeup_end &&
    !existingTaskTypes.has('makeup')
  ) {
    await client.query(
      `INSERT INTO staff_jobs (
         id, booking_id, staff_id, task_type, title, job_date, start_time, end_time,
         location, status
       )
       VALUES ($1, $2, $3, 'makeup', $4, $5, $6, $7, $8, 'Chưa thực hiện')
       ON CONFLICT (id) DO NOTHING`,
      [
        `JOB-${bookingSuffix}-MAKEUP`,
        booking.id,
        booking.makeup_staff_id,
        'Make-up tốt nghiệp',
        booking.booking_date,
        booking.makeup_start,
        booking.makeup_end,
        roomName,
      ],
    );
  }

  if (!existingTaskTypes.has('shoot')) {
    await client.query(
      `INSERT INTO staff_jobs (
         id, booking_id, staff_id, task_type, title, job_date, start_time, end_time,
         location, status
       )
       VALUES ($1, $2, $3, 'shoot', $4, $5, $6, $7, $8, 'Chưa thực hiện')
       ON CONFLICT (id) DO NOTHING`,
      [
        `JOB-${bookingSuffix}-SHOOT`,
        booking.id,
        booking.photographer_id,
        'Chụp ảnh tốt nghiệp',
        booking.booking_date,
        booking.shoot_start,
        booking.shoot_end,
        roomName,
      ],
    );
  }

  if (!existingTaskTypes.has('edit')) {
    const editStaffId = booking.edit_staff_id || booking.photographer_id;
    await client.query(
      `INSERT INTO staff_jobs (
         id, booking_id, staff_id, task_type, title, job_date, start_time, end_time,
         location, status
       )
       VALUES ($1, $2, $3, 'edit', $4, $5, $6, $7, $8, 'Chưa thực hiện')
       ON CONFLICT (id) DO NOTHING`,
      [
        `JOB-${bookingSuffix}-EDIT`,
        booking.id,
        editStaffId,
        'Chỉnh ảnh tốt nghiệp',
        booking.booking_date,
        booking.shoot_start,
        booking.shoot_end,
        roomName,
      ],
    );
  }

  // 3. Pending reminder notification using system_settings.reminder_hours_before (default 24h)
  const { rows: settingRows } = await client.query(
    'SELECT reminder_hours_before FROM system_settings WHERE id = 1',
  );
  const leadHours = Number(settingRows[0]?.reminder_hours_before) || 24;

  const earliestStart =
    booking.makeup_start && booking.makeup_start < booking.shoot_start
      ? booking.makeup_start
      : booking.shoot_start;

  const milestoneIso = `${booking.booking_date}T${earliestStart}:00+07:00`;
  const milestoneMs = Date.parse(milestoneIso);
  const remindDate = new Date(milestoneMs - leadHours * 3600 * 1000);

  const makeupName = booking.makeup_staff_id
    ? staffNameById.get(booking.makeup_staff_id) || booking.makeup_staff_id
    : null;
  const photographerName = staffNameById.get(booking.photographer_id) || booking.photographer_id;

  const reminderMessage = buildReminderMessage({
    bookingId: booking.id,
    bookingDate: booking.booking_date,
    makeupStart: booking.makeup_start ? String(booking.makeup_start).trim() : null,
    makeupEnd: booking.makeup_end ? String(booking.makeup_end).trim() : null,
    makeupName,
    shootStart: String(booking.shoot_start).trim(),
    shootEnd: String(booking.shoot_end).trim(),
    photographerName,
    roomName,
  });

  const { rows: existingNotifs } = await client.query(
    'SELECT id FROM notifications WHERE booking_id = $1 FOR UPDATE',
    [booking.id],
  );
  const reminderId = nextReminderId(
    booking.id,
    existingNotifs.map((r) => r.id),
  );

  await client.query(
    `INSERT INTO notifications (
       id, booking_id, customer_id, title, message, milestone_at, remind_at,
       email_status, email_sent_at, email_error
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', NULL, NULL)
     ON CONFLICT (booking_id) WHERE email_status = 'pending' DO NOTHING`,
    [
      reminderId,
      booking.id,
      booking.customer_id,
      `Nhắc lịch chụp ${booking.id}`,
      reminderMessage,
      milestoneIso,
      remindDate.toISOString(),
    ],
  );
}

/**
 * Lists payment records scoped by role (customer sees only own payments; admin sees all).
 */
export async function listPayments({ user, bookingId, status }) {
  const conditions = [];
  const params = [];

  if (user.role === 'customer') {
    params.push(user.id);
    conditions.push(`p.customer_id = $${params.length}`);
  }

  if (bookingId) {
    params.push(bookingId);
    conditions.push(`p.booking_id = $${params.length}`);
  }

  if (status) {
    params.push(status);
    conditions.push(`p.status = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await query(
    `SELECT
       p.id,
       p.booking_id,
       p.customer_id,
       pkg.name AS package_name,
       p.payment_type,
       p.amount,
       p.status,
       p.checkout_url,
       p.redirect_url,
       p.failure_reason,
       p.expires_at,
       p.received_after_expiry,
       p.created_at,
       p.paid_at
     FROM payments p
     JOIN bookings b ON b.id = p.booking_id
     JOIN packages pkg ON pkg.id = b.package_id
     ${whereClause}
     ORDER BY p.created_at ASC, p.id ASC`,
    params,
  );

  return rows.map(serializePayment);
}

/**
 * Fetches a single payment and its booking summary with ownership enforcement (S4).
 */
export async function getPaymentDetail({ user, paymentId }) {
  const { rows } = await query(
    `SELECT
       p.id,
       p.booking_id,
       p.customer_id,
       pkg.name AS package_name,
       p.payment_type,
       p.amount,
       p.status,
       p.checkout_url,
       p.redirect_url,
       p.failure_reason,
       p.expires_at,
       p.received_after_expiry,
       p.created_at,
       p.paid_at,
       b.status AS booking_status,
       b.payment_status AS booking_payment_status,
       b.deposit_reserved AS booking_deposit_reserved,
       b.price AS booking_price,
       b.deposit_amount AS booking_deposit_amount,
       b.remaining_amount AS booking_remaining_amount
     FROM payments p
     JOIN bookings b ON b.id = p.booking_id
     JOIN packages pkg ON pkg.id = b.package_id
     WHERE p.id = $1`,
    [paymentId],
  );

  if (rows.length === 0) {
    throw notFound('Không tìm thấy phiên thanh toán hoặc giao dịch chưa được khởi tạo.');
  }

  const row = rows[0];
  if (user.role === 'customer' && row.customer_id !== user.id) {
    throw forbidden('Bạn không có quyền xem giao dịch thanh toán của khách hàng khác.');
  }

  return {
    payment: serializePayment(row),
    booking: serializeBookingSummaryForDetail(row),
  };
}

/**
 * Initiates a VNPay Sandbox payment session (deposit 30% or remaining 70%).
 * Enforces S4 ownership, R3 package pricing, 15-minute expiry, duplicate-pending guard, and R6 preconditions.
 */
export async function createPaymentSession({ user, bookingId, type, ipAddr }) {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + VNPAY_SESSION_TTL_MS);

  const txResult = await withTransaction(async (client) => {
    const { rows: bookingRows } = await client.query(
      `SELECT
         b.*,
         pkg.name AS package_name,
         pkg.price AS pkg_price,
         pkg.deposit_amount AS pkg_deposit_amount,
         pkg.remaining_amount AS pkg_remaining_amount,
         pkg.edited_photos_limit AS pkg_edited_photos_limit
       FROM bookings b
       JOIN packages pkg ON pkg.id = b.package_id
       WHERE b.id = $1
       FOR UPDATE OF b`,
      [bookingId],
    );

    if (bookingRows.length === 0) {
      return { error: notFound(`Không tìm thấy booking ${bookingId}.`) };
    }

    const booking = bookingRows[0];
    if (booking.customer_id !== user.id) {
      return { error: forbidden('Bạn không có quyền thanh toán cho booking của khách hàng khác.') };
    }

    // Auto-expire any stale pending sessions for this booking & installment before checking conflicts.
    await client.query(
      `UPDATE payments
       SET status = 'failed',
           failure_reason = COALESCE(failure_reason, 'Phiên thanh toán đã hết hạn.')
       WHERE booking_id = $1
         AND payment_type = $2
         AND status = 'pending'
         AND expires_at IS NOT NULL
         AND expires_at <= $3`,
      [bookingId, type, now.toISOString()],
    );

    // Check if this installment has already succeeded.
    const { rows: succeededRows } = await client.query(
      `SELECT id FROM payments
       WHERE booking_id = $1 AND payment_type = $2 AND status = 'succeeded'
       LIMIT 1`,
      [bookingId, type],
    );

    if (type === 'deposit') {
      if (booking.deposit_reserved) {
        return {
          error: conflict(
            `Booking ${bookingId} đã ghi nhận khoản cọc 30% giữ chỗ và đang chờ Admin sắp xếp lại lịch, không thể tạo lại giao dịch cọc.`,
          ),
        };
      }
      if (booking.payment_status !== 'Chờ cọc 30%' || succeededRows.length > 0) {
        return {
          error: conflict(
            `Booking ${bookingId} đã thanh toán cọc 30%, không thể tạo lại giao dịch cọc.`,
          ),
        };
      }
      if (booking.status !== 'Chờ cọc 30%') {
        return {
          error: conflict(
            `Booking ${bookingId} đang ở trạng thái ${booking.status}, không thể thanh toán cọc 30%.`,
          ),
        };
      }
    } else {
      // type === 'remaining' (70% — Rule R6)
      if (booking.payment_status === 'Đã thanh toán đủ' || succeededRows.length > 0) {
        return {
          error: conflict(
            `Booking ${bookingId} đã thanh toán đủ 100%, không thể tạo thêm giao dịch.`,
          ),
        };
      }
      if (booking.status !== 'Đã đặt lịch' || booking.payment_status !== 'Đã cọc 30%') {
        return {
          error: conflict(
            `Booking ${bookingId} phải ở trạng thái Đã đặt lịch và đã cọc 30% trước khi thanh toán 70% còn lại.`,
          ),
        };
      }

      const { rows: shootJobs } = await client.query(
        `SELECT status FROM staff_jobs
         WHERE booking_id = $1 AND task_type = 'shoot'`,
        [bookingId],
      );
      if (shootJobs.length === 0 || shootJobs.some((job) => job.status !== 'Hoàn thành')) {
        return {
          error: conflict(
            `Buổi chụp ảnh của booking ${bookingId} chưa hoàn thành, chưa thể thanh toán 70% còn lại.`,
          ),
        };
      }

      const { rows: selectionRows } = await client.query(
        `SELECT COUNT(*)::int AS total FROM booking_photo_selections WHERE booking_id = $1`,
        [bookingId],
      );
      const selectedCount = selectionRows[0].total;
      const limit = Number(booking.edited_photos_limit || booking.pkg_edited_photos_limit);
      if (selectedCount < 1) {
        return {
          error: conflict(
            'Vui lòng chọn ít nhất 1 ảnh chỉnh sửa trong gallery trước khi thanh toán 70% còn lại.',
          ),
        };
      }
      if (selectedCount > limit) {
        return {
          error: conflict(
            `Số ảnh đã chọn (${selectedCount}) vượt quá giới hạn tối đa ${limit} ảnh của gói.`,
          ),
        };
      }
    }

    // Reject if an active unexpired pending session already exists for this booking & installment.
    const { rows: activePendingRows } = await client.query(
      `SELECT id, expires_at
       FROM payments
       WHERE booking_id = $1
         AND payment_type = $2
         AND status = 'pending'
         AND (expires_at IS NULL OR expires_at > $3)
       ORDER BY created_at DESC
       LIMIT 1`,
      [bookingId, type, now.toISOString()],
    );

    if (activePendingRows.length > 0) {
      const expiryLabel = activePendingRows[0].expires_at
        ? formatVnHHMM(activePendingRows[0].expires_at)
        : formatVnHHMM(expiresAt);
      const installmentLabel = type === 'deposit' ? 'cọc 30%' : '70% còn lại';
      return {
        error: conflict(
          `Đang có phiên thanh toán ${installmentLabel} cho booking ${bookingId} chờ hoàn tất (hết hạn lúc ${expiryLabel}). Vui lòng hoàn tất phiên hiện tại hoặc thử lại sau ${expiryLabel}.`,
        ),
      };
    }

    // R3: Calculate payment amount strictly on server from package record.
    const amountVnd =
      type === 'deposit'
        ? Number(booking.pkg_deposit_amount)
        : Number(booking.pkg_remaining_amount);

    const paymentId = await generatePaymentId(client, bookingId, type);
    const txnRef = paymentId;
    const redirectUrl = buildRedirectUrl(bookingId, type);
    const orderInfo =
      type === 'deposit'
        ? `Thanh toan coc 30 phan tram booking ${bookingId}`
        : `Thanh toan 70 phan tram con lai booking ${bookingId}`;

    const checkoutUrl = buildVnpayPaymentUrl({
      txnRef,
      amountVnd,
      orderInfo,
      ipAddr,
      createDate: now,
      expireDate: expiresAt,
    });

    const { rows: insertedRows } = await client.query(
      `INSERT INTO payments (
         id, booking_id, customer_id, payment_type, amount, status,
         checkout_url, redirect_url, gateway_txn_ref, failure_reason,
         expires_at, received_after_expiry, created_at, paid_at
       )
       VALUES ($1, $2, $3, $4, $5, 'pending', $6, $7, $8, NULL, $9, FALSE, $10, NULL)
       RETURNING *`,
      [
        paymentId,
        bookingId,
        user.id,
        type,
        amountVnd,
        checkoutUrl,
        redirectUrl,
        txnRef,
        expiresAt.toISOString(),
        now.toISOString(),
      ],
    );

    const createdPayment = serializePayment({
      ...insertedRows[0],
      package_name: booking.package_name,
    });

    return { payment: createdPayment };
  });

  if (txResult.error) {
    throw txResult.error;
  }

  return txResult.payment;
}

/**
 * Confirms a VNPay Sandbox return payload inside a single PostgreSQL transaction.
 * Enforces S4 ownership, R8 HMAC-SHA512 & idempotency & late-expiry, R3 amount check, and R4 resource re-check.
 */
export async function confirmPayment({ user, paymentId, gatewayParams }) {
  // 1. Preliminary lookup & ownership check before signature verification (matches 06-payments.md order).
  const { rows: lookupRows } = await query(
    'SELECT id, booking_id, customer_id FROM payments WHERE id = $1',
    [paymentId],
  );

  if (lookupRows.length === 0) {
    throw notFound(`Không tìm thấy giao dịch thanh toán ${paymentId}.`);
  }

  if (lookupRows[0].customer_id !== user.id) {
    throw forbidden('Bạn không có quyền xác nhận giao dịch của khách hàng khác.');
  }

  // 2. Verify HMAC-SHA512 signature before touching any DB state (R8).
  const verified = verifyVnpayReturn(gatewayParams);
  if (!verified.validSignature) {
    throw badRequest(
      'Chữ ký xác thực cổng thanh toán không hợp lệ.',
      { gatewayParams: 'Chữ ký vnp_SecureHash không khớp.' },
      'INVALID_SIGNATURE',
    );
  }

  const bookingId = lookupRows[0].booking_id;

  // 3. Execute atomic state transition inside PostgreSQL transaction
  // Lock order: advisory_lock(schedule:<date>) -> bookings FOR UPDATE -> payments FOR UPDATE.
  const MAX_LOCK_RETRIES = 3;
  let txResult;
  for (let attempt = 1; attempt <= MAX_LOCK_RETRIES; attempt += 1) {
    txResult = await withTransaction(async (client) => {
      const { rows: dateRows } = await client.query(
        'SELECT booking_date FROM bookings WHERE id = $1',
        [bookingId],
      );
      const lockedDate = dateRows[0]?.booking_date ?? null;
      if (lockedDate) {
        await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
          `schedule:${lockedDate}`,
        ]);
      }

      const { rows: bookingRows } = await client.query(
        `SELECT b.*, pkg.name AS package_name
         FROM bookings b
         JOIN packages pkg ON pkg.id = b.package_id
         WHERE b.id = $1
         FOR UPDATE OF b`,
        [bookingId],
      );

      const booking = bookingRows[0];
      if (booking && booking.booking_date !== lockedDate) {
        return { __retry: true };
      }

      const { rows: paymentRows } = await client.query(
        'SELECT * FROM payments WHERE id = $1 FOR UPDATE',
        [paymentId],
      );

      const now = new Date();

      if (paymentRows.length === 0 || bookingRows.length === 0) {
        return { error: notFound(`Không tìm thấy giao dịch thanh toán ${paymentId}.`) };
      }

      const payment = paymentRows[0];

      if (payment.customer_id !== user.id) {
        return { error: forbidden('Bạn không có quyền xác nhận giao dịch của khách hàng khác.') };
      }

      // Verify vnp_TxnRef and vnp_Amount === payment.amount * 100 (R3, R8)
      const expectedTxnRef = payment.gateway_txn_ref || payment.id;
      if (verified.txnRef !== expectedTxnRef) {
        return {
          error: conflict('Mã tham chiếu giao dịch vnp_TxnRef không khớp với phiên thanh toán.'),
        };
      }

      if (verified.amountVnd === null || verified.amountVnd !== Number(payment.amount)) {
        return {
          error: conflict(
            'Số tiền vnp_Amount từ cổng thanh toán không khớp với số tiền cần thanh toán.',
          ),
        };
      }

      // 4. Idempotency handling for already-finalized payments (R8)
      if (payment.status !== 'pending') {
        if (payment.status === 'succeeded') {
          if (!verified.isSuccess) {
            return {
              error: conflict('Giao dịch này đã được xác nhận thành công trước đó.'),
            };
          }
          if (
            payment.gateway_transaction_no &&
            verified.transactionNo &&
            payment.gateway_transaction_no !== verified.transactionNo
          ) {
            return {
              error: conflict('Mã giao dịch từ cổng không khớp với kết quả đã xác nhận trước đó.'),
            };
          }
          if (
            payment.payment_type === 'deposit' &&
            booking.deposit_reserved &&
            booking.status === 'Chờ cọc 30%'
          ) {
            return {
              error: conflict(
                'Khung giờ đã bị booking khác đặt trước. Khoản cọc 30% đã được ghi nhận giữ chỗ; vui lòng liên hệ Admin để đổi lịch.',
              ),
            };
          }
          if (booking.status === 'Đã hủy') {
            return {
              error: conflict(
                `Booking ${booking.id} đã bị hủy trước đó. Khoản thanh toán đã thu được ghi nhận để hỗ trợ đối soát.`,
              ),
            };
          }
          return {
            response: {
              payment: serializePayment({ ...payment, package_name: booking.package_name }),
              booking: serializeBookingSummaryForConfirm(booking),
              redirectUrl: payment.redirect_url,
            },
          };
        }

        // payment.status === 'failed'
        if (payment.received_after_expiry) {
          const expiryLabel = payment.expires_at ? formatVnHHMM(payment.expires_at) : '';
          return {
            error: conflict(
              payment.failure_reason ||
                `Phiên thanh toán đã quá hạn${expiryLabel ? ` (hết hạn lúc ${expiryLabel})` : ''}. Giao dịch nhận sau hạn không được tính vào lịch hẹn; vui lòng liên hệ studio để đối soát.`,
            ),
          };
        }

        if (verified.isSuccess) {
          if (
            payment.gateway_response_code === null &&
            payment.expires_at !== null &&
            now.getTime() > new Date(payment.expires_at).getTime()
          ) {
            const expiryLabel = formatVnHHMM(payment.expires_at);
            const lateReason = `Phiên thanh toán đã quá hạn (hết hạn lúc ${expiryLabel}). Giao dịch nhận sau hạn không được tính vào lịch hẹn; vui lòng liên hệ studio để đối soát.`;
            await client.query(
              `UPDATE payments
               SET received_after_expiry = TRUE,
                   gateway_response_code = $2,
                   gateway_transaction_no = $3,
                   failure_reason = $4
               WHERE id = $1`,
              [payment.id, verified.responseCode, verified.transactionNo, lateReason],
            );
            return { error: conflict(lateReason) };
          }
          return {
            error: conflict(
              'Giao dịch này đã thất bại hoặc hết hạn trước đó, vui lòng tạo phiên thanh toán mới.',
            ),
          };
        }

        if (
          payment.gateway_response_code === null ||
          verified.responseCode !== payment.gateway_response_code ||
          (payment.gateway_transaction_no ?? null) !== (verified.transactionNo ?? null)
        ) {
          return {
            error: conflict(
              'Kết quả giao dịch từ cổng thanh toán không khớp với trạng thái thất bại hoặc hết hạn đã ghi nhận trước đó.',
            ),
          };
        }

        // Same gateway cancel/failure result replayed -> idempotent 200 OK with stored failed state
        return {
          response: {
            payment: serializePayment({ ...payment, package_name: booking.package_name }),
            booking: serializeBookingSummaryForConfirm(booking),
            redirectUrl: payment.redirect_url,
          },
        };
      }

      // 5. Gateway reported cancellation or failure (vnp_ResponseCode !== '00' or vnp_TransactionStatus !== '00')
      if (!verified.isSuccess) {
        const failureReason = buildGatewayFailureMessage(verified.responseCode);
        const { rows: updatedPayRows } = await client.query(
          `UPDATE payments
           SET status = 'failed',
               gateway_response_code = $2,
               gateway_transaction_no = $3,
               failure_reason = $4,
               received_after_expiry = FALSE
           WHERE id = $1
           RETURNING *`,
          [payment.id, verified.responseCode, verified.transactionNo, failureReason],
        );

        return {
          response: {
            payment: serializePayment({ ...updatedPayRows[0], package_name: booking.package_name }),
            booking: serializeBookingSummaryForConfirm(booking),
            redirectUrl: payment.redirect_url,
          },
        };
      }

      // 6. Gateway reported success: check expiry (now > payment.expires_at -> R8 late payment)
      if (payment.expires_at !== null && now.getTime() > new Date(payment.expires_at).getTime()) {
        const expiryLabel = formatVnHHMM(payment.expires_at);
        const lateReason = `Phiên thanh toán đã quá hạn (hết hạn lúc ${expiryLabel}). Giao dịch nhận sau hạn không được tính vào lịch hẹn; vui lòng liên hệ studio để đối soát.`;

        await client.query(
          `UPDATE payments
           SET status = 'failed',
               received_after_expiry = TRUE,
               gateway_response_code = $2,
               gateway_transaction_no = $3,
               failure_reason = $4
           WHERE id = $1`,
          [payment.id, verified.responseCode, verified.transactionNo, lateReason],
        );

        // Commit the failed + received_after_expiry=TRUE record, then return 409 CONFLICT.
        return { error: conflict(lateReason) };
      }

      // 7. If booking was cancelled while customer was paying -> record succeeded payment, keep booking Đã hủy.
      if (booking.status === 'Đã hủy') {
        await client.query(
          `UPDATE payments
           SET status = 'succeeded',
               paid_at = $2,
               gateway_response_code = $3,
               gateway_transaction_no = $4,
               failure_reason = NULL
           WHERE id = $1`,
          [payment.id, now.toISOString(), verified.responseCode, verified.transactionNo],
        );

        return {
          error: conflict(
            `Booking ${booking.id} đã bị hủy trước khi xác nhận thanh toán. Khoản tiền đã thu được ghi nhận để studio hỗ trợ đối soát.`,
          ),
        };
      }

      // 8. In-time deposit 30% confirmation -> R4 re-check resources!
      if (payment.payment_type === 'deposit') {
        if (
          booking.status !== 'Chờ cọc 30%' ||
          booking.payment_status !== 'Chờ cọc 30%' ||
          booking.deposit_reserved
        ) {
          return {
            error: conflict(
              `Booking ${booking.id} không đủ điều kiện xác nhận thanh toán cọc 30% (trạng thái hiện tại: ${booking.status} / ${booking.payment_status}).`,
            ),
          };
        }

        const { clashes, staffNameById, roomName } = await detectDepositClashes(client, booking);

        if (clashes.length > 0) {
          // R4 Clash: commit payment succeeded + booking deposit_reserved = TRUE, keep status Chờ cọc 30%, no jobs/reminders.
          const formatVnd = (n) => new Intl.NumberFormat('vi-VN').format(Number(n || 0));
          const clashReasonText = `Đã nhận cọc ${formatVnd(booking.deposit_amount)}₫ nhưng lịch vừa bị trùng (${clashes.join('; ')}). Studio sẽ liên hệ đổi lịch.`;

          await client.query(
            `UPDATE payments
             SET status = 'succeeded',
                 paid_at = $2,
                 gateway_response_code = $3,
                 gateway_transaction_no = $4,
                 failure_reason = NULL
             WHERE id = $1`,
            [payment.id, now.toISOString(), verified.responseCode, verified.transactionNo],
          );

          await client.query(
            `UPDATE bookings
             SET payment_status = 'Đã cọc 30%',
                 deposit_reserved = TRUE,
                 deposit_clash_reason = $2,
                 updated_at = $3
             WHERE id = $1`,
            [booking.id, clashReasonText, now.toISOString()],
          );

          return {
            error: conflict(clashReasonText),
          };
        }

        // Slot is free: mark payment succeeded, book slot, assign staff jobs & create pending reminder.
        const { rows: updatedPayRows } = await client.query(
          `UPDATE payments
           SET status = 'succeeded',
               paid_at = $2,
               gateway_response_code = $3,
               gateway_transaction_no = $4,
               failure_reason = NULL
           WHERE id = $1
           RETURNING *`,
          [payment.id, now.toISOString(), verified.responseCode, verified.transactionNo],
        );

        const { rows: updatedBookingRows } = await client.query(
          `UPDATE bookings
           SET status = 'Đã đặt lịch',
               payment_status = 'Đã cọc 30%',
               deposit_reserved = FALSE,
               deposit_clash_reason = NULL,
               updated_at = $2
           WHERE id = $1
           RETURNING *`,
          [booking.id, now.toISOString()],
        );

        await createBookingOperationalRecords(client, updatedBookingRows[0], {
          staffNameById,
          roomName,
        });

        return {
          response: {
            payment: serializePayment({ ...updatedPayRows[0], package_name: booking.package_name }),
            booking: serializeBookingSummaryForConfirm(updatedBookingRows[0]),
            redirectUrl: payment.redirect_url,
          },
        };
      }

      // 9. In-time remaining 70% confirmation -> R6 verification & mark Đã thanh toán đủ.
      if (booking.status !== 'Đã đặt lịch' || booking.payment_status !== 'Đã cọc 30%') {
        return {
          error: conflict(
            `Booking ${booking.id} không đủ điều kiện xác nhận thanh toán 70% còn lại (trạng thái hiện tại: ${booking.status} / ${booking.payment_status}).`,
          ),
        };
      }

      const { rows: updatedPayRows } = await client.query(
        `UPDATE payments
         SET status = 'succeeded',
             paid_at = $2,
             gateway_response_code = $3,
             gateway_transaction_no = $4,
             failure_reason = NULL
         WHERE id = $1
         RETURNING *`,
        [payment.id, now.toISOString(), verified.responseCode, verified.transactionNo],
      );

      const { rows: updatedBookingRows } = await client.query(
        `UPDATE bookings
         SET payment_status = 'Đã thanh toán đủ',
             updated_at = $2
         WHERE id = $1
         RETURNING *`,
        [booking.id, now.toISOString()],
      );

      return {
        response: {
          payment: serializePayment({ ...updatedPayRows[0], package_name: booking.package_name }),
          booking: serializeBookingSummaryForConfirm(updatedBookingRows[0]),
          redirectUrl: payment.redirect_url,
        },
      };
    });

    if (!txResult.__retry) {
      break;
    }

    if (attempt === MAX_LOCK_RETRIES) {
      throw conflict('Lịch booking vừa thay đổi đồng thời. Vui lòng thử xác nhận lại.');
    }
  }

  if (txResult.error) {
    throw txResult.error;
  }

  return txResult.response;
}
