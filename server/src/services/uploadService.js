import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import env from '../config/env.js';
import { query } from '../db/pool.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/appError.js';

export const MAX_PREVIEW_BYTES = 5 * 1024 * 1024; // 5 MiB (5,242,880 bytes)

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const FORBIDDEN_FIELD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const ALLOWED_PAYMENT_STATUSES_FOR_PREVIEW = new Set(['Đã cọc 30%', 'Đã thanh toán đủ']);

// Local minimal valid 1x1 PNG & JPEG buffers for seeded previews that have stored_file_name = NULL.
const SEEDED_FALLBACK_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

const SEEDED_FALLBACK_JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==',
  'base64',
);

const previewMulter = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PREVIEW_BYTES,
    files: 1,
    fields: 10,
    fieldSize: 1024,
    parts: 12,
    fieldNameSize: 100,
    fieldNestingDepth: 2,
    fieldArrayIndexLimit: 10,
  },
});

const parseSinglePreview = previewMulter.fields([{ name: 'file', maxCount: 1 }]);

function isMulterError(err) {
  return err instanceof multer.MulterError || err?.name === 'MulterError';
}

function detectImageFromMagicBytes(buf) {
  if (!Buffer.isBuffer(buf)) {
    return null;
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mimeType: 'image/jpeg', ext: 'jpg' };
  }
  if (buf.length >= 8 && buf.subarray(0, 8).equals(PNG_MAGIC)) {
    return { mimeType: 'image/png', ext: 'png' };
  }
  return null;
}

function stripControlChars(value) {
  let out = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code > 0x1f && code !== 0x7f) {
      out += value[i];
    }
  }
  return out;
}

function sanitizeDisplayFileName(originalName, fallbackExt) {
  const normalizedSlashes = String(originalName || '').replace(/\\/g, '/');
  const base = path.posix.basename(normalizedSlashes);
  const cleaned = stripControlChars(base).replace(/[\\/]/g, '').trim();

  if (!cleaned || cleaned === '.' || cleaned === '..') {
    return `preview.${fallbackExt}`;
  }

  return cleaned.slice(0, 100);
}

function resolveSafeUploadPath(storedFileName) {
  if (typeof storedFileName !== 'string' || !storedFileName || /[\\/\0]/.test(storedFileName)) {
    return null;
  }
  const safeBase = path.basename(storedFileName);
  if (!safeBase || safeBase === '.' || safeBase === '..' || safeBase !== storedFileName) {
    return null;
  }
  const uploadRoot = path.resolve(env.UPLOAD_DIR);
  const targetPath = path.resolve(uploadRoot, safeBase);
  const rel = path.relative(uploadRoot, targetPath);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    return null;
  }
  return targetPath;
}

function formatIsoVietnam(dateInput) {
  const dt = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const vnMs = dt.getTime() + 7 * 60 * 60 * 1000;
  return `${new Date(vnMs).toISOString().slice(0, 19)}+07:00`;
}

function getSeededFallbackBuffer(mimeType) {
  return mimeType === 'image/png' ? SEEDED_FALLBACK_PNG : SEEDED_FALLBACK_JPEG;
}

/**
 * Verifies booking existence, staff assignment (S4), and preview upload preconditions
 * BEFORE parsing or storing uploaded bytes.
 */
export async function assertCanUploadPreview({ user, bookingId }) {
  if (!user || (user.role !== 'staff' && user.role !== 'admin')) {
    throw forbidden('Chỉ nhân sự và Admin được upload ảnh preview.');
  }

  const { rows: bookingRows } = await query(
    `SELECT id, status, payment_status
     FROM bookings
     WHERE id = $1`,
    [bookingId],
  );

  if (bookingRows.length === 0) {
    throw notFound('Không tìm thấy booking.');
  }

  const booking = bookingRows[0];

  if (user.role === 'staff') {
    const { rows: assignRows } = await query(
      `SELECT 1
       FROM staff_jobs
       WHERE booking_id = $1 AND staff_id = $2
       LIMIT 1`,
      [bookingId, user.id],
    );

    if (assignRows.length === 0) {
      throw forbidden('Bạn không được phân công trong booking này.');
    }
  }

  if (
    booking.status !== 'Đã đặt lịch' ||
    !ALLOWED_PAYMENT_STATUSES_FOR_PREVIEW.has(booking.payment_status)
  ) {
    throw conflict('Booking chưa đủ điều kiện upload preview.');
  }

  const { rows: shootRows } = await query(
    `SELECT 1
     FROM staff_jobs
     WHERE booking_id = $1 AND task_type = 'shoot' AND status = 'Hoàn thành'
     LIMIT 1`,
    [bookingId],
  );

  if (shootRows.length === 0) {
    throw conflict('Booking chưa đủ điều kiện upload preview.');
  }

  return booking;
}

