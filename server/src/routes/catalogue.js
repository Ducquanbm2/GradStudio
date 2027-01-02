import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { getCatalogue, getPackageById } from '../services/catalogueService.js';

const catalogueRouter = Router();

const catalogueQuerySchema = {
  query: {
    serviceId: {
      type: 'string',
      required: false,
      trim: true,
      minLength: 1,
      maxLength: 40,
      pattern: /^[a-z0-9-]+$/,
      messages: {
        type: 'Mã nhóm dịch vụ chỉ được chứa chữ thường, số và dấu gạch ngang.',
        minLength: 'Mã nhóm dịch vụ chỉ được chứa chữ thường, số và dấu gạch ngang.',
        maxLength: 'Mã nhóm dịch vụ không được vượt quá 40 ký tự.',
        pattern: 'Mã nhóm dịch vụ chỉ được chứa chữ thường, số và dấu gạch ngang.',
      },
    },
  },
};

const packageParamsSchema = {
  params: {
    id: {
      type: 'string',
      required: true,
      trim: true,
      minLength: 1,
      maxLength: 50,
      pattern: /^[a-z0-9-]+$/,
      messages: {
        required: 'Mã gói chụp là bắt buộc.',
        type: 'Mã gói chụp không hợp lệ.',
        minLength: 'Mã gói chụp không hợp lệ.',
        maxLength: 'Mã gói chụp không được vượt quá 50 ký tự.',
        pattern: 'Mã gói chụp chỉ được chứa chữ thường, số và dấu gạch ngang.',
      },
    },
  },
};

catalogueRouter.get(
  '/catalogue',
  validate(catalogueQuerySchema, {
    message: 'Tham số lọc dịch vụ không hợp lệ.',
    unknownFields: 'strip',
  }),
  async (req, res, next) => {
    try {
      const catalogue = await getCatalogue({ serviceId: req.query.serviceId });
      return res.status(200).json(catalogue);
    } catch (err) {
      return next(err);
    }
  },
);

catalogueRouter.get(
  '/packages/:id',
  validate(packageParamsSchema, {
    message: 'Mã gói chụp không hợp lệ.',
    unknownFields: 'strip',
  }),
  async (req, res, next) => {
    try {
      const pkg = await getPackageById(req.params.id);
      return res.status(200).json({ package: pkg });
    } catch (err) {
      return next(err);
    }
  },
);

export default catalogueRouter;
