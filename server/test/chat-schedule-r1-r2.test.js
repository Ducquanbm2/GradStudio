import assert from 'node:assert/strict';
import { after, beforeEach, describe, test } from 'node:test';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { seedDatabase } from '../src/db/seed.js';

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function assertErrorShape(
  body,
  { expectedCode, requireFields = false, expectedFieldKeys = [], expectEmptyFields = false } = {},
) {
  assert.ok(isPlainObject(body), 'Error body must be a JSON object');
  assert.ok(isPlainObject(body.error), 'Error body must contain an "error" object');

  const { code, message, fields } = body.error;
  assert.equal(typeof code, 'string');
  assert.match(code, /^[A-Z0-9_]+$/);
  if (expectedCode) {
    assert.equal(code, expectedCode);
  }
  assert.equal(typeof message, 'string');
  assert.ok(message.trim().length > 0);
  assert.ok(isPlainObject(fields));

  if (requireFields) {
    assert.ok(Object.keys(fields).length > 0);
  }
  for (const key of expectedFieldKeys) {
    assert.equal(typeof fields[key], 'string', `Expected error message for fields.${key}`);
    assert.ok(fields[key].trim().length > 0);
  }
  if (expectEmptyFields) {
    assert.deepEqual(fields, {});
  }

  const serialized = JSON.stringify(body);
  assert.equal(/\n\s+at\s+/.test(serialized), false, 'Response must not leak stack trace');
  assert.equal(serialized.includes('node_modules'), false, 'Response must not leak internal paths');
}

async function loginAs(email, password) {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  assert.equal(res.status, 200, `Login failed for ${email}: ${JSON.stringify(res.body)}`);
  assert.equal(typeof res.body.token, 'string');
  return res.body.token;
}

async function getDemoTokens() {
  const [linh, customer2, thao, mai, tuan, superadmin] = await Promise.all([
    loginAs('linh@gradstudio.test', 'linh-demo'),
    loginAs('customer2@gradstudio.test', 'customer2-demo'),
    loginAs('thao@gradstudio.test', 'thao-demo'),
    loginAs('mai@gradstudio.test', 'mai-demo'),
    loginAs('tuan@gradstudio.test', 'tuan-demo'),
    loginAs('superadmin@gradstudio.test', 'superadmin-demo'),
  ]);
  return { linh, customer2, thao, mai, tuan, superadmin };
}

