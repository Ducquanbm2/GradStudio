import { query, withTransaction } from '../db/pool.js';
import { conflict, forbidden, notFound } from '../utils/appError.js';

export const JOB_STATUSES = Object.freeze([
  'Chưa thực hiện',
  'Đang thực hiện',
  'Hoàn thành',
]);

const ALLOWED_NEXT_STATUS = Object.freeze({
  'Chưa thực hiện': 'Đang thực hiện',
  'Đang thực hiện': 'Hoàn thành',
});

const LOCKED_BOOKING_STATUSES = new Set(['Đã hủy', 'Hoàn thành']);

function mapJobRow(row) {
  return {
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
       sj.status
     FROM staff_jobs sj
     JOIN bookings b ON b.id = sj.booking_id
     JOIN users staff ON staff.id = sj.staff_id
     JOIN users cust ON cust.id = b.customer_id
     ${whereClause}
     ORDER BY sj.job_date ASC, sj.start_time ASC, sj.id ASC`,
    params
  );

  return rows.map(mapJobRow);
}

/**
 * Updates a staff job status inside a transaction with row-level locking (FOR UPDATE OF sj):
 * 1. Role & ownership (S4): staff may only update jobs assigned to them.
 * 2. Booking lock: jobs of cancelled or completed bookings cannot be updated (409).
 * 3. Forward-only state machine: Chưa thực hiện -> Đang thực hiện -> Hoàn thành.
 *    Repeating the current status is an idempotent no-op returning 200.
 */
export async function updateStaffJobStatus({ user, jobId, status }) {
  if (!user || (user.role !== 'staff' && user.role !== 'admin')) {
    throw forbidden('Chỉ nhân sự và Admin được cập nhật công việc.');
  }

  return withTransaction(async (client) => {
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
         b.status AS booking_status
       FROM staff_jobs sj
       JOIN bookings b ON b.id = sj.booking_id
       JOIN users staff ON staff.id = sj.staff_id
       JOIN users cust ON cust.id = b.customer_id
       WHERE sj.id = $1
       FOR UPDATE OF sj`,
      [jobId]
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

    if (ALLOWED_NEXT_STATUS[jobRow.status] !== status) {
      throw conflict('Không thể chuyển ngược hoặc bỏ qua bước của công việc.');
    }

    await client.query(
      `UPDATE staff_jobs
       SET status = $1, updated_at = NOW()
       WHERE id = $2`,
      [status, jobId]
    );

    return mapJobRow({ ...jobRow, status });
  });
}

export default {
  JOB_STATUSES,
  listStaffJobs,
  updateStaffJobStatus,
};
