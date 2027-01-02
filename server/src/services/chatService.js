import { pool, withTransaction } from '../db/pool.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/appError.js';
import { checkScheduleClash } from './scheduleService.js';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export const CONVERSATION_STATUSES = Object.freeze([
  'Chưa trả lời',
  'Đang tư vấn',
  'Đã chốt lịch',
  'Hoàn thành',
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

function serializeProposal(row) {
  if (!row || !row.id) {
    return null;
  }
  const proposal = {
    id: row.id,
    date: row.proposal_date,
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
    note: row.note ?? '',
    status: row.status,
    customerNote: row.customer_note ?? null,
    proposedAt: formatVietnamIso(row.proposed_at),
    respondedAt: formatVietnamIso(row.responded_at),
  };
  if (row.invalidation_reason) {
    proposal.invalidationReason = row.invalidation_reason;
  }
  return proposal;
}

function serializeMessage(row) {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    senderName: row.sender_name,
    senderRole: row.sender_role,
    content: row.content,
    createdAt: formatVietnamIso(row.created_at),
  };
}

function packageIncludesMakeup(pkg) {
  return Boolean(
    pkg &&
    (pkg.id === 'pkg-grad-premium' ||
      (Array.isArray(pkg.includes) && pkg.includes.some((item) => /make-?up/i.test(String(item))))),
  );
}

function serializeConversation(row, proposal = null) {
  const conversation = {
    id: row.id,
    customerId: row.customer_id,
    customerName: row.customer_name,
    packageId: row.package_id,
    packageName: row.package_name,
    extraIds: Array.isArray(row.extra_ids) ? row.extra_ids : [],
    preferredDate: row.preferred_date,
    preferredTime: String(row.preferred_time).trim(),
    status: row.status,
    bookingId: row.booking_id ?? null,
    proposal,
    lastMessage: row.last_message ?? '',
    updatedAt: formatVietnamIso(row.updated_at),
  };
  if (row.booking_id && row.booking_status) {
    conversation.bookingStatus = row.booking_status;
  }
  return conversation;
}

async function nextMessageId(client) {
  const { rows } = await client.query(`SELECT nextval('seq_message_num') AS seq`);
  return `MSG-${String(rows[0].seq).padStart(4, '0')}`;
}

async function nextConversationId(client) {
  const { rows } = await client.query(`SELECT nextval('seq_conversation_num') AS seq`);
  return `CONV-${rows[0].seq}`;
}

async function loadLatestProposal(db, conversationId) {
  const { rows } = await db.query(
    `SELECT
       p.id,
       p.proposal_date,
       p.makeup_start,
       p.makeup_end,
       p.makeup_staff_id,
       mu.name AS makeup_staff_name,
       p.shoot_start,
       p.shoot_end,
       p.photographer_id,
       pu.name AS photographer_name,
       p.room_id,
       r.name AS room_name,
       p.note,
       p.status,
       p.customer_note,
       p.invalidation_reason,
       p.proposed_at,
       p.responded_at
     FROM proposals p
     LEFT JOIN users mu ON mu.id = p.makeup_staff_id
     JOIN users pu ON pu.id = p.photographer_id
     JOIN rooms r ON r.id = p.room_id
     WHERE p.conversation_id = $1
     ORDER BY p.proposed_at DESC, p.id DESC
     LIMIT 1`,
    [conversationId],
  );
  return rows.length > 0 ? serializeProposal(rows[0]) : null;
}

async function loadConversationMessages(db, conversationId) {
  const { rows } = await db.query(
    `SELECT
       m.id,
       m.conversation_id,
       m.sender_id,
       u.name AS sender_name,
       m.sender_role,
       m.content,
       m.created_at
     FROM messages m
     JOIN users u ON u.id = m.sender_id
     WHERE m.conversation_id = $1
     ORDER BY m.created_at ASC, m.id ASC`,
    [conversationId],
  );
  return rows.map(serializeMessage);
}

async function loadConversationRow(db, conversationId, { forUpdate = false } = {}) {
  const lockSql = forUpdate ? 'FOR UPDATE OF c' : '';
  const { rows } = await db.query(
    `SELECT
       c.id,
       c.customer_id,
       u.name AS customer_name,
       c.package_id,
       pkg.name AS package_name,
       pkg.includes AS package_includes,
       c.extra_ids,
       c.preferred_date,
       c.preferred_time,
       c.status,
       b.id AS booking_id,
       b.status AS booking_status,
       c.last_message,
       c.updated_at
     FROM conversations c
     JOIN users u ON u.id = c.customer_id
     JOIN packages pkg ON pkg.id = c.package_id
     LEFT JOIN bookings b ON b.conversation_id = c.id
     WHERE c.id = $1
     ${lockSql}`,
    [conversationId],
  );
  return rows.length > 0 ? rows[0] : null;
}

/**
 * Lists conversations scoped by role (S4): customer sees only own conversations, admin sees all.
 */
export async function listConversations({ user, status }) {
  const conditions = [];
  const params = [];

  if (user.role === 'customer') {
    params.push(user.id);
    conditions.push(`c.customer_id = $${params.length}`);
  }

  if (status) {
    params.push(status);
    conditions.push(`c.status = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT
       c.id,
       c.customer_id,
       u.name AS customer_name,
       c.package_id,
       pkg.name AS package_name,
       pkg.includes AS package_includes,
       c.extra_ids,
       c.preferred_date,
       c.preferred_time,
       c.status,
       b.id AS booking_id,
       b.status AS booking_status,
       c.last_message,
       c.updated_at
     FROM conversations c
     JOIN users u ON u.id = c.customer_id
     JOIN packages pkg ON pkg.id = c.package_id
     LEFT JOIN bookings b ON b.conversation_id = c.id
     ${whereClause}
     ORDER BY c.updated_at DESC, c.id DESC`,
    params,
  );

  const conversations = await Promise.all(
    rows.map(async (row) => {
      const proposal = await loadLatestProposal(pool, row.id);
      return serializeConversation(row, proposal);
    }),
  );

  return conversations;
}

/**
 * Creates a new conversation (201) or appends into the customer's open unbooked conversation (200)
 * per PO #7 Q5 & PO #3 Q3.
 */
export async function createOrAppendConversation({
  user,
  packageId,
  preferredDate,
  preferredTime,
  extraIds = [],
  message,
}) {
  const uniqueExtraIds = Array.from(new Set(extraIds));

  return withTransaction(async (client) => {
    // Verify package & extras exist
    const { rows: pkgRows } = await client.query('SELECT id, name FROM packages WHERE id = $1', [
      packageId,
    ]);
    if (pkgRows.length === 0) {
      throw badRequest('Thông tin yêu cầu đặt lịch chưa hợp lệ.', {
        packageId: 'Gói chụp không tồn tại.',
      });
    }

    if (uniqueExtraIds.length > 0) {
      const { rows: extraRows } = await client.query(
        'SELECT id FROM extras WHERE id = ANY($1::varchar[])',
        [uniqueExtraIds],
      );
      if (extraRows.length !== uniqueExtraIds.length) {
        throw badRequest('Thông tin yêu cầu đặt lịch chưa hợp lệ.', {
          extraIds: 'Có dịch vụ bổ sung không tồn tại.',
        });
      }
    }

    // PO #7 Q5: check for an existing open unbooked conversation for this customer (latest message first).
    const { rows: openRows } = await client.query(
      `SELECT c.id
       FROM conversations c
       LEFT JOIN bookings b ON b.conversation_id = c.id
       WHERE c.customer_id = $1
         AND c.status <> 'Hoàn thành'
         AND b.id IS NULL
       ORDER BY c.updated_at DESC, c.id DESC
       LIMIT 1
       FOR UPDATE OF c`,
      [user.id],
    );

    const now = new Date().toISOString();

    if (openRows.length === 0) {
      const conversationId = await nextConversationId(client);
      const messageId = await nextMessageId(client);

      await client.query(
        `INSERT INTO conversations (
           id, customer_id, package_id, extra_ids, preferred_date, preferred_time,
           status, last_message, created_at, updated_at
         )
         VALUES ($1, $2, $3, $4::jsonb, $5, $6, 'Chưa trả lời', $7, $8, $8)`,
        [
          conversationId,
          user.id,
          packageId,
          JSON.stringify(uniqueExtraIds),
          preferredDate,
          preferredTime,
          message,
          now,
        ],
      );

      await client.query(
        `INSERT INTO messages (id, conversation_id, sender_id, sender_role, content, created_at)
         VALUES ($1, $2, $3, 'customer', $4, $5)`,
        [messageId, conversationId, user.id, message, now],
      );

      const convRow = await loadConversationRow(client, conversationId);
      const messages = await loadConversationMessages(client, conversationId);
      return {
        statusCode: 201,
        conversation: serializeConversation(convRow, null),
        messages,
      };
    }

    // Append into open unbooked conversation (PO #7 Q5 & PO #3 Q3).
    const existingId = openRows[0].id;
    const existing = await loadConversationRow(client, existingId);
    const oldExtras = Array.isArray(existing.extra_ids) ? existing.extra_ids : [];

    const addsMakeup = uniqueExtraIds.includes('ext-makeup') && !oldExtras.includes('ext-makeup');
    const changedScheduleOrPkg =
      existing.package_id !== packageId ||
      existing.preferred_date !== preferredDate ||
      String(existing.preferred_time).trim() !== preferredTime ||
      addsMakeup;

    let nextStatus = existing.status;
    if (existing.status === 'Đã chốt lịch' && changedScheduleOrPkg) {
      nextStatus = 'Đang tư vấn';
      await client.query(
        `UPDATE proposals
         SET status = 'rejected',
             invalidation_reason = 'customer_changed_schedule',
             responded_at = COALESCE(responded_at, $2)
         WHERE conversation_id = $1
           AND status IN ('pending', 'accepted')`,
        [existingId, now],
      );
    }

    const finalExtraIds =
      existing.status === 'Đã chốt lịch' && !changedScheduleOrPkg
        ? Array.from(new Set([...oldExtras, ...uniqueExtraIds]))
        : uniqueExtraIds;

    const messageId = await nextMessageId(client);
    await client.query(
      `UPDATE conversations
       SET package_id = $2,
           extra_ids = $3::jsonb,
           preferred_date = $4,
           preferred_time = $5,
           status = $6,
           last_message = $7,
           updated_at = $8
       WHERE id = $1`,
      [
        existingId,
        packageId,
        JSON.stringify(finalExtraIds),
        preferredDate,
        preferredTime,
        nextStatus,
        message,
        now,
      ],
    );

    await client.query(
      `INSERT INTO messages (id, conversation_id, sender_id, sender_role, content, created_at)
       VALUES ($1, $2, $3, 'customer', $4, $5)`,
      [messageId, existingId, user.id, message, now],
    );

    const updatedRow = await loadConversationRow(client, existingId);
    const proposal = await loadLatestProposal(client, existingId);
    const messages = await loadConversationMessages(client, existingId);
    return {
      statusCode: 200,
      conversation: serializeConversation(updatedRow, proposal),
      messages,
    };
  });
}

/**
 * Fetches one conversation, its latest proposal, and its messages with ownership enforcement (S4).
 */
export async function getConversationDetail({ user, conversationId }) {
  const row = await loadConversationRow(pool, conversationId);
  if (!row) {
    throw notFound(`Không tìm thấy hội thoại ${conversationId}.`);
  }
  if (user.role === 'customer' && row.customer_id !== user.id) {
    throw forbidden('Bạn không có quyền truy cập hội thoại của khách hàng khác.');
  }

  const [proposal, messages] = await Promise.all([
    loadLatestProposal(pool, conversationId),
    loadConversationMessages(pool, conversationId),
  ]);

  return {
    conversation: serializeConversation(row, proposal),
    messages,
  };
}

/**
 * Sends a message in a conversation (S4 ownership). Admin first reply moves Chưa trả lời -> Đang tư vấn.
 */
export async function sendConversationMessage({ user, conversationId, content }) {
  return withTransaction(async (client) => {
    const row = await loadConversationRow(client, conversationId, { forUpdate: true });
    if (!row) {
      throw notFound(`Không tìm thấy hội thoại ${conversationId}.`);
    }
    if (user.role === 'customer' && row.customer_id !== user.id) {
      throw forbidden('Bạn không có quyền gửi tin nhắn trong hội thoại của khách hàng khác.');
    }
    if (row.status === 'Hoàn thành') {
      throw conflict(
        'Hội thoại này đã hoàn thành. Vui lòng gửi yêu cầu đặt lịch mới để mở hội thoại mới.',
      );
    }

    const nextStatus =
      user.role === 'admin' && row.status === 'Chưa trả lời' ? 'Đang tư vấn' : row.status;
    const messageId = await nextMessageId(client);
    const now = new Date().toISOString();

    const { rows: insertedMsgs } = await client.query(
      `INSERT INTO messages (id, conversation_id, sender_id, sender_role, content, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, conversation_id, sender_id, sender_role, content, created_at`,
      [messageId, conversationId, user.id, user.role, content, now],
    );

    const { rows: senderRows } = await client.query('SELECT name FROM users WHERE id = $1', [
      user.id,
    ]);
    const senderName = senderRows[0]?.name || user.name || user.id;

    await client.query(
      `UPDATE conversations
       SET status = $2, last_message = $3, updated_at = $4
       WHERE id = $1`,
      [conversationId, nextStatus, content, now],
    );

    return {
      message: serializeMessage({ ...insertedMsgs[0], sender_name: senderName }),
      conversation: {
        id: conversationId,
        status: nextStatus,
        lastMessage: content,
        updatedAt: formatVietnamIso(now),
      },
    };
  });
}

/**
 * Admin sends a proposed slot after validating opening hours and R1 clash check.
 * Supersedes previous pending/accepted proposals when unbooked (PO #7 Q5).
 */
export async function sendConversationProposal({
  user,
  conversationId,
  date,
  makeupStart = null,
  makeupEnd = null,
  makeupStaffId = null,
  shootStart,
  shootEnd,
  photographerId,
  roomId,
  note = '',
}) {
  return withTransaction(async (client) => {
    const row = await loadConversationRow(client, conversationId, { forUpdate: true });
    if (!row) {
      throw notFound(`Không tìm thấy hội thoại ${conversationId}.`);
    }
    if (row.booking_id || row.status === 'Hoàn thành') {
      throw conflict(
        'Hội thoại này đã gắn booking hoặc đã hoàn thành, vui lòng đổi lịch qua trang quản lý booking.',
      );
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
      },
      client,
    );

    if (clash.hasClash) {
      if (clash.outsideOpeningHours && clash.conflicts.length === 1) {
        throw conflict(clash.summary);
      }
      throw conflict(`Khung giờ đề xuất bị trùng lịch: ${clash.summary}`, 'SCHEDULE_CLASH');
    }

    const extraIds = Array.isArray(row.extra_ids) ? row.extra_ids : [];
    const hasPkgMakeup = packageIncludesMakeup({
      id: row.package_id,
      includes: row.package_includes,
    });
    if (extraIds.includes('ext-makeup') || hasPkgMakeup) {
      const makeupErrors = {};
      if (!makeupStart) {
        makeupErrors.makeupStart = 'Vui lòng chọn giờ bắt đầu make-up.';
      }
      if (!makeupEnd) {
        makeupErrors.makeupEnd = 'Vui lòng chọn giờ kết thúc make-up.';
      }
      if (!makeupStaffId) {
        makeupErrors.makeupStaffId = 'Vui lòng chọn thợ make-up.';
      }
      if (Object.keys(makeupErrors).length > 0) {
        throw badRequest(
          hasPkgMakeup && !extraIds.includes('ext-makeup')
            ? 'Gói chụp đã bao gồm make-up, vui lòng chọn khung giờ và thợ make-up.'
            : 'Hội thoại có dịch vụ make-up bổ sung, vui lòng chọn khung giờ và thợ make-up.',
          makeupErrors,
        );
      }
    }

    const now = new Date().toISOString();

    // Supersede any existing pending/accepted proposals (PO #7 Q5 & #7 cont. Q3).
    await client.query(
      `UPDATE proposals
       SET status = 'rejected',
           invalidation_reason = 'admin_replaced_proposal',
           responded_at = COALESCE(responded_at, $2)
       WHERE conversation_id = $1
         AND status IN ('pending', 'accepted')`,
      [conversationId, now],
    );

    const { rows: countRows } = await client.query(
      'SELECT COUNT(*)::int AS total FROM proposals WHERE conversation_id = $1',
      [conversationId],
    );
    const numSuffix = conversationId.startsWith('CONV-') ? conversationId.slice(5) : conversationId;
    const proposalId = `PROP-${numSuffix}-${String(countRows[0].total + 1).padStart(2, '0')}`;

    await client.query(
      `INSERT INTO proposals (
         id, conversation_id, proposal_date, makeup_start, makeup_end, makeup_staff_id,
         shoot_start, shoot_end, photographer_id, room_id, note, status, customer_note, proposed_at, responded_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pending', NULL, $12, NULL)`,
      [
        proposalId,
        conversationId,
        date,
        makeupStart,
        makeupEnd,
        makeupStaffId,
        shootStart,
        shootEnd,
        photographerId,
        roomId,
        note,
        now,
      ],
    );

    const proposal = await loadLatestProposal(client, conversationId);
    const messageContent =
      note.trim() ||
      (proposal.makeupStaffName
        ? `Đề xuất lịch ngày ${date}: make-up ${proposal.makeupStart}–${proposal.makeupEnd} với ${proposal.makeupStaffName}, chụp ${proposal.shootStart}–${proposal.shootEnd} với ${proposal.photographerName} tại ${proposal.roomName}.`
        : `Đề xuất lịch ngày ${date}: chụp ${proposal.shootStart}–${proposal.shootEnd} với ${proposal.photographerName} tại ${proposal.roomName}.`);

    const messageId = await nextMessageId(client);
    const { rows: senderRows } = await client.query('SELECT name FROM users WHERE id = $1', [
      user.id,
    ]);
    const senderName = senderRows[0]?.name || user.name || user.id;

    const { rows: insertedMsgs } = await client.query(
      `INSERT INTO messages (id, conversation_id, sender_id, sender_role, content, created_at)
       VALUES ($1, $2, $3, 'admin', $4, $5)
       RETURNING id, conversation_id, sender_id, sender_role, content, created_at`,
      [messageId, conversationId, user.id, messageContent, now],
    );

    await client.query(
      `UPDATE conversations
       SET status = 'Đang tư vấn', last_message = $2, updated_at = $3
       WHERE id = $1`,
      [conversationId, messageContent, now],
    );

    return {
      conversation: {
        id: conversationId,
        status: 'Đang tư vấn',
        proposal,
        updatedAt: formatVietnamIso(now),
      },
      message: serializeMessage({ ...insertedMsgs[0], sender_name: senderName }),
    };
  });
}

/**
 * Customer accepts or rejects the latest pending proposal (S4 ownership, R2 agreement gate).
 */
export async function respondToProposal({ user, conversationId, decision, note = null }) {
  return withTransaction(async (client) => {
    const row = await loadConversationRow(client, conversationId, { forUpdate: true });
    if (!row) {
      throw notFound(`Không tìm thấy hội thoại ${conversationId}.`);
    }
    if (row.customer_id !== user.id) {
      throw forbidden('Bạn không có quyền phản hồi đề xuất trên hội thoại của khách hàng khác.');
    }

    const { rows: propRows } = await client.query(
      `SELECT id, status FROM proposals
       WHERE conversation_id = $1
       ORDER BY proposed_at DESC, id DESC
       LIMIT 1
       FOR UPDATE`,
      [conversationId],
    );

    if (propRows.length === 0) {
      throw conflict('Hội thoại chưa có đề xuất khung giờ nào để phản hồi.');
    }
    if (propRows[0].status !== 'pending') {
      throw conflict('Đề xuất khung giờ này đã được phản hồi trước đó.');
    }

    const now = new Date().toISOString();
    const customerNote = note !== null && note.trim() !== '' ? note.trim() : null;
    const nextConversationStatus = decision === 'accepted' ? 'Đã chốt lịch' : 'Đang tư vấn';

    await client.query(
      `UPDATE proposals
       SET status = $2, customer_note = $3, responded_at = $4
       WHERE id = $1`,
      [propRows[0].id, decision, customerNote, now],
    );

    const messageContent =
      customerNote ||
      (decision === 'accepted'
        ? 'Mình đồng ý với khung giờ đề xuất.'
        : 'Mình chưa phù hợp với khung giờ này, nhờ studio đề xuất thêm.');

    const messageId = await nextMessageId(client);
    const { rows: senderRows } = await client.query('SELECT name FROM users WHERE id = $1', [
      user.id,
    ]);
    const senderName = senderRows[0]?.name || user.name || user.id;

    const { rows: insertedMsgs } = await client.query(
      `INSERT INTO messages (id, conversation_id, sender_id, sender_role, content, created_at)
       VALUES ($1, $2, $3, 'customer', $4, $5)
       RETURNING id, conversation_id, sender_id, sender_role, content, created_at`,
      [messageId, conversationId, user.id, messageContent, now],
    );

    await client.query(
      `UPDATE conversations
       SET status = $2, last_message = $3, updated_at = $4
       WHERE id = $1`,
      [conversationId, nextConversationStatus, messageContent, now],
    );

    const proposal = await loadLatestProposal(client, conversationId);

    return {
      conversation: {
        id: conversationId,
        status: nextConversationStatus,
        proposal,
        updatedAt: formatVietnamIso(now),
      },
      message: serializeMessage({ ...insertedMsgs[0], sender_name: senderName }),
    };
  });
}

export default {
  CONVERSATION_STATUSES,
  listConversations,
  createOrAppendConversation,
  getConversationDetail,
  sendConversationMessage,
  sendConversationProposal,
  respondToProposal,
};
