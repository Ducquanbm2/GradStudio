import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { isPlainObject, validate, validateSchemaObject } from '../middleware/validate.js';
import {
  createAdminAccount,
  getSystemSettings,
  listAdminAccounts,
  updateSystemSettings,
} from '../services/adminService.js';
import { badRequest } from '../utils/appError.js';

const adminRouter = Router();

const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

const createAdminSchema = {
  body: {
    name: {
      type: 'string',
      required: true,
      trim: true,
      minLength: 2,
      maxLength: 80,
      messages: {
        required: 'Tên hiển thị phải từ 2 đến 80 ký tự.',
        type: 'Tên hiển thị phải từ 2 đến 80 ký tự.',
        minLength: 'Tên hiển thị phải từ 2 đến 80 ký tự.',
        maxLength: 'Tên hiển thị phải từ 2 đến 80 ký tự.',
      },
    },
    email: {
      type: 'email',
      required: true,
      trim: true,
      lowercase: true,
      minLength: 5,
      maxLength: 120,
      messages: {
        required: 'Email không đúng định dạng.',
        type: 'Email không đúng định dạng.',
        format: 'Email không đúng định dạng.',
        minLength: 'Email không đúng định dạng.',
        maxLength: 'Email không được vượt quá 120 ký tự.',
      },
    },
    password: {
      type: 'string',
      required: true,
      trim: false,
      minLength: 6,
      maxLength: 100,
      messages: {
        required: 'Mật khẩu phải có ít nhất 6 ký tự.',
        type: 'Mật khẩu phải có ít nhất 6 ký tự.',
        minLength: 'Mật khẩu phải có ít nhất 6 ký tự.',
        maxLength: 'Mật khẩu không được vượt quá 100 ký tự.',
      },
    },
  },
};

const ALLOWED_SETTINGS_KEYS = new Set(['openingHours', 'reminderHoursBefore']);
const ALLOWED_OPENING_HOURS_KEYS = new Set(['start', 'end']);
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function validateSettingsBody(req, _res, next) {
  const errors = {};
  const body = req.body;

  if (!isPlainObject(body)) {
    return next(
      badRequest('Cấu hình hệ thống chưa hợp lệ.', {
        openingHours: 'Vui lòng cung cấp giờ mở cửa hợp lệ.',
        reminderHoursBefore: 'Thời gian nhắc lịch phải là số nguyên từ 1 đến 168 giờ.',
      }),
    );
  }

  for (const key of Object.keys(body)) {
    if (FORBIDDEN_KEYS.has(key)) {
      errors._body = 'Trường dữ liệu không hợp lệ.';
    } else if (!ALLOWED_SETTINGS_KEYS.has(key)) {
      errors[key] = 'Trường này không được hỗ trợ.';
    }
  }

  let openingHours = null;
  if (!isPlainObject(body.openingHours)) {
    errors.openingHours = 'Vui lòng cung cấp giờ mở cửa hợp lệ.';
  } else {
    for (const key of Object.keys(body.openingHours)) {
      if (FORBIDDEN_KEYS.has(key)) {
        errors.openingHours = 'Khóa trong openingHours không hợp lệ.';
      } else if (!ALLOWED_OPENING_HOURS_KEYS.has(key)) {
        errors[`openingHours.${key}`] = 'Trường này không được hỗ trợ trong openingHours.';
      }
    }

    const start = typeof body.openingHours.start === 'string' ? body.openingHours.start.trim() : '';
    const end = typeof body.openingHours.end === 'string' ? body.openingHours.end.trim() : '';
    if (!TIME_PATTERN.test(start) || !TIME_PATTERN.test(end)) {
      errors.openingHours = 'Giờ mở cửa và đóng cửa phải đúng định dạng HH:mm.';
    } else if (start >= end) {
      errors.openingHours = 'Giờ đóng cửa phải sau giờ mở cửa.';
    } else {
      openingHours = { start, end };
    }
  }

  const { data: remData, errors: remErrors } = validateSchemaObject(
    { reminderHoursBefore: body.reminderHoursBefore },
    {
      reminderHoursBefore: {
        type: 'integer',
        required: true,
        min: 1,
        max: 168,
        messages: {
          required: 'Thời gian nhắc lịch phải là số nguyên từ 1 đến 168 giờ.',
          type: 'Thời gian nhắc lịch phải là số nguyên từ 1 đến 168 giờ.',
          min: 'Thời gian nhắc lịch phải là số nguyên từ 1 đến 168 giờ.',
          max: 'Thời gian nhắc lịch phải là số nguyên từ 1 đến 168 giờ.',
        },
      },
    },
    { unknownFields: 'strip' },
  );
  Object.assign(errors, remErrors);

  if (Object.keys(errors).length > 0) {
    return next(badRequest('Cấu hình hệ thống chưa hợp lệ.', errors));
  }

  req.body = {
    openingHours,
    reminderHoursBefore: remData.reminderHoursBefore,
  };
  return next();
}

adminRouter.get('/accounts', requireAuth, requireRole('superadmin'), async (_req, res, next) => {
  try {
    const accounts = await listAdminAccounts();
    return res.status(200).json({ accounts });
  } catch (err) {
    return next(err);
  }
});

adminRouter.post(
  '/accounts',
  requireAuth,
  requireRole('superadmin'),
  // Strip unknown fields so client-supplied role (e.g. 'superadmin') is ignored safely.
  validate(createAdminSchema, {
    unknownFields: 'strip',
    message: 'Thông tin tài khoản Admin chưa hợp lệ.',
  }),
  async (req, res, next) => {
    try {
      const account = await createAdminAccount(req.body);
      return res.status(201).json({ account });
    } catch (err) {
      return next(err);
    }
  },
);

adminRouter.get(
  '/settings',
  requireAuth,
  requireRole('admin', 'superadmin'),
  async (_req, res, next) => {
    try {
      const settings = await getSystemSettings();
      return res.status(200).json({ settings });
    } catch (err) {
      return next(err);
    }
  },
);

adminRouter.put(
  '/settings',
  requireAuth,
  requireRole('superadmin'),
  validateSettingsBody,
  async (req, res, next) => {
    try {
      const settings = await updateSystemSettings(req.body);
      return res.status(200).json({ settings });
    } catch (err) {
      return next(err);
    }
  },
);

export default adminRouter;
