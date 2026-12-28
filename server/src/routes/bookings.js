import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate, validateSchemaObject } from '../middleware/validate.js';
import {
  BOOKING_STATUSES,
  createBookingFromConversation,
  getBookingDetail,
  getBookingGallery,
  listBookings,
  receiveBookingPhotos,
  setBookingFinalLink,
  updateBooking,
  updateGallerySelection,
} from '../services/bookingService.js';
import { badRequest } from '../utils/appError.js';
import { clashCheckBodySchema, refineScheduleTimes } from './schedule.js';

const bookingsRouter = Router();

const ID_PATTERN = /^[A-Za-z0-9-]{1,40}$/;

const bookingIdParamsSchema = {
  params: {
    id: {
      type: 'string',
      required: true,
      minLength: 1,
      maxLength: 40,
      pattern: ID_PATTERN,
      messages: {
        required: 'Mã booking không hợp lệ.',
        pattern: 'Mã booking không hợp lệ.',
      },
    },
  },
};

const listBookingsSchema = {
  query: {
    status: {
      type: 'string',
      required: false,
      trim: true,
      enum: BOOKING_STATUSES,
      messages: {
        type: 'Trạng thái phải là Chờ cọc 30%, Đã đặt lịch, Hoàn thành hoặc Đã hủy.',
        enum: 'Trạng thái phải là Chờ cọc 30%, Đã đặt lịch, Hoàn thành hoặc Đã hủy.',
      },
    },
  },
};

const createBookingSchema = {
  body: {
    conversationId: {
      type: 'string',
      required: true,
      minLength: 1,
      maxLength: 40,
      pattern: ID_PATTERN,
      messages: {
        required: 'Vui lòng chọn hội thoại đã chốt lịch.',
        minLength: 'Vui lòng chọn hội thoại đã chốt lịch.',
        pattern: 'Mã hội thoại không hợp lệ.',
      },
    },
    editStaffId: {
      type: 'string',
      required: false,
      nullable: true,
      minLength: 1,
      maxLength: 40,
      pattern: ID_PATTERN,
      messages: {
        minLength: 'Nhân viên chỉnh ảnh không hợp lệ.',
        maxLength: 'Nhân viên chỉnh ảnh không hợp lệ.',
        pattern: 'Nhân viên chỉnh ảnh không hợp lệ.',
      },
    },
  },
};

const { excludeBookingId: _ignored, ...rescheduleFields } = clashCheckBodySchema;
const cancelBodySchema = {
  action: { type: 'string', required: true, enum: ['cancel'] },
  cancelReason: {
    type: 'string',
    required: true,
    trim: true,
    minLength: 5,
    maxLength: 300,
    messages: {
      required: 'Vui lòng nhập lý do hủy tối thiểu 5 ký tự.',
      minLength: 'Vui lòng nhập lý do hủy tối thiểu 5 ký tự.',
      maxLength: 'Lý do hủy tối đa 300 ký tự.',
    },
  },
};

const rescheduleBodySchema = {
  action: { type: 'string', required: true, enum: ['reschedule'] },
  ...rescheduleFields,
};

function validatePatchBooking(req, _res, next) {
  const rawAction = req.body && typeof req.body === 'object' ? req.body.action : undefined;
  if (rawAction === 'cancel') {
    const { data, errors } = validateSchemaObject(req.body, cancelBodySchema, {
      unknownFields: 'reject',
    });
    if (Object.keys(errors).length > 0) {
      return next(badRequest('Thông tin cập nhật booking chưa hợp lệ.', errors));
    }
    req.body = data;
    return next();
  }

  if (rawAction === 'reschedule') {
    const { data, errors } = validateSchemaObject(req.body, rescheduleBodySchema, {
      unknownFields: 'reject',
    });
    refineScheduleTimes(
      {
        makeupStart:
          data.makeupStart ??
          (typeof req.body?.makeupStart === 'string' ? req.body.makeupStart.trim() : null),
        makeupEnd:
          data.makeupEnd ??
          (typeof req.body?.makeupEnd === 'string' ? req.body.makeupEnd.trim() : null),
        makeupStaffId:
          data.makeupStaffId ??
          (typeof req.body?.makeupStaffId === 'string' ? req.body.makeupStaffId.trim() : null),
        shootStart:
          data.shootStart ??
          (typeof req.body?.shootStart === 'string' ? req.body.shootStart.trim() : null),
        shootEnd:
          data.shootEnd ??
          (typeof req.body?.shootEnd === 'string' ? req.body.shootEnd.trim() : null),
      },
      (field, msg) => {
        if (!errors[field]) errors[field] = msg;
      },
    );
    if (Object.keys(errors).length > 0) {
      return next(badRequest('Thông tin cập nhật booking chưa hợp lệ.', errors));
    }
    req.body = data;
    return next();
  }

  return next(
    badRequest('Thông tin cập nhật booking chưa hợp lệ.', {
      action: 'Giá trị action phải là reschedule hoặc cancel.',
    }),
  );
}

