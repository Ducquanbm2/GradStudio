import { Router } from 'express';
import authRouter from './auth.js';
import catalogueRouter from './catalogue.js';

const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.status(200).json({ ok: true });
});

apiRouter.use('/auth', authRouter);
apiRouter.use(catalogueRouter);

export default apiRouter;
