import crypto from 'node:crypto';
import net from 'node:net';
import env from '../config/env.js';
import { AppError } from '../utils/appError.js';

export const VNPAY_SESSION_TTL_MS = 15 * 60 * 1000;
const VN_TIMEZONE_OFFSET_MS = 7 * 60 * 60 * 1000;

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function requireVnpaySecret() {
  const secret = env.VNP.hashSecret;
  if (!secret) {
    throw new AppError(
      500,
      'GATEWAY_CONFIG_ERROR',
      'Cấu hình cổng thanh toán VNPay chưa đầy đủ (thiếu VNP_HASH_SECRET).',
      {},
    );
  }
  return secret;
}

function requireVnpayCheckoutConfig() {
  const { tmnCode, hashSecret, url, returnUrl } = env.VNP;
  const missing = [];
  if (!tmnCode) missing.push('VNP_TMN_CODE');
  if (!hashSecret) missing.push('VNP_HASH_SECRET');
  if (!url) missing.push('VNP_URL');
  if (!returnUrl) missing.push('VNP_RETURN_URL');

  if (missing.length > 0) {
    throw new AppError(
      500,
      'GATEWAY_CONFIG_ERROR',
      `Cấu hình cổng thanh toán VNPay chưa đầy đủ (thiếu ${missing.join(', ')}).`,
      {},
    );
  }

  return { tmnCode, hashSecret, url, returnUrl };
}

function normalizeClientIp(ipAddr) {
  if (typeof ipAddr !== 'string') {
    return '127.0.0.1';
  }
  const commaIdx = ipAddr.indexOf(',');
  const first = (commaIdx === -1 ? ipAddr : ipAddr.slice(0, commaIdx)).trim();
  if (!first || first === '::1') {
    return '127.0.0.1';
  }
  const mappedIpv4 = /^::ffff:/i.test(first) ? first.slice(7) : null;
  const candidate = mappedIpv4 && net.isIPv4(mappedIpv4) ? mappedIpv4 : first;
  return net.isIP(candidate) ? candidate : '127.0.0.1';
}

/**
 * Encodes a VNPay parameter key or value using application/x-www-form-urlencoded rules
 * (RFC 3986 percent-encoding with spaces serialized as "+"), matching VNPay 2.1.0 spec.
 */
export function encodeVnpayValue(value) {
  return encodeURIComponent(String(value)).replace(/%20/g, '+');
}

/**
 * Formats a Date (or ISO string/epoch ms) into VNPay's 14-digit YYYYMMDDHHmmss
 * timestamp in GMT+7 (Asia/Ho_Chi_Minh, fixed UTC+7 with no DST).
 */
export function formatVnpayDate(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    throw new TypeError('Invalid date provided for VNPay timestamp formatting.');
  }

  const vnTime = new Date(date.getTime() + VN_TIMEZONE_OFFSET_MS);
  const year = String(vnTime.getUTCFullYear()).padStart(4, '0');
  const month = String(vnTime.getUTCMonth() + 1).padStart(2, '0');
  const day = String(vnTime.getUTCDate()).padStart(2, '0');
  const hours = String(vnTime.getUTCHours()).padStart(2, '0');
  const minutes = String(vnTime.getUTCMinutes()).padStart(2, '0');
  const seconds = String(vnTime.getUTCSeconds()).padStart(2, '0');
  return `${year}${month}${day}${hours}${minutes}${seconds}`;
}

/**
 * Normalizes, ASCII-sorts, and encodes all vnp_* parameters (excluding
 * vnp_SecureHash and vnp_SecureHashType) into the canonical VNPay query/sign string.
 * Shared by both URL generation and return-URL signature verification.
 */
export function buildVnpaySignData(params) {
  if (!isPlainObject(params)) {
    return '';
  }

  const keys = Object.keys(params)
    .filter((key) => {
      if (!key.startsWith('vnp_')) return false;
      if (key === 'vnp_SecureHash' || key === 'vnp_SecureHashType') return false;
      const value = params[key];
      if (value === undefined || value === null) return false;
      if (typeof value === 'object') return false;
      return String(value) !== '';
    })
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  return keys.map((key) => `${encodeVnpayValue(key)}=${encodeVnpayValue(params[key])}`).join('&');
}

/**
 * Signs canonical VNPay signData using HMAC-SHA512.
 */
export function signVnpayData(signData, hashSecret) {
  return crypto
    .createHmac('sha512', hashSecret)
    .update(Buffer.from(signData, 'utf8'))
    .digest('hex');
}

