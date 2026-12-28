import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { pool, withTransaction } from './pool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

const SEED_TIMESTAMP = '2026-10-01T09:00:00+07:00';
const BCRYPT_ROUNDS = 10;

const HOLD_POLICY =
  'Lịch được giữ sau khi thanh toán cọc 30% thành công và hệ thống kiểm tra lại tài nguyên.';

const DEMO_USERS = [
  {
    id: 'u-linh',
    name: 'Linh',
    email: 'linh@gradstudio.test',
    password: 'linh-demo',
    role: 'customer',
    specialty: null,
  },
  {
    id: 'u-customer2',
    name: 'Khánh',
    email: 'customer2@gradstudio.test',
    password: 'customer2-demo',
    role: 'customer',
    specialty: null,
  },
  {
    id: 'u-thao',
    name: 'Thảo',
    email: 'thao@gradstudio.test',
    password: 'thao-demo',
    role: 'admin',
    specialty: null,
  },
  {
    id: 'u-mai',
    name: 'Mai',
    email: 'mai@gradstudio.test',
    password: 'mai-demo',
    role: 'staff',
    specialty: 'Make-up',
  },
  {
    id: 'u-tuan',
    name: 'Tuấn',
    email: 'tuan@gradstudio.test',
    password: 'tuan-demo',
    role: 'staff',
    specialty: 'Chụp ảnh',
  },
  {
    id: 'u-staff3',
    name: 'Hùng',
    email: 'staff3@gradstudio.test',
    password: 'staff3-demo',
    role: 'staff',
    specialty: 'Chụp ảnh',
  },
  {
    id: 'u-superadmin',
    name: 'Quản trị viên cấp cao',
    email: 'superadmin@gradstudio.test',
    password: 'superadmin-demo',
    role: 'superadmin',
    specialty: null,
  },
];

const SERVICES = [
  {
    id: 'class',
    name: 'Kỷ yếu lớp',
    startingPrice: 350000,
    unit: '/người',
    description: 'Một bộ ảnh chung để cả lớp lưu lại những năm tháng bên nhau.',
    sortOrder: 1,
  },
  {
    id: 'graduation',
    name: 'Tốt nghiệp',
    startingPrice: 1800000,
    unit: '/gói',
    description: 'Ảnh tốt nghiệp cá nhân với lịch make-up và buổi chụp rõ ràng.',
    sortOrder: 2,
  },
  {
    id: 'portrait',
    name: 'Chân dung/CV',
    startingPrice: 690000,
    unit: '/gói',
    description: 'Ảnh chân dung dùng cho CV, hồ sơ nghề nghiệp hoặc portfolio.',
    sortOrder: 3,
  },
];

const PACKAGES = [
  {
    id: 'pkg-grad-premium',
    serviceId: 'graduation',
    name: 'Gói Tốt nghiệp Premium',
    shootType: 'Tốt nghiệp cá nhân',
    durationHours: 2,
    editedPhotosLimit: 30,
    price: 1800000,
    depositRate: 30,
    depositAmount: 540000,
    remainingAmount: 1260000,
    description:
      'Gói chụp tốt nghiệp cá nhân trong 2 giờ, hỗ trợ make-up và chọn tối đa 30 ảnh chỉnh sửa.',
    includes: ['Chụp ảnh 2 giờ', 'Make-up trước buổi chụp', '30 ảnh chỉnh sửa'],
    sortOrder: 1,
  },
  {
    id: 'pkg-class-basic',
    serviceId: 'class',
    name: 'Gói Kỷ yếu lớp Cơ bản',
    shootType: 'Kỷ yếu lớp',
    durationHours: 3,
    editedPhotosLimit: 40,
    price: 350000,
    depositRate: 30,
    depositAmount: 105000,
    remainingAmount: 245000,
    description: 'Gói chụp kỷ yếu lớp cơ bản trong 3 giờ, chọn tối đa 40 ảnh chỉnh sửa.',
    includes: ['Chụp ảnh 3 giờ', '40 ảnh chỉnh sửa'],
    sortOrder: 2,
  },
  {
    id: 'pkg-portrait-cv',
    serviceId: 'portrait',
    name: 'Gói Chân dung/CV Tiêu chuẩn',
    shootType: 'Chân dung/CV',
    durationHours: 1,
    editedPhotosLimit: 10,
    price: 690000,
    depositRate: 30,
    depositAmount: 207000,
    remainingAmount: 483000,
    description: 'Gói chụp chân dung chuyên nghiệp trong 1 giờ, chọn tối đa 10 ảnh chỉnh sửa.',
    includes: ['Chụp ảnh 1 giờ', '10 ảnh chỉnh sửa'],
    sortOrder: 3,
  },
];

