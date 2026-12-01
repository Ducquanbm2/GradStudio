import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateAdminEmail,
  validateAdminName,
  validateAdminPassword,
  validateCancelReason,
  validateFinalLinkUrl,
  validateOpeningHoursPair,
  validateReminderHours,
} from '../src/utils/adminValidation.js';

test('validateCancelReason enforces 5-300 trimmed chars', () => {
  assert.notEqual(validateCancelReason('  Hủy '), true);
  assert.equal(validateCancelReason('Khách yêu cầu hủy buổi chụp dự phòng.'), true);
  assert.notEqual(validateCancelReason('x'.repeat(301)), true);
});

test('validateFinalLinkUrl enforces http/https URL of 10-500 chars', () => {
  assert.notEqual(validateFinalLinkUrl('khong-phai-url'), true);
  assert.notEqual(validateFinalLinkUrl('ftp://drive.gradstudio.test/a'), true);
  assert.equal(validateFinalLinkUrl('https://drive.gradstudio.test/final/GS-1022'), true);
});

test('admin account validators enforce name, email, and untrimmed password limits', () => {
  assert.notEqual(validateAdminName('A'), true);
  assert.equal(validateAdminName('Minh'), true);
  assert.notEqual(validateAdminEmail('bad-email'), true);
  assert.equal(validateAdminEmail('minh@gradstudio.test'), true);
  assert.notEqual(validateAdminPassword('12345'), true);
  assert.equal(validateAdminPassword('minh-admin-demo'), true);
});

test('system settings validators enforce openingStart < openingEnd and integer reminderHoursBefore 1..168', () => {
  assert.deepEqual(validateOpeningHoursPair('08:00', '21:00'), {});
  assert.ok(validateOpeningHoursPair('20:00', '08:00').openingEnd);
  assert.equal(validateReminderHours('12'), true);
  assert.notEqual(validateReminderHours('0'), true);
  assert.notEqual(validateReminderHours('169'), true);
  assert.notEqual(validateReminderHours('12.5'), true);
});
