import bcrypt from 'bcryptjs';
import { pool } from '../db/pool.js';
import { conflict } from '../utils/appError.js';

const BCRYPT_ROUNDS = 10;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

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

function serializeAdminAccount(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: formatVietnamIso(row.created_at),
  };
}

function serializeSettings(row) {
  return {
    openingHours: {
      start: String(row.opening_start).trim(),
      end: String(row.opening_end).trim(),
    },
    reminderHoursBefore: Number(row.reminder_hours_before),
    updatedAt: formatVietnamIso(row.updated_at),
  };
}

/**
 * Lists admin accounts without exposing password hashes.
 */
export async function listAdminAccounts() {
  const { rows } = await pool.query(
    `SELECT id, name, email, role, created_at
     FROM users
     WHERE role = 'admin'
     ORDER BY created_at ASC, id ASC`,
  );
  return rows.map(serializeAdminAccount);
}

/**
 * Creates a new admin account with bcryptjs-hashed password and hardcoded role = 'admin'.
 * Rejects case-insensitive duplicate emails with 409 CONFLICT.
 */
export async function createAdminAccount({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const { rows: existingRows } = await pool.query(
    'SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1',
    [normalizedEmail],
  );
  if (existingRows.length > 0) {
    throw conflict(`Email ${normalizedEmail} đã tồn tại trong hệ thống.`);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const { rows: seqRows } = await pool.query(`SELECT nextval('seq_admin_num') AS seq`);
  const id = `u-admin-${String(seqRows[0].seq).padStart(2, '0')}`;

  try {
    const { rows } = await pool.query(
      `INSERT INTO users (id, name, email, password_hash, role, specialty, created_at)
       VALUES ($1, $2, $3, $4, 'admin', NULL, NOW())
       RETURNING id, name, email, role, created_at`,
      [id, name.trim(), normalizedEmail, passwordHash],
    );
    return serializeAdminAccount(rows[0]);
  } catch (err) {
    if (err?.code === '23505') {
      throw conflict(`Email ${normalizedEmail} đã tồn tại trong hệ thống.`);
    }
    throw err;
  }
}

/**
 * Reads system settings (opening hours and reminder lead time in hours).
 */
export async function getSystemSettings() {
  const { rows } = await pool.query(
    `SELECT opening_start, opening_end, reminder_hours_before, updated_at
     FROM system_settings
     WHERE id = 1`,
  );
  if (rows.length === 0) {
    return {
      openingHours: { start: '08:00', end: '20:00' },
      reminderHoursBefore: 24,
      updatedAt: formatVietnamIso(new Date()),
    };
  }
  return serializeSettings(rows[0]);
}

/**
 * Updates system settings.
 * Per PO #7 Q4 & Q13, existing bookings and existing reminders keep their current values;
 * new values apply only to subsequent proposals/bookings/reschedules and newly created reminders.
 */
export async function updateSystemSettings({ openingHours, reminderHoursBefore }) {
  const { rows } = await pool.query(
    `INSERT INTO system_settings (id, opening_start, opening_end, reminder_hours_before, updated_at)
     VALUES (1, $1, $2, $3, NOW())
     ON CONFLICT (id) DO UPDATE
     SET opening_start = EXCLUDED.opening_start,
         opening_end = EXCLUDED.opening_end,
         reminder_hours_before = EXCLUDED.reminder_hours_before,
         updated_at = NOW()
     RETURNING opening_start, opening_end, reminder_hours_before, updated_at`,
    [openingHours.start, openingHours.end, reminderHoursBefore],
  );
  return serializeSettings(rows[0]);
}

export default {
  listAdminAccounts,
  createAdminAccount,
  getSystemSettings,
  updateSystemSettings,
};