const EXTRAS = [
  {
    id: 'ext-makeup',
    name: 'Make-up chuyên nghiệp',
    price: 350000,
    unit: '/lần',
    description: 'Trang điểm và làm tóc trước buổi chụp 60 phút.',
    sortOrder: 1,
  },
  {
    id: 'ext-outfit',
    name: 'Thuê trang phục',
    price: 0,
    unit: '/lần',
    description:
      'Ghi nhận nhu cầu mượn áo/mũ tốt nghiệp theo gói, không tính thêm phí và không kiểm trùng trang phục.',
    sortOrder: 2,
  },
];

const SAMPLE_PHOTOS = [
  {
    id: 'photo-sample-01',
    serviceId: 'graduation',
    title: 'Góc chụp tốt nghiệp tối giản',
    imageUrl: '/api/assets/studio.webp',
    alt: 'Mũ tốt nghiệp xanh coban và cuộn bằng trên bục trắng tại phòng studio ánh sáng tự nhiên',
    sortOrder: 1,
  },
];

const REVIEWS = [
  {
    id: 'rev-01',
    author: 'Khách hàng M.H.',
    packageName: 'Gói Tốt nghiệp Premium',
    rating: 5,
    comment: 'Tư vấn giờ chụp và make-up rõ ràng, chọn ảnh online rất tiện.',
    reviewDate: '2026-10-12',
  },
];

const ROOMS = [{ id: 'room-b', name: 'Phòng B', isActive: true }];

const CONVERSATIONS = [
  {
    id: 'CONV-1024',
    customerId: 'u-linh',
    packageId: 'pkg-grad-premium',
    extraIds: ['ext-makeup'],
    preferredDate: '2026-10-24',
    preferredTime: '09:00',
    status: 'Chưa trả lời',
    lastMessage: 'Mình muốn hỏi lịch chụp tốt nghiệp.',
  },
  {
    id: 'CONV-1023',
    customerId: 'u-linh',
    packageId: 'pkg-grad-premium',
    extraIds: ['ext-makeup'],
    preferredDate: '2026-10-18',
    preferredTime: '09:00',
    status: 'Hoàn thành',
    lastMessage: 'Mình muốn hỏi lịch chụp tốt nghiệp.',
  },
  {
    id: 'CONV-2001',
    customerId: 'u-customer2',
    packageId: 'pkg-grad-premium',
    extraIds: [],
    preferredDate: '2026-10-27',
    preferredTime: '14:00',
    status: 'Hoàn thành',
    lastMessage: 'Mình muốn đặt lịch chụp tốt nghiệp chiều 27/10.',
  },
];

