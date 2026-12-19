import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  JOB_STATUSES,
  listStaffJobs,
  updateStaffJobStatus,
} from '../services/staffService.js';
import {
  assertCanUploadPreview,
  getPreviewFile,
  handleSinglePreviewUpload,
  saveUploadedPreview,
} from '../services/uploadService.js';

const staffRouter = Router();

const ID_PATTERN = /^[A-Za-z0-9-]{1,40}$/;

const listJobsSchema = {
  query: {
    date: {
      type: 'date',
      required: false,
      trim: true,
      messages: {
        type: 'Ngày phải là ngày hợp lệ theo định dạng YYYY-MM-DD.',
        format: 'Ngày phải là ngày hợp lệ theo định dạng YYYY-MM-DD.',
      },
    },
  },
};

const updateJobSchema = {
  params: {
    id: {
      type: 'string',
      required: true,
      trim: true,
      minLength: 1,
      maxLength: 40,
      pattern: ID_PATTERN,
      messages: {
        required: 'Mã công việc là bắt buộc.',
        type: 'Mã công việc không hợp lệ.',
        minLength: 'Mã công việc không hợp lệ.',
        maxLength: 'Mã công việc không được vượt quá 40 ký tự.',
        pattern: 'Mã công việc chỉ được chứa chữ, số và dấu gạch ngang.',
      },
    },
  },
  query: {},
  body: {
    status: {
      type: 'string',
      required: true,
      trim: true,
      enum: JOB_STATUSES,
      messages: {
        required: 'Chọn Chưa thực hiện, Đang thực hiện hoặc Hoàn thành.',
        type: 'Chọn Chưa thực hiện, Đang thực hiện hoặc Hoàn thành.',
        enum: 'Chọn Chưa thực hiện, Đang thực hiện hoặc Hoàn thành.',
      },
    },
  },
};

const uploadPreviewParamsSchema = {
  params: {
    id: {
      type: 'string',
      required: true,
      trim: true,
      minLength: 1,
      maxLength: 40,
      pattern: ID_PATTERN,
      messages: {
        required: 'Mã booking là bắt buộc.',
        type: 'Mã booking không hợp lệ.',
        minLength: 'Mã booking không hợp lệ.',
        maxLength: 'Mã booking không được vượt quá 40 ký tự.',
        pattern: 'Mã booking chỉ được chứa chữ, số và dấu gạch ngang.',
      },
    },
  },
  query: {},
};

const getPreviewFileParamsSchema = {
  params: {
    id: {
      type: 'string',
      required: true,
      trim: true,
      minLength: 1,
      maxLength: 40,
      pattern: ID_PATTERN,
      messages: {
        required: 'Mã booking là bắt buộc.',
        type: 'Mã booking không hợp lệ.',
        minLength: 'Mã booking không hợp lệ.',
        maxLength: 'Mã booking không được vượt quá 40 ký tự.',
        pattern: 'Mã booking chỉ được chứa chữ, số và dấu gạch ngang.',
      },
    },
    previewId: {
      type: 'string',
      required: true,
      trim: true,
      minLength: 1,
      maxLength: 40,
      pattern: ID_PATTERN,
      messages: {
        required: 'Mã ảnh preview là bắt buộc.',
        type: 'Mã ảnh preview không hợp lệ.',
        minLength: 'Mã ảnh preview không hợp lệ.',
        maxLength: 'Mã ảnh preview không được vượt quá 40 ký tự.',
        pattern: 'Mã ảnh preview chỉ được chứa chữ, số và dấu gạch ngang.',
      },
    },
  },
  query: {},
};

staffRouter.get(
  '/staff/jobs',
  requireAuth,
  requireRole('staff', 'admin'),
  validate(listJobsSchema, {
    message: 'Bộ lọc công việc không hợp lệ.',
    unknownFields: 'reject',
  }),
  async (req, res, next) => {
    try {
      const jobs = await listStaffJobs({
        user: req.user,
        date: req.query.date,
      });
      return res.status(200).json({ jobs });
    } catch (err) {
      return next(err);
    }
  }
);

staffRouter.patch(
  '/staff/jobs/:id',
  requireAuth,
  requireRole('staff', 'admin'),
  validate(updateJobSchema, {
    message: 'Trạng thái công việc không hợp lệ.',
    unknownFields: 'reject',
  }),
  async (req, res, next) => {
    try {
      const job = await updateStaffJobStatus({
        user: req.user,
        jobId: req.params.id,
        status: req.body.status,
      });
      return res.status(200).json({ job });
    } catch (err) {
      return next(err);
    }
  }
);

staffRouter.post(
  '/bookings/:id/previews',
  requireAuth,
  requireRole('staff', 'admin'),
  validate(uploadPreviewParamsSchema, {
    message: 'Thông tin booking không hợp lệ.',
    unknownFields: 'reject',
  }),
  async (req, _res, next) => {
    try {
      await assertCanUploadPreview({
        user: req.user,
        bookingId: req.params.id,
      });
      return next();
    } catch (err) {
      return next(err);
    }
  },
  handleSinglePreviewUpload,
  async (req, res, next) => {
    try {
      const preview = await saveUploadedPreview({
        user: req.user,
        bookingId: req.params.id,
        file: req.uploadedPreviewFile,
      });
      return res.status(201).json({ preview });
    } catch (err) {
      return next(err);
    }
  }
);

staffRouter.get(
  '/bookings/:id/previews/:previewId/file',
  requireAuth,
  requireRole('customer', 'staff', 'admin'),
  validate(getPreviewFileParamsSchema, {
    message: 'Thông tin ảnh preview không hợp lệ.',
    unknownFields: 'reject',
  }),
  async (req, res, next) => {
    try {
      const { buffer, mimeType } = await getPreviewFile({
        user: req.user,
        bookingId: req.params.id,
        previewId: req.params.previewId,
      });
      res.setHeader('Content-Type', mimeType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, no-store');
      return res.status(200).send(buffer);
    } catch (err) {
      return next(err);
    }
  }
);

export default staffRouter;
