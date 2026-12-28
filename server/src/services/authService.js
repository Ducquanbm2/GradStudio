import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { query } from '../db/pool.js';
import { unauthorized } from '../utils/appError.js';

const JWT_EXPIRES_IN = '12h';
const INVALID_CREDENTIALS_MESSAGE = 'Email hoặc mật khẩu không chính xác.';

// Precomputed dummy bcrypt hash so unknown-email lookups perform equivalent work.
const DUMMY_BCRYPT_HASH = '$2a$10$CwTycUXWue0Thq9StjUM0uJ8dP4fL8d3O3sY0J8wC9fJ5v5e5e5e.';

function toPublicUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    specialty: row.specialty ?? null,
  };
}

export async function findUserForAuthByEmail(email) {
  const { rows } = await query(
    `SELECT id, name, email, password_hash, role, specialty
     FROM users
     WHERE LOWER(email) = LOWER($1)
     LIMIT 1`,
    [email],
  );
  return rows[0] || null;
}

export async function findPublicUserById(userId) {
  const { rows } = await query(
    `SELECT id, name, email, role, specialty
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [userId],
  );
  return rows[0] ? toPublicUser(rows[0]) : null;
}

export async function loginWithEmailAndPassword(email, password) {
  const userRow = await findUserForAuthByEmail(email);

  if (!userRow) {
    await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
    throw unauthorized(INVALID_CREDENTIALS_MESSAGE, 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await bcrypt.compare(password, userRow.password_hash);
  if (!isPasswordValid) {
    throw unauthorized(INVALID_CREDENTIALS_MESSAGE, 'INVALID_CREDENTIALS');
  }

  const user = toPublicUser(userRow);
  const token = jwt.sign(
    {
      sub: user.id,
      id: user.id,
      role: user.role,
      email: user.email,
      name: user.name,
    },
    env.JWT_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: JWT_EXPIRES_IN,
    },
  );

  return { token, user };
}

export async function getCurrentUser(userId) {
  const user = await findPublicUserById(userId);
  if (!user) {
    throw unauthorized('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.');
  }
  return user;
}

export default {
  findUserForAuthByEmail,
  findPublicUserById,
  loginWithEmailAndPassword,
  getCurrentUser,
};
