import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  canConfirmPaymentSession,
  canReceiveBookingGallery,
  extractGatewayReturnParams,
  findActivePendingPayment,
  getAvailablePaymentType,
  getEmailStatusInfo,
  getPaymentIneligibleReason,
  getReceiveBlockedReason,
  getRemainingPaymentBlockReason,
  isPendingPaymentUnexpired,
  isSafeHttpUrl,
  isValidBookingId,
  isValidCheckoutUrl,
  isValidGatewayCheckoutUrl,
  isValidPaymentBookingId,
  isValidPaymentId,
  sanitizePostPaymentRedirectUrl,
  validatePhotoSelection,
} from '../src/utils/bookingRules.js';
import { formatDateTimeVi, formatTimeVi } from '../src/utils/formatters.js';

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

  it('allows only http/https URLs with hostname for finalLink and sandbox gateway checkoutUrl', () => {
    assert.equal(isSafeHttpUrl('https://drive.gradstudio.test/final/GS-1022'), true);
    assert.equal(isSafeHttpUrl('http://127.0.0.1:4173/final.zip'), true);
    assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
    assert.equal(isSafeHttpUrl('/relative/link'), false);
    assert.equal(isSafeHttpUrl(null), false);

    assert.equal(
      isValidGatewayCheckoutUrl(
        'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_Amount=54000000&vnp_SecureHash=abc',
      ),
      true,
    );
    assert.equal(isValidGatewayCheckoutUrl('/test-payment/PAY-1024-DEP'), false);
    assert.equal(isValidGatewayCheckoutUrl('javascript:alert(1)'), false);
    assert.equal(isValidGatewayCheckoutUrl('https://user:pass@sandbox.vnpayment.vn/pay'), false);
  });

  it('extracts raw gateway Return URL query parameters and validates vnp_TxnRef', () => {
    const parsed = extractGatewayReturnParams(
      '?vnp_TxnRef=PAY-1024-DEP-001&vnp_Amount=54000000&vnp_OrderInfo=Thanh+toan+coc&vnp_ResponseCode=00&vnp_SecureHash=deadbeef',
    );
    assert.equal(parsed.hasParams, true);
    assert.equal(parsed.paymentId, 'PAY-1024-DEP-001');
    assert.equal(parsed.gatewayParams.vnp_OrderInfo, 'Thanh toan coc');
    assert.equal(parsed.gatewayParams.vnp_SecureHash, 'deadbeef');

    const unsigned = extractGatewayReturnParams('?status=success');
    assert.equal(unsigned.hasParams, true);
    assert.equal(unsigned.paymentId, null);

    const empty = extractGatewayReturnParams('');
    assert.equal(empty.hasParams, false);
    assert.equal(empty.paymentId, null);

    const forbidden = extractGatewayReturnParams('?__proto__=bad&vnp_TxnRef=PAY-1');
    assert.equal(Object.prototype.hasOwnProperty.call(forbidden.gatewayParams, '__proto__'), false);
    assert.equal(forbidden.paymentId, 'PAY-1');
  });
});

