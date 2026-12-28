import { isValidCalendarDate, isValidTime24h } from './chatValidation.js';

export function addHoursToTime(timeString, hoursToAdd) {
  if (!isValidTime24h(timeString)) return '';
  const [h, m] = timeString.split(':').map(Number);
  const totalMinutes = h * 60 + m + Math.round(hoursToAdd * 60);
  if (totalMinutes < 0 || totalMinutes > 23 * 60 + 59) return '';
  const outH = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const outM = String(totalMinutes % 60).padStart(2, '0');
  return `${outH}:${outM}`;
}

export function validateScheduleDate(value, badInput = false) {
  if (badInput) return 'Vui lòng nhập ngày hợp lệ theo định dạng YYYY-MM-DD.';
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed || !isValidCalendarDate(trimmed)) {
    return 'Vui lòng nhập ngày hợp lệ theo định dạng YYYY-MM-DD.';
  }
  return true;
}

export function validateSchedulePayload(values, openingHours = null) {
  const errors = {};
  const openStart = openingHours?.start || null;
  const openEnd = openingHours?.end || null;

  const dateCheck = validateScheduleDate(values.date, Boolean(values.dateBadInput));
  if (dateCheck !== true) {
    errors.date = dateCheck;
  }

  if (!values.photographerId) {
    errors.photographerId = 'Vui lòng chọn thợ chụp.';
  }

  if (!values.roomId) {
    errors.roomId = 'Vui lòng chọn phòng studio.';
  }

  if (values.shootStartBadInput || !isValidTime24h(values.shootStart)) {
    errors.shootStart = 'Giờ không hợp lệ (HH:mm).';
  } else if (
    openStart &&
    openEnd &&
    (values.shootStart < openStart || values.shootStart > openEnd)
  ) {
    errors.shootStart = `Khung giờ phải nằm trong giờ mở cửa studio (${openStart}–${openEnd}).`;
  }

  if (values.shootEndBadInput || !isValidTime24h(values.shootEnd)) {
    errors.shootEnd = 'Giờ không hợp lệ (HH:mm).';
  } else if (openStart && openEnd && (values.shootEnd < openStart || values.shootEnd > openEnd)) {
    errors.shootEnd = `Khung giờ phải nằm trong giờ mở cửa studio (${openStart}–${openEnd}).`;
  } else if (!errors.shootStart && values.shootStart >= values.shootEnd) {
    errors.shootEnd = 'Giờ kết thúc chụp phải sau giờ bắt đầu.';
  }

  if (values.includeMakeup) {
    if (!values.makeupStaffId) {
      errors.makeupStaffId = 'Vui lòng chọn nhân sự make-up.';
    }

    if (values.makeupStartBadInput || !isValidTime24h(values.makeupStart)) {
      errors.makeupStart = 'Vui lòng nhập giờ make-up hợp lệ (HH:mm).';
    } else if (
      openStart &&
      openEnd &&
      (values.makeupStart < openStart || values.makeupStart > openEnd)
    ) {
      errors.makeupStart = `Khung giờ phải nằm trong giờ mở cửa studio (${openStart}–${openEnd}).`;
    }

    if (values.makeupEndBadInput || !isValidTime24h(values.makeupEnd)) {
      errors.makeupEnd = 'Vui lòng nhập giờ make-up hợp lệ (HH:mm).';
    } else if (
      openStart &&
      openEnd &&
      (values.makeupEnd < openStart || values.makeupEnd > openEnd)
    ) {
      errors.makeupEnd = `Khung giờ phải nằm trong giờ mở cửa studio (${openStart}–${openEnd}).`;
    } else if (!errors.makeupStart && values.makeupStart >= values.makeupEnd) {
      errors.makeupEnd = 'Giờ kết thúc make-up phải sau giờ bắt đầu.';
    } else if (!errors.shootStart && values.makeupEnd > values.shootStart) {
      errors.makeupEnd = 'Make-up phải kết thúc trước giờ chụp.';
    }
  }

  if (values.note !== undefined && values.note !== null) {
    const trimmedNote = typeof values.note === 'string' ? values.note.trim() : '';
    if (trimmedNote.length > 500) {
      errors.note = 'Ghi chú tối đa 500 ký tự.';
    }
  }

  return errors;
}

export function buildSchedulePayload(
  values,
  { excludeBookingId = null, includeNote = false } = {},
) {
  const includeMakeup = Boolean(values.includeMakeup);
  const payload = {
    date: values.date.trim(),
    makeupStart: includeMakeup ? values.makeupStart.trim() : null,
    makeupEnd: includeMakeup ? values.makeupEnd.trim() : null,
    makeupStaffId: includeMakeup ? values.makeupStaffId : null,
    shootStart: values.shootStart.trim(),
    shootEnd: values.shootEnd.trim(),
    photographerId: values.photographerId,
    roomId: values.roomId,
  };

  if (excludeBookingId) {
    payload.excludeBookingId = excludeBookingId;
  }

  if (includeNote) {
    const trimmedNote = typeof values.note === 'string' ? values.note.trim() : '';
    if (trimmedNote) {
      payload.note = trimmedNote;
    }
  }

  return payload;
}
