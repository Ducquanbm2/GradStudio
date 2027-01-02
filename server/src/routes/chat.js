import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate, validateSchemaObject } from '../middleware/validate.js';
import {
  CONVERSATION_STATUSES,
  createOrAppendConversation,
  getConversationDetail,
  listConversations,
  respondToProposal,
  sendConversationMessage,
  sendConversationProposal,
} from '../services/chatService.js';
import { badRequest } from '../utils/appError.js';
import { clashCheckBodySchema, refineScheduleTimes } from './schedule.js';

const chatRouter = Router();

const ID_PATTERN = /^[A-Za-z0-9-]{1,40}$/;

const conversationIdParamsSchema = {
  params: {
    id: {
      type: 'string',
      required: true,
      minLength: 1,
      maxLength: 40,
      pattern: ID_PATTERN,
      messages: {
        required: 'Mã hội thoại không hợp lệ.',
        pattern: 'Mã hội thoại không hợp lệ.',
      },
    },
  },
};

const listConversationsSchema = {
  query: {
    status: {
      type: 'string',
      required: false,
      trim: true,
      enum: CONVERSATION_STATUSES,
      messages: {
        type: 'Trạng thái phải là Chưa trả lời, Đang tư vấn, Đã chốt lịch hoặc Hoàn thành.',
        enum: 'Trạng thái phải là Chưa trả lời, Đang tư vấn, Đã chốt lịch hoặc Hoàn thành.',
      },
    },
  },
};

const createConversationSchema = {
  body: {
    packageId: {
      type: 'string',
      required: true,
      minLength: 1,
      maxLength: 40,
      pattern: ID_PATTERN,
      messages: {
        required: 'Vui lòng chọn gói chụp.',
        minLength: 'Vui lòng chọn gói chụp.',
        pattern: 'Gói chụp không hợp lệ.',
      },
    },
    preferredDate: {
      type: 'date',
      required: true,
      messages: {
        required: 'Ngày mong muốn không hợp lệ (YYYY-MM-DD).',
        format: 'Ngày mong muốn không hợp lệ (YYYY-MM-DD).',
      },
    },
    preferredTime: {
      type: 'time',
      required: true,
      messages: {
        required: 'Giờ mong muốn không hợp lệ (HH:mm).',
        format: 'Giờ mong muốn không hợp lệ (HH:mm).',
      },
    },
    extraIds: {
      type: 'array',
      required: false,
      items: {
        type: 'string',
        minLength: 1,
        maxLength: 40,
        pattern: ID_PATTERN,
      },
      messages: { type: 'Danh sách dịch vụ bổ sung không hợp lệ.' },
    },
    message: {
      type: 'string',
      required: true,
      trim: true,
      minLength: 5,
      maxLength: 1000,
      messages: {
        required: 'Tin nhắn cần có ít nhất 5 ký tự.',
        minLength: 'Tin nhắn cần có ít nhất 5 ký tự.',
        maxLength: 'Tin nhắn tối đa 1000 ký tự.',
      },
    },
  },
};

const sendMessageSchema = {
  ...conversationIdParamsSchema,
  body: {
    content: {
      type: 'string',
      required: true,
      trim: true,
      minLength: 1,
      maxLength: 1000,
      messages: {
        required: 'Vui lòng nhập nội dung tin nhắn (1–1000 ký tự).',
        minLength: 'Vui lòng nhập nội dung tin nhắn (1–1000 ký tự).',
        maxLength: 'Vui lòng nhập nội dung tin nhắn (1–1000 ký tự).',
      },
    },
  },
};

const { excludeBookingId: _ignored, ...proposalBaseFields } = clashCheckBodySchema;
const proposalBodySchema = {
  ...proposalBaseFields,
  note: {
    type: 'string',
    required: false,
    nullable: true,
    trim: true,
    maxLength: 500,
    messages: { maxLength: 'Ghi chú tối đa 500 ký tự.' },
  },
};