/**
 * Builds a signed VNPay Sandbox 2.1.0 checkout URL.
 */
export function buildVnpayPaymentUrl({
  txnRef,
  amountVnd,
  orderInfo,
  ipAddr = '127.0.0.1',
  createDate = new Date(),
  expireDate,
} = {}) {
  const { tmnCode, hashSecret, url, returnUrl } = requireVnpayCheckoutConfig();

  if (typeof txnRef !== 'string' || txnRef.trim() === '') {
    throw new TypeError('txnRef must be a non-empty string.');
  }
  if (typeof amountVnd !== 'number' || !Number.isFinite(amountVnd) || amountVnd <= 0) {
    throw new TypeError('amountVnd must be a positive finite number.');
  }

  const created = createDate instanceof Date ? createDate : new Date(createDate);
  if (Number.isNaN(created.getTime())) {
    throw new TypeError('createDate must be a valid Date.');
  }

  const expires =
    expireDate !== undefined && expireDate !== null
      ? expireDate instanceof Date
        ? expireDate
        : new Date(expireDate)
      : new Date(created.getTime() + VNPAY_SESSION_TTL_MS);

  if (Number.isNaN(expires.getTime())) {
    throw new TypeError('expireDate must be a valid Date.');
  }

  const cleanTxnRef = txnRef.trim();
  const cleanOrderInfo =
    typeof orderInfo === 'string' && orderInfo.trim() !== ''
      ? orderInfo.trim()
      : `Thanh toan ${cleanTxnRef}`;

  const vnpParams = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: tmnCode,
    vnp_Locale: 'vn',
    vnp_CurrCode: 'VND',
    vnp_TxnRef: cleanTxnRef,
    vnp_OrderInfo: cleanOrderInfo,
    vnp_OrderType: 'other',
    vnp_Amount: String(Math.round(amountVnd) * 100),
    vnp_ReturnUrl: returnUrl,
    vnp_IpAddr: normalizeClientIp(ipAddr),
    vnp_CreateDate: formatVnpayDate(created),
    vnp_ExpireDate: formatVnpayDate(expires),
  };

  const signData = buildVnpaySignData(vnpParams);
  const secureHash = signVnpayData(signData, hashSecret);
  const separator = url.includes('?') ? '&' : '?';

  return `${url}${separator}${signData}&vnp_SecureHash=${secureHash}`;
}

function readStringParam(params, key) {
  if (!isPlainObject(params)) return null;
  const val = params[key];
  if (typeof val !== 'string' && typeof val !== 'number') return null;
  const str = String(val).trim();
  return str === '' ? null : str;
}

/**
 * Verifies VNPay Sandbox return parameters using HMAC-SHA512 + timingSafeEqual.
 * Never throws on malformed/missing/wrong-length signatures.
 */
export function verifyVnpayReturn(queryParams) {
  const hashSecret = requireVnpaySecret();

  const receivedHash = readStringParam(queryParams, 'vnp_SecureHash');
  const txnRef = readStringParam(queryParams, 'vnp_TxnRef');
  const rawAmount = readStringParam(queryParams, 'vnp_Amount');
  const responseCode = readStringParam(queryParams, 'vnp_ResponseCode');
  const transactionStatus = readStringParam(queryParams, 'vnp_TransactionStatus');
  const transactionNo = readStringParam(queryParams, 'vnp_TransactionNo');

  let amountVnd = null;
  if (rawAmount && /^\d+$/.test(rawAmount)) {
    const parsedAmount = Number(rawAmount);
    if (Number.isSafeInteger(parsedAmount)) {
      amountVnd = parsedAmount / 100;
    }
  }

  if (!receivedHash || !txnRef || !rawAmount || !responseCode) {
    return {
      validSignature: false,
      isSuccess: false,
      txnRef,
      amountVnd,
      responseCode,
      transactionStatus,
      transactionNo,
    };
  }

  const signData = buildVnpaySignData(queryParams);
  const expectedHash = signVnpayData(signData, hashSecret);

  const receivedBuf = Buffer.from(receivedHash.toLowerCase(), 'utf8');
  const expectedBuf = Buffer.from(expectedHash.toLowerCase(), 'utf8');
  const validSignature =
    receivedBuf.length === expectedBuf.length && crypto.timingSafeEqual(receivedBuf, expectedBuf);

  const isSuccess = validSignature && responseCode === '00' && transactionStatus === '00';

  return {
    validSignature,
    isSuccess,
    txnRef,
    amountVnd,
    responseCode,
    transactionStatus,
    transactionNo,
  };
}
