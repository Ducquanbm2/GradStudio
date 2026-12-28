import { query, withTransaction } from '../db/pool.js';
import { conflict, forbidden, notFound } from '../utils/appError.js';

export const JOB_STATUSES = Object.freeze(['Chưa thực hiện', 'Đang thực hiện', 'Hoàn thành']);

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

const LOCKED_BOOKING_STATUSES = new Set(['Đã hủy', 'Hoàn thành']);

function formatVnHHMM(value) {
  const date = value instanceof Date ? value : new Date(value);
  const vn = new Date(date.getTime() + VN_OFFSET_MS);
  const hh = String(vn.getUTCHours()).padStart(2, '0');
  const mm = String(vn.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function mapJobRow(row) {
  const job = {
    id: row.id,
    bookingId: row.booking_id,
    staffId: row.staff_id,
    staffName: row.staff_name,
    customerName: row.customer_name,
    taskType: row.task_type,
    title: row.title,
    date: row.job_date,
    start: String(row.start_time).trim(),
    end: String(row.end_time).trim(),
    location: row.location,
    status: row.status,
  };
  if (row.booking_status === 'Đã hủy') {
    job.bookingStatus = 'Đã hủy';
  }
  return job;
}

/**
 * Lists staff jobs scoped by caller role (S4):
 * - staff sees strictly their own assigned jobs (sj.staff_id = user.id)
 * - admin sees all jobs in the studio
 * Optional calendar date filter (YYYY-MM-DD), ordered by date, start, id ascending.
 */
export async function listStaffJobs({ user, date } = {}) {
  if (!user || (user.role !== 'staff' && user.role !== 'admin')) {
    throw forbidden('Chỉ nhân sự và Admin được xem công việc.');
  }

  const conditions = [];
  const params = [];

  if (user.role === 'staff') {
    params.push(user.id);
    conditions.push(`sj.staff_id = $${params.length}`);
  }

  if (date) {
    params.push(date);
    conditions.push(`sj.job_date = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await query(
    `SELECT
       sj.id,
       sj.booking_id,
       sj.staff_id,
       staff.name AS staff_name,
       cust.name AS customer_name,
       sj.task_type,
       sj.title,
       sj.job_date,
       sj.start_time,
       sj.end_time,
       sj.location,
       sj.status,
       b.status AS booking_status
     FROM staff_jobs sj
     JOIN bookings b ON b.id = sj.booking_id
     JOIN users staff ON staff.id = sj.staff_id
     JOIN users cust ON cust.id = b.customer_id
     ${whereClause}
     ORDER BY sj.job_date ASC, sj.start_time ASC, sj.id ASC`,
    params,
  );

  return rows.map(mapJobRow);
}

/**
 * Updates a staff job status inside a transaction with consistent bookings -> staff_jobs locking:
 * 1. Role & ownership (S4): staff may only update jobs assigned to them.
 * 2. Booking lock: jobs of cancelled or completed bookings cannot be updated (409).
 * 3. Free transitions (PO #7 Q8): staff may move between all 3 statuses in any order
 *    (jumping steps or reversing). Repeating the current status is an idempotent 200 no-op.
 * 4. Two PO business locks (409):
 *    a) makeup & shoot: locked while an unexpired pending 70% payment exists (with HH:MM expiry),
 *       and permanently locked once the booking is Đã thanh toán đủ (PO #1 Q1, #3 Q1, #7 Q8).
 *    b) edit: can only start after customer photo selection + Đã thanh toán đủ,
 *       and permanently locked after Admin attaches finalLink (PO #3 Q1, #7 Q8 & Q11).
 */
export async function updateStaffJobStatus({ user, jobId, status }) {
  if (!user || (user.role !== 'staff' && user.role !== 'admin')) {
    throw forbidden('Chỉ nhân sự và Admin được cập nhật công việc.');
  }

  return withTransaction(async (client) => {
    // Acquire locks in consistent order (bookings -> staff_jobs) to prevent deadlocks and races
    // with concurrent 70% payments or Admin final-link updates.
    const { rows: lookupRows } = await client.query(
      'SELECT booking_id FROM staff_jobs WHERE id = $1',
      [jobId],
    );

    if (lookupRows.length === 0) {
      throw notFound('Không tìm thấy công việc.');
    }

    await client.query('SELECT id FROM bookings WHERE id = $1 FOR UPDATE', [
      lookupRows[0].booking_id,
    ]);

    const { rows } = await client.query(
      `SELECT
         sj.id,
         sj.booking_id,
         sj.staff_id,
         staff.name AS staff_name,
         cust.name AS customer_name,
         sj.task_type,
         sj.title,
         sj.job_date,
         sj.start_time,
         sj.end_time,
         sj.location,
         sj.status,
         b.status AS booking_status,
         b.payment_status AS booking_payment_status,
         b.final_link AS booking_final_link
       FROM staff_jobs sj
       JOIN bookings b ON b.id = sj.booking_id
       JOIN users staff ON staff.id = sj.staff_id
       JOIN users cust ON cust.id = b.customer_id
       WHERE sj.id = $1
       FOR UPDATE OF sj`,
      [jobId],
    );

    if (rows.length === 0) {
      throw notFound('Không tìm thấy công việc.');
    }

    const jobRow = rows[0];

    if (user.role === 'staff' && jobRow.staff_id !== user.id) {
      throw forbidden('Bạn chỉ được cập nhật công việc được giao cho mình.');
    }

    if (LOCKED_BOOKING_STATUSES.has(jobRow.booking_status)) {
      throw conflict('Không thể cập nhật công việc của booking đã hủy hoặc đã hoàn thành.');
    }

    if (jobRow.status === status) {
      return mapJobRow(jobRow);
    }

    const now = new Date();

    if (jobRow.task_type === 'makeup' || jobRow.task_type === 'shoot') {
      if (jobRow.booking_payment_status === 'Đã thanh toán đủ') {
        const taskLabel = jobRow.task_type === 'makeup' ? 'trang điểm' : 'chụp ảnh';
        throw conflict(
          `Booking ${jobRow.booking_id} đã thanh toán đủ 70%, không thể thay đổi trạng thái công việc ${taskLabel}.`,
        );
      }

      const { rows: pendingRemRows } = await client.query(
        `SELECT id, expires_at
         FROM payments
         WHERE booking_id = $1
           AND payment_type = 'remaining'
           AND status = 'pending'
           AND (expires_at IS NULL OR expires_at > $2)
         ORDER BY created_at DESC
         LIMIT 1`,
        [jobRow.booking_id, now.toISOString()],
      );

      if (pendingRemRows.length > 0) {
        const expiryLabel = pendingRemRows[0].expires_at
          ? formatVnHHMM(pendingRemRows[0].expires_at)
          : formatVnHHMM(new Date(now.getTime() + 15 * 60 * 1000));
        throw conflict(
          `Khách hàng đang có phiên thanh toán 70% chờ hoàn tất đến ${expiryLabel}. Không thể thay đổi trạng thái công việc cho đến sau ${expiryLabel}.`,
        );
      }
    } else if (jobRow.task_type === 'edit') {
      if (jobRow.booking_final_link) {
        throw conflict(
          `Booking ${jobRow.booking_id} đã được gắn link ảnh cuối, công việc chỉnh ảnh đã bị khóa.`,
        );
      }

      if (jobRow.booking_payment_status !== 'Đã thanh toán đủ') {
        throw conflict(
          'Chỉ được bắt đầu công việc chỉnh ảnh sau khi khách hàng đã chọn ảnh và thanh toán đủ 70%.',
        );
      }

      const { rows: selectionRows } = await client.query(
        'SELECT COUNT(*)::int AS total FROM booking_photo_selections WHERE booking_id = $1',
        [jobRow.booking_id],
      );
      if (selectionRows[0].total < 1) {
        throw conflict(
          'Chỉ được bắt đầu công việc chỉnh ảnh sau khi khách hàng đã chọn ảnh và thanh toán đủ 70%.',
        );
      }
    }

    await client.query(
      `UPDATE staff_jobs
       SET status = $1, updated_at = NOW()
       WHERE id = $2`,
      [status, jobId],
    );

    return mapJobRow({ ...jobRow, status });
  });
}

export default {
  JOB_STATUSES,
  listStaffJobs,
  updateStaffJobStatus,
};
