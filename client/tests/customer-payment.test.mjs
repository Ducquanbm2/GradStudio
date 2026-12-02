import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  canConfirmPaymentSession,
  canReceiveBookingGallery,
  getAvailablePaymentType,
  getEmailStatusInfo,
  getPaymentIneligibleReason,
  getReceiveBlockedReason,
  isSafeHttpUrl,
  isValidBookingId,
  isValidCheckoutUrl,
  isValidPaymentBookingId,
  isValidPaymentId,
  sanitizePostPaymentRedirectUrl,
  validatePhotoSelection,
} from '../src/utils/bookingRules.js';
import { formatDateTimeVi } from '../src/utils/formatters.js';

describe('bookingRules IDs and URLs', () => {
  it('validates booking, payment booking, and payment ID boundaries', () => {
    assert.equal(isValidBookingId('GS-1024'), true);
    assert.equal(isValidBookingId('A'.repeat(40)), true);
    assert.equal(isValidBookingId('A'.repeat(41)), false);
    assert.equal(isValidBookingId('GS 1024'), false);
    assert.equal(isValidBookingId(''), false);

    assert.equal(isValidPaymentBookingId('GS-1024'), true);
    assert.equal(isValidPaymentBookingId('A'.repeat(20)), true);
    assert.equal(isValidPaymentBookingId('A'.repeat(21)), false);

    assert.equal(isValidPaymentId('PAY-1024-DEP'), true);
    assert.equal(isValidPaymentId('P'.repeat(40)), true);
    assert.equal(isValidPaymentId('P'.repeat(41)), false);
    assert.equal(isValidPaymentId('PAY/1024'), false);
  });

  it('validates internal checkoutUrl and post-payment redirectUrl strictly', () => {
    assert.equal(isValidCheckoutUrl('/test-payment/PAY-1024-DEP'), true);
    assert.equal(isValidCheckoutUrl('/test-payment'), false);
    assert.equal(isValidCheckoutUrl('https://evil.example/test-payment/PAY-1'), false);
    assert.equal(isValidCheckoutUrl('//evil.example/test-payment/PAY-1'), false);
    assert.equal(isValidCheckoutUrl('/test-payment/PAY-1\\bad'), false);

    assert.equal(
      sanitizePostPaymentRedirectUrl('/my-bookings?bookingId=GS-1024'),
      '/my-bookings?bookingId=GS-1024',
    );
    assert.equal(
      sanitizePostPaymentRedirectUrl('/bookings/GS-1023/gallery'),
      '/bookings/GS-1023/gallery',
    );
    assert.equal(sanitizePostPaymentRedirectUrl('/bookings/GS-1023'), null);
    assert.equal(sanitizePostPaymentRedirectUrl('https://evil.example/my-bookings'), null);
    assert.equal(sanitizePostPaymentRedirectUrl('//evil.example/my-bookings'), null);
  });

  it('allows only http/https URLs with hostname for finalLink', () => {
    assert.equal(isSafeHttpUrl('https://drive.gradstudio.test/final/GS-1022'), true);
    assert.equal(isSafeHttpUrl('http://127.0.0.1:4173/final.zip'), true);
    assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
    assert.equal(isSafeHttpUrl('/relative/link'), false);
    assert.equal(isSafeHttpUrl(null), false);
  });
});

