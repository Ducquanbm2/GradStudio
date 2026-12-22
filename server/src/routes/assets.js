import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import { notFound } from '../utils/appError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ASSETS_DIR = path.resolve(__dirname, '../assets');

const ALLOWED_ASSETS = new Map([
  ['studio.webp', { file: 'studio.webp', mimeType: 'image/webp' }],
]);

const assetsRouter = Router();

assetsRouter.get('/:filename', async (req, res, next) => {
  const filename = req.params.filename;
  const entry = ALLOWED_ASSETS.get(filename);
  if (!entry) {
    return next(notFound('Không tìm thấy tài nguyên yêu cầu.'));
  }

  const resolvedPath = path.resolve(ASSETS_DIR, entry.file);
  if (!resolvedPath.startsWith(`${ASSETS_DIR}${path.sep}`)) {
    return next(notFound('Không tìm thấy tài nguyên yêu cầu.'));
  }

  try {
    const buffer = await fs.readFile(resolvedPath);
    res.setHeader('Content-Type', entry.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.status(200).send(buffer);
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      return next(notFound('Không tìm thấy tài nguyên yêu cầu.'));
    }
    return next(err);
  }
});

export default assetsRouter;
