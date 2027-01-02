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
  return res.body.token;
}

async function getDemoTokens() {
  const [linh, customer2, thao, tuan, staff3, superadmin] = await Promise.all([
    loginAs('linh@gradstudio.test', 'linh-demo'),
    loginAs('customer2@gradstudio.test', 'customer2-demo'),
    loginAs('thao@gradstudio.test', 'thao-demo'),
    loginAs('tuan@gradstudio.test', 'tuan-demo'),
    loginAs('staff3@gradstudio.test', 'staff3-demo'),
    loginAs('superadmin@gradstudio.test', 'superadmin-demo'),
  ]);
  return { linh, customer2, thao, tuan, staff3, superadmin };
}

async function agreeConv1024(tokens) {
  const propRes = await request(app)
    .post('/api/conversations/CONV-1024/proposal')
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
      note: 'Make-up 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B.',
    });
  assert.equal(propRes.status, 200);

  const acceptRes = await request(app)
    .post('/api/conversations/CONV-1024/proposal/respond')
    .set('Authorization', `Bearer ${tokens.linh}`)
    .send({ decision: 'accepted', note: 'Linh đồng ý chiều 24/10 nhé.' });
  assert.equal(acceptRes.status, 200);
}

describe('Bookings & Gallery API (R2, R5, R6, R7 & S4)', () => {
  beforeEach(async () => {
    await seedDatabase();
  });

  after(async () => {
    await pool.end();
  });

  test('R2 booking creation requires customer agreement, calculates prices server-side (R3), and checks R1', async () => {
    const tokens = await getDemoTokens();

    // Unagreed conversation CONV-1024 -> 409 CONFLICT
    const unagreedRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({ conversationId: 'CONV-1024' });
    assert.equal(unagreedRes.status, 409);
    assertErrorShape(unagreedRes.body, { expectedCode: 'CONFLICT', expectEmptyFields: true });

    await agreeConv1024(tokens);

    // Wrong role & validation
    const linhCreateRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({ conversationId: 'CONV-1024' });
    assert.equal(linhCreateRes.status, 403);
    assertErrorShape(linhCreateRes.body, { expectedCode: 'FORBIDDEN', expectEmptyFields: true });

    const invalidCreateRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({ conversationId: '' });
    assert.equal(invalidCreateRes.status, 400);
    assertErrorShape(invalidCreateRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      expectedFieldKeys: ['conversationId'],
    });

    // Valid booking creation -> GS-1024, Chờ cọc 30%, server-calculated prices, NO slot holds yet
    const createRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({ conversationId: 'CONV-1024' });
    assert.equal(createRes.status, 201);
    const b = createRes.body.booking;
    assert.equal(b.id, 'GS-1024');
    assert.equal(b.conversationId, 'CONV-1024');
    assert.equal(b.price, 1800000);
    assert.equal(b.depositAmount, 540000);
    assert.equal(b.remainingAmount, 1260000);
    assert.equal(b.status, 'Chờ cọc 30%');
    assert.equal(b.paymentStatus, 'Chờ cọc 30%');
    assert.equal(b.depositReserved, false);
    assert.equal(b.lateReceivedAmount, 0);

    const { rows: blocks } = await pool.query(
      'SELECT id FROM schedule_blocks WHERE booking_id = $1',
      ['GS-1024'],
    );
    const { rows: jobs } = await pool.query('SELECT id FROM staff_jobs WHERE booking_id = $1', [
      'GS-1024',
    ]);
    const { rows: notifs } = await pool.query(
      'SELECT id FROM notifications WHERE booking_id = $1',
      ['GS-1024'],
    );
    assert.equal(blocks.length, 0);
    assert.equal(jobs.length, 0);
    assert.equal(notifs.length, 0);

    // Duplicate booking creation -> 409 CONFLICT
    const dupRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({ conversationId: 'CONV-1024' });
    assert.equal(dupRes.status, 409);
    assertErrorShape(dupRes.body, { expectedCode: 'CONFLICT', expectEmptyFields: true });

    // List, filter, detail, and 404
    const listRes = await request(app)
      .get('/api/bookings?status=' + encodeURIComponent('Chờ cọc 30%'))
      .set('Authorization', `Bearer ${tokens.linh}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.bookings.length, 1);
    assert.equal(listRes.body.bookings[0].id, 'GS-1024');

    const badStatusRes = await request(app)
      .get('/api/bookings?status=pending')
      .set('Authorization', `Bearer ${tokens.thao}`);
    assert.equal(badStatusRes.status, 400);
    assertErrorShape(badStatusRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      expectedFieldKeys: ['status'],
    });

    const detailRes = await request(app)
      .get('/api/bookings/GS-1024')
      .set('Authorization', `Bearer ${tokens.linh}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.booking.id, 'GS-1024');
    assert.equal(detailRes.body.booking.depositReserved, false);
    assert.equal(detailRes.body.booking.lateReceivedAmount, 0);

    const notFoundRes = await request(app)
      .get('/api/bookings/GS-9999')
      .set('Authorization', `Bearer ${tokens.linh}`);
    assert.equal(notFoundRes.status, 404);
    assertErrorShape(notFoundRes.body, { expectedCode: 'NOT_FOUND', expectEmptyFields: true });
  });

  test('R5 photo selection enforces owner-only, preview membership, package limit 30, and lock after 70% payment', async () => {
    const tokens = await getDemoTokens();

    const galleryRes = await request(app)
      .get('/api/bookings/GS-1023/gallery')
      .set('Authorization', `Bearer ${tokens.linh}`);
    assert.equal(galleryRes.status, 200);
    assert.equal(galleryRes.body.bookingId, 'GS-1023');
    assert.equal(galleryRes.body.previews.length, 2);
    assert.deepEqual(galleryRes.body.selectedPhotoIds, []);
    assert.equal(galleryRes.body.canReceive, false);

    // Empty selection -> 400
    const emptyRes = await request(app)
      .put('/api/bookings/GS-1023/gallery/selection')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({ selectedPhotoIds: [] });
    assert.equal(emptyRes.status, 400);
    assertErrorShape(emptyRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      expectedFieldKeys: ['selectedPhotoIds'],
    });

    // Foreign preview ID -> 400
    const foreignRes = await request(app)
      .put('/api/bookings/GS-1023/gallery/selection')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({ selectedPhotoIds: ['PREV-2001-01'] });
    assert.equal(foreignRes.status, 400);
    assertErrorShape(foreignRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      expectedFieldKeys: ['selectedPhotoIds'],
    });

    // Valid selection -> 200
    const validRes = await request(app)
      .put('/api/bookings/GS-1023/gallery/selection')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({ selectedPhotoIds: ['PREV-1023-01', 'PREV-1023-02'] });
    assert.equal(validRes.status, 200);
    assert.equal(validRes.body.selectedCount, 2);
    assert.deepEqual(validRes.body.selectedPhotoIds, ['PREV-1023-01', 'PREV-1023-02']);

    // Over 30 photos limit -> 409 CONFLICT
    const extraIds = [];
    for (let i = 3; i <= 31; i += 1) {
      const pid = `PREV-1023-${String(i).padStart(2, '0')}`;
      extraIds.push(pid);
      await pool.query(
        `INSERT INTO booking_previews (id, booking_id, file_name, mime_type, file_size, image_url, uploaded_by)
         VALUES ($1, 'GS-1023', $2, 'image/jpeg', 1024, $3, 'u-tuan')`,
        [pid, `p${i}.jpg`, `/api/bookings/GS-1023/previews/${pid}/file`],
      );
    }
    const overLimitRes = await request(app)
      .put('/api/bookings/GS-1023/gallery/selection')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({ selectedPhotoIds: ['PREV-1023-01', 'PREV-1023-02', ...extraIds] });
    assert.equal(overLimitRes.status, 409);
    assertErrorShape(overLimitRes.body, { expectedCode: 'CONFLICT', expectEmptyFields: true });

    // Locked after 70% payment on GS-1022 -> 409 CONFLICT (PO #8 Q9)
    const lockedRes = await request(app)
      .put('/api/bookings/GS-1022/gallery/selection')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({ selectedPhotoIds: ['PREV-1022-01'] });
    assert.equal(lockedRes.status, 409);
    assertErrorShape(lockedRes.body, { expectedCode: 'CONFLICT', expectEmptyFields: true });
  });

  test('R6 final-link and receive enforce step order and auto-complete linked conversation', async () => {
    const tokens = await getDemoTokens();

    // GS-1023 only has 30% deposit -> final-link and receive both 409
    const earlyLinkRes = await request(app)
      .patch('/api/bookings/GS-1023/final-link')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({ finalLink: 'https://drive.gradstudio.test/final/GS-1023' });
    assert.equal(earlyLinkRes.status, 409);
    assertErrorShape(earlyLinkRes.body, { expectedCode: 'CONFLICT', expectEmptyFields: true });

    const earlyReceiveRes = await request(app)
      .post('/api/bookings/GS-1023/receive')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({});
    assert.equal(earlyReceiveRes.status, 409);
    assertErrorShape(earlyReceiveRes.body, { expectedCode: 'CONFLICT', expectEmptyFields: true });

    // GS-1022 is fully paid, but while its edit job is NOT Hoàn thành -> final-link must return 409 (PO #7 Q11)
    await pool.query(
      `INSERT INTO staff_jobs (
         id, booking_id, staff_id, task_type, title, job_date, start_time, end_time, location, status
       ) VALUES (
         'JOB-1022-EDIT', 'GS-1022', 'u-tuan', 'edit', 'Chỉnh ảnh tốt nghiệp',
         '2026-10-10', '14:00', '16:00', 'Phòng B', 'Chưa thực hiện'
       )
       ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status`,
    );

    const editPendingLinkRes = await request(app)
      .patch('/api/bookings/GS-1022/final-link')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({ finalLink: 'https://drive.gradstudio.test/final/GS-1022' });
    assert.equal(editPendingLinkRes.status, 409);
    assertErrorShape(editPendingLinkRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });

    await pool.query(
      `UPDATE staff_jobs SET status = 'Đang thực hiện' WHERE booking_id = 'GS-1022' AND task_type = 'edit'`,
    );
    const editInProgressLinkRes = await request(app)
      .patch('/api/bookings/GS-1022/final-link')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({ finalLink: 'https://drive.gradstudio.test/final/GS-1022' });
    assert.equal(editInProgressLinkRes.status, 409);
    assertErrorShape(editInProgressLinkRes.body, {
      expectedCode: 'CONFLICT',
      expectEmptyFields: true,
    });

    const { rows: gs1022BeforeLink } = await pool.query(
      `SELECT final_link FROM bookings WHERE id = 'GS-1022'`,
    );
    assert.equal(gs1022BeforeLink[0].final_link, null, 'Rejected final-link must not mutate DB');

    // Complete edit job -> now fully paid AND edit Hoàn thành: invalid URL 400, valid URL 200
    await pool.query(
      `UPDATE staff_jobs SET status = 'Hoàn thành' WHERE booking_id = 'GS-1022' AND task_type = 'edit'`,
    );

    const badUrlRes = await request(app)
      .patch('/api/bookings/GS-1022/final-link')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({ finalLink: 'khong-phai-url' });
    assert.equal(badUrlRes.status, 400);
    assertErrorShape(badUrlRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      expectedFieldKeys: ['finalLink'],
    });

    const okLinkRes = await request(app)
      .patch('/api/bookings/GS-1022/final-link')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({ finalLink: 'https://drive.gradstudio.test/final/GS-1022' });
    assert.equal(okLinkRes.status, 200);
    assert.equal(okLinkRes.body.booking.finalLink, 'https://drive.gradstudio.test/final/GS-1022');

    const galleryRes = await request(app)
      .get('/api/bookings/GS-1022/gallery')
      .set('Authorization', `Bearer ${tokens.linh}`);
    assert.equal(galleryRes.status, 200);
    assert.equal(galleryRes.body.canReceive, true);

    // Link CONV-1024 (Đã chốt lịch) to GS-1022 to verify PO #8 Q4 auto-completion on receive
    await agreeConv1024(tokens);
    await pool.query(`UPDATE bookings SET conversation_id = 'CONV-1024' WHERE id = 'GS-1022'`);

    const receiveRes = await request(app)
      .post('/api/bookings/GS-1022/receive')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({});
    assert.equal(receiveRes.status, 200);
    assert.equal(receiveRes.body.booking.status, 'Hoàn thành');

    const { rows: convRows } = await pool.query(
      `SELECT status FROM conversations WHERE id = 'CONV-1024'`,
    );
    assert.equal(convRows[0].status, 'Hoàn thành');

    // Re-receive -> 409 CONFLICT
    const doubleReceiveRes = await request(app)
      .post('/api/bookings/GS-1022/receive')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({});
    assert.equal(doubleReceiveRes.status, 409);
    assertErrorShape(doubleReceiveRes.body, { expectedCode: 'CONFLICT', expectEmptyFields: true });
  });

  test('R7 reschedule and cancel enforce R1 clash check, opening hours, active payment lock, shoot-status lock, depositReserved recovery, and resource release', async () => {
    const tokens = await getDemoTokens();

    // Reschedule clash with Mai 08:00-12:00 on 2026-10-24 -> 409 SCHEDULE_CLASH
    const clashRes = await request(app)
      .patch('/api/bookings/GS-1021')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        action: 'reschedule',
        date: '2026-10-24',
        makeupStart: '08:00',
        makeupEnd: '09:00',
        makeupStaffId: 'u-mai',
        shootStart: '09:00',
        shootEnd: '11:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(clashRes.status, 409);
    assertErrorShape(clashRes.body, { expectedCode: 'SCHEDULE_CLASH', expectEmptyFields: true });
    assert.match(clashRes.body.error.message, /Mai/);

    // Outside opening hours -> 409 CONFLICT
    const outsideRes = await request(app)
      .patch('/api/bookings/GS-1021')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        action: 'reschedule',
        date: '2026-10-29',
        makeupStart: null,
        makeupEnd: null,
        makeupStaffId: null,
        shootStart: '19:00',
        shootEnd: '21:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(outsideRes.status, 409);
    assertErrorShape(outsideRes.body, { expectedCode: 'CONFLICT', expectEmptyFields: true });

    // Active pending payment locks both reschedule & cancel (PO #7 Q2/Q3)
    const futureExpiry = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    await pool.query(
      `INSERT INTO payments (
         id, booking_id, customer_id, payment_type, amount, status,
         checkout_url, redirect_url, gateway_txn_ref, expires_at
       ) VALUES (
         'PAY-LOCK-TEST', 'GS-1021', 'u-linh', 'remaining', 1260000, 'pending',
         '/pay', '/bookings/GS-1021/gallery', 'PAY-LOCK-TEST', $1
       )`,
      [futureExpiry],
    );

    const lockedResched = await request(app)
      .patch('/api/bookings/GS-1021')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        action: 'reschedule',
        date: '2026-10-29',
        makeupStart: null,
        makeupEnd: null,
        makeupStaffId: null,
        shootStart: '10:00',
        shootEnd: '12:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(lockedResched.status, 409);
    assert.match(lockedResched.body.error.message, /\d{2}:\d{2}/);

    const lockedCancel = await request(app)
      .patch('/api/bookings/GS-1021')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({ action: 'cancel', cancelReason: 'Khách yêu cầu hủy khi đang thanh toán.' });
    assert.equal(lockedCancel.status, 409);
    assert.match(lockedCancel.body.error.message, /\d{2}:\d{2}/);

    // Expire payment -> unlocked
    await pool.query(
      `UPDATE payments SET expires_at = NOW() - INTERVAL '1 minute' WHERE id = 'PAY-LOCK-TEST'`,
    );

    // Mark existing reminder sent to verify PO #7 Q12 reschedule preserves sent history and creates a new pending reminder
    await pool.query(
      `UPDATE notifications SET email_status = 'sent', email_sent_at = NOW(), email_error = NULL WHERE booking_id = 'GS-1021'`,
    );

    // Valid reschedule -> 200 OK, updates blocks/jobs/reminder
    const okResched = await request(app)
      .patch('/api/bookings/GS-1021')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        action: 'reschedule',
        date: '2026-10-29',
        makeupStart: null,
        makeupEnd: null,
        makeupStaffId: null,
        shootStart: '10:00',
        shootEnd: '12:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(okResched.status, 200);
    assert.equal(okResched.body.booking.date, '2026-10-29');

    const { rows: reschedJobs } = await pool.query(
      `SELECT job_date FROM staff_jobs WHERE booking_id = 'GS-1021'`,
    );
    assert.equal(reschedJobs[0].job_date, '2026-10-29');
    const { rows: reschedNotifs } = await pool.query(
      `SELECT email_status, email_sent_at FROM notifications WHERE booking_id = 'GS-1021' ORDER BY email_status ASC`,
    );
    assert.equal(
      reschedNotifs.length,
      2,
      'Rescheduling after sent must preserve old sent reminder and create a new pending reminder',
    );
    const pendingNotif = reschedNotifs.find((n) => n.email_status === 'pending');
    const sentNotif = reschedNotifs.find((n) => n.email_status === 'sent');
    assert.ok(pendingNotif, 'Must create a new pending reminder');
    assert.equal(pendingNotif.email_sent_at, null);
    assert.ok(sentNotif, 'Must preserve the previously sent reminder');
    assert.ok(sentNotif.email_sent_at !== null);

    // Shoot-status lock (PO #7 Q7): GS-1023 has Hoàn thành shoot job -> 409 CONFLICT
    const shootDoneResched = await request(app)
      .patch('/api/bookings/GS-1023')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        action: 'reschedule',
        date: '2026-10-30',
        makeupStart: null,
        makeupEnd: null,
        makeupStaffId: null,
        shootStart: '10:00',
        shootEnd: '12:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(shootDoneResched.status, 409);
    assertErrorShape(shootDoneResched.body, { expectedCode: 'CONFLICT', expectEmptyFields: true });

    // PO #7 Q1 depositReserved recovery on reschedule
    await pool.query(
      `INSERT INTO bookings (
         id, conversation_id, customer_id, package_id, shoot_type, edited_photos_limit,
         price, deposit_amount, remaining_amount, booking_date,
         shoot_start, shoot_end, photographer_id, room_id, status, payment_status, deposit_reserved, hold_policy
       ) VALUES (
         'GS-RESERVED', NULL, 'u-linh', 'pkg-grad-premium', 'Tốt nghiệp cá nhân', 30,
         1800000, 540000, 1260000, '2026-10-24',
         '14:00', '16:00', 'u-tuan', 'room-b', 'Chờ cọc 30%', 'Đã cọc 30%', TRUE, 'Hold policy'
       )`,
    );
    const recoverRes = await request(app)
      .patch('/api/bookings/GS-RESERVED')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        action: 'reschedule',
        date: '2026-10-30',
        makeupStart: null,
        makeupEnd: null,
        makeupStaffId: null,
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(recoverRes.status, 200);
    assert.equal(recoverRes.body.booking.status, 'Đã đặt lịch');
    assert.equal(recoverRes.body.booking.depositReserved, false);
    const { rows: recBlocks } = await pool.query(
      `SELECT id FROM schedule_blocks WHERE booking_id = 'GS-RESERVED'`,
    );
    const { rows: recJobs } = await pool.query(
      `SELECT id, task_type, status FROM staff_jobs WHERE booking_id = 'GS-RESERVED' ORDER BY task_type ASC`,
    );
    const { rows: recNotifs } = await pool.query(
      `SELECT id FROM notifications WHERE booking_id = 'GS-RESERVED'`,
    );
    assert.ok(recBlocks.length >= 2);
    assert.deepEqual(
      recJobs.map((j) => j.task_type),
      ['edit', 'shoot'],
      'Recovering depositReserved booking without makeup must create shoot and edit jobs (PO #5 Q1 & #7 Q11)',
    );
    assert.ok(recJobs.every((j) => j.status === 'Chưa thực hiện'));
    assert.equal(recNotifs.length, 1);

    // Cancel validation 400 & valid cancel releases blocks + pending reminder, keeps jobs
    const badCancelRes = await request(app)
      .patch('/api/bookings/GS-1021')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({ action: 'cancel', cancelReason: 'Hủy' });
    assert.equal(badCancelRes.status, 400);
    assertErrorShape(badCancelRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      expectedFieldKeys: ['cancelReason'],
    });

    const okCancelRes = await request(app)
      .patch('/api/bookings/GS-1021')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({ action: 'cancel', cancelReason: 'Khách yêu cầu hủy buổi chụp dự phòng.' });
    assert.equal(okCancelRes.status, 200);
    assert.equal(okCancelRes.body.booking.status, 'Đã hủy');

    const { rows: afterCancelBlocks } = await pool.query(
      `SELECT id FROM schedule_blocks WHERE booking_id = 'GS-1021'`,
    );
    const { rows: afterCancelNotifs } = await pool.query(
      `SELECT id, email_status FROM notifications WHERE booking_id = 'GS-1021'`,
    );
    const { rows: afterCancelJobs } = await pool.query(
      `SELECT id FROM staff_jobs WHERE booking_id = 'GS-1021'`,
    );
    assert.equal(afterCancelBlocks.length, 0);
    assert.equal(
      afterCancelNotifs.length,
      1,
      'Cancel must remove unsent reminders and preserve previously sent history',
    );
    assert.equal(afterCancelNotifs[0].email_status, 'sent');
    assert.ok(afterCancelJobs.length >= 1);

    const doubleCancelRes = await request(app)
      .patch('/api/bookings/GS-1021')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({ action: 'cancel', cancelReason: 'Thử hủy lại lần nữa.' });
    assert.equal(doubleCancelRes.status, 409);
    assertErrorShape(doubleCancelRes.body, { expectedCode: 'CONFLICT', expectEmptyFields: true });
  });

  test('S4 bookings and gallery enforce customer ownership, staff assignment, and admin-only mutations', async () => {
    const tokens = await getDemoTokens();

    const linhList = await request(app)
      .get('/api/bookings')
      .set('Authorization', `Bearer ${tokens.linh}`);
    assert.equal(linhList.status, 200);
    assert.ok(linhList.body.bookings.every((b) => b.customerId === 'u-linh'));
    assert.equal(
      linhList.body.bookings.some((b) => b.id === 'GS-2001'),
      false,
    );

    const cust2List = await request(app)
      .get('/api/bookings')
      .set('Authorization', `Bearer ${tokens.customer2}`);
    assert.equal(cust2List.status, 200);
    assert.ok(cust2List.body.bookings.every((b) => b.customerId === 'u-customer2'));
    assert.equal(
      cust2List.body.bookings.some((b) => b.id === 'GS-1023'),
      false,
    );

    // customer2 blocked from Linh's booking/gallery/selection/receive
    for (const reqCall of [
      request(app).get('/api/bookings/GS-1023').set('Authorization', `Bearer ${tokens.customer2}`),
      request(app)
        .get('/api/bookings/GS-1023/gallery')
        .set('Authorization', `Bearer ${tokens.customer2}`),
      request(app)
        .put('/api/bookings/GS-1023/gallery/selection')
        .set('Authorization', `Bearer ${tokens.customer2}`)
        .send({ selectedPhotoIds: ['PREV-1023-01'] }),
      request(app)
        .post('/api/bookings/GS-1022/receive')
        .set('Authorization', `Bearer ${tokens.customer2}`)
        .send({}),
    ]) {
      const res = await reqCall;
      assert.equal(res.status, 403);
      assertErrorShape(res.body, { expectedCode: 'FORBIDDEN', expectEmptyFields: true });
    }

    // staff3 unassigned -> 403; tuan assigned -> 200
    for (const path of ['/api/bookings/GS-1023', '/api/bookings/GS-1023/gallery']) {
      const staff3Res = await request(app)
        .get(path)
        .set('Authorization', `Bearer ${tokens.staff3}`);
      assert.equal(staff3Res.status, 403);
      assertErrorShape(staff3Res.body, { expectedCode: 'FORBIDDEN', expectEmptyFields: true });

      const tuanRes = await request(app).get(path).set('Authorization', `Bearer ${tokens.tuan}`);
      assert.equal(tuanRes.status, 200);
    }

    // Role boundaries
    const linhPatch = await request(app)
      .patch('/api/bookings/GS-1021')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({ action: 'cancel', cancelReason: 'Khách tự hủy không được phép.' });
    assert.equal(linhPatch.status, 403);

    const linhLink = await request(app)
      .patch('/api/bookings/GS-1022/final-link')
      .set('Authorization', `Bearer ${tokens.linh}`)
      .send({ finalLink: 'https://drive.gradstudio.test/final/GS-1022' });
    assert.equal(linhLink.status, 403);

    const thaoSelect = await request(app)
      .put('/api/bookings/GS-1023/gallery/selection')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({ selectedPhotoIds: ['PREV-1023-01'] });
    assert.equal(thaoSelect.status, 403);

    const thaoReceive = await request(app)
      .post('/api/bookings/GS-1022/receive')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({});
    assert.equal(thaoReceive.status, 403);

    const saList = await request(app)
      .get('/api/bookings')
      .set('Authorization', `Bearer ${tokens.superadmin}`);
    assert.equal(saList.status, 403);

    const noAuth = await request(app).get('/api/bookings');
    assert.equal(noAuth.status, 401);
  });
});
