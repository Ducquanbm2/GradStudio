import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addHoursToTime,
  buildSchedulePayload,
  validateScheduleDate,
  validateSchedulePayload,
} from '../src/utils/scheduleValidation.js';

test('addHoursToTime computes valid 24h times and rejects out-of-day shifts', () => {
  assert.equal(addHoursToTime('09:00', -1), '08:00');
  assert.equal(addHoursToTime('14:00', 2), '16:00');
  assert.equal(addHoursToTime('23:00', 2), '');
});

test('validateSchedulePayload enforces opening hours, start < end, and makeupEnd <= shootStart', () => {
  const opening = { start: '08:00', end: '20:00' };

  const ok = validateSchedulePayload(
    {
      date: '2026-10-24',
      includeMakeup: true,
      makeupStaffId: 'u-mai',
      makeupStart: '13:00',
      makeupEnd: '14:00',
      photographerId: 'u-tuan',
      roomId: 'room-b',
      shootStart: '14:00',
      shootEnd: '16:00',
      note: 'Khung giờ chiều.',
    },
    opening,
  );
  assert.deepEqual(ok, {});

  const invalid = validateSchedulePayload(
    {
      date: '2026-02-30',
      includeMakeup: true,
      makeupStaffId: 'u-mai',
      makeupStart: '15:00',
      makeupEnd: '14:30',
      photographerId: '',
      roomId: '',
      shootStart: '16:00',
      shootEnd: '15:00',
      note: 'x'.repeat(501),
    },
    opening,
  );
  assert.ok(invalid.date);
  assert.ok(invalid.makeupEnd);
  assert.ok(invalid.shootEnd);
  assert.ok(invalid.photographerId);
  assert.ok(invalid.roomId);
  assert.ok(invalid.note);
});

test('buildSchedulePayload omits makeup fields as null when includeMakeup is false', () => {
  assert.equal(
    validateScheduleDate('', true),
    'Vui lòng nhập ngày hợp lệ theo định dạng YYYY-MM-DD.',
  );
  const payload = buildSchedulePayload(
    {
      date: '2026-10-29',
      includeMakeup: false,
      makeupStaffId: 'u-mai',
      makeupStart: '08:00',
      makeupEnd: '09:00',
      photographerId: 'u-tuan',
      roomId: 'room-b',
      shootStart: '10:00',
      shootEnd: '12:00',
      note: '  Ghi chú  ',
    },
    { excludeBookingId: 'GS-1021', includeNote: true },
  );
  assert.deepEqual(payload, {
    date: '2026-10-29',
    makeupStart: null,
    makeupEnd: null,
    makeupStaffId: null,
    shootStart: '10:00',
    shootEnd: '12:00',
    photographerId: 'u-tuan',
    roomId: 'room-b',
    excludeBookingId: 'GS-1021',
    note: 'Ghi chú',
  });
});
