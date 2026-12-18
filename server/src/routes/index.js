import { Router } from 'express';
import authRouter from './auth.js';
import catalogueRouter from './catalogue.js';
import notificationsRouter from './notifications.js';

const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.status(200).json({ ok: true });
});

apiRouter.use('/auth', authRouter);
apiRouter.use(catalogueRouter);
apiRouter.use('/notifications', notificationsRouter);

export default apiRouter;
