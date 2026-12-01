export const BOOKING_ID_PATTERN = /^[A-Za-z0-9-]{1,40}$/;
export const PAYMENT_BOOKING_ID_PATTERN = /^[A-Za-z0-9-]{1,20}$/;
export const PAYMENT_ID_PATTERN = /^[A-Za-z0-9-]{1,40}$/;

const CONTROL_CHAR_PATTERN = /[\u0000-\u001F\u007F]/;
const DUMMY_ORIGIN = 'https://gradstudio.local';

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
  if (url.includes('\\') || CONTROL_CHAR_PATTERN.test(url)) return null;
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

export function sanitizePostPaymentRedirectUrl(url) {
  const parsed = parseSafeInternalPath(url);
  if (!parsed) return null;
  const isMyBookings = parsed.pathname === '/my-bookings';
  const isGallery = /^\/bookings\/[A-Za-z0-9-]{1,40}\/gallery$/.test(parsed.pathname);
  if (!isMyBookings && !isGallery) return null;
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

export function isSafeHttpUrl(url) {
  if (typeof url !== 'string' || !/^https?:\/\//.test(url)) return false;
  try {
    const parsed = new URL(url);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function validatePhotoSelection(selectedPhotoIds, previews, editedPhotosLimit) {
  if (!Array.isArray(selectedPhotoIds) || selectedPhotoIds.length < 1) {
    return { valid: false, message: 'Vui lòng chọn ít nhất 1 ảnh preview.' };
  }

  const limit = Number.isInteger(editedPhotosLimit) && editedPhotosLimit > 0 ? editedPhotosLimit : 30;
  if (selectedPhotoIds.length > limit) {
    return { valid: false, message: `Chỉ được chọn tối đa ${limit} ảnh.` };
  }

  const previewSet = new Set(Array.isArray(previews) ? previews.map((p) => p?.id).filter(Boolean) : []);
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