const SEED_BOOKINGS = [
  {
    id: 'GS-1023',
    conversationId: 'CONV-1023',
    customerId: 'u-linh',
    packageId: 'pkg-grad-premium',
    shootType: 'Tốt nghiệp cá nhân',
    editedPhotosLimit: 30,
    price: 1800000,
    depositAmount: 540000,
    remainingAmount: 1260000,
    date: '2026-10-18',
    makeupStart: '13:00',
    makeupEnd: '14:00',
    makeupStaffId: 'u-mai',
    makeupStaffName: 'Mai',
    shootStart: '14:00',
    shootEnd: '16:00',
    photographerId: 'u-tuan',
    photographerName: 'Tuấn',
    roomId: 'room-b',
    roomName: 'Phòng B',
    status: 'Đã đặt lịch',
    paymentStatus: 'Đã cọc 30%',
    finalLink: null,
    cancelReason: null,
    jobStatus: 'Hoàn thành',
    editJobStatus: 'Chưa thực hiện',
    editJobStart: '16:00',
    editJobEnd: '17:00',
  },
  {
    id: 'GS-1022',
    conversationId: null,
    customerId: 'u-linh',
    packageId: 'pkg-grad-premium',
    shootType: 'Tốt nghiệp cá nhân',
    editedPhotosLimit: 30,
    price: 1800000,
    depositAmount: 540000,
    remainingAmount: 1260000,
    date: '2026-10-10',
    makeupStart: '13:00',
    makeupEnd: '14:00',
    makeupStaffId: 'u-mai',
    makeupStaffName: 'Mai',
    shootStart: '14:00',
    shootEnd: '16:00',
    photographerId: 'u-tuan',
    photographerName: 'Tuấn',
    roomId: 'room-b',
    roomName: 'Phòng B',
    status: 'Đã đặt lịch',
    paymentStatus: 'Đã thanh toán đủ',
    finalLink: null,
    cancelReason: null,
    jobStatus: 'Hoàn thành',
    editJobStatus: 'Hoàn thành',
  },
  {
    id: 'GS-1021',
    conversationId: null,
    customerId: 'u-linh',
    packageId: 'pkg-grad-premium',
    shootType: 'Tốt nghiệp cá nhân',
    editedPhotosLimit: 30,
    price: 1800000,
    depositAmount: 540000,
    remainingAmount: 1260000,
    date: '2026-10-28',
    makeupStart: null,
    makeupEnd: null,
    makeupStaffId: null,
    makeupStaffName: null,
    shootStart: '10:00',
    shootEnd: '12:00',
    photographerId: 'u-tuan',
    photographerName: 'Tuấn',
    roomId: 'room-b',
    roomName: 'Phòng B',
    status: 'Đã đặt lịch',
    paymentStatus: 'Đã cọc 30%',
    finalLink: null,
    cancelReason: null,
    jobStatus: 'Chưa thực hiện',
  },
  {
    id: 'GS-2001',
    conversationId: 'CONV-2001',
    customerId: 'u-customer2',
    packageId: 'pkg-grad-premium',
    shootType: 'Tốt nghiệp cá nhân',
    editedPhotosLimit: 30,
    price: 1800000,
    depositAmount: 540000,
    remainingAmount: 1260000,
    date: '2026-10-27',
    makeupStart: null,
    makeupEnd: null,
    makeupStaffId: null,
    makeupStaffName: null,
    shootStart: '14:00',
    shootEnd: '16:00',
    photographerId: 'u-staff3',
    photographerName: 'Hùng',
    roomId: 'room-b',
    roomName: 'Phòng B',
    status: 'Đã đặt lịch',
    paymentStatus: 'Đã cọc 30%',
    finalLink: null,
    cancelReason: null,
    jobStatus: 'Hoàn thành',
  },
];