function validateProposalBody(req, _res, next) {
  const { data, errors } = validateSchemaObject(req.body, proposalBodySchema, {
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
        data.shootEnd ?? (typeof req.body?.shootEnd === 'string' ? req.body.shootEnd.trim() : null),
    },
    (field, msg) => {
      if (!errors[field]) {
        errors[field] = msg;
      }
    },
  );
  if (Object.keys(errors).length > 0) {
    return next(badRequest('Thông tin đề xuất khung giờ chưa hợp lệ.', errors));
  }
  req.body = data;
  return next();
}

const respondProposalSchema = {
  ...conversationIdParamsSchema,
  body: {
    decision: {
      type: 'string',
      required: true,
      enum: ['accepted', 'rejected'],
      messages: {
        required: 'Giá trị decision phải là accepted hoặc rejected.',
        enum: 'Giá trị decision phải là accepted hoặc rejected.',
      },
    },
    note: {
      type: 'string',
      required: false,
      nullable: true,
      trim: true,
      maxLength: 500,
      messages: { maxLength: 'Ghi chú phản hồi tối đa 500 ký tự.' },
    },
  },
};

chatRouter.get(
  '/',
  requireAuth,
  requireRole('customer', 'admin'),
  validate(listConversationsSchema, {
    unknownFields: 'reject',
    message: 'Tham số lọc hội thoại không hợp lệ.',
  }),
  async (req, res, next) => {
    try {
      const conversations = await listConversations({
        user: req.user,
        status: req.query.status,
      });
      return res.status(200).json({ conversations });
    } catch (err) {
      return next(err);
    }
  },
);

chatRouter.post(
  '/',
  requireAuth,
  requireRole('customer'),
  validate(createConversationSchema, {
    unknownFields: 'reject',
    message: 'Thông tin yêu cầu đặt lịch chưa hợp lệ.',
  }),
  async (req, res, next) => {
    try {
      const result = await createOrAppendConversation({
        user: req.user,
        ...req.body,
      });
      return res.status(result.statusCode).json({
        conversation: result.conversation,
        messages: result.messages,
      });
    } catch (err) {
      return next(err);
    }
  },
);

chatRouter.get(
  '/:id',
  requireAuth,
  requireRole('customer', 'admin'),
  validate(conversationIdParamsSchema, {
    unknownFields: 'reject',
    message: 'Mã hội thoại không hợp lệ.',
  }),
  async (req, res, next) => {
    try {
      const detail = await getConversationDetail({
        user: req.user,
        conversationId: req.params.id,
      });
      return res.status(200).json(detail);
    } catch (err) {
      return next(err);
    }
  },
);

chatRouter.post(
  '/:id/messages',
  requireAuth,
  requireRole('customer', 'admin'),
  validate(sendMessageSchema, {
    unknownFields: 'reject',
    message: 'Nội dung tin nhắn không hợp lệ.',
  }),
  async (req, res, next) => {
    try {
      const result = await sendConversationMessage({
        user: req.user,
        conversationId: req.params.id,
        content: req.body.content,
      });
      return res.status(201).json(result);
    } catch (err) {
      return next(err);
    }
  },
);

chatRouter.post(
  '/:id/proposal',
  requireAuth,
  requireRole('admin'),
  validate(conversationIdParamsSchema, {
    unknownFields: 'reject',
    message: 'Mã hội thoại không hợp lệ.',
  }),
  validateProposalBody,
  async (req, res, next) => {
    try {
      const result = await sendConversationProposal({
        user: req.user,
        conversationId: req.params.id,
        ...req.body,
        note: req.body.note ?? '',
      });
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  },
);

chatRouter.post(
  '/:id/proposal/respond',
  requireAuth,
  requireRole('customer'),
  validate(respondProposalSchema, {
    unknownFields: 'reject',
    message: 'Phản hồi đề xuất không hợp lệ.',
  }),
  async (req, res, next) => {
    try {
      const result = await respondToProposal({
        user: req.user,
        conversationId: req.params.id,
        decision: req.body.decision,
        note: req.body.note ?? null,
      });
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  },
);

export default chatRouter;