describe('payment state machine and confirmation eligibility', () => {
  it('determines available payment type from booking status and paymentStatus', () => {
    assert.equal(
      getAvailablePaymentType({ status: 'Chờ cọc 30%', paymentStatus: 'Chờ cọc 30%' }),
      'deposit',
    );
    assert.equal(
      getAvailablePaymentType({ status: 'Đã đặt lịch', paymentStatus: 'Đã cọc 30%' }),
      'remaining',
    );
    assert.equal(
      getAvailablePaymentType({ status: 'Đã đặt lịch', paymentStatus: 'Đã thanh toán đủ' }),
      null,
    );
    assert.equal(
      getAvailablePaymentType({ status: 'Hoàn thành', paymentStatus: 'Đã thanh toán đủ' }),
      null,
    );
    assert.equal(
      getAvailablePaymentType({ status: 'Đã hủy', paymentStatus: 'Chờ cọc 30%' }),
      null,
    );
  });

  it('requires pending payment matching booking state to confirm', () => {
    assert.equal(
      canConfirmPaymentSession(
        { status: 'pending', type: 'deposit' },
        { status: 'Chờ cọc 30%', paymentStatus: 'Chờ cọc 30%' },
      ),
      true,
    );
    assert.equal(
      canConfirmPaymentSession(
        { status: 'succeeded', type: 'deposit' },
        { status: 'Đã đặt lịch', paymentStatus: 'Đã cọc 30%' },
      ),
      false,
    );
    assert.equal(
      canConfirmPaymentSession(
        { status: 'failed', type: 'remaining' },
        { status: 'Đã đặt lịch', paymentStatus: 'Đã cọc 30%' },
      ),
      false,
    );
    assert.equal(
      canConfirmPaymentSession(
        { status: 'pending', type: 'deposit' },
        { status: 'Đã hủy', paymentStatus: 'Chờ cọc 30%' },
      ),
      false,
    );
    assert.match(
      getPaymentIneligibleReason(
        { status: 'pending', type: 'deposit' },
        { status: 'Đã hủy', paymentStatus: 'Chờ cọc 30%' },
      ),
      /đã bị hủy/,
    );
  });
});

describe('gallery selection and receive rules', () => {
  const previews = Array.from({ length: 31 }, (_, idx) => ({
    id: `PREV-1023-${String(idx + 1).padStart(2, '0')}`,
  }));

  it('rejects empty selection, over-limit selection, duplicates, and foreign IDs', () => {
    assert.equal(validatePhotoSelection([], previews, 30).valid, false);

    const thirty = previews.slice(0, 30).map((p) => p.id);
    assert.deepEqual(validatePhotoSelection(thirty, previews, 30), {
      valid: true,
      message: null,
    });

    const thirtyOne = previews.map((p) => p.id);
    const overLimit = validatePhotoSelection(thirtyOne, previews, 30);
    assert.equal(overLimit.valid, false);
    assert.match(overLimit.message, /tối đa 30 ảnh/);

    assert.equal(
      validatePhotoSelection(['PREV-1023-01', 'PREV-1023-01'], previews, 30).valid,
      false,
    );
    assert.equal(
      validatePhotoSelection(['PREV-OTHER-01'], previews, 30).valid,
      false,
    );
  });

  it('allows receive only when booked, paid in full, and finalLink is present', () => {
    const validBooking = {
      status: 'Đã đặt lịch',
      paymentStatus: 'Đã thanh toán đủ',
      finalLink: 'https://drive.gradstudio.test/final/GS-1022',
    };
    assert.equal(canReceiveBookingGallery(validBooking, { ...validBooking, canReceive: true }), true);
    assert.equal(
      canReceiveBookingGallery(validBooking, { ...validBooking, status: 'Hoàn thành', canReceive: false }),
      false,
    );
    assert.equal(
      canReceiveBookingGallery(
        { status: 'Đã đặt lịch', paymentStatus: 'Đã cọc 30%', finalLink: 'https://drive.gradstudio.test/x' },
        null,
      ),
      false,
    );
    assert.match(
      getReceiveBlockedReason(
        { status: 'Đã đặt lịch', paymentStatus: 'Đã thanh toán đủ', finalLink: null },
        null,
      ),
      /chưa gắn đường dẫn/,
    );
  });
});

describe('notifications and Asia/Ho_Chi_Minh timestamps', () => {
  it('maps pending, sent, and failed email statuses clearly', () => {
    assert.equal(getEmailStatusInfo({ emailStatus: 'pending', remindAt: '2026-10-23T13:00:00+07:00' }).label, 'Email chưa gửi');
    assert.equal(getEmailStatusInfo({ emailStatus: 'sent', emailSentAt: '2026-10-23T13:01:00+07:00' }).label, 'Email đã gửi');
    const failed = getEmailStatusInfo({ emailStatus: 'failed', remindAt: '2026-10-23T13:00:00+07:00', emailError: 'Hộp thư từ chối' });
    assert.equal(failed.label, 'Gửi email thất bại');
    assert.equal(failed.errorText, 'Hộp thư từ chối');
  });

  it('formats ISO timestamps in Asia/Ho_Chi_Minh timezone', () => {
    const formatted = formatDateTimeVi('2026-10-24T06:00:00Z');
    assert.match(formatted, /13:00/);
    assert.match(formatted, /24\/10\/2026/);
  });
});
