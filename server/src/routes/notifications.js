import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listCustomerNotifications } from '../services/reminderService.js';

const notificationsRouter = Router();

const listNotificationsSchema = {
  query: {
    bookingId: {
      type: 'string',
      required: false,
      trim: true,
      minLength: 1,
      maxLength: 40,
      pattern: /^[A-Za-z0-9-]+$/,
      messages: {
        type: 'Mã booking phải gồm 1–40 ký tự chữ, số hoặc dấu gạch ngang.',
        minLength: 'Mã booking phải gồm 1–40 ký tự chữ, số hoặc dấu gạch ngang.',
        maxLength: 'Mã booking phải gồm 1–40 ký tự chữ, số hoặc dấu gạch ngang.',
        pattern: 'Mã booking phải gồm 1–40 ký tự chữ, số hoặc dấu gạch ngang.',
      },
    },
  },
};

notificationsRouter.get(
  '/',
  requireAuth,
  requireRole('customer'),
  validate(listNotificationsSchema, {
    unknownFields: 'reject',
    message: 'Bộ lọc nhắc lịch không hợp lệ.',
  }),
  async (req, res, next) => {
    try {
      const notifications = await listCustomerNotifications({
        customerId: req.user.id,
        bookingId: req.query.bookingId,
      });
      return res.status(200).json({ notifications });
    } catch (err) {
      return next(err);
    }
  },
);

export default notificationsRouter;
