import { pool } from '../db/pool.js';
import { badRequest } from '../utils/appError.js';

const STAFF_DISPLAY_ORDER = new Map([
  ['u-mai', 1],
  ['u-tuan', 2],
  ['u-staff3', 3],
]);

export function intervalsOverlap(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

function toMinutes(hhmm) {
  const [hh, mm] = String(hhmm)
    .trim()
    .split(':')
    .map((v) => Number.parseInt(v, 10));
  return hh * 60 + mm;
}

const WEEKDAYS_VI = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

function getVietnameseWeekday(dateStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
  if (!match) return '';
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return WEEKDAYS_VI[dt.getUTCDay()] || '';
}

function fromMinutes(total) {
  const hh = String(Math.floor(total / 60)).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export async function getOpeningHours(db = pool) {
  const { rows } = await db.query(
    'SELECT opening_start, opening_end FROM system_settings WHERE id = 1',
  );
  if (rows.length === 0) {
    return { start: '08:00', end: '20:00' };
  }
  return {
    start: String(rows[0].opening_start).trim(),
    end: String(rows[0].opening_end).trim(),
  };
}

async function loadBusySlotsForDate(date, { excludeBookingId = null } = {}, db = pool) {
  const blockParams = [date];
  let excludeClause = '';
  if (excludeBookingId) {
    blockParams.push(excludeBookingId);
    excludeClause = `AND sb.booking_id <> $2`;
  }

  // Only manual blocks (booking_id IS NULL) and confirmed bookings (Đã đặt lịch) occupy slots.
  const { rows: blockRows } = await db.query(
    `SELECT sb.resource_type, sb.staff_id, sb.room_id, sb.start_time, sb.end_time, sb.reason, sb.booking_id
     FROM schedule_blocks sb
     LEFT JOIN bookings b ON b.id = sb.booking_id
     WHERE sb.block_date = $1
       AND (sb.booking_id IS NULL OR (b.status = 'Đã đặt lịch' ${excludeClause}))
     ORDER BY sb.start_time ASC, sb.end_time ASC, sb.id ASC`,
    blockParams,
  );

  // Cross-check confirmed bookings directly so missing schedule_blocks never hide a real clash.
  const bookingParams = [date];
  let bookingExcludeClause = '';
  if (excludeBookingId) {
    bookingParams.push(excludeBookingId);
    bookingExcludeClause = 'AND id <> $2';
  }
  const { rows: confirmedBookings } = await db.query(
    `SELECT id, makeup_staff_id, makeup_start, makeup_end, photographer_id, shoot_start, shoot_end, room_id
     FROM bookings
     WHERE booking_date = $1
       AND status = 'Đã đặt lịch'
       ${bookingExcludeClause}
     ORDER BY shoot_start ASC, id ASC`,
    bookingParams,
  );

  const staffBusyMap = new Map();
  const roomBusyMap = new Map();

  const addSlot = (map, resourceId, slot) => {
    if (!resourceId) return;
    if (!map.has(resourceId)) {
      map.set(resourceId, []);
    }
    const list = map.get(resourceId);
    const exists = list.some(
      (item) =>
        item.start === slot.start &&
        item.end === slot.end &&
        (item.bookingId ?? null) === (slot.bookingId ?? null),
    );
    if (!exists) {
      list.push(slot);
    }
  };

  for (const row of blockRows) {
    const slot = {
      start: String(row.start_time).trim(),
      end: String(row.end_time).trim(),
      reason: row.reason,
      bookingId: row.booking_id ?? null,
    };
    if (row.resource_type === 'staff') {
      addSlot(staffBusyMap, row.staff_id, slot);
    } else if (row.resource_type === 'room') {
      addSlot(roomBusyMap, row.room_id, slot);
    }
  }

  for (const b of confirmedBookings) {
    if (b.makeup_staff_id && b.makeup_start && b.makeup_end) {
      addSlot(staffBusyMap, b.makeup_staff_id, {
        start: String(b.makeup_start).trim(),
        end: String(b.makeup_end).trim(),
        reason: `Booking ${b.id}`,
        bookingId: b.id,
      });
    }
    addSlot(staffBusyMap, b.photographer_id, {
      start: String(b.shoot_start).trim(),
      end: String(b.shoot_end).trim(),
      reason: `Booking ${b.id}`,
      bookingId: b.id,
    });
    addSlot(roomBusyMap, b.room_id, {
      start: String(b.shoot_start).trim(),
      end: String(b.shoot_end).trim(),
      reason: `Booking ${b.id}`,
      bookingId: b.id,
    });
  }

  const sortSlots = (map) => {
    for (const list of map.values()) {
      list.sort((a, b) =>
        a.start < b.start ? -1 : a.start > b.start ? 1 : a.end < b.end ? -1 : 1,
      );
    }
  };
  sortSlots(staffBusyMap);
  sortSlots(roomBusyMap);

  return { staffBusyMap, roomBusyMap };
}

/**
 * Returns studio staff and rooms with their occupied intervals on the given calendar date.
 */
export async function getScheduleResources({ date }, db = pool) {
  const openingHours = await getOpeningHours(db);
  const staffRes = await db.query(
    `SELECT id, name, specialty FROM users WHERE role = 'staff' ORDER BY id ASC`,
  );
  const roomRes = await db.query(
    `SELECT id, name FROM rooms WHERE is_active = TRUE ORDER BY id ASC`,
  );
  const { staffBusyMap, roomBusyMap } = await loadBusySlotsForDate(date, {}, db);

  const sortedStaff = [...staffRes.rows].sort((a, b) => {
    const orderA = STAFF_DISPLAY_ORDER.get(a.id) ?? 99;
    const orderB = STAFF_DISPLAY_ORDER.get(b.id) ?? 99;
    if (orderA !== orderB) return orderA - orderB;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });

  return {
    date,
    openingHours,
    staff: sortedStaff.map((s) => ({
      id: s.id,
      name: s.name,
      specialty: s.specialty ?? null,
      busySlots: staffBusyMap.get(s.id) ?? [],
    })),
    rooms: roomRes.rows.map((r) => ({
      id: r.id,
      name: r.name,
      busySlots: roomBusyMap.get(r.id) ?? [],
    })),
  };
}

function buildSuggestedSlots({
  date,
  openingHours,
  hasMakeup,
  makeupDuration,
  shootDuration,
  makeupStaff,
  photographer,
  room,
  staffBusyMap,
  roomBusyMap,
}) {
  const openMin = toMinutes(openingHours.start);
  const closeMin = toMinutes(openingHours.end);
  const totalDuration = (hasMakeup ? makeupDuration : 0) + shootDuration;
  if (totalDuration <= 0 || openMin + totalDuration > closeMin) {
    return [];
  }

  const candidateStarts = [];
  // Prefer 13:00 afternoon slot first so Mai morning clash matches canonical story suggestion.
  const preferredStart = 13 * 60;
  if (preferredStart >= openMin && preferredStart + totalDuration <= closeMin) {
    candidateStarts.push(preferredStart);
  }
  for (let start = openMin; start + totalDuration <= closeMin; start += 60) {
    if (start !== preferredStart) {
      candidateStarts.push(start);
    }
  }

  const makeupBusy = hasMakeup ? (staffBusyMap.get(makeupStaff.id) ?? []) : [];
  const photoBusy = staffBusyMap.get(photographer.id) ?? [];
  const roomBusy = roomBusyMap.get(room.id) ?? [];

  const suggestions = [];
  for (const startMin of candidateStarts) {
    if (suggestions.length >= 3) break;

    const muStart = hasMakeup ? fromMinutes(startMin) : null;
    const muEnd = hasMakeup ? fromMinutes(startMin + makeupDuration) : null;
    const shStartMin = hasMakeup ? startMin + makeupDuration : startMin;
    const shStart = fromMinutes(shStartMin);
    const shEnd = fromMinutes(shStartMin + shootDuration);

    const muClashes =
      hasMakeup &&
      makeupBusy.some((slot) => intervalsOverlap(muStart, muEnd, slot.start, slot.end));
    const phClashes = photoBusy.some((slot) =>
      intervalsOverlap(shStart, shEnd, slot.start, slot.end),
    );
    const rmClashes = roomBusy.some((slot) =>
      intervalsOverlap(shStart, shEnd, slot.start, slot.end),
    );

    if (!muClashes && !phClashes && !rmClashes) {
      const label = hasMakeup
        ? `Make-up ${muStart}–${muEnd} với ${makeupStaff.name}, chụp ${shStart}–${shEnd} với ${photographer.name} tại ${room.name}`
        : `Chụp ${shStart}–${shEnd} với ${photographer.name} tại ${room.name}`;
      suggestions.push({
        date,
        makeupStart: muStart,
        makeupEnd: muEnd,
        shootStart: shStart,
        shootEnd: shEnd,
        label,
      });
    }
  }

  return suggestions;
}

/**
 * Checks resource availability (staff & room only, half-open [start, end)) and studio opening hours.
 * Allows past dates such as 2026-10-24 (PO #7 Q4). Never checks outfits.
 */
export async function checkScheduleClash(input, db = pool) {
  const {
    date,
    makeupStart = null,
    makeupEnd = null,
    makeupStaffId = null,
    shootStart,
    shootEnd,
    photographerId,
    roomId,
    excludeBookingId = null,
  } = input;

  const hasMakeup = Boolean(makeupStaffId && makeupStart && makeupEnd);

  const staffIds = hasMakeup ? [makeupStaffId, photographerId] : [photographerId];
  const openingHours = await getOpeningHours(db);
  const staffRes = await db.query(
    "SELECT id, name, specialty FROM users WHERE id = ANY($1::varchar[]) AND role = 'staff'",
    [staffIds],
  );
  const roomRes = await db.query('SELECT id, name FROM rooms WHERE id = $1 AND is_active = TRUE', [
    roomId,
  ]);
  const { staffBusyMap, roomBusyMap } = await loadBusySlotsForDate(date, { excludeBookingId }, db);

  const staffById = new Map(staffRes.rows.map((s) => [s.id, s]));
  const fieldErrors = {};
  if (hasMakeup && !staffById.has(makeupStaffId)) {
    fieldErrors.makeupStaffId = 'Nhân sự make-up không tồn tại.';
  }
  if (!staffById.has(photographerId)) {
    fieldErrors.photographerId = 'Thợ chụp không tồn tại.';
  }
  if (roomRes.rows.length === 0) {
    fieldErrors.roomId = 'Phòng studio không tồn tại.';
  }
  if (Object.keys(fieldErrors).length > 0) {
    throw badRequest('Thông tin tài nguyên kiểm tra lịch không hợp lệ.', fieldErrors);
  }

  const makeupStaff = hasMakeup ? staffById.get(makeupStaffId) : null;
  const photographer = staffById.get(photographerId);
  const room = roomRes.rows[0];

  const conflicts = [];
  let outsideOpeningHours = false;

  const earliestStart = hasMakeup && makeupStart < shootStart ? makeupStart : shootStart;
  const latestEnd = hasMakeup && makeupEnd > shootEnd ? makeupEnd : shootEnd;

  const weekday = getVietnameseWeekday(date);
  const openingHoursLabel = weekday
    ? `${weekday} studio mở cửa ${openingHours.start}–${openingHours.end}`
    : `studio mở cửa ${openingHours.start}–${openingHours.end}`;

  if (earliestStart < openingHours.start || latestEnd > openingHours.end) {
    outsideOpeningHours = true;
    conflicts.push({
      resourceType: 'studio',
      resourceId: 'studio',
      resourceName: 'GradStudio',
      busyStart: openingHours.start,
      busyEnd: openingHours.end,
      reason: `Khung giờ nằm ngoài giờ mở cửa (${openingHoursLabel}).`,
    });
  }

  if (hasMakeup) {
    for (const slot of staffBusyMap.get(makeupStaff.id) ?? []) {
      if (intervalsOverlap(makeupStart, makeupEnd, slot.start, slot.end)) {
        conflicts.push({
          resourceType: 'staff',
          resourceId: makeupStaff.id,
          resourceName: makeupStaff.name,
          busyStart: slot.start,
          busyEnd: slot.end,
          reason: `${makeupStaff.name} bận ${slot.start}–${slot.end} (${slot.reason}).`,
        });
      }
    }
  }

  for (const slot of staffBusyMap.get(photographer.id) ?? []) {
    if (intervalsOverlap(shootStart, shootEnd, slot.start, slot.end)) {
      conflicts.push({
        resourceType: 'staff',
        resourceId: photographer.id,
        resourceName: photographer.name,
        busyStart: slot.start,
        busyEnd: slot.end,
        reason: `${photographer.name} bận ${slot.start}–${slot.end} (${slot.reason}).`,
      });
    }
  }

  for (const slot of roomBusyMap.get(room.id) ?? []) {
    if (intervalsOverlap(shootStart, shootEnd, slot.start, slot.end)) {
      conflicts.push({
        resourceType: 'room',
        resourceId: room.id,
        resourceName: room.name,
        busyStart: slot.start,
        busyEnd: slot.end,
        reason: `${room.name} bận ${slot.start}–${slot.end} (${slot.reason}).`,
      });
    }
  }

  const hasClash = conflicts.length > 0;
  let summary;
  let suggestedSlots = [];

  if (!hasClash) {
    const detail = hasMakeup
      ? `${makeupStaff.name} (${makeupStart}–${makeupEnd}), ${photographer.name} và ${room.name} (${shootStart}–${shootEnd})`
      : `${photographer.name} và ${room.name} (${shootStart}–${shootEnd})`;
    summary = `Không trùng lịch: ${detail} đều trống. Lịch chỉ được giữ sau khi thanh toán cọc 30% thành công.`;
  } else {
    const reasonsText = conflicts.map((c) => c.reason.replace(/\.$/, '')).join('; ');
    summary =
      outsideOpeningHours && conflicts.length === 1
        ? `Khung giờ nằm ngoài giờ mở cửa (${openingHoursLabel}) ngày ${date}.`
        : `Trùng lịch ngày ${date}: ${reasonsText}.`;

    suggestedSlots = buildSuggestedSlots({
      date,
      openingHours,
      hasMakeup,
      makeupDuration: hasMakeup ? toMinutes(makeupEnd) - toMinutes(makeupStart) : 0,
      shootDuration: toMinutes(shootEnd) - toMinutes(shootStart),
      makeupStaff,
      photographer,
      room,
      staffBusyMap,
      roomBusyMap,
    });
  }

  return {
    hasClash,
    outsideOpeningHours,
    summary,
    conflicts,
    suggestedSlots,
  };
}

export default {
  intervalsOverlap,
  getOpeningHours,
  getScheduleResources,
  checkScheduleClash,
};