describe('Chat & Schedule API (R1, R2, S1, S4 & PO rules)', () => {
  beforeEach(async () => {
    await seedDatabase();
  });

  after(async () => {
    await pool.end();
  });

  test('R1 schedule resources and clash-check enforce Mai busy 08:00-12:00, half-open [start, end), opening hours, past dates, and booking status holds', async () => {
    const tokens = await getDemoTokens();

    // Unauthenticated & wrong roles
    const noAuthRes = await request(app).get('/api/schedule/resources?date=2026-10-24');
    assert.equal(noAuthRes.status, 401);
    assertErrorShape(noAuthRes.body, { expectedCode: 'UNAUTHORIZED', expectEmptyFields: true });

    for (const roleToken of [tokens.linh, tokens.tuan]) {
      const forbiddenRes = await request(app)
        .get('/api/schedule/resources?date=2026-10-24')
        .set('Authorization', `Bearer ${roleToken}`);
      assert.equal(forbiddenRes.status, 403);
      assertErrorShape(forbiddenRes.body, { expectedCode: 'FORBIDDEN', expectEmptyFields: true });

      const forbiddenCheck = await request(app)
        .post('/api/schedule/clash-check')
        .set('Authorization', `Bearer ${roleToken}`)
        .send({
          date: '2026-10-24',
          shootStart: '14:00',
          shootEnd: '16:00',
          photographerId: 'u-tuan',
          roomId: 'room-b',
        });
      assert.equal(forbiddenCheck.status, 403);
      assertErrorShape(forbiddenCheck.body, { expectedCode: 'FORBIDDEN', expectEmptyFields: true });
    }

    // Resources on 2026-10-24 match seeded fixtures including staff3
    const resourcesRes = await request(app)
      .get('/api/schedule/resources?date=2026-10-24')
      .set('Authorization', `Bearer ${tokens.thao}`);
    assert.equal(resourcesRes.status, 200);
    assert.equal(resourcesRes.body.date, '2026-10-24');
    assert.deepEqual(resourcesRes.body.openingHours, { start: '08:00', end: '20:00' });
    assert.deepEqual(
      resourcesRes.body.staff.map((s) => s.id),
      ['u-mai', 'u-tuan', 'u-staff3'],
    );
    const mai = resourcesRes.body.staff.find((s) => s.id === 'u-mai');
    assert.equal(mai.busySlots.length, 1);
    assert.equal(mai.busySlots[0].start, '08:00');
    assert.equal(mai.busySlots[0].end, '12:00');
    const roomB = resourcesRes.body.rooms.find((r) => r.id === 'room-b');
    assert.ok(roomB);
    assert.deepEqual(roomB.busySlots, []);

    // Clash at 09:00 with Mai (past date 2026-10-24 must NOT be rejected)
    const clashRes = await request(app)
      .post('/api/schedule/clash-check')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        date: '2026-10-24',
        makeupStart: '08:00',
        makeupEnd: '09:00',
        makeupStaffId: 'u-mai',
        shootStart: '09:00',
        shootEnd: '11:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(clashRes.status, 200);
    assert.equal(clashRes.body.hasClash, true);
    assert.match(clashRes.body.summary, /Mai/);
    assert.match(clashRes.body.summary, /08:00–12:00/);
    assert.ok(Array.isArray(clashRes.body.conflicts) && clashRes.body.conflicts.length >= 1);
    assert.ok(
      Array.isArray(clashRes.body.suggestedSlots) && clashRes.body.suggestedSlots.length >= 1,
    );

    // Free slot 13:00-14:00 (Mai) + 14:00-16:00 (Tuấn, Phòng B)
    const freeRes = await request(app)
      .post('/api/schedule/clash-check')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        date: '2026-10-24',
        makeupStart: '13:00',
        makeupEnd: '14:00',
        makeupStaffId: 'u-mai',
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(freeRes.status, 200);
    assert.equal(freeRes.body.hasClash, false);
    assert.deepEqual(freeRes.body.conflicts, []);

    // Half-open [start, end) boundary: 12:00 immediately after 08:00-12:00 does NOT clash
    const halfOpenRes = await request(app)
      .post('/api/schedule/clash-check')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        date: '2026-10-24',
        makeupStart: '12:00',
        makeupEnd: '13:00',
        makeupStaffId: 'u-mai',
        shootStart: '13:00',
        shootEnd: '15:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(halfOpenRes.status, 200);
    assert.equal(halfOpenRes.body.hasClash, false);

    // Opening hours check (PO #7 Q4): 19:00-21:00 outside 08:00-20:00
    const outsideHoursRes = await request(app)
      .post('/api/schedule/clash-check')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        date: '2026-10-24',
        shootStart: '19:00',
        shootEnd: '21:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(outsideHoursRes.status, 200);
    assert.equal(outsideHoursRes.body.hasClash, true);
    assert.match(outsideHoursRes.body.summary, /08:00/);
    assert.match(outsideHoursRes.body.summary, /20:00/);

    // Chờ cọc 30% booking does NOT hold slot
    await pool.query(
      `INSERT INTO bookings (
         id, conversation_id, customer_id, package_id, shoot_type, edited_photos_limit,
         price, deposit_amount, remaining_amount, booking_date,
         shoot_start, shoot_end, photographer_id, room_id, status, payment_status, hold_policy
       ) VALUES (
         'GS-TEST-PEND', NULL, 'u-linh', 'pkg-grad-premium', 'Tốt nghiệp cá nhân', 30,
         1800000, 540000, 1260000, '2026-10-24',
         '14:00', '16:00', 'u-tuan', 'room-b', 'Chờ cọc 30%', 'Chờ cọc 30%', 'Hold after deposit'
       )`,
    );
    const afterPendingRes = await request(app)
      .post('/api/schedule/clash-check')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        date: '2026-10-24',
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(afterPendingRes.status, 200);
    assert.equal(afterPendingRes.body.hasClash, false);

    // Đã đặt lịch booking DOES hold slot; excludeBookingId bypasses itself; Đã hủy releases it
    await pool.query(
      `INSERT INTO bookings (
         id, conversation_id, customer_id, package_id, shoot_type, edited_photos_limit,
         price, deposit_amount, remaining_amount, booking_date,
         shoot_start, shoot_end, photographer_id, room_id, status, payment_status, hold_policy
       ) VALUES (
         'GS-TEST-CONF', NULL, 'u-linh', 'pkg-grad-premium', 'Tốt nghiệp cá nhân', 30,
         1800000, 540000, 1260000, '2026-10-26',
         '14:00', '16:00', 'u-tuan', 'room-b', 'Đã đặt lịch', 'Đã cọc 30%', 'Hold after deposit'
       )`,
    );
    const bookedClashRes = await request(app)
      .post('/api/schedule/clash-check')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        date: '2026-10-26',
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(bookedClashRes.status, 200);
    assert.equal(bookedClashRes.body.hasClash, true);

    const excludeSelfRes = await request(app)
      .post('/api/schedule/clash-check')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        date: '2026-10-26',
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
        excludeBookingId: 'GS-TEST-CONF',
      });
    assert.equal(excludeSelfRes.status, 200);
    assert.equal(excludeSelfRes.body.hasClash, false);

    await pool.query(`UPDATE bookings SET status = 'Đã hủy' WHERE id = 'GS-TEST-CONF'`);
    const afterCancelRes = await request(app)
      .post('/api/schedule/clash-check')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        date: '2026-10-26',
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(afterCancelRes.status, 200);
    assert.equal(afterCancelRes.body.hasClash, false);

    // Validation 400
    const badDateRes = await request(app)
      .get('/api/schedule/resources?date=2026-02-30')
      .set('Authorization', `Bearer ${tokens.thao}`);
    assert.equal(badDateRes.status, 400);
    assertErrorShape(badDateRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      expectedFieldKeys: ['date'],
    });

    const badTimeRes = await request(app)
      .post('/api/schedule/clash-check')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        date: '2026-10-24',
        shootStart: '16:00',
        shootEnd: '14:00',
        photographerId: '',
        roomId: '',
      });
    assert.equal(badTimeRes.status, 400);
    assertErrorShape(badTimeRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      expectedFieldKeys: ['shootEnd', 'photographerId', 'roomId'],
    });
  });

  test('R2 chat flow, PO multi-conversation routing, proposal superseding, and agreement lifecycle', async () => {
    const tokens = await getDemoTokens();

    // customer2 only has completed CONV-2001 -> creates CONV-1025 (201)
    const createRes = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${tokens.customer2}`)
      .send({
        packageId: 'pkg-grad-premium',
        preferredDate: '2026-10-25',
        preferredTime: '14:00',
        extraIds: ['ext-makeup'],
        message: 'Mình muốn hỏi thêm lịch chụp tốt nghiệp dự phòng chiều 25/10 lúc 14:00.',
      });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.conversation.id, 'CONV-1025');
    assert.equal(createRes.body.conversation.customerId, 'u-customer2');
    assert.equal(createRes.body.conversation.status, 'Chưa trả lời');
    assert.equal(createRes.body.messages.length, 1);

    // linh already has open unbooked CONV-1024 -> appends into CONV-1024 (200 OK, PO #7 Q5)
    const appendRes = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({
        packageId: 'pkg-grad-premium',
        preferredDate: '2026-10-24',
        preferredTime: '09:00',
        extraIds: ['ext-makeup'],
        message: 'Mình gửi lại xác nhận nhu cầu chụp sáng 24/10 lúc 09:00 ạ.',
      });
    assert.equal(appendRes.status, 200);
    assert.equal(appendRes.body.conversation.id, 'CONV-1024');
    assert.ok(appendRes.body.messages.length >= 2);

    // Admin reply moves Chưa trả lời -> Đang tư vấn
    const replyRes = await request(app)
      .post('/api/conversations/CONV-1024/messages')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        content: 'Chào Linh, sáng 24/10 bạn Mai bận 08:00–12:00 nên 09:00 bị trùng lịch.',
      });
    assert.equal(replyRes.status, 201);
    assert.equal(replyRes.body.conversation.status, 'Đang tư vấn');
    assert.equal(replyRes.body.message.senderRole, 'admin');

    // Proposal clashing with Mai 08:00-12:00 -> 409 SCHEDULE_CLASH
    const clashPropRes = await request(app)
      .post('/api/conversations/CONV-1024/proposal')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        date: '2026-10-24',
        makeupStart: '08:00',
        makeupEnd: '09:00',
        makeupStaffId: 'u-mai',
        shootStart: '09:00',
        shootEnd: '11:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
        note: 'Thử đề xuất bị trùng Mai.',
      });
    assert.equal(clashPropRes.status, 409);
    assertErrorShape(clashPropRes.body, {
      expectedCode: 'SCHEDULE_CLASH',
      expectEmptyFields: true,
    });
    assert.match(clashPropRes.body.error.message, /Mai/);
    assert.match(clashPropRes.body.error.message, /08:00–12:00/);

    // Proposal outside opening hours -> 409 CONFLICT
    const outsidePropRes = await request(app)
      .post('/api/conversations/CONV-1024/proposal')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        date: '2026-10-24',
        shootStart: '19:00',
        shootEnd: '21:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(outsidePropRes.status, 409);
    assertErrorShape(outsidePropRes.body, { expectedCode: 'CONFLICT', expectEmptyFields: true });

    // Proposal on booked conversation CONV-1023 -> 409 CONFLICT
    const bookedPropRes = await request(app)
      .post('/api/conversations/CONV-1023/proposal')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        date: '2026-10-25',
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(bookedPropRes.status, 409);
    assertErrorShape(bookedPropRes.body, { expectedCode: 'CONFLICT', expectEmptyFields: true });

    // Valid proposal -> pending
    const validPropPayload = {
      date: '2026-10-24',
      makeupStart: '13:00',
      makeupEnd: '14:00',
      makeupStaffId: 'u-mai',
      shootStart: '14:00',
      shootEnd: '16:00',
      photographerId: 'u-tuan',
      roomId: 'room-b',
      note: 'Make-up 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B.',
    };
    const prop1Res = await request(app)
      .post('/api/conversations/CONV-1024/proposal')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send(validPropPayload);
    assert.equal(prop1Res.status, 200);
    assert.equal(prop1Res.body.conversation.status, 'Đang tư vấn');
    assert.equal(prop1Res.body.conversation.proposal.status, 'pending');

    // Reject keeps Đang tư vấn
    const rejectRes = await request(app)
      .post('/api/conversations/CONV-1024/proposal/respond')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({ decision: 'rejected', note: 'Mình muốn xem lại khung giờ.' });
    assert.equal(rejectRes.status, 200);
    assert.equal(rejectRes.body.conversation.status, 'Đang tư vấn');
    assert.equal(rejectRes.body.conversation.proposal.status, 'rejected');

    // New proposal -> accept -> Đã chốt lịch
    const prop2Res = await request(app)
      .post('/api/conversations/CONV-1024/proposal')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send(validPropPayload);
    assert.equal(prop2Res.status, 200);

    const acceptRes = await request(app)
      .post('/api/conversations/CONV-1024/proposal/respond')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({ decision: 'accepted', note: 'Mình đồng ý chiều 24/10 nhé.' });
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.body.conversation.status, 'Đã chốt lịch');
    assert.equal(acceptRes.body.conversation.proposal.status, 'accepted');

    // Re-responding to accepted proposal -> 409 CONFLICT
    const doubleRespondRes = await request(app)
      .post('/api/conversations/CONV-1024/proposal/respond')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({ decision: 'accepted' });
    assert.equal(doubleRespondRes.status, 409);
    assertErrorShape(doubleRespondRes.body, { expectedCode: 'CONFLICT', expectEmptyFields: true });

    // PO #7 Q5: Admin sends new proposal on unbooked Đã chốt lịch -> supersedes & reverts to Đang tư vấn
    const supersedeRes = await request(app)
      .post('/api/conversations/CONV-1024/proposal')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        ...validPropPayload,
        shootStart: '15:00',
        shootEnd: '17:00',
        makeupEnd: '15:00',
        makeupStart: '14:00',
      });
    assert.equal(supersedeRes.status, 200);
    assert.equal(supersedeRes.body.conversation.status, 'Đang tư vấn');
    assert.equal(supersedeRes.body.conversation.proposal.status, 'pending');

    // Accept again, then PO #3 Q3: customer changes preferredTime -> reverts to Đang tư vấn
    const accept2Res = await request(app)
      .post('/api/conversations/CONV-1024/proposal/respond')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({ decision: 'accepted' });
    assert.equal(accept2Res.status, 200);
    assert.equal(accept2Res.body.conversation.status, 'Đã chốt lịch');

    const changeReqRes = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({
        packageId: 'pkg-grad-premium',
        preferredDate: '2026-10-24',
        preferredTime: '16:00',
        extraIds: ['ext-makeup'],
        message: 'Mình muốn đổi giờ sang 16:00 ngày 24/10 được không ạ?',
      });
    assert.equal(changeReqRes.status, 200);
    assert.equal(changeReqRes.body.conversation.status, 'Đang tư vấn');

    // Validation 400 checks
    const badMsgRes = await request(app)
      .post('/api/conversations/CONV-1024/messages')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({ content: '   ' });
    assert.equal(badMsgRes.status, 400);
    assertErrorShape(badMsgRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      expectedFieldKeys: ['content'],
    });

    const badDecisionRes = await request(app)
      .post('/api/conversations/CONV-1024/proposal/respond')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({ decision: 'maybe' });
    assert.equal(badDecisionRes.status, 400);
    assertErrorShape(badDecisionRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      expectedFieldKeys: ['decision'],
    });
  });

  test('S1 chat and schedule query filters reject SQL injection and enforce strict allow-list', async () => {
    const tokens = await getDemoTokens();

    const sqliStatusRes = await request(app)
      .get(`/api/conversations?status=${encodeURIComponent("Chưa trả lời' OR '1'='1")}`)
      .set('Authorization', `Bearer ${tokens.thao}`);
    assert.equal(sqliStatusRes.status, 400);
    assertErrorShape(sqliStatusRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      expectedFieldKeys: ['status'],
    });

    const unknownQueryRes = await request(app)
      .get('/api/conversations?unknown=1')
      .set('Authorization', `Bearer ${tokens.thao}`);
    assert.equal(unknownQueryRes.status, 400);
    assertErrorShape(unknownQueryRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      expectedFieldKeys: ['unknown'],
    });

    const sqliDateRes = await request(app)
      .get(`/api/schedule/resources?date=${encodeURIComponent("2026-10-24' OR '1'='1")}`)
      .set('Authorization', `Bearer ${tokens.thao}`);
    assert.equal(sqliDateRes.status, 400);
    assertErrorShape(sqliDateRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      expectedFieldKeys: ['date'],
    });

    const literalPayload = "'; DROP TABLE conversations; --";
    const sendRes = await request(app)
      .post('/api/conversations/CONV-1024/messages')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({ content: literalPayload });
    assert.equal(sendRes.status, 201);
    assert.equal(sendRes.body.message.content, literalPayload);

    const checkRes = await request(app)
      .get('/api/conversations/CONV-1024')
      .set('Authorization', `Bearer ${tokens.linh}`);
    assert.equal(checkRes.status, 200);
    assert.ok(checkRes.body.messages.some((m) => m.content === literalPayload));
  });

  test('S4 chat and schedule enforce strict customer ownership and role boundaries', async () => {
    const tokens = await getDemoTokens();

    // Scoped lists
    const linhList = await request(app)
      .get('/api/conversations')
      .set('Authorization', `Bearer ${tokens.linh}`);
    assert.equal(linhList.status, 200);
    assert.ok(linhList.body.conversations.every((c) => c.customerId === 'u-linh'));
    assert.equal(
      linhList.body.conversations.some((c) => c.id === 'CONV-2001'),
      false,
    );

    const cust2List = await request(app)
      .get('/api/conversations')
      .set('Authorization', `Bearer ${tokens.customer2}`);
    assert.equal(cust2List.status, 200);
    assert.ok(cust2List.body.conversations.every((c) => c.customerId === 'u-customer2'));
    assert.equal(
      cust2List.body.conversations.some((c) => c.id === 'CONV-1024'),
      false,
    );

    const adminList = await request(app)
      .get('/api/conversations')
      .set('Authorization', `Bearer ${tokens.thao}`);
    assert.equal(adminList.status, 200);
    assert.ok(adminList.body.conversations.some((c) => c.id === 'CONV-1024'));
    assert.ok(adminList.body.conversations.some((c) => c.id === 'CONV-2001'));

    // customer2 blocked from CONV-1024
    const getOther = await request(app)
      .get('/api/conversations/CONV-1024')
      .set('Authorization', `Bearer ${tokens.customer2}`);
    assert.equal(getOther.status, 403);
    assertErrorShape(getOther.body, { expectedCode: 'FORBIDDEN', expectEmptyFields: true });

    const msgOther = await request(app)
      .post('/api/conversations/CONV-1024/messages')
      .set('Authorization', `Bearer ${tokens.customer2}`)
      .send({ content: 'Tin nhắn xâm nhập' });
    assert.equal(msgOther.status, 403);
    assertErrorShape(msgOther.body, { expectedCode: 'FORBIDDEN', expectEmptyFields: true });

    const respondOther = await request(app)
      .post('/api/conversations/CONV-1024/proposal/respond')
      .set('Authorization', `Bearer ${tokens.customer2}`)
      .send({ decision: 'accepted' });
    assert.equal(respondOther.status, 403);
    assertErrorShape(respondOther.body, { expectedCode: 'FORBIDDEN', expectEmptyFields: true });

    // Role boundaries
    const linhPropose = await request(app)
      .post('/api/conversations/CONV-1024/proposal')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({
        date: '2026-10-24',
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(linhPropose.status, 403);
    assertErrorShape(linhPropose.body, { expectedCode: 'FORBIDDEN', expectEmptyFields: true });

    const thaoCreate = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        packageId: 'pkg-grad-premium',
        preferredDate: '2026-10-25',
        preferredTime: '14:00',
        message: 'Admin không được tạo hộ hội thoại khách.',
      });
    assert.equal(thaoCreate.status, 403);
    assertErrorShape(thaoCreate.body, { expectedCode: 'FORBIDDEN', expectEmptyFields: true });

    for (const token of [tokens.mai, tokens.tuan, tokens.superadmin]) {
      const convRes = await request(app)
        .get('/api/conversations')
        .set('Authorization', `Bearer ${token}`);
      assert.equal(convRes.status, 403);
      assertErrorShape(convRes.body, { expectedCode: 'FORBIDDEN', expectEmptyFields: true });
    }

    const noAuthConv = await request(app).get('/api/conversations');
    assert.equal(noAuthConv.status, 401);
    assertErrorShape(noAuthConv.body, { expectedCode: 'UNAUTHORIZED', expectEmptyFields: true });
  });
});