bookingsRouter.get(
  '/',
  requireAuth,
  requireRole('customer', 'admin'),
  validate(listBookingsSchema, {
    unknownFields: 'reject',
    message: 'Tham số lọc booking không hợp lệ.',
  }),
  async (req, res, next) => {
    try {
      const bookings = await listBookings({ user: req.user, status: req.query.status });
      return res.status(200).json({ bookings });
    } catch (err) {
      return next(err);
    }
  },
);

bookingsRouter.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validate(createBookingSchema, {
    unknownFields: 'reject',
    message: 'Thông tin tạo booking chưa hợp lệ.',
  }),
  async (req, res, next) => {
    try {
      const booking = await createBookingFromConversation({
        conversationId: req.body.conversationId,
        editStaffId: req.body.editStaffId ?? null,
      });
      return res.status(201).json({ booking });
    } catch (err) {
      return next(err);
    }
  },
);

bookingsRouter.get(
  '/:id',
  requireAuth,
  requireRole('customer', 'staff', 'admin'),
  validate(bookingIdParamsSchema, {
    unknownFields: 'reject',
    message: 'Mã booking không hợp lệ.',
  }),
  async (req, res, next) => {
    try {
      const booking = await getBookingDetail({ user: req.user, bookingId: req.params.id });
      return res.status(200).json({ booking });
    } catch (err) {
      return next(err);
    }
  },
);

bookingsRouter.patch(
  '/:id',
  requireAuth,
  requireRole('admin'),
  validate(bookingIdParamsSchema, {
    unknownFields: 'reject',
    message: 'Mã booking không hợp lệ.',
  }),
  validatePatchBooking,
  async (req, res, next) => {
    try {
      const booking = await updateBooking({ bookingId: req.params.id, ...req.body });
      return res.status(200).json({ booking });
    } catch (err) {
      return next(err);
    }
  },
);

const selectionSchema = {
  ...bookingIdParamsSchema,
  body: {
    selectedPhotoIds: {
      type: 'array',
      required: true,
      minItems: 1,
      items: {
        type: 'string',
        minLength: 1,
        maxLength: 40,
        pattern: ID_PATTERN,
      },
      custom: (arr) => {
        if (new Set(arr).size !== arr.length) {
          return 'Danh sách ảnh chọn không được chứa mã ảnh trùng lặp.';
        }
        return null;
      },
      messages: {
        required: 'Vui lòng chọn ít nhất 1 ảnh preview.',
        type: 'Danh sách ảnh chọn phải là một mảng hợp lệ.',
        minItems: 'Vui lòng chọn ít nhất 1 ảnh preview.',
      },
    },
  },
};

const finalLinkSchema = {
  ...bookingIdParamsSchema,
  body: {
    finalLink: {
      type: 'url',
      required: true,
      minLength: 10,
      maxLength: 500,
      messages: {
        required: 'Vui lòng nhập URL hợp lệ bắt đầu bằng https:// hoặc http://.',
        type: 'Vui lòng nhập URL hợp lệ bắt đầu bằng https:// hoặc http://.',
        format: 'Vui lòng nhập URL hợp lệ bắt đầu bằng https:// hoặc http://.',
        minLength: 'Vui lòng nhập URL hợp lệ bắt đầu bằng https:// hoặc http://.',
        maxLength: 'Đường dẫn ảnh tối đa 500 ký tự.',
      },
    },
  },
};

bookingsRouter.get(
  '/:id/gallery',
  requireAuth,
  requireRole('customer', 'staff', 'admin'),
  validate(bookingIdParamsSchema, {
    unknownFields: 'reject',
    message: 'Mã booking không hợp lệ.',
  }),
  async (req, res, next) => {
    try {
      const gallery = await getBookingGallery({ user: req.user, bookingId: req.params.id });
      return res.status(200).json(gallery);
    } catch (err) {
      return next(err);
    }
  },
);

bookingsRouter.put(
  '/:id/gallery/selection',
  requireAuth,
  requireRole('customer'),
  validate(selectionSchema, {
    unknownFields: 'reject',
    message: 'Danh sách ảnh chọn chưa hợp lệ.',
  }),
  async (req, res, next) => {
    try {
      const result = await updateGallerySelection({
        user: req.user,
        bookingId: req.params.id,
        selectedPhotoIds: req.body.selectedPhotoIds,
      });
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  },
);

bookingsRouter.patch(
  '/:id/final-link',
  requireAuth,
  requireRole('admin'),
  validate(finalLinkSchema, {
    unknownFields: 'reject',
    message: 'Đường dẫn ảnh hoàn chỉnh không hợp lệ.',
  }),
  async (req, res, next) => {
    try {
      const result = await setBookingFinalLink({
        bookingId: req.params.id,
        finalLink: req.body.finalLink,
      });
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  },
);

bookingsRouter.post(
  '/:id/receive',
  requireAuth,
  requireRole('customer'),
  validate(bookingIdParamsSchema, {
    unknownFields: 'reject',
    message: 'Mã booking không hợp lệ.',
  }),
  async (req, res, next) => {
    try {
      const result = await receiveBookingPhotos({ user: req.user, bookingId: req.params.id });
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  },
);

export default bookingsRouter;
