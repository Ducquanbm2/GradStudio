import { pool, withTransaction } from '../db/pool.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/appError.js';
import { checkScheduleClash } from './scheduleService.js';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export const BOOKING_STATUSES = Object.freeze([
  'Chờ cọc 30%',
  'Đã đặt lịch',
  'Hoàn thành',
  'Đã hủy',
]);

function formatVietnamIso(value) {
  if (value === null || value === undefined) {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const shifted = new Date(date.getTime() + VN_OFFSET_MS);
  return `${shifted.toISOString().slice(0, 19)}+07:00`;
}

function formatVnHHMM(value) {
  const date = value instanceof Date ? value : new Date(value);
  const shifted = new Date(date.getTime() + VN_OFFSET_MS);
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatDateDdMmYyyy(dateStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
  if (!match) {
    return String(dateStr || '').trim();
  }
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function packageIncludesMakeup(pkg) {
  return Boolean(
    pkg &&
    (pkg.id === 'pkg-grad-premium' ||
      (Array.isArray(pkg.includes) && pkg.includes.some((item) => /make-?up/i.test(String(item))))),
  );
}

function serializeBooking(row) {
  const booking = {
    id: row.id,
    conversationId: row.conversation_id ?? null,
    customerId: row.customer_id,
    customerName: row.customer_name,
    packageId: row.package_id,
    packageName: row.package_name,
    extraIds: Array.isArray(row.extra_ids) ? row.extra_ids : [],
    shootType: row.shoot_type,
    editedPhotosLimit: Number(row.edited_photos_limit),
    price: Number(row.price),
    depositAmount: Number(row.deposit_amount),
    remainingAmount: Number(row.remaining_amount),
    date: row.booking_date,
    makeupStart: row.makeup_start ? String(row.makeup_start).trim() : null,
    makeupEnd: row.makeup_end ? String(row.makeup_end).trim() : null,
    makeupStaffId: row.makeup_staff_id ?? null,
    makeupStaffName: row.makeup_staff_name ?? null,
    shootStart: String(row.shoot_start).trim(),
    shootEnd: String(row.shoot_end).trim(),
    photographerId: row.photographer_id,
    photographerName: row.photographer_name,
    roomId: row.room_id,
    roomName: row.room_name,
    status: row.status,
    paymentStatus: row.payment_status,
    depositReserved: Boolean(row.deposit_reserved),
    editStaffId: row.edit_staff_id ?? null,
    lateReceivedAmount: Number(row.late_received_amount ?? 0),
    holdPolicy: row.hold_policy,
    finalLink: row.final_link ?? null,
    cancelReason: row.cancel_reason ?? null,
    createdAt: formatVietnamIso(row.created_at),
    updatedAt: formatVietnamIso(row.updated_at),
  };
  if (row.deposit_reserved && row.deposit_clash_reason) {
    booking.depositClashReason = row.deposit_clash_reason;
  }
  return booking;
}

const BOOKING_SELECT_SQL = `
  SELECT
    b.id,
    b.conversation_id,
    b.customer_id,
    cu.name AS customer_name,
    b.package_id,
    pkg.name AS package_name,
    b.extra_ids,
    b.shoot_type,
    b.edited_photos_limit,
    b.price,
    b.deposit_amount,
    b.remaining_amount,
    b.booking_date,
    b.makeup_start,
    b.makeup_end,
    b.makeup_staff_id,
    mu.name AS makeup_staff_name,
    b.shoot_start,
    b.shoot_end,
    b.photographer_id,
    pu.name AS photographer_name,
    b.edit_staff_id,
    b.room_id,
    r.name AS room_name,
    b.status,
    b.payment_status,
    b.deposit_reserved,
    b.deposit_clash_reason,
    COALESCE((
      SELECT SUM(p.amount)::int
      FROM payments p
      WHERE p.booking_id = b.id
        AND p.received_after_expiry = TRUE
    ), 0) AS late_received_amount,
    b.hold_policy,
    b.final_link,
    b.cancel_reason,
    b.created_at,
    b.updated_at
  FROM bookings b
  JOIN users cu ON cu.id = b.customer_id
  JOIN packages pkg ON pkg.id = b.package_id
  LEFT JOIN users mu ON mu.id = b.makeup_staff_id
  JOIN users pu ON pu.id = b.photographer_id
  JOIN rooms r ON r.id = b.room_id
`;

async function loadBookingRow(db, bookingId) {
  const { rows } = await db.query(`${BOOKING_SELECT_SQL} WHERE b.id = $1`, [bookingId]);
  return rows.length > 0 ? rows[0] : null;
}

async function isStaffAssignedToBooking(db, bookingId, staffId) {
  const { rows } = await db.query(
    'SELECT 1 FROM staff_jobs WHERE booking_id = $1 AND staff_id = $2 LIMIT 1',
    [bookingId, staffId],
  );
  if (rows.length > 0) return true;
  const { rows: bRows } = await db.query(
    'SELECT 1 FROM bookings WHERE id = $1 AND (photographer_id = $2 OR makeup_staff_id = $2) LIMIT 1',
    [bookingId, staffId],
  );
  return bRows.length > 0;
}

async function nextBookingId(client) {
  const { rows } = await client.query(`SELECT nextval('seq_booking_num') AS seq`);
  return `GS-${rows[0].seq}`;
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

async function computeReminderFields(client, bookingRow) {
  const { rows: settingRows } = await client.query(
    'SELECT reminder_hours_before FROM system_settings WHERE id = 1',
  );
  const leadHours = Number(settingRows[0]?.reminder_hours_before) || 24;

  const makeupStart = bookingRow.makeup_start ? String(bookingRow.makeup_start).trim() : null;
  const makeupEnd = bookingRow.makeup_end ? String(bookingRow.makeup_end).trim() : null;
  const shootStart = String(bookingRow.shoot_start).trim();
  const shootEnd = String(bookingRow.shoot_end).trim();
  const earliest = makeupStart && makeupStart < shootStart ? makeupStart : shootStart;
  const milestoneIso = `${bookingRow.booking_date}T${earliest}:00+07:00`;
  const remindDate = new Date(Date.parse(milestoneIso) - leadHours * 3600 * 1000);

  const staffIds = bookingRow.makeup_staff_id
    ? [bookingRow.makeup_staff_id, bookingRow.photographer_id]
    : [bookingRow.photographer_id];
  const { rows: staffRows } = await client.query(
    'SELECT id, name FROM users WHERE id = ANY($1::varchar[])',
    [staffIds],
  );
  const staffMap = new Map(staffRows.map((s) => [s.id, s.name]));
  const { rows: roomRows } = await client.query('SELECT name FROM rooms WHERE id = $1', [
    bookingRow.room_id,
  ]);
  const roomName = roomRows[0]?.name || bookingRow.room_id;

  const makeupName = bookingRow.makeup_staff_id
    ? staffMap.get(bookingRow.makeup_staff_id) || bookingRow.makeup_staff_id
    : null;
  const photographerName = staffMap.get(bookingRow.photographer_id) || bookingRow.photographer_id;

  const message = buildReminderMessage({
    bookingId: bookingRow.id,
    bookingDate: bookingRow.booking_date,
    makeupStart,
    makeupEnd,
    makeupName,
    shootStart,
    shootEnd,
    photographerName,
    roomName,
  });

  return {
    title: `Nhắc lịch chụp ${bookingRow.id}`,
    message,
    milestoneIso,
    remindIso: remindDate.toISOString(),
    roomName,
  };
}

async function syncScheduleBlocksAndJobsForConfirmedBooking(client, bookingRow, roomName) {
  const bookingSuffix = bookingRow.id.startsWith('GS-') ? bookingRow.id.slice(3) : bookingRow.id;
  const makeupStart = bookingRow.makeup_start ? String(bookingRow.makeup_start).trim() : null;
  const makeupEnd = bookingRow.makeup_end ? String(bookingRow.makeup_end).trim() : null;
  const shootStart = String(bookingRow.shoot_start).trim();
  const shootEnd = String(bookingRow.shoot_end).trim();
  const editStaffId = bookingRow.edit_staff_id || bookingRow.photographer_id;

  // Replace schedule blocks for this booking atomically.
  await client.query('DELETE FROM schedule_blocks WHERE booking_id = $1', [bookingRow.id]);

  if (bookingRow.makeup_staff_id && makeupStart && makeupEnd) {
    await client.query(
      `INSERT INTO schedule_blocks (
         block_date, start_time, end_time, resource_type, staff_id, room_id, booking_id, reason
       )
       VALUES ($1, $2, $3, 'staff', $4, NULL, $5, $6)`,
      [
        bookingRow.booking_date,
        makeupStart,
        makeupEnd,
        bookingRow.makeup_staff_id,
        bookingRow.id,
        `Booking ${bookingRow.id}`,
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
      bookingRow.booking_date,
      shootStart,
      shootEnd,
      bookingRow.photographer_id,
      bookingRow.room_id,
      bookingRow.id,
      `Booking ${bookingRow.id}`,
    ],
  );

  // Sync makeup job
  const { rows: existingMakeup } = await client.query(
    `SELECT id FROM staff_jobs WHERE booking_id = $1 AND task_type = 'makeup' LIMIT 1`,
    [bookingRow.id],
  );
  if (bookingRow.makeup_staff_id && makeupStart && makeupEnd) {
    if (existingMakeup.length > 0) {
      await client.query(
        `UPDATE staff_jobs
         SET staff_id = $1, job_date = $2, start_time = $3, end_time = $4, location = $5, updated_at = NOW()
         WHERE id = $6`,
        [
          bookingRow.makeup_staff_id,
          bookingRow.booking_date,
          makeupStart,
          makeupEnd,
          roomName,
          existingMakeup[0].id,
        ],
      );
    } else {
      await client.query(
        `INSERT INTO staff_jobs (
           id, booking_id, staff_id, task_type, title, job_date, start_time, end_time, location, status
         )
         VALUES ($1, $2, $3, 'makeup', 'Make-up tốt nghiệp', $4, $5, $6, $7, 'Chưa thực hiện')
         ON CONFLICT (id) DO NOTHING`,
        [
          `JOB-${bookingSuffix}-MAKEUP`,
          bookingRow.id,
          bookingRow.makeup_staff_id,
          bookingRow.booking_date,
          makeupStart,
          makeupEnd,
          roomName,
        ],
      );
    }
  } else if (existingMakeup.length > 0) {
    await client.query('DELETE FROM staff_jobs WHERE id = $1', [existingMakeup[0].id]);
  }

  // Sync shoot job
  const { rows: existingShoot } = await client.query(
    `SELECT id FROM staff_jobs WHERE booking_id = $1 AND task_type = 'shoot' LIMIT 1`,
    [bookingRow.id],
  );
  if (existingShoot.length > 0) {
    await client.query(
      `UPDATE staff_jobs
       SET staff_id = $1, job_date = $2, start_time = $3, end_time = $4, location = $5, updated_at = NOW()
       WHERE id = $6`,
      [
        bookingRow.photographer_id,
        bookingRow.booking_date,
        shootStart,
        shootEnd,
        roomName,
        existingShoot[0].id,
      ],
    );
  } else {
    await client.query(
      `INSERT INTO staff_jobs (
         id, booking_id, staff_id, task_type, title, job_date, start_time, end_time, location, status
       )
       VALUES ($1, $2, $3, 'shoot', 'Chụp ảnh tốt nghiệp', $4, $5, $6, $7, 'Chưa thực hiện')
       ON CONFLICT (id) DO NOTHING`,
      [
        `JOB-${bookingSuffix}-SHOOT`,
        bookingRow.id,
        bookingRow.photographer_id,
        bookingRow.booking_date,
        shootStart,
        shootEnd,
        roomName,
      ],
    );
  }

  // Sync edit job (PO #5 Q1, PO #7 Q11 & Opt-A edit_staff_id)
  const { rows: existingEdit } = await client.query(
    `SELECT id FROM staff_jobs WHERE booking_id = $1 AND task_type = 'edit' LIMIT 1`,
    [bookingRow.id],
  );
  if (existingEdit.length > 0) {
    await client.query(
      `UPDATE staff_jobs
       SET staff_id = $1, job_date = $2, start_time = $3, end_time = $4, location = $5, updated_at = NOW()
       WHERE id = $6`,
      [editStaffId, bookingRow.booking_date, shootStart, shootEnd, roomName, existingEdit[0].id],
    );
  } else {
    await client.query(
      `INSERT INTO staff_jobs (
         id, booking_id, staff_id, task_type, title, job_date, start_time, end_time, location, status
       )
       VALUES ($1, $2, $3, 'edit', 'Chỉnh ảnh tốt nghiệp', $4, $5, $6, $7, 'Chưa thực hiện')
       ON CONFLICT (id) DO NOTHING`,
      [
        `JOB-${bookingSuffix}-EDIT`,
        bookingRow.id,
        editStaffId,
        bookingRow.booking_date,
        shootStart,
        shootEnd,
        roomName,
      ],
    );
  }
}

async function upsertReminderForBooking(client, bookingRow) {
  const rem = await computeReminderFields(client, bookingRow);
  const { rows: existingRows } = await client.query(
    'SELECT id, email_status FROM notifications WHERE booking_id = $1 ORDER BY id ASC FOR UPDATE',
    [bookingRow.id],
  );

  const existingTarget =
    existingRows.find((r) => r.email_status === 'pending') ||
    existingRows.find((r) => r.email_status === 'failed');

  if (existingTarget) {
    // Update the unsent reminder row in place; leave any previously sent history rows untouched.
    const updateResult = await client.query(
      `UPDATE notifications
       SET title = $2,
           message = $3,
           milestone_at = $4,
           remind_at = $5,
           email_status = 'pending',
           email_sent_at = NULL,
           email_error = NULL,
           updated_at = NOW()
       WHERE id = $1 AND email_status IN ('pending', 'failed')`,
      [existingTarget.id, rem.title, rem.message, rem.milestoneIso, rem.remindIso],
    );
    if (updateResult.rowCount === 1) {
      return rem.roomName;
    }
  }

  // No unsent row exists (or concurrent worker committed 'sent'): preserve sent history and insert new pending row.
  const { rows: freshRows } = await client.query(
    'SELECT id FROM notifications WHERE booking_id = $1',
    [bookingRow.id],
  );
  const newId = nextReminderId(
    bookingRow.id,
    freshRows.map((r) => r.id),
  );
  await client.query(
    `INSERT INTO notifications (
       id, booking_id, customer_id, title, message, milestone_at, remind_at,
       email_status, email_sent_at, email_error
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', NULL, NULL)
     ON CONFLICT (booking_id) WHERE email_status = 'pending' DO NOTHING`,
    [
      newId,
      bookingRow.id,
      bookingRow.customer_id,
      rem.title,
      rem.message,
      rem.milestoneIso,
      rem.remindIso,
    ],
  );
  return rem.roomName;
}

/**
 * Lists bookings scoped by caller role (S4).
 */
export async function listBookings({ user, status }) {
  const conditions = [];
  const params = [];

  if (user.role === 'customer') {
    params.push(user.id);
    conditions.push(`b.customer_id = $${params.length}`);
  }
  if (status) {
    params.push(status);
    conditions.push(`b.status = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `${BOOKING_SELECT_SQL} ${whereClause} ORDER BY b.created_at DESC, b.id DESC`,
    params,
  );

  return rows.map(serializeBooking);
}

/**
 * Creates a booking (status Chờ cọc 30%) from an agreed conversation (R2, R3, R1).
 */
export async function createBookingFromConversation({ conversationId, editStaffId = null }) {
  return withTransaction(async (client) => {
    const { rows: convRows } = await client.query(
      `SELECT c.id, c.customer_id, c.package_id, c.extra_ids, c.status,
              b.id AS booking_id, pkg.includes AS package_includes
       FROM conversations c
       JOIN packages pkg ON pkg.id = c.package_id
       LEFT JOIN bookings b ON b.conversation_id = c.id
       WHERE c.id = $1
       FOR UPDATE OF c`,
      [conversationId],
    );

    if (convRows.length === 0) {
      throw notFound(`Không tìm thấy hội thoại ${conversationId}.`);
    }

    const conv = convRows[0];
    if (conv.booking_id) {
      throw conflict(
        `Hội thoại ${conversationId} đã được tạo booking ${conv.booking_id} trước đó.`,
      );
    }

    const { rows: propRows } = await client.query(
      `SELECT *
       FROM proposals
       WHERE conversation_id = $1
       ORDER BY proposed_at DESC, id DESC
       LIMIT 1`,
      [conversationId],
    );

    if (
      propRows.length === 0 ||
      propRows[0].status !== 'accepted' ||
      conv.status !== 'Đã chốt lịch'
    ) {
      if (propRows.length > 0 && propRows[0].invalidation_reason === 'customer_changed_schedule') {
        throw conflict(
          'Khách đã gửi yêu cầu đổi giờ. Vui lòng kiểm tra lịch và gửi đề xuất mới để khách đồng ý trước khi tạo booking.',
        );
      }
      throw conflict(
        'Không thể tạo booking vì khách hàng chưa đồng ý khung giờ đề xuất trong hội thoại.',
      );
    }

    const prop = propRows[0];
    const convExtraIds = Array.isArray(conv.extra_ids) ? conv.extra_ids : [];
    const hasPkgMakeup = packageIncludesMakeup({
      id: conv.package_id,
      includes: conv.package_includes,
    });
    if (convExtraIds.includes('ext-makeup') || hasPkgMakeup) {
      const makeupErrors = {};
      if (!prop.makeup_start) {
        makeupErrors.makeupStart = 'Đề xuất đang thiếu giờ bắt đầu make-up.';
      }
      if (!prop.makeup_end) {
        makeupErrors.makeupEnd = 'Đề xuất đang thiếu giờ kết thúc make-up.';
      }
      if (!prop.makeup_staff_id) {
        makeupErrors.makeupStaffId = 'Đề xuất đang thiếu thợ make-up.';
      }
      if (Object.keys(makeupErrors).length > 0) {
        throw badRequest(
          hasPkgMakeup && !convExtraIds.includes('ext-makeup')
            ? 'Gói chụp đã bao gồm make-up, vui lòng cập nhật đề xuất kèm khung giờ và thợ make-up trước khi tạo booking.'
            : 'Hội thoại có dịch vụ make-up bổ sung, vui lòng cập nhật đề xuất kèm khung giờ và thợ make-up trước khi tạo booking.',
          makeupErrors,
        );
      }
    }

    let resolvedEditStaffId = prop.photographer_id;
    if (editStaffId !== null && editStaffId !== undefined && String(editStaffId).trim() !== '') {
      const normalizedEditStaffId = String(editStaffId).trim();
      const { rows: editStaffRows } = await client.query(
        `SELECT id FROM users WHERE id = $1 AND role = 'staff' LIMIT 1`,
        [normalizedEditStaffId],
      );
      if (editStaffRows.length === 0) {
        throw badRequest('Thông tin đặt lịch không hợp lệ.', {
          editStaffId: 'Nhân viên chỉnh ảnh không hợp lệ.',
        });
      }
      resolvedEditStaffId = normalizedEditStaffId;
    }

    const clash = await checkScheduleClash(
      {
        date: prop.proposal_date,
        makeupStart: prop.makeup_start ? String(prop.makeup_start).trim() : null,
        makeupEnd: prop.makeup_end ? String(prop.makeup_end).trim() : null,
        makeupStaffId: prop.makeup_staff_id ?? null,
        shootStart: String(prop.shoot_start).trim(),
        shootEnd: String(prop.shoot_end).trim(),
        photographerId: prop.photographer_id,
        roomId: prop.room_id,
      },
      client,
    );

    if (clash.hasClash) {
      if (clash.outsideOpeningHours && clash.conflicts.length === 1) {
        throw conflict(clash.summary);
      }
      throw conflict(clash.summary, 'SCHEDULE_CLASH');
    }

    // R3: Always derive price/deposit/remainder strictly from packages table.
    const { rows: pkgRows } = await client.query(
      `SELECT id, shoot_type, edited_photos_limit, price, deposit_amount, remaining_amount
       FROM packages WHERE id = $1`,
      [conv.package_id],
    );
    const pkg = pkgRows[0];

    const { rows: studioRows } = await client.query(
      'SELECT hold_policy FROM studio_info WHERE id = 1',
    );
    const holdPolicy =
      studioRows[0]?.hold_policy ||
      'Lịch được giữ sau khi thanh toán cọc 30% thành công và hệ thống kiểm tra lại tài nguyên.';

    const bookingId = await nextBookingId(client);
    const now = new Date().toISOString();

    await client.query(
      `INSERT INTO bookings (
         id, conversation_id, customer_id, package_id, extra_ids, shoot_type, edited_photos_limit,
         price, deposit_amount, remaining_amount, booking_date,
         makeup_start, makeup_end, makeup_staff_id,
         shoot_start, shoot_end, photographer_id, edit_staff_id, room_id,
         status, payment_status, deposit_reserved, hold_policy, final_link, cancel_reason, created_at, updated_at
       )
       VALUES (
         $1, $2, $3, $4, $5::jsonb, $6, $7,
         $8, $9, $10, $11,
         $12, $13, $14,
         $15, $16, $17, $18, $19,
         'Chờ cọc 30%', 'Chờ cọc 30%', FALSE, $20, NULL, NULL, $21, $21
       )`,
      [
        bookingId,
        conversationId,
        conv.customer_id,
        pkg.id,
        JSON.stringify(convExtraIds),
        pkg.shoot_type,
        pkg.edited_photos_limit,
        pkg.price,
        pkg.deposit_amount,
        pkg.remaining_amount,
        prop.proposal_date,
        prop.makeup_start ? String(prop.makeup_start).trim() : null,
        prop.makeup_end ? String(prop.makeup_end).trim() : null,
        prop.makeup_staff_id ?? null,
        String(prop.shoot_start).trim(),
        String(prop.shoot_end).trim(),
        prop.photographer_id,
        resolvedEditStaffId,
        prop.room_id,
        holdPolicy,
        now,
      ],
    );

    const createdRow = await loadBookingRow(client, bookingId);
    return serializeBooking(createdRow);
  });
}

/**
 * Fetches one booking detail enforcing customer ownership & staff assignment (S4).
 */
export async function getBookingDetail({ user, bookingId }) {
  const row = await loadBookingRow(pool, bookingId);
  if (!row) {
    throw notFound(`Không tìm thấy booking ${bookingId}.`);
  }

  if (user.role === 'customer' && row.customer_id !== user.id) {
    throw forbidden('Bạn không có quyền xem booking của khách hàng khác.');
  }
  if (user.role === 'staff') {
    const assigned = await isStaffAssignedToBooking(pool, bookingId, user.id);
    if (!assigned) {
      throw forbidden('Bạn không được phân công vào booking này.');
    }
  }

  return serializeBooking(row);
}

/**
 * Admin reschedules or cancels a booking (R1, R7, PO #7 Q1/Q2/Q3/Q4/Q7/Q12, PO #8 Q3/Q6).
 */
export async function updateBooking({
  bookingId,
  action,
  date,
  makeupStart = null,
  makeupEnd = null,
  makeupStaffId = null,
  shootStart,
  shootEnd,
  photographerId,
  roomId,
  cancelReason,
}) {
  const MAX_LOCK_RETRIES = 3;
  for (let attempt = 1; attempt <= MAX_LOCK_RETRIES; attempt += 1) {
    const result = await withTransaction(async (client) => {
      let datesToLock = [];
      if (action === 'reschedule') {
        const { rows: dateRows } = await client.query(
          'SELECT booking_date FROM bookings WHERE id = $1',
          [bookingId],
        );
        datesToLock = [...new Set([dateRows[0]?.booking_date, date].filter(Boolean))].sort();
        for (const lockDate of datesToLock) {
          await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
            `schedule:${lockDate}`,
          ]);
        }
      }

      const { rows: lockRows } = await client.query(
        'SELECT * FROM bookings WHERE id = $1 FOR UPDATE',
        [bookingId],
      );
      if (lockRows.length === 0) {
        throw notFound(`Không tìm thấy booking ${bookingId}.`);
      }

      const booking = lockRows[0];
      if (action === 'reschedule' && booking && !datesToLock.includes(booking.booking_date)) {
        return { __retry: true };
      }

      if (booking.status === 'Hoàn thành' || booking.status === 'Đã hủy') {
        throw conflict(`Không thể chỉnh sửa booking đang ở trạng thái ${booking.status}.`);
      }

      // PO #7 Q2/Q3: Block reschedule & cancel while an unexpired pending payment exists.
      const now = new Date();
      const { rows: activePayRows } = await client.query(
        `SELECT id, expires_at
         FROM payments
         WHERE booking_id = $1
           AND status = 'pending'
           AND (expires_at IS NULL OR expires_at > $2)
         ORDER BY created_at DESC
         LIMIT 1`,
        [bookingId, now.toISOString()],
      );
      if (activePayRows.length > 0) {
        const expiry = activePayRows[0].expires_at
          ? formatVnHHMM(activePayRows[0].expires_at)
          : formatVnHHMM(new Date(now.getTime() + 15 * 60 * 1000));
        const actionLabel = action === 'cancel' ? 'hủy' : 'đổi lịch';
        throw conflict(
          `Khách hàng đang có phiên thanh toán chờ hoàn tất đến ${expiry}. Không thể ${actionLabel} booking cho đến sau ${expiry}.`,
        );
      }

      if (action === 'cancel') {
        await client.query(
          `UPDATE bookings
           SET status = 'Đã hủy',
               deposit_reserved = FALSE,
               deposit_clash_reason = NULL,
               cancel_reason = $2,
               updated_at = $3
           WHERE id = $1`,
          [bookingId, cancelReason, now.toISOString()],
        );

        // Release slots and remove unsent reminders; keep staff_jobs visible & locked.
        await client.query('DELETE FROM schedule_blocks WHERE booking_id = $1', [bookingId]);
        await client.query(
          `DELETE FROM notifications WHERE booking_id = $1 AND email_status <> 'sent'`,
          [bookingId],
        );

        const updatedRow = await loadBookingRow(client, bookingId);
        return serializeBooking(updatedRow);
      }

      // action === 'reschedule'
      // PO #7 Q7: Disallow reschedule once shoot job is Đang thực hiện or Hoàn thành.
      const { rows: shootJobs } = await client.query(
        `SELECT status FROM staff_jobs WHERE booking_id = $1 AND task_type = 'shoot'`,
        [bookingId],
      );
      if (shootJobs.some((j) => j.status === 'Đang thực hiện' || j.status === 'Hoàn thành')) {
        throw conflict('Không thể đổi lịch vì buổi chụp ảnh đã bắt đầu hoặc đã hoàn thành.');
      }

      const clash = await checkScheduleClash(
        {
          date,
          makeupStart,
          makeupEnd,
          makeupStaffId,
          shootStart,
          shootEnd,
          photographerId,
          roomId,
          excludeBookingId: bookingId,
        },
        client,
      );

      if (clash.hasClash) {
        if (clash.outsideOpeningHours && clash.conflicts.length === 1) {
          throw conflict(clash.summary);
        }
        throw conflict(
          `Không thể đổi lịch vì trùng tài nguyên: ${clash.summary}`,
          'SCHEDULE_CLASH',
        );
      }

      // PO #7 Q1: Recover deposit_reserved booking straight to Đã đặt lịch on free slot.
      const isRecoveringDeposit = booking.status === 'Chờ cọc 30%' && booking.deposit_reserved;
      const nextStatus = isRecoveringDeposit ? 'Đã đặt lịch' : booking.status;
      const nextDepositReserved = isRecoveringDeposit ? false : booking.deposit_reserved;
      const nextDepositClashReason = isRecoveringDeposit ? null : booking.deposit_clash_reason;

      const { rows: updatedRows } = await client.query(
        `UPDATE bookings
         SET booking_date = $2,
             makeup_start = $3,
             makeup_end = $4,
             makeup_staff_id = $5,
             shoot_start = $6,
             shoot_end = $7,
             photographer_id = $8,
             room_id = $9,
             status = $10,
             deposit_reserved = $11,
             deposit_clash_reason = $12,
             updated_at = $13
         WHERE id = $1
         RETURNING *`,
        [
          bookingId,
          date,
          makeupStart,
          makeupEnd,
          makeupStaffId,
          shootStart,
          shootEnd,
          photographerId,
          roomId,
          nextStatus,
          nextDepositReserved,
          nextDepositClashReason,
          now.toISOString(),
        ],
      );

      if (nextStatus === 'Đã đặt lịch') {
        const roomName = await upsertReminderForBooking(client, updatedRows[0]);
        await syncScheduleBlocksAndJobsForConfirmedBooking(client, updatedRows[0], roomName);
      }

      const fullRow = await loadBookingRow(client, bookingId);
      return serializeBooking(fullRow);
    });

    if (!result?.__retry) {
      return result;
    }

    if (attempt === MAX_LOCK_RETRIES) {
      throw conflict('Lịch booking vừa thay đổi đồng thời. Vui lòng thử lại.');
    }
  }
}

/**
 * Returns gallery previews, selected photo IDs, finalLink, and canReceive flag (S4).
 */
export async function getBookingGallery({ user, bookingId }) {
  const { rows: bookingRows } = await pool.query(
    `SELECT id, customer_id, status, payment_status, edited_photos_limit, final_link
     FROM bookings WHERE id = $1`,
    [bookingId],
  );
  if (bookingRows.length === 0) {
    throw notFound(`Không tìm thấy gallery cho booking ${bookingId}.`);
  }
  const booking = bookingRows[0];

  if (user.role === 'customer' && booking.customer_id !== user.id) {
    throw forbidden('Bạn không có quyền xem gallery của booking khách hàng khác.');
  }
  if (user.role === 'staff') {
    const assigned = await isStaffAssignedToBooking(pool, bookingId, user.id);
    if (!assigned) {
      throw forbidden('Bạn không được phân công vào booking này.');
    }
  }

  const [{ rows: previewRows }, { rows: selectionRows }] = await Promise.all([
    pool.query(
      `SELECT id, booking_id, file_name, mime_type, file_size, image_url, uploaded_by, uploaded_at
       FROM booking_previews
       WHERE booking_id = $1
       ORDER BY uploaded_at ASC, id ASC`,
      [bookingId],
    ),
    pool.query(
      `SELECT preview_id
       FROM booking_photo_selections
       WHERE booking_id = $1
       ORDER BY selected_at ASC, preview_id ASC`,
      [bookingId],
    ),
  ]);

  const canReceive =
    booking.status === 'Đã đặt lịch' &&
    booking.payment_status === 'Đã thanh toán đủ' &&
    Boolean(booking.final_link);

  return {
    bookingId: booking.id,
    status: booking.status,
    paymentStatus: booking.payment_status,
    editedPhotosLimit: Number(booking.edited_photos_limit),
    previews: previewRows.map((p) => ({
      id: p.id,
      bookingId: p.booking_id,
      fileName: p.file_name,
      mimeType: p.mime_type,
      size: Number(p.file_size),
      imageUrl: p.image_url,
      uploadedBy: p.uploaded_by,
      uploadedAt: formatVietnamIso(p.uploaded_at),
    })),
    selectedPhotoIds: selectionRows.map((s) => s.preview_id),
    finalLink: booking.final_link ?? null,
    canReceive,
  };
}

/**
 * Replaces the booking's selected preview photos (R5 & PO #8 Q9 lock after 70% payment).
 */
export async function updateGallerySelection({ user, bookingId, selectedPhotoIds }) {
  return withTransaction(async (client) => {
    const { rows: bookingRows } = await client.query(
      `SELECT id, customer_id, status, payment_status, edited_photos_limit
       FROM bookings
       WHERE id = $1
       FOR UPDATE`,
      [bookingId],
    );
    if (bookingRows.length === 0) {
      throw notFound(`Không tìm thấy booking ${bookingId}.`);
    }
    const booking = bookingRows[0];

    if (booking.customer_id !== user.id) {
      throw forbidden('Bạn không có quyền chọn ảnh trên booking của khách hàng khác.');
    }

    if (
      booking.status === 'Hoàn thành' ||
      booking.status === 'Đã hủy' ||
      booking.payment_status === 'Đã thanh toán đủ'
    ) {
      throw conflict(
        'Danh sách ảnh chỉnh sửa đã được khóa sau khi thanh toán đủ 70% hoặc kết thúc booking.',
      );
    }

    const limit = Number(booking.edited_photos_limit);
    if (selectedPhotoIds.length > limit) {
      throw conflict(
        `Số ảnh đã chọn (${selectedPhotoIds.length}) vượt quá giới hạn tối đa ${limit} ảnh của gói.`,
      );
    }

    const { rows: previewRows } = await client.query(
      `SELECT id FROM booking_previews WHERE booking_id = $1 AND id = ANY($2::varchar[])`,
      [bookingId, selectedPhotoIds],
    );
    if (previewRows.length !== selectedPhotoIds.length) {
      throw badRequest('Danh sách ảnh chọn chưa hợp lệ.', {
        selectedPhotoIds: 'Một hoặc nhiều mã ảnh không thuộc gallery của booking này.',
      });
    }

    await client.query('DELETE FROM booking_photo_selections WHERE booking_id = $1', [bookingId]);
    for (const previewId of selectedPhotoIds) {
      await client.query(
        `INSERT INTO booking_photo_selections (booking_id, preview_id, selected_at)
         VALUES ($1, $2, NOW())`,
        [bookingId, previewId],
      );
    }

    return {
      bookingId: booking.id,
      editedPhotosLimit: limit,
      selectedPhotoIds,
      selectedCount: selectedPhotoIds.length,
    };
  });
}

/**
 * Admin attaches final delivery link only after full payment and completed edit job (PO #7 Q11).
 */
export async function setBookingFinalLink({ bookingId, finalLink }) {
  return withTransaction(async (client) => {
    const { rows: bookingRows } = await client.query(
      `SELECT id, status, payment_status FROM bookings WHERE id = $1 FOR UPDATE`,
      [bookingId],
    );
    if (bookingRows.length === 0) {
      throw notFound(`Không tìm thấy booking ${bookingId}.`);
    }
    const booking = bookingRows[0];

    if (booking.status !== 'Đã đặt lịch' || booking.payment_status !== 'Đã thanh toán đủ') {
      throw conflict(
        `Booking ${bookingId} chỉ được gắn link ảnh cuối sau khi đã thanh toán đủ 70% và công việc chỉnh ảnh đã Hoàn thành.`,
      );
    }

    const { rows: editJobs } = await client.query(
      `SELECT id, status
       FROM staff_jobs
       WHERE booking_id = $1 AND task_type = 'edit'
       FOR UPDATE`,
      [bookingId],
    );
    if (editJobs.length === 0 || editJobs.some((job) => job.status !== 'Hoàn thành')) {
      throw conflict(
        `Booking ${bookingId} chỉ được gắn link ảnh cuối sau khi công việc chỉnh ảnh đã Hoàn thành.`,
      );
    }

    const now = new Date().toISOString();
    const { rows } = await client.query(
      `UPDATE bookings
       SET final_link = $2, updated_at = $3
       WHERE id = $1
       RETURNING id, status, payment_status, final_link, updated_at`,
      [bookingId, finalLink, now],
    );

    return {
      booking: {
        id: rows[0].id,
        status: rows[0].status,
        paymentStatus: rows[0].payment_status,
        finalLink: rows[0].final_link,
        updatedAt: formatVietnamIso(rows[0].updated_at),
      },
    };
  });
}

/**
 * Customer marks photos received (R6) and auto-completes linked conversation (PO #8 Q4).
 */
export async function receiveBookingPhotos({ user, bookingId }) {
  return withTransaction(async (client) => {
    const { rows: bookingRows } = await client.query(
      `SELECT id, customer_id, conversation_id, status, payment_status, final_link
       FROM bookings
       WHERE id = $1
       FOR UPDATE`,
      [bookingId],
    );
    if (bookingRows.length === 0) {
      throw notFound(`Không tìm thấy booking ${bookingId}.`);
    }
    const booking = bookingRows[0];

    if (booking.customer_id !== user.id) {
      throw forbidden('Chỉ khách hàng sở hữu booking mới được xác nhận nhận ảnh.');
    }

    if (
      booking.status !== 'Đã đặt lịch' ||
      booking.payment_status !== 'Đã thanh toán đủ' ||
      !booking.final_link
    ) {
      throw conflict(
        `Booking ${bookingId} cần thanh toán đủ 70% còn lại và có link ảnh hoàn chỉnh trước khi nhận ảnh.`,
      );
    }

    const now = new Date().toISOString();
    const { rows } = await client.query(
      `UPDATE bookings
       SET status = 'Hoàn thành', updated_at = $2
       WHERE id = $1
       RETURNING id, status, payment_status, final_link, updated_at`,
      [bookingId, now],
    );

    if (booking.conversation_id) {
      await client.query(
        `UPDATE conversations
         SET status = 'Hoàn thành', updated_at = $2
         WHERE id = $1`,
        [booking.conversation_id, now],
      );
    }

    return {
      booking: {
        id: rows[0].id,
        status: rows[0].status,
        paymentStatus: rows[0].payment_status,
        finalLink: rows[0].final_link,
        updatedAt: formatVietnamIso(rows[0].updated_at),
      },
    };
  });
}

export default {
  BOOKING_STATUSES,
  listBookings,
  createBookingFromConversation,
  getBookingDetail,
  updateBooking,
  getBookingGallery,
  updateGallerySelection,
  setBookingFinalLink,
  receiveBookingPhotos,
};