function formatDateDdMmYyyy(dateStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
  if (!match) {
    return String(dateStr || '').trim();
  }
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function computeReminderTimes(booking, leadHours = 24) {
  const earliest =
    booking.makeupStart && booking.makeupStart < booking.shootStart
      ? booking.makeupStart
      : booking.shootStart;
  const milestoneAt = `${booking.date}T${earliest}:00+07:00`;
  const remindMs = Date.parse(milestoneAt) - leadHours * 3600 * 1000;
  const remindAt = `${new Date(remindMs + 7 * 3600 * 1000).toISOString().slice(0, 19)}+07:00`;
  const dateLabel = formatDateDdMmYyyy(booking.date);
  const message =
    booking.makeupStaffId && booking.makeupStart && booking.makeupEnd
      ? `Nhắc lịch ${booking.id} ngày ${dateLabel}: make-up ${booking.makeupStart}–${booking.makeupEnd} với ${booking.makeupStaffName}, chụp ${booking.shootStart}–${booking.shootEnd} với ${booking.photographerName} tại ${booking.roomName}.`
      : `Nhắc lịch ${booking.id} ngày ${dateLabel}: chụp ${booking.shootStart}–${booking.shootEnd} với ${booking.photographerName} tại ${booking.roomName}.`;

  return {
    id: `N-${booking.id}-REMINDER`,
    title: `Nhắc lịch chụp ${booking.id}`,
    message,
    milestoneAt,
    remindAt,
  };
}

export async function seedDatabase() {
  const schemaSql = await fs.readFile(SCHEMA_PATH, 'utf8');

  // Pre-hash all demo account passwords outside the transaction.
  const hashedUsers = await Promise.all(
    DEMO_USERS.map(async (user) => ({
      ...user,
      passwordHash: await bcrypt.hash(user.password, BCRYPT_ROUNDS),
    })),
  );

  // Ensure schema exists before cleaning and seeding.
  await pool.query(schemaSql);

  await withTransaction(async (client) => {
    await client.query(`
      TRUNCATE TABLE
        booking_photo_selections,
        booking_previews,
        notifications,
        staff_jobs,
        payments,
        schedule_blocks,
        bookings,
        proposals,
        messages,
        conversations,
        system_settings,
        rooms,
        reviews,
        sample_photos,
        extras,
        packages,
        services,
        studio_info,
        users
      RESTART IDENTITY CASCADE
    `);

    // Reset ID sequences to deterministic starting values.
    await client.query(`SELECT setval('seq_conversation_num', 1025, false)`);
    await client.query(`SELECT setval('seq_booking_num', 1024, false)`);
    await client.query(`SELECT setval('seq_message_num', 1, false)`);
    await client.query(`SELECT setval('seq_preview_num', 1, false)`);
    await client.query(`SELECT setval('seq_admin_num', 1, false)`);
    await client.query(`SELECT setval('seq_payment_num', 1, false)`);

    // 1. Users (7 required PA#4 accounts with bcryptjs hashes)
    for (const user of hashedUsers) {
      await client.query(
        `INSERT INTO users (id, name, email, password_hash, role, specialty, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          user.id,
          user.name,
          user.email,
          user.passwordHash,
          user.role,
          user.specialty,
          SEED_TIMESTAMP,
        ],
      );
    }

    // 2. Studio info & settings
    await client.query(
      `INSERT INTO studio_info (id, name, tagline, address, opening_hours, hold_policy)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        1,
        'GradStudio',
        'Studio chụp ảnh tốt nghiệp, kỷ yếu và chân dung chuyên nghiệp.',
        'Phòng B · 128 Nguyễn Văn Cừ, Q.5, TP.HCM',
        '08:00–20:00',
        HOLD_POLICY,
      ],
    );

    await client.query(
      `INSERT INTO system_settings (id, opening_start, opening_end, reminder_hours_before, updated_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [1, '08:00', '20:00', 24, SEED_TIMESTAMP],
    );

    // 3. Catalogue (services, packages, extras, sample photos, reviews)
    for (const svc of SERVICES) {
      await client.query(
        `INSERT INTO services (id, name, starting_price, unit, description, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [svc.id, svc.name, svc.startingPrice, svc.unit, svc.description, svc.sortOrder],
      );
    }

    for (const pkg of PACKAGES) {
      await client.query(
        `INSERT INTO packages (
           id, service_id, name, shoot_type, duration_hours, edited_photos_limit,
           price, deposit_rate, deposit_amount, remaining_amount, description, includes, sort_order
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb, $13)`,
        [
          pkg.id,
          pkg.serviceId,
          pkg.name,
          pkg.shootType,
          pkg.durationHours,
          pkg.editedPhotosLimit,
          pkg.price,
          pkg.depositRate,
          pkg.depositAmount,
          pkg.remainingAmount,
          pkg.description,
          JSON.stringify(pkg.includes),
          pkg.sortOrder,
        ],
      );
    }

    for (const extra of EXTRAS) {
      await client.query(
        `INSERT INTO extras (id, name, price, unit, description, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [extra.id, extra.name, extra.price, extra.unit, extra.description, extra.sortOrder],
      );
    }

    for (const photo of SAMPLE_PHOTOS) {
      await client.query(
        `INSERT INTO sample_photos (id, service_id, title, image_url, alt, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [photo.id, photo.serviceId, photo.title, photo.imageUrl, photo.alt, photo.sortOrder],
      );
    }

    for (const review of REVIEWS) {
      await client.query(
        `INSERT INTO reviews (id, author, package_name, rating, comment, review_date)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          review.id,
          review.author,
          review.packageName,
          review.rating,
          review.comment,
          review.reviewDate,
        ],
      );
    }

    // 4. Studio rooms
    for (const room of ROOMS) {
      await client.query(`INSERT INTO rooms (id, name, is_active) VALUES ($1, $2, $3)`, [
        room.id,
        room.name,
        room.isActive,
      ]);
    }

    // 5. Conversations & seed messages
    for (let i = 0; i < CONVERSATIONS.length; i += 1) {
      const conv = CONVERSATIONS[i];
      await client.query(
        `INSERT INTO conversations (
           id, customer_id, package_id, extra_ids, preferred_date, preferred_time,
           status, last_message, created_at, updated_at
         )
         VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8, $9, $9)`,
        [
          conv.id,
          conv.customerId,
          conv.packageId,
          JSON.stringify(conv.extraIds),
          conv.preferredDate,
          conv.preferredTime,
          conv.status,
          conv.lastMessage,
          SEED_TIMESTAMP,
        ],
      );

      await client.query(
        `INSERT INTO messages (id, conversation_id, sender_id, sender_role, content, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [`MSG-SEED-${i}`, conv.id, conv.customerId, 'customer', conv.lastMessage, SEED_TIMESTAMP],
      );
    }

    // 6. Manual busy block (R1 fixture: Mai busy 08:00-12:00 on 2026-10-24)
    await client.query(
      `INSERT INTO schedule_blocks (
         block_date, start_time, end_time, resource_type, staff_id, room_id, booking_id, reason
       )
       VALUES ($1, $2, $3, 'staff', $4, NULL, NULL, $5)`,
      ['2026-10-24', '08:00', '12:00', 'u-mai', 'Lịch make-up nhóm sáng'],
    );

    // 7. Seed bookings, schedule holds, staff jobs, and reminders
    for (const b of SEED_BOOKINGS) {
      await client.query(
        `INSERT INTO bookings (
           id, conversation_id, customer_id, package_id, shoot_type, edited_photos_limit,
           price, deposit_amount, remaining_amount, booking_date,
           makeup_start, makeup_end, makeup_staff_id,
           shoot_start, shoot_end, photographer_id, room_id,
           status, payment_status, hold_policy, final_link, cancel_reason, created_at, updated_at
         )
         VALUES (
           $1, $2, $3, $4, $5, $6,
           $7, $8, $9, $10,
           $11, $12, $13,
           $14, $15, $16, $17,
           $18, $19, $20, $21, $22, $23, $23
         )`,
        [
          b.id,
          b.conversationId,
          b.customerId,
          b.packageId,
          b.shootType,
          b.editedPhotosLimit,
          b.price,
          b.depositAmount,
          b.remainingAmount,
          b.date,
          b.makeupStart,
          b.makeupEnd,
          b.makeupStaffId,
          b.shootStart,
          b.shootEnd,
          b.photographerId,
          b.roomId,
          b.status,
          b.paymentStatus,
          HOLD_POLICY,
          b.finalLink,
          b.cancelReason,
          SEED_TIMESTAMP,
        ],
      );

      const bookingNumber = b.id.slice(3);

      // Schedule holds for confirmed bookings (Đã đặt lịch)
      if (b.makeupStaffId) {
        await client.query(
          `INSERT INTO schedule_blocks (
             block_date, start_time, end_time, resource_type, staff_id, room_id, booking_id, reason
           )
           VALUES ($1, $2, $3, 'staff', $4, NULL, $5, $6)`,
          [b.date, b.makeupStart, b.makeupEnd, b.makeupStaffId, b.id, `Booking ${b.id}`],
        );

        await client.query(
          `INSERT INTO staff_jobs (
             id, booking_id, staff_id, task_type, title, job_date, start_time, end_time,
             location, status, created_at, updated_at
           )
           VALUES ($1, $2, $3, 'makeup', $4, $5, $6, $7, $8, $9, $10, $10)`,
          [
            `JOB-${bookingNumber}-MAKEUP`,
            b.id,
            b.makeupStaffId,
            'Make-up tốt nghiệp',
            b.date,
            b.makeupStart,
            b.makeupEnd,
            b.roomName,
            b.jobStatus,
            SEED_TIMESTAMP,
          ],
        );
      }

      await client.query(
        `INSERT INTO schedule_blocks (
           block_date, start_time, end_time, resource_type, staff_id, room_id, booking_id, reason
         )
         VALUES ($1, $2, $3, 'staff', $4, NULL, $5, $6)`,
        [b.date, b.shootStart, b.shootEnd, b.photographerId, b.id, `Booking ${b.id}`],
      );

      await client.query(
        `INSERT INTO schedule_blocks (
           block_date, start_time, end_time, resource_type, staff_id, room_id, booking_id, reason
         )
         VALUES ($1, $2, $3, 'room', NULL, $4, $5, $6)`,
        [b.date, b.shootStart, b.shootEnd, b.roomId, b.id, `Booking ${b.id}`],
      );

      await client.query(
        `INSERT INTO staff_jobs (
           id, booking_id, staff_id, task_type, title, job_date, start_time, end_time,
           location, status, created_at, updated_at
         )
         VALUES ($1, $2, $3, 'shoot', $4, $5, $6, $7, $8, $9, $10, $10)`,
        [
          `JOB-${bookingNumber}-SHOOT`,
          b.id,
          b.photographerId,
          'Chụp ảnh tốt nghiệp',
          b.date,
          b.shootStart,
          b.shootEnd,
          b.roomName,
          b.jobStatus,
          SEED_TIMESTAMP,
        ],
      );

      if (b.editJobStatus) {
        await client.query(
          `INSERT INTO staff_jobs (
             id, booking_id, staff_id, task_type, title, job_date, start_time, end_time,
             location, status, created_at, updated_at
           )
           VALUES ($1, $2, $3, 'edit', $4, $5, $6, $7, $8, $9, $10, $10)`,
          [
            `JOB-${bookingNumber}-EDIT`,
            b.id,
            b.photographerId,
            'Chỉnh ảnh tốt nghiệp',
            b.date,
            b.editJobStart || b.shootStart,
            b.editJobEnd || b.shootEnd,
            b.roomName,
            b.editJobStatus,
            SEED_TIMESTAMP,
          ],
        );
      }

      const reminder = computeReminderTimes(b, 24);
      await client.query(
        `INSERT INTO notifications (
           id, booking_id, customer_id, title, message, milestone_at, remind_at,
           email_status, email_sent_at, email_error, created_at, updated_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', NULL, NULL, $8, $8)`,
        [
          reminder.id,
          b.id,
          b.customerId,
          reminder.title,
          reminder.message,
          reminder.milestoneAt,
          reminder.remindAt,
          SEED_TIMESTAMP,
        ],
      );
    }

    // 8. Seed payments
    const seedPayments = [
      {
        id: 'PAY-1023-DEP',
        bookingId: 'GS-1023',
        customerId: 'u-linh',
        type: 'deposit',
        amount: 540000,
        status: 'succeeded',
        checkoutUrl: '/test-payment/PAY-1023-DEP',
        redirectUrl: '/my-bookings?bookingId=GS-1023',
        txnRef: 'PAY-1023-DEP',
        createdAt: '2026-10-15T10:00:00+07:00',
        paidAt: '2026-10-15T10:05:00+07:00',
      },
      {
        id: 'PAY-2001-DEP',
        bookingId: 'GS-2001',
        customerId: 'u-customer2',
        type: 'deposit',
        amount: 540000,
        status: 'succeeded',
        checkoutUrl: '/test-payment/PAY-2001-DEP',
        redirectUrl: '/my-bookings?bookingId=GS-2001',
        txnRef: 'PAY-2001-DEP',
        createdAt: '2026-10-16T10:00:00+07:00',
        paidAt: '2026-10-16T10:05:00+07:00',
      },
    ];

    for (const pay of seedPayments) {
      await client.query(
        `INSERT INTO payments (
           id, booking_id, customer_id, payment_type, amount, status,
           checkout_url, redirect_url, gateway_txn_ref, failure_reason, created_at, paid_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NULL, $10, $11)`,
        [
          pay.id,
          pay.bookingId,
          pay.customerId,
          pay.type,
          pay.amount,
          pay.status,
          pay.checkoutUrl,
          pay.redirectUrl,
          pay.txnRef,
          pay.createdAt,
          pay.paidAt,
        ],
      );
    }

    // 9. Seed previews & photo selections
    const seedPreviews = [
      {
        id: 'PREV-1023-01',
        bookingId: 'GS-1023',
        fileName: 'gs1023-preview-01.jpg',
        mimeType: 'image/jpeg',
        size: 245760,
        imageUrl: '/api/bookings/GS-1023/previews/PREV-1023-01/file',
        uploadedBy: 'u-tuan',
      },
      {
        id: 'PREV-1023-02',
        bookingId: 'GS-1023',
        fileName: 'gs1023-preview-02.jpg',
        mimeType: 'image/jpeg',
        size: 245760,
        imageUrl: '/api/bookings/GS-1023/previews/PREV-1023-02/file',
        uploadedBy: 'u-tuan',
      },
      {
        id: 'PREV-1022-01',
        bookingId: 'GS-1022',
        fileName: 'gs1022-preview-01.jpg',
        mimeType: 'image/jpeg',
        size: 245760,
        imageUrl: '/api/bookings/GS-1022/previews/PREV-1022-01/file',
        uploadedBy: 'u-tuan',
      },
      {
        id: 'PREV-1022-02',
        bookingId: 'GS-1022',
        fileName: 'gs1022-preview-02.jpg',
        mimeType: 'image/jpeg',
        size: 245760,
        imageUrl: '/api/bookings/GS-1022/previews/PREV-1022-02/file',
        uploadedBy: 'u-tuan',
      },
      {
        id: 'PREV-2001-01',
        bookingId: 'GS-2001',
        fileName: 'gs2001-preview-01.jpg',
        mimeType: 'image/jpeg',
        size: 245760,
        imageUrl: '/api/bookings/GS-2001/previews/PREV-2001-01/file',
        uploadedBy: 'u-staff3',
      },
    ];

    for (const prev of seedPreviews) {
      await client.query(
        `INSERT INTO booking_previews (
           id, booking_id, file_name, stored_file_name, mime_type, file_size,
           image_url, uploaded_by, uploaded_at
         )
         VALUES ($1, $2, $3, NULL, $4, $5, $6, $7, $8)`,
        [
          prev.id,
          prev.bookingId,
          prev.fileName,
          prev.mimeType,
          prev.size,
          prev.imageUrl,
          prev.uploadedBy,
          SEED_TIMESTAMP,
        ],
      );
    }

    await client.query(
      `INSERT INTO booking_photo_selections (booking_id, preview_id, selected_at)
       VALUES ($1, $2, $3)`,
      ['GS-1022', 'PREV-1022-01', SEED_TIMESTAMP],
    );
  });
}

const isMain =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMain) {
  seedDatabase()
    .then(async () => {
      console.log(
        'Seed completed successfully (7 demo accounts and GradStudio October 2026 fixtures).',
      );
      await pool.end();
    })
    .catch(async (err) => {
      console.error('Seed failed:', err.message);
      await pool.end().catch(() => {});
      process.exit(1);
    });
}
