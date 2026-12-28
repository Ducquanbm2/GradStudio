export const BOOKING_ID_PATTERN = /^[A-Za-z0-9-]{1,40}$/;
export const PAYMENT_BOOKING_ID_PATTERN = /^[A-Za-z0-9-]{1,20}$/;
export const PAYMENT_ID_PATTERN = /^[A-Za-z0-9-]{1,40}$/;

const DUMMY_ORIGIN = 'https://gradstudio.local';
const FORBIDDEN_PARAM_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const DEPOSIT_CLASH_STORAGE_PREFIX = 'gradstudio_deposit_clash_reason_';

function hasControlChar(value) {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

export function isValidBookingId(id) {
  return typeof id === 'string' && BOOKING_ID_PATTERN.test(id);
}

export function isValidPaymentBookingId(id) {
  return typeof id === 'string' && PAYMENT_BOOKING_ID_PATTERN.test(id);
}

export function isValidPaymentId(id) {
  return typeof id === 'string' && PAYMENT_ID_PATTERN.test(id);
}

export function getAvailablePaymentType(booking) {
  if (!booking || typeof booking !== 'object') return null;
  if (booking.depositReserved) return null;
  if (booking.status === 'Chờ cọc 30%' && booking.paymentStatus === 'Chờ cọc 30%') {
    return 'deposit';
  }
  if (booking.status === 'Đã đặt lịch' && booking.paymentStatus === 'Đã cọc 30%') {
    return 'remaining';
  }
  return null;
}

export function getPaymentTypeLabel(type) {
  if (type === 'deposit') return 'Đặt cọc 30%';
  if (type === 'remaining') return 'Thanh toán 70% còn lại';
  return 'Thanh toán';
}

export function canConfirmPaymentSession(payment, booking) {
  if (!payment || !booking) return false;
  if (payment.status !== 'pending') return false;
  return getAvailablePaymentType(booking) === payment.type;
}

export function getPaymentIneligibleReason(payment, booking) {
  if (!payment) return 'Không tìm thấy thông tin giao dịch.';
  if (payment.status === 'succeeded') {
    return 'Giao dịch này đã được thanh toán thành công trước đó.';
  }
  if (payment.status === 'failed') {
    return payment.failureReason
      ? `Giao dịch trước đó đã thất bại: ${payment.failureReason}`
      : 'Giao dịch trước đó đã thất bại. Vui lòng quay lại để tạo phiên thanh toán mới.';
  }
  if (!booking) {
    return 'Không có thông tin booking hợp lệ cho giao dịch này.';
  }
  if (booking.status === 'Đã hủy') {
    return 'Booking đã bị hủy nên không thể thực hiện thanh toán.';
  }
  if (booking.status === 'Hoàn thành') {
    return 'Booking đã hoàn thành nên không cần thanh toán thêm.';
  }
  if (booking.depositReserved) {
    return 'Booking đã ghi nhận cọc 30% bảo lưu và đang chờ studio liên hệ đổi giờ.';
  }
  const availableType = getAvailablePaymentType(booking);
  if (availableType !== payment.type) {
    if (payment.type === 'deposit' && booking.paymentStatus !== 'Chờ cọc 30%') {
      return 'Booking này đã thanh toán cọc 30% trước đó.';
    }
    if (payment.type === 'remaining' && booking.paymentStatus === 'Đã thanh toán đủ') {
      return 'Booking này đã thanh toán đủ 100%.';
    }
    return 'Trạng thái booking hiện tại không còn phù hợp để xác nhận giao dịch này.';
  }
  return null;
}

function parseSafeInternalPath(url) {
  if (typeof url !== 'string' || !url.startsWith('/') || url.startsWith('//')) return null;
  if (url.includes('\\') || hasControlChar(url)) return null;
  try {
    const parsed = new URL(url, DUMMY_ORIGIN);
    if (parsed.origin !== DUMMY_ORIGIN) return null;
    if (!parsed.pathname.startsWith('/') || parsed.pathname.startsWith('//')) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function isValidCheckoutUrl(url) {
  const parsed = parseSafeInternalPath(url);
  if (!parsed) return false;
  return /^\/test-payment\/[A-Za-z0-9-]{1,40}$/.test(parsed.pathname);
}

export function isSafeHttpUrl(url) {
  if (typeof url !== 'string' || !/^https?:\/\//.test(url)) return false;
  if (hasControlChar(url)) return false;
  try {
    const parsed = new URL(url);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname)
    );
  } catch {
    return false;
  }
}

export function isValidGatewayCheckoutUrl(url) {
  if (!isSafeHttpUrl(url)) return false;
  try {
    const parsed = new URL(url);
    if (parsed.username || parsed.password) return false;
    return true;
  } catch {
    return false;
  }
}

export function isPendingPaymentUnexpired(payment, nowMs = Date.now()) {
  if (!payment || payment.status !== 'pending') return false;
  if (!payment.expiresAt) return true;
  const expiresMs = Date.parse(payment.expiresAt);
  if (Number.isNaN(expiresMs)) return true;
  return expiresMs > nowMs;
}

export function findActivePendingPayment(payments, bookingId, paymentType, nowMs = Date.now()) {
  if (!Array.isArray(payments) || !bookingId || !paymentType) return null;
  for (let i = payments.length - 1; i >= 0; i -= 1) {
    const item = payments[i];
    if (
      item?.bookingId === bookingId &&
      item?.type === paymentType &&
      isPendingPaymentUnexpired(item, nowMs) &&
      isValidGatewayCheckoutUrl(item?.checkoutUrl)
    ) {
      return item;
    }
  }
  return null;
}

export function extractGatewayReturnParams(search) {
  const rawSearch = typeof search === 'string' ? search : '';
  const params = new URLSearchParams(rawSearch.startsWith('?') ? rawSearch.slice(1) : rawSearch);
  const gatewayParams = {};
  let hasParams = false;

  for (const [key, value] of params.entries()) {
    if (!key || FORBIDDEN_PARAM_KEYS.has(key)) continue;
    gatewayParams[key] = value;
    hasParams = true;
  }

  const rawTxnRef =
    typeof gatewayParams.vnp_TxnRef === 'string' ? gatewayParams.vnp_TxnRef.trim() : '';
  const paymentId = isValidPaymentId(rawTxnRef) ? rawTxnRef : null;

  return {
    gatewayParams,
    paymentId,
    rawTxnRef,
    hasParams,
  };
}

export function getRemainingPaymentBlockReason(
  booking,
  gallery,
  { galleryPhase = 'ready', hasUnsavedSelection = false } = {},
) {
  if (getAvailablePaymentType(booking) !== 'remaining') return null;

  if (galleryPhase === 'loading') {
    return 'Đang kiểm tra trạng thái buổi chụp và danh sách ảnh chọn trước khi mở thanh toán 70%…';
  }
  if (galleryPhase === 'error' || !gallery) {
    return 'Chưa thể kiểm tra trạng thái buổi chụp và danh sách ảnh chọn. Vui lòng tải lại trang trước khi thanh toán 70% còn lại.';
  }

  const shootStatus = gallery.shootStatus ?? booking?.shootStatus ?? null;
  if (shootStatus && shootStatus !== 'Hoàn thành') {
    return 'Buổi chụp ảnh chưa ở trạng thái Hoàn thành nên chưa thể thanh toán 70% còn lại.';
  }

  const previews = Array.isArray(gallery.previews) ? gallery.previews : [];
  if (previews.length === 0) {
    return 'Chưa thể thanh toán 70% còn lại vì buổi chụp ảnh chưa hoàn thành hoặc studio chưa tải ảnh preview để bạn chọn ảnh chỉnh sửa.';
  }

  const limit =
    Number.isInteger(gallery.editedPhotosLimit) && gallery.editedPhotosLimit > 0
      ? gallery.editedPhotosLimit
      : Number.isInteger(booking?.editedPhotosLimit) && booking.editedPhotosLimit > 0
        ? booking.editedPhotosLimit
        : 30;

  const selectedPhotoIds = Array.isArray(gallery.selectedPhotoIds) ? gallery.selectedPhotoIds : [];
  if (selectedPhotoIds.length < 1) {
    if (hasUnsavedSelection) {
      return `Bạn đang có thay đổi ảnh chọn chưa lưu. Vui lòng bấm "Lưu danh sách ảnh chọn" (từ 1 đến ${limit} ảnh) trước khi thanh toán 70% còn lại.`;
    }
    return `Vui lòng chọn và lưu danh sách ảnh chỉnh sửa (từ 1 đến ${limit} ảnh) trong thư viện ảnh trước khi thanh toán 70% còn lại.`;
  }

  if (selectedPhotoIds.length > limit) {
    return `Danh sách ảnh đã chọn (${selectedPhotoIds.length} ảnh) vượt quá giới hạn tối đa ${limit} ảnh của gói. Vui lòng điều chỉnh và lưu lại trước khi thanh toán 70% còn lại.`;
  }

  return null;
}

export function saveDepositClashReason(bookingId, message) {
  if (!isValidBookingId(bookingId) || typeof message !== 'string' || !message.trim()) return;
  try {
    window.sessionStorage.setItem(`${DEPOSIT_CLASH_STORAGE_PREFIX}${bookingId}`, message.trim());
  } catch {
    // Ignore storage unavailability (SSR/private mode)
  }
}

export function readDepositClashReason(bookingId) {
  if (!isValidBookingId(bookingId)) return null;
  try {
    const value = window.sessionStorage.getItem(`${DEPOSIT_CLASH_STORAGE_PREFIX}${bookingId}`);
    return value && value.trim() ? value.trim() : null;
  } catch {
    return null;
  }
}

export function clearDepositClashReason(bookingId) {
  if (!isValidBookingId(bookingId)) return;
  try {
    window.sessionStorage.removeItem(`${DEPOSIT_CLASH_STORAGE_PREFIX}${bookingId}`);
  } catch {
    // Ignore storage unavailability
  }
}

export function sanitizePostPaymentRedirectUrl(url) {
  const parsed = parseSafeInternalPath(url);
  if (!parsed) return null;
  const isMyBookings = parsed.pathname === '/my-bookings';
  const isGallery = /^\/bookings\/[A-Za-z0-9-]{1,40}\/gallery$/.test(parsed.pathname);
  if (!isMyBookings && !isGallery) return null;
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

export function validatePhotoSelection(selectedPhotoIds, previews, editedPhotosLimit) {
  if (!Array.isArray(selectedPhotoIds) || selectedPhotoIds.length < 1) {
    return { valid: false, message: 'Vui lòng chọn ít nhất 1 ảnh preview.' };
  }

  const limit =
    Number.isInteger(editedPhotosLimit) && editedPhotosLimit > 0 ? editedPhotosLimit : 30;
  if (selectedPhotoIds.length > limit) {
    return { valid: false, message: `Chỉ được chọn tối đa ${limit} ảnh.` };
  }

  const previewSet = new Set(
    Array.isArray(previews) ? previews.map((p) => p?.id).filter(Boolean) : [],
  );
  const seen = new Set();
  for (const photoId of selectedPhotoIds) {
    if (typeof photoId !== 'string' || seen.has(photoId) || !previewSet.has(photoId)) {
      return {
        valid: false,
        message: 'Mỗi ảnh phải thuộc gallery của booking và chỉ được chọn một lần.',
      };
    }
    seen.add(photoId);
  }

  return { valid: true, message: null };
}

export function canReceiveBookingGallery(booking, gallery) {
  const status = gallery?.status ?? booking?.status;
  const paymentStatus = gallery?.paymentStatus ?? booking?.paymentStatus;
  const finalLink = gallery?.finalLink ?? booking?.finalLink;

  if (status !== 'Đã đặt lịch') return false;
  if (paymentStatus !== 'Đã thanh toán đủ') return false;
  if (!isSafeHttpUrl(finalLink)) return false;
  if (gallery && typeof gallery.canReceive === 'boolean') return gallery.canReceive;
  return true;
}

export function getReceiveBlockedReason(booking, gallery) {
  const status = gallery?.status ?? booking?.status;
  const paymentStatus = gallery?.paymentStatus ?? booking?.paymentStatus;
  const finalLink = gallery?.finalLink ?? booking?.finalLink;

  if (status === 'Hoàn thành') {
    return 'Booking đã hoàn thành và xác nhận nhận ảnh.';
  }
  if (status === 'Đã hủy') {
    return 'Booking đã hủy nên không thể nhận ảnh.';
  }
  if (status === 'Chờ cọc 30%' || paymentStatus === 'Chờ cọc 30%') {
    return 'Cần thanh toán cọc 30% và 70% còn lại, đồng thời chờ studio gắn link ảnh hoàn chỉnh.';
  }
  if (paymentStatus !== 'Đã thanh toán đủ') {
    return 'Cần thanh toán đủ 70% còn lại trước khi xác nhận nhận ảnh.';
  }
  if (!isSafeHttpUrl(finalLink)) {
    return 'Studio chưa gắn đường dẫn bộ ảnh hoàn chỉnh nên chưa thể nhận ảnh.';
  }
  if (gallery && gallery.canReceive === false) {
    return 'Booking hiện chưa đủ điều kiện nhận ảnh.';
  }
  return null;
}

export function getEmailStatusInfo(notification) {
  const status = notification?.emailStatus;
  if (status === 'sent') {
    return {
      label: 'Email đã gửi',
      timestampLabel: 'Thời điểm gửi email',
      timestamp: notification.emailSentAt || null,
      errorText: null,
    };
  }
  if (status === 'failed') {
    return {
      label: 'Gửi email thất bại',
      timestampLabel: 'Thời điểm dự kiến nhắc',
      timestamp: notification.remindAt || null,
      errorText: notification.emailError || 'Không thể gửi email nhắc lịch.',
    };
  }
  return {
    label: 'Email chưa gửi',
    timestampLabel: 'Thời điểm dự kiến nhắc',
    timestamp: notification?.remindAt || null,
    errorText: null,
  };
}
