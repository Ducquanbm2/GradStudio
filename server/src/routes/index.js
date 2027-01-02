import { Router } from 'express';
import adminRouter from './admin.js';
import assetsRouter from './assets.js';
import authRouter from './auth.js';
import bookingsRouter from './bookings.js';
import catalogueRouter from './catalogue.js';
import chatRouter from './chat.js';
import notificationsRouter from './notifications.js';
import paymentsRouter from './payments.js';
import scheduleRouter from './schedule.js';
import staffRouter from './staff.js';

const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.status(200).json({ ok: true });
});

apiRouter.use('/admin', adminRouter);
apiRouter.use('/assets', assetsRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/bookings', bookingsRouter);
apiRouter.use(catalogueRouter);
apiRouter.use('/conversations', chatRouter);
apiRouter.use('/notifications', notificationsRouter);
apiRouter.use(paymentsRouter);
apiRouter.use('/schedule', scheduleRouter);
apiRouter.use(staffRouter);

export default apiRouter;