/**
 * Multer memoryStorage middleware wrapper enforcing single-file multipart upload
 * and translating Multer errors into 400 VALIDATION_ERROR matching docs/api/07-staff.md.
 */
export function handleSinglePreviewUpload(req, res, next) {
  const contentType = String(req.headers['content-type'] || '');
  if (!/^multipart\/form-data\b/i.test(contentType)) {
    return next(
      badRequest('Ảnh preview không hợp lệ.', {
        file: 'Vui lòng gửi đúng một file ảnh.',
      }),
    );
  }

  return parseSinglePreview(req, res, (err) => {
    if (err) {
      if (isMulterError(err)) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(
            badRequest('Ảnh preview không hợp lệ.', {
              file: 'Dung lượng ảnh không được vượt quá 5 MiB (5242880 byte).',
            }),
          );
        }
        if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_PART_COUNT') {
          return next(
            badRequest('Ảnh preview không hợp lệ.', {
              file: 'Vui lòng gửi đúng một file ảnh.',
            }),
          );
        }
        if (
          err.code === 'LIMIT_FIELD_VALUE' ||
          err.code === 'LIMIT_FIELD_COUNT' ||
          err.code === 'LIMIT_FIELD_KEY'
        ) {
          const rawField = typeof err.field === 'string' ? err.field : '';
          const safeField =
            rawField && rawField !== 'file' && !FORBIDDEN_FIELD_KEYS.has(rawField)
              ? rawField
              : 'file';
          return next(
            badRequest('Ảnh preview không hợp lệ.', {
              [safeField]:
                safeField === 'file'
                  ? 'Vui lòng gửi đúng một file ảnh.'
                  : 'Trường này không được hỗ trợ.',
            }),
          );
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          const rawField = typeof err.field === 'string' ? err.field : '';
          const field =
            rawField && rawField !== 'file' && !FORBIDDEN_FIELD_KEYS.has(rawField)
              ? rawField
              : 'file';
          return next(
            badRequest('Ảnh preview không hợp lệ.', {
              [field]:
                field === 'file'
                  ? 'Vui lòng gửi đúng một file ảnh.'
                  : 'Trường này không được hỗ trợ.',
            }),
          );
        }
      }

      return next(
        badRequest('Ảnh preview không hợp lệ.', {
          file: 'Vui lòng gửi đúng một file ảnh.',
        }),
      );
    }

    const fieldErrors = {};
    const body = req.body && typeof req.body === 'object' ? req.body : {};

    for (const key of Object.keys(body)) {
      if (key === 'file' || FORBIDDEN_FIELD_KEYS.has(key)) {
        fieldErrors.file = 'Vui lòng gửi đúng một file ảnh.';
      } else {
        fieldErrors[key] = 'Trường này không được hỗ trợ.';
      }
    }

    const uploadedFiles = Array.isArray(req.files?.file) ? req.files.file : [];
    if (uploadedFiles.length !== 1) {
      fieldErrors.file = 'Vui lòng gửi đúng một file ảnh.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      return next(badRequest('Ảnh preview không hợp lệ.', fieldErrors));
    }

    req.uploadedPreviewFile = uploadedFiles[0];
    return next();
  });
}

/**
 * Validates file size, magic bytes, and declared MIME type (S5), then stores the binary
 * under a server-generated UUID filename inside env.UPLOAD_DIR and persists metadata.
 */
