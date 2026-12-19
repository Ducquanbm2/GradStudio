import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { isPlainObject, validate } from '../middleware/validate.js';
import {
  PAYMENT_STATUSES,
  PAYMENT_TYPES,
  confirmPayment,
  createPaymentSession,
  getPaymentDetail,
  listPayments,
} from '../services/paymentService.js';
import { badRequest } from '../utils/appError.js';

const paymentsRouter = Router();

const BOOKING_ID_PATTERN = /^[A-Za-z0-9-]{1,20}$/;
const PAYMENT_ID_PATTERN = /^[A-Za-z0-9-]{1,40}$/;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const listPaymentsSchema = {
  query: {
    bookingId: {
      type: 'string',
      required: false,
      trim: true,
      minLength: 1,
      maxLength: 20,
      pattern: BOOKING_ID_PATTERN,
      messages: {
        type: 'Mã booking không hợp lệ.',
        minLength: 'Mã booking phải có từ 1 đến 20 ký tự.',
        maxLength: 'Mã booking phải có từ 1 đến 20 ký tự.',
        pattern: 'Mã booking chỉ được chứa chữ, số và dấu gạch ngang.',
      },
    },
    status: {
      type: 'string',
      required: false,
      trim: true,
      enum: PAYMENT_STATUSES,
      messages: {
        type: 'Trạng thái phải là pending, succeeded hoặc failed.',
        enum: 'Trạng thái phải là pending, succeeded hoặc failed.',
      },
    },
  },
};

const createPaymentSchema = {
  query: {},
  body: {
    bookingId: {
      type: 'string',
      required: true,
      trim: true,
      minLength: 1,
      maxLength: 20,
      pattern: BOOKING_ID_PATTERN,
      messages: {
        required: 'Vui lòng chọn mã booking cần thanh toán.',
        type: 'Vui lòng chọn mã booking cần thanh toán.',
        minLength: 'Vui lòng chọn mã booking cần thanh toán.',
        maxLength: 'Mã booking không được vượt quá 20 ký tự.',
        pattern: 'Mã booking chỉ được chứa chữ, số và dấu gạch ngang.',
      },
    },
    type: {
      type: 'string',
      required: true,
      trim: true,
      enum: PAYMENT_TYPES,
      messages: {
        required: 'Loại thanh toán phải là deposit hoặc remaining.',
        type: 'Loại thanh toán phải là deposit hoặc remaining.',
        enum: 'Loại thanh toán phải là deposit hoặc remaining.',
      },
    },
  },
};

const paymentIdParamsSchema = {
  params: {
    id: {
      type: 'string',
      required: true,
      trim: true,
      minLength: 1,
      maxLength: 40,
      pattern: PAYMENT_ID_PATTERN,
      messages: {
        required: 'Mã giao dịch thanh toán là bắt buộc.',
        type: 'Mã giao dịch thanh toán không hợp lệ.',
        minLength: 'Mã giao dịch thanh toán không hợp lệ.',
        maxLength: 'Mã giao dịch thanh toán không được vượt quá 40 ký tự.',
        pattern: 'Mã giao dịch thanh toán chỉ được chứa chữ, số và dấu gạch ngang.',
      },
    },
  },
  query: {},
};

function validateCreatePaymentUnknownMoneyFields(req, _res, next) {
  if (isPlainObject(req.body)) {
    const errors = {};
    for (const key of Object.keys(req.body)) {
      if (key === 'amount' || key === 'price') {
        errors[key] = 'Không được phép tự truyền số tiền thanh toán.';
      }
    }
    if (Object.keys(errors).length > 0) {
      return next(badRequest('Thông tin khởi tạo thanh toán chưa hợp lệ.', errors));
    }
  }
  return next();
}

