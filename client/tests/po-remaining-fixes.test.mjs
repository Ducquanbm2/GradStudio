import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createBookingApi } from '../src/api/bookings.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLIENT_ROOT = path.resolve(__dirname, '..');

function readClientFile(relPath) {
  return fs.readFileSync(path.join(CLIENT_ROOT, relPath), 'utf8');
}

test('F1: CustomerChat passes bookingStatus to ChatThread', () => {
  const customerChat = readClientFile('src/screens/CustomerChat.jsx');
  assert.match(
    customerChat,
    /<ChatThread[\s\S]*?bookingStatus=\{activeConversation\?\.bookingStatus\}/,
  );
});

test('F1: ChatThread passes hideDepositPolicy to ProposalCard and hides Chính sách giữ lịch when true', () => {
  const chatThread = readClientFile('src/components/ChatThread.jsx');
  assert.match(
    chatThread,
    /function ProposalCard\(\{[\s\S]*?hideDepositPolicy\s*=\s*false[\s\S]*?\}\)/,
  );
  assert.match(chatThread, /<ProposalCard[\s\S]*?hideDepositPolicy=\{hideDepositPolicy\}/);
  assert.match(
    chatThread,
    /\{!hideDepositPolicy && \(\s*<div className="fact">\s*<dt>Chính sách giữ lịch<\/dt>/,
  );
});

test('F2: CustomerChat and Home display accurate 0đ extra-fee wording', () => {
  const customerChat = readClientFile('src/screens/CustomerChat.jsx');
  assert.match(customerChat, /\(không cộng thêm vào giá gói\)/);
  assert.doesNotMatch(customerChat, /\(\+\{formatCurrencyVnd\(extra\.price\)/);

  const home = readClientFile('src/screens/Home.jsx');
  assert.match(
    home,
    /Ghi nhận theo nhu cầu buổi chụp — giá booking luôn tính theo gói \(không cộng thêm\s+phí extras\)\./,
  );
  assert.doesNotMatch(home, /Tính riêng theo nhu cầu thực tế/);
  assert.match(home, /<strong>Không tính thêm phí<\/strong>/);
  assert.doesNotMatch(home, /formatCurrencyVnd\(price\)\}\{unit \|\| ''\}/);
});

test('F3: AdminInbox renders optional editStaffId selector and forwards editStaffId to createBookingApi', () => {
  const adminInbox = readClientFile('src/screens/AdminInbox.jsx');
  assert.match(adminInbox, /import \{ getScheduleResourcesApi \} from '\.\.\/api\/schedule\.js';/);
  assert.match(adminInbox, /id="create-booking-edit-staff"/);
  assert.match(adminInbox, /Nhân sự chỉnh ảnh \(tùy chọn\)/);
  assert.match(
    adminInbox,
    /Mặc định theo thợ chụp \(\$\{conversation\.proposal\.photographerName \|\| 'đã phân công'\}\)/,
  );
  assert.match(
    adminInbox,
    /createBookingApi\(\{\s*conversationId:\s*activeConversation\.id,\s*editStaffId:\s*selectedEditStaffId \|\| undefined,\s*\}\)/,
  );
});

test('F3: AdminBookings displays editStaffId and extraIds safely', () => {
  const adminBookings = readClientFile('src/screens/AdminBookings.jsx');
  assert.match(adminBookings, /Object\.prototype\.hasOwnProperty\.call\(EXTRA_LABELS,\s*extraId\)/);
  assert.match(adminBookings, /'ext-makeup':\s*'Make-up chuyên nghiệp'/);
  assert.match(adminBookings, /'ext-outfit':\s*'Thuê trang phục'/);
  assert.match(adminBookings, /activeBooking\.editStaffId/);
  assert.match(adminBookings, /<dt>Nhân sự chỉnh ảnh<\/dt>/);
  assert.match(
    adminBookings,
    /Array\.isArray\(activeBooking\.extraIds\) && activeBooking\.extraIds\.length > 0/,
  );
  assert.match(adminBookings, /<dt>Dịch vụ bổ sung<\/dt>/);
});

test('F3: createBookingApi includes editStaffId only when provided', async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    return new Response(JSON.stringify({ booking: { id: 'BK-TEST' } }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    await createBookingApi({ conversationId: 'CONV-1' });
    await createBookingApi({ conversationId: 'CONV-2', editStaffId: '' });
    await createBookingApi({ conversationId: 'CONV-3', editStaffId: 'staff-edit-1' });
  } finally {
    globalThis.fetch = originalFetch;
  }

  assert.equal(requests.length, 3);
  assert.deepEqual(JSON.parse(requests[0].options.body), { conversationId: 'CONV-1' });
  assert.deepEqual(JSON.parse(requests[1].options.body), { conversationId: 'CONV-2' });
  assert.deepEqual(JSON.parse(requests[2].options.body), {
    conversationId: 'CONV-3',
    editStaffId: 'staff-edit-1',
  });
});