export async function saveUploadedPreview({ user, bookingId, file }) {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw badRequest('Ảnh preview không hợp lệ.', {
      file: 'Vui lòng gửi đúng một file ảnh.',
    });
  }

  const size = file.buffer.length;
  if (size < 1) {
    throw badRequest('Ảnh preview không hợp lệ.', {
      file: 'Tệp ảnh không được rỗng.',
    });
  }
  if (size > MAX_PREVIEW_BYTES) {
    throw badRequest('Ảnh preview không hợp lệ.', {
      file: 'Dung lượng ảnh không được vượt quá 5 MiB (5242880 byte).',
    });
  }

  const detected = detectImageFromMagicBytes(file.buffer);
  const declaredMime =
    typeof file.mimetype === 'string' ? file.mimetype.split(';')[0].trim().toLowerCase() : '';

  if (!detected) {
    if (declaredMime === 'image/jpeg' || declaredMime === 'image/png') {
      throw badRequest('Ảnh preview không hợp lệ.', {
        file: 'Nội dung tệp không khớp chữ ký ảnh JPEG/PNG hợp lệ.',
      });
    }
    throw badRequest('Ảnh preview không hợp lệ.', {
      file: 'Chỉ chấp nhận ảnh JPEG hoặc PNG với MIME và phần mở rộng tương ứng.',
    });
  }

  const isContradictingImageMime =
    declaredMime.startsWith('image/') && declaredMime !== detected.mimeType;
  const isExplicitlyDisallowedMime =
    declaredMime === 'text/html' || declaredMime === 'application/pdf';

  if (isContradictingImageMime || isExplicitlyDisallowedMime) {
    throw badRequest('Ảnh preview không hợp lệ.', {
      file: 'Chỉ chấp nhận ảnh JPEG hoặc PNG với MIME và phần mở rộng tương ứng.',
    });
  }

  const displayFileName = sanitizeDisplayFileName(file.originalname, detected.ext);
  const storedFileName = `${crypto.randomUUID()}.${detected.ext}`;
  const uploadRoot = path.resolve(env.UPLOAD_DIR);
  const destPath = resolveSafeUploadPath(storedFileName);

  if (!destPath) {
    throw badRequest('Ảnh preview không hợp lệ.', {
      file: 'Không thể lưu tệp ảnh vào thư mục tải lên.',
    });
  }

  await fs.mkdir(uploadRoot, { recursive: true });
  await fs.writeFile(destPath, file.buffer, { flag: 'wx' });

  try {
    const { rows: seqRows } = await query(`SELECT nextval('seq_preview_num') AS seq`);
    const seqStr = String(seqRows[0].seq).padStart(2, '0');
    const bookingSuffix =
      String(bookingId)
        .replace(/^GS-/i, '')
        .replace(/[^A-Za-z0-9-]/g, '') || 'BOOK';
    const shortSuffix = bookingSuffix.slice(0, 16);
    const randHex = crypto.randomBytes(3).toString('hex');
    const previewId = `PREV-${shortSuffix}-${seqStr}-${randHex}`;
    const imageUrl = `/api/bookings/${bookingId}/previews/${previewId}/file`;

    const { rows } = await query(
      `INSERT INTO booking_previews (
         id, booking_id, file_name, stored_file_name, mime_type, file_size,
         image_url, uploaded_by, uploaded_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
       RETURNING id, booking_id, file_name, mime_type, file_size, image_url, uploaded_by, uploaded_at`,
      [
        previewId,
        bookingId,
        displayFileName,
        storedFileName,
        detected.mimeType,
        size,
        imageUrl,
        user.id,
      ],
    );

    const row = rows[0];
    return {
      id: row.id,
      bookingId: row.booking_id,
      fileName: row.file_name,
      mimeType: row.mime_type,
      size: Number(row.file_size),
      imageUrl: row.image_url,
      uploadedBy: row.uploaded_by,
      uploadedAt: formatIsoVietnam(row.uploaded_at),
    };
  } catch (err) {
    await fs.unlink(destPath).catch(() => {});
    throw err;
  }
}

/**
 * Serves a protected preview image file after verifying booking ownership / assignment (S4)
 * and safe filesystem path resolution inside env.UPLOAD_DIR (S5).
 */
export async function getPreviewFile({ user, bookingId, previewId }) {
  if (!user || !['customer', 'staff', 'admin'].includes(user.role)) {
    throw forbidden('Bạn không có quyền truy cập ảnh preview này.');
  }

  const { rows: bookingRows } = await query(
    `SELECT id, customer_id
     FROM bookings
     WHERE id = $1`,
    [bookingId],
  );

  if (bookingRows.length === 0) {
    throw notFound('Không tìm thấy booking.');
  }

  const booking = bookingRows[0];

  if (user.role === 'customer' && booking.customer_id !== user.id) {
    throw forbidden('Bạn không có quyền truy cập ảnh preview của booking khác.');
  }

  if (user.role === 'staff') {
    const { rows: assignRows } = await query(
      `SELECT 1
       FROM staff_jobs
       WHERE booking_id = $1 AND staff_id = $2
       LIMIT 1`,
      [bookingId, user.id],
    );

    if (assignRows.length === 0) {
      throw forbidden('Bạn không được phân công trong booking này.');
    }
  }

  const { rows: previewRows } = await query(
    `SELECT id, booking_id, stored_file_name, mime_type
     FROM booking_previews
     WHERE id = $1 AND booking_id = $2`,
    [previewId, bookingId],
  );

  if (previewRows.length === 0) {
    throw notFound('Không tìm thấy ảnh preview.');
  }

  const preview = previewRows[0];

  if (preview.stored_file_name) {
    const filePath = resolveSafeUploadPath(preview.stored_file_name);
    if (!filePath) {
      throw notFound('Không tìm thấy ảnh preview.');
    }

    try {
      const buffer = await fs.readFile(filePath);
      return {
        buffer,
        mimeType: preview.mime_type,
      };
    } catch (err) {
      if (err?.code === 'ENOENT') {
        throw notFound('Không tìm thấy ảnh preview.');
      }
      throw err;
    }
  }

  return {
    buffer: getSeededFallbackBuffer(preview.mime_type),
    mimeType: preview.mime_type,
  };
}

export default {
  MAX_PREVIEW_BYTES,
  assertCanUploadPreview,
  handleSinglePreviewUpload,
  saveUploadedPreview,
  getPreviewFile,
};
