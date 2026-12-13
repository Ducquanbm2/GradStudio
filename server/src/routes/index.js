import { Router } from 'express';

const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.status(200).json({ ok: true });
});

export default apiRouter;