describe('payment state machine, pending continuation, R4 depositReserved, and R6 lock', () => {
  it('determines available payment type from booking status, paymentStatus, and depositReserved', () => {
    assert.equal(
      getAvailablePaymentType({ status: 'Chờ cọc 30%', paymentStatus: 'Chờ cọc 30%' }),
      'deposit',
    );
    assert.equal(
      getAvailablePaymentType({
        status: 'Chờ cọc 30%',
        paymentStatus: 'Đã cọc 30%',
        depositReserved: true,
      }),
      null,
    );
    assert.equal(
      getAvailablePaymentType({
        status: 'Chờ cọc 30%',
        paymentStatus: 'Chờ cọc 30%',
        depositReserved: true,
      }),
      null,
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
    assert.equal(getAvailablePaymentType({ status: 'Đã hủy', paymentStatus: 'Chờ cọc 30%' }), null);
  });

  it('finds newest unexpired pending payment session for the same booking and installment', () => {
    const nowMs = Date.parse('2026-10-23T14:10:00+07:00');
    const payments = [
      {
        id: 'PAY-1024-DEP-OLD',
        bookingId: 'GS-1024',
        type: 'deposit',
        status: 'pending',
        expiresAt: '2026-10-23T14:05:00+07:00',
        checkoutUrl: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_TxnRef=OLD',
      },
      {
        id: 'PAY-1024-DEP-ACTIVE-1',
        bookingId: 'GS-1024',
        type: 'deposit',
        status: 'pending',
        expiresAt: '2026-10-23T14:20:00+07:00',
        checkoutUrl: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_TxnRef=ACTIVE-1',
      },
      {
        id: 'PAY-1024-DEP-ACTIVE-2',
        bookingId: 'GS-1024',
        type: 'deposit',
        status: 'pending',
        expiresAt: '2026-10-23T14:25:00+07:00',
        checkoutUrl: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_TxnRef=ACTIVE-2',
      },
      {
        id: 'PAY-1024-DEP-FAILED',
        bookingId: 'GS-1024',
        type: 'deposit',
        status: 'failed',
        expiresAt: '2026-10-23T14:30:00+07:00',
        checkoutUrl: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_TxnRef=FAILED',
      },
    ];

    assert.equal(isPendingPaymentUnexpired(payments[0], nowMs), false);
    assert.equal(isPendingPaymentUnexpired(payments[1], nowMs), true);
    assert.equal(
      findActivePendingPayment(payments, 'GS-1024', 'deposit', nowMs)?.id,
      'PAY-1024-DEP-ACTIVE-2',
    );
    assert.equal(findActivePendingPayment(payments, 'GS-1024', 'remaining', nowMs), null);
    assert.equal(
      findActivePendingPayment(
        payments,
        'GS-1024',
        'deposit',
        Date.parse('2026-10-23T14:26:00+07:00'),
      ),
      null,
    );
  });

  it('locks 70% remaining payment (R6) unless shoot completed and valid 1..limit selection saved', () => {
    const booking = {
      id: 'GS-1023',
      status: 'Đã đặt lịch',
      paymentStatus: 'Đã cọc 30%',
      editedPhotosLimit: 30,
    };

    // Loading state locks button
    assert.match(
      getRemainingPaymentBlockReason(booking, null, { galleryPhase: 'loading' }),
      /Đang kiểm tra/,
    );

    // Explicit shoot incomplete locks button
    assert.match(
      getRemainingPaymentBlockReason(
        booking,
        {
          shootStatus: 'Đang thực hiện',
          previews: [{ id: 'PREV-1' }],
          selectedPhotoIds: ['PREV-1'],
          editedPhotosLimit: 30,
        },
        { galleryPhase: 'ready' },
      ),
      /Buổi chụp ảnh chưa ở trạng thái Hoàn thành/,
    );

    // No previews (shoot not completed or previews not uploaded) locks button
    assert.match(
      getRemainingPaymentBlockReason(
        booking,
        { previews: [], selectedPhotoIds: [], editedPhotosLimit: 30 },
        { galleryPhase: 'ready' },
      ),
      /buổi chụp ảnh chưa hoàn thành/i,
    );

    // Previews exist but no saved photo selection locks button
    assert.match(
      getRemainingPaymentBlockReason(
        booking,
        { previews: [{ id: 'PREV-1' }], selectedPhotoIds: [], editedPhotosLimit: 30 },
        { galleryPhase: 'ready' },
      ),
      /chọn và lưu danh sách ảnh chỉnh sửa/,
    );

    // Unsaved local selection still locks button with reminder to save first
    assert.match(
      getRemainingPaymentBlockReason(
        booking,
        { previews: [{ id: 'PREV-1' }], selectedPhotoIds: [], editedPhotosLimit: 30 },
        { galleryPhase: 'ready', hasUnsavedSelection: true },
      ),
      /chưa lưu/,
    );

    // Over package limit locks button
    const overLimitIds = Array.from({ length: 31 }, (_, i) => `PREV-${i + 1}`);
    assert.match(
      getRemainingPaymentBlockReason(
        booking,
        {
          previews: overLimitIds.map((id) => ({ id })),
          selectedPhotoIds: overLimitIds,
          editedPhotosLimit: 30,
        },
        { galleryPhase: 'ready' },
      ),
      /vượt quá giới hạn tối đa 30 ảnh/,
    );

    // Valid saved selection unlocks 70% payment button
    assert.equal(
      getRemainingPaymentBlockReason(
        booking,
        {
          previews: [{ id: 'PREV-1' }, { id: 'PREV-2' }],
          selectedPhotoIds: ['PREV-1'],
          editedPhotosLimit: 30,
        },
        { galleryPhase: 'ready' },
      ),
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
    assert.equal(validatePhotoSelection(['PREV-OTHER-01'], previews, 30).valid, false);
  });

  it('allows receive only when booked, paid in full, and finalLink is present', () => {
    const validBooking = {
      status: 'Đã đặt lịch',
      paymentStatus: 'Đã thanh toán đủ',
      finalLink: 'https://drive.gradstudio.test/final/GS-1022',
    };
    assert.equal(
      canReceiveBookingGallery(validBooking, { ...validBooking, canReceive: true }),
      true,
    );
    assert.equal(
      canReceiveBookingGallery(validBooking, {
        ...validBooking,
        status: 'Hoàn thành',
        canReceive: false,
      }),
      false,
    );
    assert.equal(
      canReceiveBookingGallery(
        {
          status: 'Đã đặt lịch',
          paymentStatus: 'Đã cọc 30%',
          finalLink: 'https://drive.gradstudio.test/x',
        },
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
    assert.equal(
      getEmailStatusInfo({ emailStatus: 'pending', remindAt: '2026-10-23T13:00:00+07:00' }).label,
      'Email chưa gửi',
    );
    assert.equal(
      getEmailStatusInfo({ emailStatus: 'sent', emailSentAt: '2026-10-23T13:01:00+07:00' }).label,
      'Email đã gửi',
    );
    const failed = getEmailStatusInfo({
      emailStatus: 'failed',
      remindAt: '2026-10-23T13:00:00+07:00',
      emailError: 'Hộp thư từ chối',
    });
    assert.equal(failed.label, 'Gửi email thất bại');
    assert.equal(failed.errorText, 'Hộp thư từ chối');
  });

  it('formats ISO timestamps and HH:mm in Asia/Ho_Chi_Minh timezone', () => {
    const formatted = formatDateTimeVi('2026-10-24T06:00:00Z');
    assert.match(formatted, /13:00/);
    assert.match(formatted, /24\/10\/2026/);
    assert.equal(formatTimeVi('2026-10-23T07:20:00Z'), '14:20');
  });
});
