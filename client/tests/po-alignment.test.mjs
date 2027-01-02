import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLIENT_ROOT = path.resolve(__dirname, '..');

function readClientFile(relPath) {
  return fs.readFileSync(path.join(CLIENT_ROOT, relPath), 'utf8');
}

test('Fix #2: StaffJobCard marks cancelled bookings and disables JobStatusForm & PreviewUploadForm', () => {
  const staffJobCard = readClientFile('src/staff/StaffJobCard.jsx');
  assert.match(staffJobCard, /const isCancelledBooking = job\.bookingStatus === 'Đã hủy';/);
  assert.match(staffJobCard, /Booking đã hủy/);
  assert.match(
    staffJobCard,
    /Công việc chỉ để theo dõi, không thể cập nhật và không tính vào lịch bận\./,
  );
  assert.match(staffJobCard, /<JobStatusForm[^>]*disabled=\{isCancelledBooking\}/);
  assert.match(staffJobCard, /<PreviewUploadForm[^>]*disabled=\{isCancelledBooking\}/);

  const jobStatusForm = readClientFile('src/staff/JobStatusForm.jsx');
  assert.match(jobStatusForm, /disabled = false/);
  assert.match(jobStatusForm, /<fieldset disabled=\{disabled \|\| isSubmitting\}/);
  assert.match(jobStatusForm, /Booking gốc đã hủy/);

  const previewUploadForm = readClientFile('src/staff/PreviewUploadForm.jsx');
  assert.match(previewUploadForm, /disabled = false/);
  assert.match(previewUploadForm, /<fieldset disabled=\{disabled \|\| isSubmitting\}/);
  assert.match(previewUploadForm, /Booking gốc đã hủy/);
});

test('Fix #4 & #6: ChatThread handles proposal invalidationReason, completed composer lock, closed deposit policy, and /my-bookings link', () => {
  const chatThread = readClientFile('src/components/ChatThread.jsx');

  // Fix #6: invalidationReason labels
  assert.match(
    chatThread,
    /customer_changed_schedule:\s*'Khách đã gửi yêu cầu đổi giờ — đề xuất cũ hết hiệu lực'/,
  );
  assert.match(
    chatThread,
    /admin_replaced_proposal:\s*'Đề xuất này đã được thay bằng đề xuất mới'/,
  );
  assert.match(chatThread, /getProposalStatusLabel\(proposal, viewerRole\)/);

  // Fix #4: completed conversation blocks composer & links /chat for customer
  assert.match(
    chatThread,
    /const isCompletedConversation = conversation\.status === 'Hoàn thành';/,
  );
  assert.match(
    chatThread,
    /Hội thoại này đã hoàn thành\. Vui lòng gửi yêu cầu đặt lịch mới để mở hội thoại mới\./,
  );
  assert.match(chatThread, /to="\/chat"/);
  assert.match(chatThread, /\{isCompletedConversation \? \(/);

  // Fix #4: suppress static deposit policy box on completed/cancelled bookings
  assert.match(chatThread, /hideDepositPolicy/);
  assert.match(chatThread, /effectiveBookingStatus === 'Đã hủy'/);
  assert.match(chatThread, /effectiveBookingStatus === 'Hoàn thành'/);
  assert.match(chatThread, /\{!hideDepositPolicy && \(/);

  // Fix #4: legacy /review link replaced with /my-bookings
  assert.match(chatThread, /to="\/my-bookings"/);
  assert.doesNotMatch(chatThread, /to="\/review"/);
});

test('Fix #6: AdminInbox displays customer_changed_schedule lock reason and deep-links to /admin/:bookingId', () => {
  const adminInbox = readClientFile('src/screens/AdminInbox.jsx');

  assert.match(
    adminInbox,
    /conversation\.proposal\.invalidationReason === 'customer_changed_schedule'/,
  );
  assert.match(
    adminInbox,
    /Khách đã gửi yêu cầu đổi giờ — nút Tạo booking tạm khóa cho đến khi khách đồng ý giờ mới\./,
  );
  assert.match(adminInbox, /to=\{`\/admin\/\$\{encodeURIComponent\(conversation\.bookingId\)\}`\}/);
  assert.doesNotMatch(adminInbox, /<Link className="button button-secondary" to="\/admin">/);
  assert.match(adminInbox, /bookingStatus=\{linkedBooking\?\.status\}/);
});

test('Fix #8: PaymentAction, BookingGallery, MyBookings, and AdminBookings prefer persisted depositClashReason', () => {
  const paymentAction = readClientFile('src/components/PaymentAction.jsx');
  assert.match(
    paymentAction,
    /booking\?\.depositClashReason\s*\|\|\s*depositClashReason\s*\|\|\s*readDepositClashReason\(booking\?\.id\)\s*\|\|\s*fallbackClashReason/,
  );

  const bookingGallery = readClientFile('src/screens/BookingGallery.jsx');
  assert.match(bookingGallery, /depositClashReason=\{effectiveBooking\?\.depositClashReason\}/);

  const myBookings = readClientFile('src/screens/MyBookings.jsx');
  assert.match(myBookings, /booking\?\.depositClashReason/);

  const adminBookings = readClientFile('src/screens/AdminBookings.jsx');
  assert.match(adminBookings, /\{activeBooking\.depositClashReason && \(/);
  assert.match(
    adminBookings,
    /<strong>Lý do trùng lịch:<\/strong>\s*\{activeBooking\.depositClashReason\}/,
  );
});

test('Fix #9: PaymentAction warns about unsaved photo edits locking the last saved selection on 70% payment', () => {
  const paymentAction = readClientFile('src/components/PaymentAction.jsx');

  assert.match(
    paymentAction,
    /const savedPhotoCount = gallery\?\.selectedPhotoIds\?\.length \?\? 0;/,
  );
  assert.match(paymentAction, /paymentType === 'remaining'/);
  assert.match(paymentAction, /booking\.paymentStatus !== 'Đã thanh toán đủ'/);
  assert.match(paymentAction, /hasUnsavedSelection === true/);
  assert.match(paymentAction, /savedPhotoCount > 0/);
  assert.match(
    paymentAction,
    /Bạn có thay đổi chọn ảnh chưa lưu\. Nếu thanh toán 70% ngay bây giờ, hệ thống sẽ khóa danh\s+sách ảnh đã lưu gần nhất \(\{savedPhotoCount\} ảnh\)\./,
  );
});

test('Fix #10: ClashChecker defers opening-hours rejection to server verbatim', () => {
  const clashChecker = readClientFile('src/components/ClashChecker.jsx');
  assert.match(clashChecker, /validateSchedulePayload\(\s*\{[\s\S]*?\},\s*null,\s*\)/);
});

test('Bonus Nit: PaymentResult clarifies paymentStatus transition on remaining 70% payment', () => {
  const paymentResult = readClientFile('src/screens/PaymentResult.jsx');
  assert.match(
    paymentResult,
    /Thanh toán 70% hoàn tất — trạng thái thanh toán của booking đã chuyển sang Đã thanh toán đủ\./,
  );
  assert.doesNotMatch(paymentResult, /Booking đã chuyển sang trạng thái Đã thanh toán đủ\./);
});
