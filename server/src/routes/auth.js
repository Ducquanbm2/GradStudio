import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { getCurrentUser, loginWithEmailAndPassword } from '../services/authService.js';

const authRouter = Router();

const loginSchema = {
  body: {
    email: {
      type: 'email',
      required: true,
      trim: true,
      lowercase: true,
      minLength: 5,
      maxLength: 120,
      messages: {
        required: 'Vui lòng nhập email.',
        type: 'Email không đúng định dạng.',
        format: 'Email không đúng định dạng.',
        minLength: 'Email phải có độ dài từ 5 đến 120 ký tự.',
        maxLength: 'Email phải có độ dài từ 5 đến 120 ký tự.',
      },
    },
    password: {
      type: 'string',
      required: true,
      trim: false,
      minLength: 6,
      maxLength: 100,
      messages: {
        required: 'Vui lòng nhập mật khẩu (tối thiểu 6 ký tự).',
        type: 'Mật khẩu phải là chuỗi ký tự hợp lệ.',
        minLength: 'Vui lòng nhập mật khẩu (tối thiểu 6 ký tự).',
        maxLength: 'Mật khẩu không được vượt quá 100 ký tự.',
      },
    },
  },
};

authRouter.post(
  '/login',
  validate(loginSchema, {
    message: 'Thông tin đăng nhập chưa hợp lệ.',
    unknownFields: 'strip',
  }),
  async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const result = await loginWithEmailAndPassword(email, password);
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  },
);

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await getCurrentUser(req.user.id);
    return res.status(200).json({ user });
  } catch (err) {
    return next(err);
  }
});

authRouter.post('/logout', requireAuth, (_req, res) => {
  return res.status(200).json({
    ok: true,
    message: 'Đã đăng xuất thành công.',
  });
});

export default authRouter;