function validateConfirmPayload(req, _res, next) {
  const rawBody = req.body;
  if (!isPlainObject(rawBody)) {
    return next(
      badRequest('Thiếu tham số xác nhận từ cổng thanh toán.', {
        gatewayParams: 'Vui lòng gửi đầy đủ tham số gatewayParams từ cổng thanh toán.',
      })
    );
  }

  const errors = {};
  for (const key of Object.keys(rawBody)) {
    if (FORBIDDEN_KEYS.has(key) || key !== 'gatewayParams') {
      errors[key] = 'Trường này không được hỗ trợ.';
    }
  }

  const gatewayParams = rawBody.gatewayParams;
  if (!isPlainObject(gatewayParams)) {
    errors.gatewayParams = 'Vui lòng gửi đầy đủ tham số gatewayParams từ cổng thanh toán.';
  } else {
    const requiredKeys = ['vnp_TxnRef', 'vnp_Amount', 'vnp_ResponseCode', 'vnp_SecureHash'];
    const hasAllRequired = requiredKeys.every((key) => {
      if (!Object.prototype.hasOwnProperty.call(gatewayParams, key)) return false;
      const val = gatewayParams[key];
      return (typeof val === 'string' || typeof val === 'number') && String(val).trim() !== '';
    });

    if (!hasAllRequired) {
      errors.gatewayParams = 'Vui lòng gửi đầy đủ tham số gatewayParams từ cổng thanh toán.';
    } else {
      // Ensure no nested objects or forbidden prototype keys inside gatewayParams
      const cleanParams = Object.create(null);
      for (const [k, v] of Object.entries(gatewayParams)) {
        if (FORBIDDEN_KEYS.has(k)) {
          errors.gatewayParams = 'Tham số cổng thanh toán chứa khóa không hợp lệ.';
          break;
        }
        if (v !== null && v !== undefined && typeof v === 'object') {
          errors.gatewayParams = 'Các tham số trong gatewayParams phải là chuỗi hoặc số hợp lệ.';
          break;
        }
        if (v !== null && v !== undefined) {
          cleanParams[k] = String(v);
        }
      }
      if (Object.keys(errors).length === 0) {
        req.validatedGatewayParams = { ...cleanParams };
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    return next(badRequest('Thiếu tham số xác nhận từ cổng thanh toán.', errors));
  }

  return next();
}

paymentsRouter.get(
  '/payments',
  requireAuth,
  requireRole('customer', 'admin'),
  validate(listPaymentsSchema, {
    message: 'Tham số lọc giao dịch không hợp lệ.',
    unknownFields: 'reject',
  }),
  async (req, res, next) => {
    try {
      const payments = await listPayments({
        user: req.user,
        bookingId: req.query.bookingId,
        status: req.query.status,
      });
      return res.status(200).json({ payments });
    } catch (err) {
      return next(err);
    }
  }
);

paymentsRouter.post(
  '/payments',
  requireAuth,
  requireRole('customer'),
  validateCreatePaymentUnknownMoneyFields,
  validate(createPaymentSchema, {
    message: 'Thông tin khởi tạo thanh toán chưa hợp lệ.',
    unknownFields: 'reject',
  }),
  async (req, res, next) => {
    try {
      const forwardedFor = req.headers['x-forwarded-for'];
      const clientIp =
        typeof forwardedFor === 'string' && forwardedFor.trim()
          ? forwardedFor
          : req.ip || req.socket?.remoteAddress || '127.0.0.1';

      const payment = await createPaymentSession({
        user: req.user,
        bookingId: req.body.bookingId,
        type: req.body.type,
        ipAddr: clientIp,
      });

      return res.status(201).json({ payment });
    } catch (err) {
      return next(err);
    }
  }
);

paymentsRouter.get(
  '/payments/:id',
  requireAuth,
  requireRole('customer', 'admin'),
  validate(paymentIdParamsSchema, {
    message: 'Mã giao dịch thanh toán không hợp lệ.',
    unknownFields: 'reject',
  }),
  async (req, res, next) => {
    try {
      const detail = await getPaymentDetail({
        user: req.user,
        paymentId: req.params.id,
      });
      return res.status(200).json(detail);
    } catch (err) {
      return next(err);
    }
  }
);

paymentsRouter.post(
  '/payments/:id/confirm',
  requireAuth,
  requireRole('customer'),
  validate(paymentIdParamsSchema, {
    message: 'Mã giao dịch thanh toán không hợp lệ.',
    unknownFields: 'reject',
  }),
  validateConfirmPayload,
  async (req, res, next) => {
    try {
      const result = await confirmPayment({
        user: req.user,
        paymentId: req.params.id,
        gatewayParams: req.validatedGatewayParams,
      });
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  }
);

export default paymentsRouter;
