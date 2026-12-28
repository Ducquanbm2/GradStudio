import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidCalendarDate,
  isValidTime24h,
  validateBookingMessage,
  validateChatMessageContent,
  validateOptionalNote500,
  validatePreferredDate,
  validatePreferredTime,
  validateProposalDecision,
} from '../src/utils/chatValidation.js';

test('preferredDate accepts real YYYY-MM-DD dates and rejects blank, badInput, or impossible dates', () => {
  assert.equal(isValidCalendarDate('2026-10-25'), true);
  assert.equal(isValidCalendarDate('2026-02-30'), false);
  assert.equal(validatePreferredDate('2026-10-25', false), true);
  assert.equal(validatePreferredDate('', false), 'Vui lòng chọn ngày chụp mong muốn.');
  assert.equal(validatePreferredDate('', true), 'Ngày mong muốn không hợp lệ (YYYY-MM-DD).');
  assert.equal(
    validatePreferredDate('2026-02-30', false),
    'Ngày mong muốn không hợp lệ (YYYY-MM-DD).',
  );
});

test('preferredTime accepts 24h HH:mm and rejects blank, badInput, or out-of-range times', () => {
  assert.equal(isValidTime24h('09:00'), true);
  assert.equal(isValidTime24h('23:59'), true);
  assert.equal(isValidTime24h('25:99'), false);
  assert.equal(validatePreferredTime('14:00', false), true);
  assert.equal(validatePreferredTime('', false), 'Vui lòng chọn giờ chụp mong muốn.');
  assert.equal(validatePreferredTime('', true), 'Giờ mong muốn không hợp lệ (HH:mm).');
});

test('booking message and chat message enforce trimmed character limits from 03-chat.md', () => {
  assert.equal(validateBookingMessage('   Hi  '), 'Tin nhắn cần có ít nhất 5 ký tự.');
  assert.equal(validateBookingMessage('Xin chào Studio'), true);
  assert.equal(validateBookingMessage('a'.repeat(1001)), 'Tin nhắn tối đa 1000 ký tự.');

  assert.equal(
    validateChatMessageContent('   '),
    'Vui lòng nhập nội dung tin nhắn (1–1000 ký tự).',
  );
  assert.equal(validateChatMessageContent('Chào Studio'), true);
  assert.equal(
    validateChatMessageContent('x'.repeat(1001)),
    'Vui lòng nhập nội dung tin nhắn (1–1000 ký tự).',
  );
});

test('proposal decision and optional note enforce contract rules', () => {
  assert.equal(validateProposalDecision('accepted'), true);
  assert.equal(validateProposalDecision('rejected'), true);
  assert.notEqual(validateProposalDecision('maybe'), true);

  assert.equal(validateOptionalNote500(''), true);
  assert.equal(validateOptionalNote500('Đồng ý khung giờ chiều.'), true);
  assert.equal(validateOptionalNote500('n'.repeat(501)), 'Ghi chú tối đa 500 ký tự.');
});
