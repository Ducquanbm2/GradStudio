import env from '../config/env.js';

/**
 * Strict CORS middleware (S3):
 * - Never emits Access-Control-Allow-Origin: *
 * - Never reflects arbitrary Origin headers
 * - Only allows origins explicitly listed in CORS_ORIGIN
 */
export function corsMiddleware(req, res, next) {
  const origin = req.headers.origin;

  if (typeof origin === 'string' && env.CORS_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
  }

  next();
}

export default corsMiddleware;
