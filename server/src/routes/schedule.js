import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate, validateSchemaObject } from '../middleware/validate.js';
import { checkScheduleClash, getScheduleResources } from '../services/scheduleService.js';
import { badRequest } from '../utils/appError.js';

const scheduleRouter = Router();

const ID_PATTERN = /^[A-Za-z0-9-]{1,40}$/;

const resourcesSchema = {
  query: {
    date: {
      type: 'date',
      required: true,
      messages: {
        required: 'Vui lòng nhập ngày hợp lệ theo định dạng YYYY-MM-DD.',
        type: 'Vui lòng nhập ngày hợp lệ theo định dạng YYYY-MM-DD.',
        format: 'Vui lòng nhập ngày hợp lệ theo định dạng YYYY-MM-DD.',
      },
    },
  },
};

export const clashCheckBodySchema = {
  date: {
    type: 'date',
    required: true,
    messages: {
      required: 'Vui lòng nhập ngày hợp lệ theo định dạng YYYY-MM-DD.',
      format: 'Vui lòng nhập ngày hợp lệ theo định dạng YYYY-MM-DD.',
    },
  },
  makeupStart: {
    type: 'time',
    required: false,
    nullable: true,
    messages: { format: 'Giờ bắt đầu make-up không hợp lệ (HH:mm).' },
  },
  makeupEnd: {
    type: 'time',
    required: false,
    nullable: true,
    messages: { format: 'Giờ kết thúc make-up không hợp lệ (HH:mm).' },
  },
  makeupStaffId: {
    type: 'string',
    required: false,
    nullable: true,
    minLength: 1,
    maxLength: 40,
    pattern: ID_PATTERN,
    messages: {
      minLength: 'Nhân sự make-up không hợp lệ.',
      pattern: 'Nhân sự make-up không hợp lệ.',
    },
  },
  shootStart: {
    type: 'time',
    required: true,
    messages: {
      required: 'Vui lòng chọn giờ bắt đầu chụp.',
      format: 'Giờ bắt đầu chụp không hợp lệ (HH:mm).',
    },
  },
  shootEnd: {
    type: 'time',
    required: true,
    messages: {
      required: 'Vui lòng chọn giờ kết thúc chụp.',
      format: 'Giờ kết thúc chụp không hợp lệ (HH:mm).',
    },
  },
  photographerId: {
    type: 'string',
    required: true,
    minLength: 1,
    maxLength: 40,
    pattern: ID_PATTERN,
    messages: {
      required: 'Vui lòng chọn thợ chụp.',
      minLength: 'Vui lòng chọn thợ chụp.',
      pattern: 'Thợ chụp không hợp lệ.',
    },
  },
  roomId: {
    type: 'string',
    required: true,
    minLength: 1,
    maxLength: 40,
    pattern: ID_PATTERN,
    messages: {
      required: 'Vui lòng chọn phòng studio.',
      minLength: 'Vui lòng chọn phòng studio.',
      pattern: 'Phòng studio không hợp lệ.',
    },
  },
  excludeBookingId: {
    type: 'string',
    required: false,
    nullable: true,
    minLength: 1,
    maxLength: 40,
    pattern: ID_PATTERN,
    messages: { pattern: 'Mã booking loại trừ không hợp lệ.' },
  },
};

export function refineScheduleTimes(body, addError) {
  if (!body) return;
  if (body.shootStart && body.shootEnd && body.shootStart >= body.shootEnd) {
    addError('shootEnd', 'Giờ kết thúc chụp phải sau giờ bắt đầu.');
  }

  const hasAnyMakeup = Boolean(body.makeupStart || body.makeupEnd || body.makeupStaffId);
  if (hasAnyMakeup) {
    if (!body.makeupStart) {
      addError('makeupStart', 'Vui lòng nhập giờ bắt đầu make-up.');
    }
    if (!body.makeupEnd) {
      addError('makeupEnd', 'Vui lòng nhập giờ kết thúc make-up.');
    }
    if (!body.makeupStaffId) {
      addError('makeupStaffId', 'Vui lòng chọn nhân sự make-up.');
    }
    if (body.makeupStart && body.makeupEnd && body.makeupStart >= body.makeupEnd) {
      addError('makeupEnd', 'Giờ kết thúc make-up phải sau giờ bắt đầu.');
    }
    if (body.makeupEnd && body.shootStart && body.makeupEnd > body.shootStart) {
      addError('makeupEnd', 'Giờ kết thúc make-up phải trước hoặc bằng giờ bắt đầu chụp.');
    }
  }
}

scheduleRouter.get(
  '/resources',
  requireAuth,
  requireRole('admin'),
  validate(resourcesSchema, {
    unknownFields: 'reject',
    message: 'Ngày tra cứu lịch tài nguyên không hợp lệ.',
  }),
  async (req, res, next) => {
    try {
      const resources = await getScheduleResources({ date: req.query.date });
      return res.status(200).json(resources);
    } catch (err) {
      return next(err);
    }
  },
);

export function validateScheduleBody(message = 'Thông tin kiểm tra trùng lịch chưa hợp lệ.') {
  return function validateScheduleMiddleware(req, _res, next) {
    const { data, errors } = validateSchemaObject(req.body, clashCheckBodySchema, {
      unknownFields: 'reject',
    });
    // Also evaluate cross-field time ordering even when other fields failed schema validation.
    const candidateTimes = {
      ...(req.body && typeof req.body === 'object' ? req.body : {}),
      ...data,
    };
    refineScheduleTimes(
      {
        makeupStart:
          typeof candidateTimes.makeupStart === 'string' ? candidateTimes.makeupStart.trim() : null,
        makeupEnd:
          typeof candidateTimes.makeupEnd === 'string' ? candidateTimes.makeupEnd.trim() : null,
        makeupStaffId:
          typeof candidateTimes.makeupStaffId === 'string'
            ? candidateTimes.makeupStaffId.trim()
            : null,
        shootStart:
          typeof candidateTimes.shootStart === 'string' ? candidateTimes.shootStart.trim() : null,
        shootEnd:
          typeof candidateTimes.shootEnd === 'string' ? candidateTimes.shootEnd.trim() : null,
      },
      (field, msg) => {
        if (!errors[field]) {
          errors[field] = msg;
        }
      },
    );
    if (Object.keys(errors).length > 0) {
      return next(badRequest(message, errors));
    }
    req.body = data;
    return next();
  };
}

scheduleRouter.post(
  '/clash-check',
  requireAuth,
  requireRole('admin'),
  validateScheduleBody('Thông tin kiểm tra trùng lịch chưa hợp lệ.'),
  async (req, res, next) => {
    try {
      const result = await checkScheduleClash(req.body);
      return res.status(200).json({
        hasClash: result.hasClash,
        summary: result.summary,
        conflicts: result.conflicts,
        suggestedSlots: result.suggestedSlots,
      });
    } catch (err) {
      return next(err);
    }
  },
);

export default scheduleRouter;
