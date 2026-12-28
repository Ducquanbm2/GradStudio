import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_ROOT = path.resolve(__dirname, '..', '..');

// Load server/.env if present without overriding already-set environment variables.
dotenv.config({ path: path.join(SERVER_ROOT, '.env') });

function readTrimmed(name) {
  const value = process.env[name];
  return typeof value === 'string' ? value.trim() : '';
}

function exitWithConfigError(messages) {
  for (const message of messages) {
    console.error(`[env] Configuration error: ${message}`);
  }
  process.exit(1);
}

const errors = [];

const DATABASE_URL = readTrimmed('DATABASE_URL');
if (!DATABASE_URL) {
  errors.push('DATABASE_URL is required and must not be empty.');
}

const JWT_SECRET = readTrimmed('JWT_SECRET');
if (!JWT_SECRET) {
  errors.push('JWT_SECRET is required and must not be empty.');
}

const rawPort = readTrimmed('PORT');
const PORT = rawPort === '' ? 3001 : Number.parseInt(rawPort, 10);
if (
  !Number.isInteger(PORT) ||
  PORT < 1 ||
  PORT > 65535 ||
  (rawPort !== '' && String(PORT) !== rawPort)
) {
  errors.push(`PORT must be a valid integer between 1 and 65535 (received "${rawPort}").`);
}

if (errors.length > 0) {
  exitWithConfigError(errors);
}

const rawUploadDir = readTrimmed('UPLOAD_DIR') || 'uploads';
const UPLOAD_DIR = path.isAbsolute(rawUploadDir)
  ? path.normalize(rawUploadDir)
  : path.resolve(SERVER_ROOT, rawUploadDir);

const CORS_ORIGIN = readTrimmed('CORS_ORIGIN');
const CORS_ORIGINS = Object.freeze(
  CORS_ORIGIN
    ? CORS_ORIGIN.split(',')
        .map((origin) => origin.trim())
        .filter((origin) => origin !== '' && origin !== '*')
    : [],
);

const rawSmtpPort = readTrimmed('SMTP_PORT');
const parsedSmtpPort = rawSmtpPort === '' ? 1025 : Number.parseInt(rawSmtpPort, 10);

const SMTP = Object.freeze({
  host: readTrimmed('SMTP_HOST'),
  port: Number.isInteger(parsedSmtpPort) && parsedSmtpPort > 0 ? parsedSmtpPort : 1025,
  user: readTrimmed('SMTP_USER'),
  pass: readTrimmed('SMTP_PASS'),
  from: readTrimmed('MAIL_FROM') || 'no-reply@gradstudio.local',
});

const VNP = Object.freeze({
  tmnCode: readTrimmed('VNP_TMN_CODE'),
  hashSecret: readTrimmed('VNP_HASH_SECRET'),
  url: readTrimmed('VNP_URL'),
  returnUrl: readTrimmed('VNP_RETURN_URL'),
});

export const env = Object.freeze({
  NODE_ENV: readTrimmed('NODE_ENV') || 'development',
  SERVER_ROOT,
  PORT,
  DATABASE_URL,
  JWT_SECRET,
  APP_NOW: readTrimmed('APP_NOW') || null,
  UPLOAD_DIR,
  CORS_ORIGIN,
  CORS_ORIGINS,
  SMTP,
  VNP,
});

export default env;
