# GradStudio PA#4 — Back-end Documentation (`BACKEND.md`)

Express.js + PostgreSQL 17 back-end serving the GradStudio API contract ([`docs/api/README.md`](docs/api/README.md)) with JWT authentication, role/ownership authorization, server-enforced business rules (`R1`–`R9`), security controls (`S1`–`S5`), VNPay Sandbox payment verification, SMTP reminder dispatch, and the rebuilt React SPA (`client/dist/`).

---

## 1. Team

| Student ID | Full Name | Main PA#4 Responsibilities |
|---|---|---|
| `24120218` | Nguyễn Đức Quân | P01 Foundation, PostgreSQL schema & idempotent seed · P03 Auth/JWT, validation, CORS & Catalogue · P04 VNPay Sandbox payments (`R3`, `R4`, `R6`, `R8`) · PR #33 PO staff/edit workflow alignment · P10 Front-end real API integration & `client/dist/` · P14 Submission packaging |
| `24120245` | Trần Lê Đức Việt | P02 PA#4 API contract alignment & PO contract fixes · P05 Chat & Schedule clash-check (`R1`, `R2`, `S1`, `S4`) · P06 Bookings & Gallery (`R2`, `R5`, `R6`, `R7`, `S4`) · P07 Admin accounts & System settings (`S4`, PO #7 Q4/Q13) · P13 `BACKEND.md` |
| `24120486` | Trần Nhật Trường | P08 Staff jobs & secure preview uploads (`S4`, `S5`) · P09 Notifications & SMTP reminder worker (`R9`, `S4`) · P11 Security/contract QA & TDD hardening (PR #32) · PR #36 remaining PO business-rule fixes · P12 Headless Chrome E2E QA |

---

## 2. How to run it

### Prerequisites

- **Node.js `22`** (`engines.node >= 22.0.0`). All server packages in `server/package.json` are pure-JS and install with `--ignore-scripts` (no native `bcrypt`, `sharp`, `better-sqlite3`, or install-time downloads).
- **PostgreSQL `17`** (`postgres:17`), reachable via `DATABASE_URL`.
- **SMTP mail catcher** (e.g., Mailpit) reachable via `SMTP_HOST` / `SMTP_PORT` for reminder emails (`R9`).

### Commands (in `server/`)

```sh
cd server

# 1. Install dependencies strictly without running install scripts
npm ci --ignore-scripts

# 2. Configure environment variables
cp .env.example .env
# Edit .env to set DATABASE_URL, a long random JWT_SECRET, SMTP_*, and VNPay Sandbox values

# 3. Create schema (if absent) and load idempotent starting fixtures
npm run seed

# 4. Start Express API server (listens on PORT across all interfaces, default 3001)
npm start

# 5. Run all HTTP integration tests offline against an empty PostgreSQL database
npm test

# 6. Dispatch due reminder emails via SMTP (idempotent — safe to re-run)
npm run reminders
```

### Serving the rebuilt front end (`client/dist/`)

```sh
cd client
npx vite preview --host 127.0.0.1 --port 4173 --strictPort
```

`client/vite.config.js` proxies relative `/api/*` requests to `http://localhost:3001` in both `npm run dev` and `npx vite preview`.

### Environment variables (`server/.env.example`)

All environment variables are read exclusively by [`server/src/config/env.js`](server/src/config/env.js). No secret fallbacks exist in code.

| Variable | Example / Default | Required | Purpose |
|---|---|---|---|
| `NODE_ENV` | `development` | No | Runtime mode (`development`, `production`, `test`). |
| `PORT` | `3001` | No | TCP port Express listens on (`app.listen(PORT)`), integer `1–65535`. |
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/gradstudio` | **Yes** | PostgreSQL 17 connection URI. Server exits with code `1` if missing. |
| `JWT_SECRET` | `change-me-to-a-long-random-secret` | **Yes** | HS256 signing/verification secret for JWTs. Server exits with code `1` if missing. |
| `APP_NOW` | `2026-10-23T14:00` | No | Fixed reference clock (ISO 8601; timezone-less strings interpreted as `+07:00`) for reminder due checks against October 2026 fixtures. |
| `UPLOAD_DIR` | `uploads` | No | Folder (resolved relative to `server/`, outside `server/src/`) storing uploaded preview images under UUID filenames. |
| `CORS_ORIGIN` | `http://localhost:4173` | No | Explicit comma-separated allowed browser origin(s). Empty disables cross-origin headers; `*` is ignored. |
| `SMTP_HOST` | `localhost` | No | SMTP host (points to Mailpit in local/marking Docker network). |
| `SMTP_PORT` | `1025` | No | SMTP port for `nodemailer`. |
| `SMTP_USER` | *(empty)* | No | Optional SMTP authentication username. |
| `SMTP_PASS` | *(empty)* | No | Optional SMTP authentication password. |
| `MAIL_FROM` | `no-reply@gradstudio.local` | No | Sender address (`From:`) used for reminder emails. |
| `VNP_TMN_CODE` | `DEMO_TMN_CODE` | Payment | VNPay Sandbox merchant terminal code (`marking.env`). |
| `VNP_HASH_SECRET` | `replace-with-vnpay-sandbox-hash-secret` | Payment | VNPay Sandbox HMAC-SHA512 secret key (`marking.env`). |
| `VNP_URL` | `https://sandbox.vnpayment.vn/paymentv2/vpcpay.html` | Payment | VNPay Sandbox checkout URL (`marking.env`). |
| `VNP_RETURN_URL` | `http://localhost:4173/thanh-toan/ket-qua` | Payment | Browser return URL where VNPay redirects after checkout. |

---

## 3. Demo accounts

Created idempotently by [`server/src/db/seed.js`](server/src/db/seed.js). Passwords are hashed with `bcryptjs` (10 salt rounds); only `password_hash` is stored in the `users` table.

| Name in examples | Role | E-mail | Password | User ID | Who / Seeded fixtures |
|---|---|---|---|---|---|
| `linh` | `customer` | `linh@gradstudio.test` | `linh-demo` | `u-linh` | Linh, customer from the brief (`CONV-1024`, `GS-1023`, `GS-1022`, `GS-1021`) |
| `customer2` | `customer` | `customer2@gradstudio.test` | `customer2-demo` | `u-customer2` | Khánh, second customer with own conversation/booking (`CONV-2001`, `GS-2001`) for S4 ownership tests |
| `thao` | `admin` | `thao@gradstudio.test` | `thao-demo` | `u-thao` | Admin Thảo |
| `mai` | `staff` | `mai@gradstudio.test` | `mai-demo` | `u-mai` | Make-up artist, manual busy block `08:00–12:00` on `2026-10-24` |
| `tuan` | `staff` | `tuan@gradstudio.test` | `tuan-demo` | `u-tuan` | Photographer assigned to `GS-1023`, `GS-1022`, `GS-1021` (and default for `GS-1024`) |
| `staff3` | `staff` | `staff3@gradstudio.test` | `staff3-demo` | `u-staff3` | Hùng, staff assigned to `GS-2001` and **not** assigned to `GS-1024`/`GS-1023`/`GS-1021` (for S4 ownership tests) |
| `superadmin` | `superadmin` | `superadmin@gradstudio.test` | `superadmin-demo` | `u-superadmin` | System administrator (`GET/POST /api/admin/accounts`, `GET/PUT /api/admin/settings`) |

---

## 4. Data model

Defined in [`server/src/db/schema.sql`](server/src/db/schema.sql) (19 tables + 6 sequences).

| Table | Primary Key | Main Columns & Key Constraints | Relationships (Foreign Keys) |
|---|---|---|---|
| `users` | `id VARCHAR(40)` | `name`, `email` (unique case-insensitive index `idx_users_email_lower`), `password_hash`, `role` (`customer`/`staff`/`admin`/`superadmin`), `specialty`, `created_at` | Referenced by `conversations`, `messages`, `proposals`, `bookings`, `schedule_blocks`, `payments`, `staff_jobs`, `booking_previews`, `notifications` |
| `studio_info` | `id INTEGER` (`CHECK id = 1`) | `name`, `tagline`, `address`, `opening_hours`, `hold_policy` | Singleton metadata row |
| `services` | `id VARCHAR(40)` | `name`, `starting_price >= 0`, `unit`, `description`, `sort_order` | Parent of `packages`, `sample_photos` |
| `packages` | `id VARCHAR(50)` | `service_id`, `name`, `shoot_type`, `duration_hours > 0`, `edited_photos_limit > 0`, `price > 0`, `deposit_rate` (`1–100`), `deposit_amount`, `remaining_amount` (`CHECK deposit_amount + remaining_amount = price`), `description`, `includes` (`JSONB`) | `service_id → services(id) ON DELETE RESTRICT` |
| `extras` | `id VARCHAR(40)` | `name`, `price >= 0` (`0` per PO), `unit`, `description`, `sort_order` | Referenced by ID in `conversations.extra_ids` / `bookings.extra_ids` |
| `sample_photos` | `id VARCHAR(40)` | `service_id`, `title`, `image_url`, `alt`, `sort_order` | `service_id → services(id) ON DELETE CASCADE` |
| `reviews` | `id VARCHAR(40)` | `author`, `package_name`, `rating` (`1–5`), `comment`, `review_date` | Standalone public catalogue reviews |
| `rooms` | `id VARCHAR(40)` | `name`, `is_active` | Referenced by `proposals`, `bookings`, `schedule_blocks` |
| `system_settings` | `id INTEGER` (`CHECK id = 1`) | `opening_start`, `opening_end` (`HH:mm`, `opening_start < opening_end`), `reminder_hours_before` (`1–168`, default `24`), `updated_at` | Singleton settings row |
| `conversations` | `id VARCHAR(40)` | `customer_id`, `package_id`, `extra_ids` (`JSONB`), `preferred_date`, `preferred_time`, `status` (`Chưa trả lời`/`Đang tư vấn`/`Đã chốt lịch`/`Hoàn thành`), `last_message`, timestamps | `customer_id → users(id) RESTRICT`; `package_id → packages(id) RESTRICT` |
| `messages` | `id VARCHAR(40)` | `conversation_id`, `sender_id`, `sender_role` (`customer`/`admin`), `content` (`1–1000` trimmed chars), `created_at` | `conversation_id → conversations(id) CASCADE`; `sender_id → users(id) RESTRICT` |
| `proposals` | `id VARCHAR(40)` | `conversation_id`, `proposal_date`, optional `makeup_start/end/staff_id` (all-or-none, `makeup_end <= shoot_start`), `shoot_start/end`, `photographer_id`, `room_id`, `note`, `status` (`pending`/`accepted`/`rejected`), `customer_note`, `invalidation_reason`, timestamps | `conversation_id → conversations(id) CASCADE`; `makeup_staff_id`, `photographer_id → users(id) RESTRICT`; `room_id → rooms(id) RESTRICT` |
| `bookings` | `id VARCHAR(40)` | `conversation_id` (`UNIQUE`), `customer_id`, `package_id`, `shoot_type`, `edited_photos_limit`, `price`, `deposit_amount`, `remaining_amount` (`CHECK deposit + remaining = price`), `booking_date`, makeup & shoot slots, `photographer_id`, `room_id`, `status` (`Chờ cọc 30%`/`Đã đặt lịch`/`Hoàn thành`/`Đã hủy`), `payment_status` (`Chờ cọc 30%`/`Đã cọc 30%`/`Đã thanh toán đủ`), `deposit_reserved`, `deposit_clash_reason`, `edit_staff_id`, `extra_ids`, `hold_policy`, `final_link`, `cancel_reason` | `conversation_id → conversations(id) SET NULL`; `customer_id`, `makeup_staff_id`, `photographer_id → users(id) RESTRICT`; `edit_staff_id → users(id)`; `package_id → packages(id) RESTRICT`; `room_id → rooms(id) RESTRICT` |
| `schedule_blocks` | `id SERIAL` | `block_date`, `start_time < end_time`, `resource_type` (`staff`/`room`), `staff_id`, `room_id` (exactly one non-null), `booking_id` (`NULL` for manual busy blocks like Mai `08:00–12:00`), `reason` | `staff_id → users(id) CASCADE`; `room_id → rooms(id) CASCADE`; `booking_id → bookings(id) CASCADE` |
| `payments` | `id VARCHAR(40)` | `booking_id`, `customer_id`, `payment_type` (`deposit`/`remaining`), `amount > 0`, `status` (`pending`/`succeeded`/`failed`), `checkout_url`, `redirect_url`, `gateway_txn_ref` (`UNIQUE`), `gateway_transaction_no`, `gateway_response_code`, `failure_reason`, `expires_at`, `received_after_expiry`, `created_at`, `paid_at` | `booking_id → bookings(id) CASCADE`; `customer_id → users(id) RESTRICT` |
| `staff_jobs` | `id VARCHAR(40)` | `booking_id`, `staff_id`, `task_type` (`makeup`/`shoot`/`edit`), `title`, `job_date`, `start_time < end_time`, `location`, `status` (`Chưa thực hiện`/`Đang thực hiện`/`Hoàn thành`), timestamps | `booking_id → bookings(id) CASCADE`; `staff_id → users(id) RESTRICT` |
| `booking_previews` | `id VARCHAR(40)` | `booking_id`, `file_name` (sanitized display name), `stored_file_name` (UUID filename on disk; `NULL` for seeded fallback previews), `mime_type` (`image/jpeg`/`image/png`), `file_size` (`1–5242880`), `image_url`, `uploaded_by`, `uploaded_at` | `booking_id → bookings(id) CASCADE`; `uploaded_by → users(id) RESTRICT` |
| `booking_photo_selections` | `(booking_id, preview_id)` | Composite primary key, `selected_at` | `booking_id → bookings(id) CASCADE`; `preview_id → booking_previews(id) CASCADE` |
| `notifications` | `id VARCHAR(40)` | `booking_id`, `customer_id`, `title`, `message`, `milestone_at`, `remind_at`, `email_status` (`pending`/`sent`/`failed`), `email_sent_at`, `email_error` (consistency `CHECK` across the 3 fields), partial unique index `idx_notifications_one_pending_per_booking` | `booking_id → bookings(id) CASCADE`; `customer_id → users(id) RESTRICT` |

**Sequences:** `seq_conversation_num` (start `1025`), `seq_booking_num` (start `1024`), `seq_message_num` (start `1`), `seq_preview_num` (start `1`), `seq_admin_num` (start `1`), `seq_payment_num` (start `1`).

**Core entity flow:** `users` → `conversations` (`messages` + `proposals`) → `bookings` (1:1 via `conversation_id`) → `schedule_blocks` + `payments` + `staff_jobs` (`makeup`/`shoot`/`edit`) + `booking_previews` → `booking_photo_selections` + `notifications`.

---

## 5. Rules and checks

Every test in `server/test/` runs offline against an empty PostgreSQL database via `cd server && npm test` (10 test files, 57 tests).

| ID | Rule / Security Flaw | Server Enforcement (Files) | Automated Test(s) (Exact Name) | Standalone Check |
|---|---|---|---|---|
| **R1** | Clash check by person & room (half-open `[start, end)`, `Đã đặt lịch` blocks, `Chờ cọc 30%` does not) | `server/src/services/scheduleService.js`, `server/src/routes/schedule.js`, `server/src/services/bookingService.js`, `server/src/services/chatService.js` | `server/test/chat-schedule-r1-r2.test.js`: `R1 schedule resources and clash-check enforce Mai busy 08:00-12:00, half-open [start, end), opening hours, past dates, and booking status holds`<br>`server/test/p11-security-hardening.test.js`: `R1 schedule clash-check rejects non-staff user IDs as photographer or makeup artist` | [Check R1](#r1--clash-check-by-person-and-room) |
| **R2** | Booking only after customer agrees on proposed slot (`409` before agreement) | `server/src/services/chatService.js`, `server/src/services/bookingService.js`, `server/src/routes/chat.js`, `server/src/routes/bookings.js` | `server/test/chat-schedule-r1-r2.test.js`: `R2 chat flow, PO multi-conversation routing, proposal superseding, and agreement lifecycle`<br>`server/test/bookings-r2-r5-r6-r7.test.js`: `R2 booking creation requires customer agreement, calculates prices server-side (R3), and checks R1` | [Check R2](#r2--booking-only-after-customer-agrees) |
| **R3** | Server decides money (`1.800.000đ`, deposit `540.000đ`, remainder `1.260.000đ`) | `server/src/services/bookingService.js`, `server/src/services/paymentService.js`, `server/src/routes/bookings.js`, `server/src/routes/payments.js` | `server/test/payments-r3-r4-r6-r8.test.js`: `R3 deposit and remainder amounts come from the package`<br>`server/test/bookings-r2-r5-r6-r7.test.js`: `R2 booking creation requires customer agreement, calculates prices server-side (R3), and checks R1` | [Check R3](#r3--server-decides-the-money) |
| **R4** | Deposit holds the slot only after confirmed re-check (jobs + reminder created; clash sets `depositReserved`) | `server/src/services/paymentService.js`, `server/src/services/scheduleService.js`, `server/src/services/bookingService.js` | `server/test/payments-r3-r4-r6-r8.test.js`: `R4 successful deposit re-checks resources, books slot, assigns staff and creates reminder`<br>`server/test/p11-security-hardening.test.js`: `R4 concurrent deposit confirmations on the same slot never double-book staff or room` | [Check R4](#r4--deposit-holds-the-slot-and-only-then) |
| **R5** | Photo choice: owner only, booking previews only, `1..editedPhotosLimit` (`30`), locked after 70% | `server/src/services/bookingService.js`, `server/src/routes/bookings.js` | `server/test/bookings-r2-r5-r6-r7.test.js`: `R5 photo selection enforces owner-only, preview membership, package limit 30, and lock after 70% payment` | [Check R5](#r5--photo-choice) |
| **R6** | Steps in order (70% after shoot + selection; `finalLink` after 70% + `edit` done; `Nhận ảnh` after 70% + `finalLink`) | `server/src/services/paymentService.js`, `server/src/services/bookingService.js`, `server/src/services/staffService.js`, `server/src/routes/bookings.js`, `server/src/routes/payments.js` | `server/test/payments-r3-r4-r6-r8.test.js`: `R6 remainder 70% can only be paid after shoot and photo choice`<br>`server/test/bookings-r2-r5-r6-r7.test.js`: `R6 final-link and receive enforce step order and auto-complete linked conversation`<br>`server/test/staff-uploads-s4-s5.test.js`: `R6 makeup and shoot jobs lock during pending 70% payment and permanently after full payment` · `R6 edit job requires photo selection and full 70% payment to start, and locks after finalLink` | [Check R6](#r6--steps-in-order) |
| **R7** | Changes & cancellations (reschedule re-checks R1; cancel frees blocks & pending reminders) | `server/src/services/bookingService.js`, `server/src/services/scheduleService.js`, `server/src/routes/bookings.js` | `server/test/bookings-r2-r5-r6-r7.test.js`: `R7 reschedule and cancel enforce R1 clash check, opening hours, active payment lock, shoot-status lock, depositReserved recovery, and resource release` | [Check R7](#r7--changes-and-cancellations) |
| **R8** | Real payment gateway sandbox (HMAC-SHA512 verified, forged/tampered rejected, idempotent confirmation) | `server/src/services/paymentGateway.js`, `server/src/services/paymentService.js`, `server/src/routes/payments.js` | `server/test/payments-r3-r4-r6-r8.test.js`: `R8 gateway confirmation rejects tampered results and is idempotent`<br>`server/test/p11-security-hardening.test.js`: `R8 payment creation ignores untrusted X-Forwarded-For and failed confirmation rejects conflicting replay` | [Check R8](#r8--real-payment-gateway-sandbox) |
| **R9** | Reminder emails via SMTP (no duplicates on re-run, cancelled bookings skipped, visible in account) | `server/src/services/reminderService.js`, `server/src/jobs/reminders.js`, `server/src/routes/notifications.js` | `server/test/reminders-r9.test.js`: `R9 sends due reminder email once via SMTP, syncs notifications, and skips cancelled bookings` · `R9 records sanitized emailError when SMTP fails and GET notifications stays read-only`<br>`server/test/admin-s4.test.js`: `R9 and PO #7 Q4/Q13 updating settings preserves existing reminders and existing bookings while applying to future reschedules` | [Check R9](#r9--reminder-emails) |
| **S1** | No SQL/NoSQL injection (100% `$1, $2` parameterized queries, strict allow-lists) | `server/src/db/pool.js`, `server/src/middleware/validate.js`, `server/src/services/*.js` | `server/test/auth-security.test.js`: `S1 login and catalogue resist SQL and NoSQL injection`<br>`server/test/chat-schedule-r1-r2.test.js`: `S1 chat and schedule query filters reject SQL injection and enforce strict allow-list` | [Check S1](#s1--no-query-built-from-strings) |
| **S2** | No secrets in code or Git; fail fast when `JWT_SECRET` is missing | `server/src/config/env.js`, `server/.env.example`, `.gitignore` | `server/test/auth-security.test.js`: `S2 server refuses to start without JWT_SECRET`<br>`server/test/p11-security-hardening.test.js`: `S2 every environment variable read by config/env.js is documented in .env.example` | [Check S2](#s2--no-secret-in-code-or-git) |
| **S3** | No open CORS (`*` or reflected arbitrary `Origin`) | `server/src/middleware/cors.js`, `server/src/app.js` | `server/test/auth-security.test.js`: `S3 rejects untrusted Origin header` | [Check S3](#s3--no-open-cors) |
| **S4** | Strict ownership & role checks across all protected endpoints and preview files | `server/src/middleware/auth.js`, `server/src/services/bookingService.js`, `chatService.js`, `paymentService.js`, `staffService.js`, `uploadService.js`, `adminService.js`, `reminderService.js` | `server/test/bookings-r2-r5-r6-r7.test.js`: `S4 bookings and gallery enforce customer ownership, staff assignment, and admin-only mutations`<br>`server/test/chat-schedule-r1-r2.test.js`: `S4 chat and schedule enforce strict customer ownership and role boundaries`<br>`server/test/payments-r3-r4-r6-r8.test.js`: `S4 customer2 cannot initiate or confirm payment for GS-1024`<br>`server/test/staff-uploads-s4-s5.test.js`: `S4 staff jobs list and update enforce staff ownership and role boundaries` · `S4 preview upload and file download enforce booking ownership and authentication`<br>`server/test/admin-s4.test.js`: `S4 superadmin-only admin accounts enforce role guard, bcryptjs hashing, case-insensitive duplicate 409, and ignore client role elevation` · `S4 system settings enforce superadmin-only writes, admin/superadmin reads, and validation rules`<br>`server/test/reminders-r9.test.js`: `S4 notifications endpoint enforces customer ownership, role guard and strict query validation`<br>`server/test/p11-security-hardening.test.js`: `S4 admin settings rejects unknown fields while preserving superadmin-only access` | [Check S4](#s4--strict-ownership-and-role-checks) |
| **S5** | Safe file uploads (size limit, magic bytes, UUID filename, path containment, image `Content-Type`) | `server/src/services/uploadService.js`, `server/src/routes/staff.js`, `server/src/routes/assets.js` | `server/test/staff-uploads-s4-s5.test.js`: `S5 preview upload enforces magic bytes, size limit, safe UUID storage and image content-type`<br>`server/test/po-alignment.test.js`: `S5 public catalogue sample asset /api/assets/studio.webp serves image/webp and blocks traversal` | [Check S5](#s5--safe-file-uploads) |

> Additional PO alignment test suites run automatically by `npm test`: `server/test/po-alignment.test.js` (9 tests) and `server/test/po-remaining-fixes.test.js` (8 tests).

---

### Standalone Checks (Each Runs Independently on a Fresh `npm run seed`)

All HTTP examples use the same `{{token:<name>}}` convention as `docs/api/*.md`.

#### R1 — Clash check by person and room

```http
POST /api/schedule/clash-check
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "date": "2026-10-24",
  "makeupStart": "08:00",
  "makeupEnd": "09:00",
  "makeupStaffId": "u-mai",
  "shootStart": "09:00",
  "shootEnd": "11:00",
  "photographerId": "u-tuan",
  "roomId": "room-b"
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "hasClash": true,
  "outsideOpeningHours": false,
  "summary": "Trùng lịch ngày 2026-10-24: Mai bận 08:00–12:00 (Lịch make-up nhóm sáng).",
  "conflicts": [
    {
      "resourceType": "staff",
      "resourceId": "u-mai",
      "resourceName": "Mai",
      "busyStart": "08:00",
      "busyEnd": "12:00",
      "reason": "Mai bận 08:00–12:00 (Lịch make-up nhóm sáng)."
    }
  ],
  "suggestedSlots": [
    {
      "date": "2026-10-24",
      "makeupStart": "13:00",
      "makeupEnd": "14:00",
      "shootStart": "14:00",
      "shootEnd": "16:00",
      "label": "Make-up 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B"
    }
  ]
}
```

Free afternoon slot (`hasClash: false`):

```http
POST /api/schedule/clash-check
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "date": "2026-10-24",
  "makeupStart": "13:00",
  "makeupEnd": "14:00",
  "makeupStaffId": "u-mai",
  "shootStart": "14:00",
  "shootEnd": "16:00",
  "photographerId": "u-tuan",
  "roomId": "room-b"
}
```

Returns `200 OK` with `"hasClash": false`, `"conflicts": []`, `"suggestedSlots": []`.

#### R2 — Booking only after customer agrees

1. Refused before agreement (`CONV-1024` is seeded in `Chưa trả lời`):

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "conversationId": "CONV-1024" }
```

Returns `409 Conflict`: `error.code = "CONFLICT"`, `error.message = "Không thể tạo booking vì khách hàng chưa đồng ý khung giờ đề xuất trong hội thoại."`.

2. Propose slot, customer agrees, then create `GS-1024`:

```http
POST /api/conversations/CONV-1024/proposal
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "date": "2026-10-24",
  "makeupStart": "13:00",
  "makeupEnd": "14:00",
  "makeupStaffId": "u-mai",
  "shootStart": "14:00",
  "shootEnd": "16:00",
  "photographerId": "u-tuan",
  "roomId": "room-b",
  "note": "Make-up 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B."
}
```

```http
POST /api/conversations/CONV-1024/proposal/respond
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{
  "decision": "accepted",
  "note": "Linh đồng ý khung giờ 13:00–16:00 ngày 24/10 nhé."
}
```

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "conversationId": "CONV-1024" }
```

Returns `201 Created` with `booking.id = "GS-1024"`, `booking.conversationId = "CONV-1024"`, `booking.status = "Chờ cọc 30%"`, `booking.paymentStatus = "Chờ cọc 30%"`.

#### R3 — Server decides the money

Prerequisites: run the proposal → accept → `POST /api/bookings` steps from **R2** to create `GS-1024` (`price = 1800000`, `depositAmount = 540000`, `remainingAmount = 1260000`).

Client attempt to override `amount` is refused:

```http
POST /api/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{
  "bookingId": "GS-1024",
  "type": "deposit",
  "amount": 1000
}
```

Returns `400 Bad Request` (`VALIDATION_ERROR`, `fields.amount = "Không được phép tự truyền số tiền thanh toán."`).

Valid initiation without `amount`:

```http
POST /api/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{
  "bookingId": "GS-1024",
  "type": "deposit"
}
```

Returns `201 Created` with `payment.amount = 540000` (and `vnp_Amount=54000000` in the signed `checkoutUrl`).

#### R4 — Deposit holds the slot, and only then

A valid signed VNPay confirmation can only be generated by the VNPay Sandbox gateway (or the server's `VNP_HASH_SECRET`).

- **Live API check:** Initiate `GS-1024` (via **R2** + **R3**), confirm `GET /api/bookings/GS-1024` stays `status = "Chờ cọc 30%"` (slot not yet held), and confirm `GET /api/notifications?bookingId=GS-1024` returns `notifications: []` before payment succeeds.
- **Full positive & clash-on-confirm verification:** Verified by `npm test` (`payments-r3-r4-r6-r8.test.js` — `R4 successful deposit re-checks resources, books slot, assigns staff and creates reminder` and `p11-security-hardening.test.js` — `R4 concurrent deposit confirmations on the same slot never double-book staff or room`), plus live VNPay Sandbox checkout using `marking.env` (`checks/pa4-e2e-qa.md`).

#### R5 — Photo choice

On fresh seed, `GS-1023` has previews `PREV-1023-01`, `PREV-1023-02` (`editedPhotosLimit = 30`).

1. Non-owner rejected:

```http
PUT /api/bookings/GS-1023/gallery/selection
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{ "selectedPhotoIds": ["PREV-1023-01"] }
```

Returns `403 Forbidden`.

2. Foreign preview rejected (`PREV-2001-01` belongs to `GS-2001`):

```http
PUT /api/bookings/GS-1023/gallery/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "selectedPhotoIds": ["PREV-2001-01"] }
```

Returns `400 Bad Request` (`VALIDATION_ERROR`, `fields.selectedPhotoIds` — preview does not belong to `GS-1023`). Selecting more than `editedPhotosLimit` (`30`) previews returns `409 Conflict` (verified in `bookings-r2-r5-r6-r7.test.js`).

3. Valid owner selection:

```http
PUT /api/bookings/GS-1023/gallery/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "selectedPhotoIds": ["PREV-1023-01"] }
```

Returns `200 OK` with `"selectedPhotoIds": ["PREV-1023-01"]`.

#### R6 — Steps in order

1. Paying 70% before selecting photos on `GS-1023` is refused:

```http
POST /api/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "bookingId": "GS-1023", "type": "remaining" }
```

Returns `409 Conflict`.

2. Attaching `finalLink` before 70% payment & completed `edit` job is refused:

```http
PATCH /api/bookings/GS-1023/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "finalLink": "https://drive.gradstudio.test/final/GS-1023" }
```

Returns `409 Conflict`.

3. Completing `GS-1022` (seeded `Đã thanh toán đủ` with `JOB-1022-EDIT = Hoàn thành`):

```http
PATCH /api/bookings/GS-1022/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "finalLink": "https://drive.gradstudio.test/final/GS-1022" }
```

```http
POST /api/bookings/GS-1022/receive
Authorization: Bearer {{token:linh}}
```

Both return `200 OK`; `GS-1022` transitions to `status = "Hoàn thành"`.

#### R7 — Changes and cancellations

1. Rescheduling `GS-1021` (`2026-10-28`, `10:00–12:00`) onto Mai's busy slot (`2026-10-24`, `09:00`) is refused with `409 Conflict` naming Mai and `08:00–12:00`:

```http
PATCH /api/bookings/GS-1021
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "action": "reschedule",
  "date": "2026-10-24",
  "makeupStart": "08:00",
  "makeupEnd": "09:00",
  "makeupStaffId": "u-mai",
  "shootStart": "09:00",
  "shootEnd": "11:00",
  "photographerId": "u-tuan",
  "roomId": "room-b"
}
```

2. Cancelling `GS-1021` frees its schedule blocks and pending reminder:

```http
PATCH /api/bookings/GS-1021
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "action": "cancel",
  "cancelReason": "Khách hàng bận đột xuất, hủy lịch."
}
```

Returns `200 OK` with `booking.status = "Đã hủy"`.

#### R8 — Real payment gateway sandbox

1. Forged `vnp_SecureHash` is rejected (cannot produce a valid hash without `VNP_HASH_SECRET`):

```http
POST /api/payments/PAY-1023-DEP/confirm
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{
  "gatewayParams": {
    "vnp_TxnRef": "PAY-1023-DEP",
    "vnp_Amount": "54000000",
    "vnp_ResponseCode": "00",
    "vnp_TransactionStatus": "00",
    "vnp_SecureHash": "0000000000000000000000000000000000000000000000000000000000000000"
  }
}
```

Returns `400 Bad Request` (`error.code = "INVALID_SIGNATURE"`).

2. Missing `gatewayParams` returns `400 Bad Request` (`VALIDATION_ERROR`).
3. Full signed confirmation, tampered-amount refusal, late-expiry refusal (`receivedAfterExpiry = true`), failed-payment no-op, and idempotent duplicate confirmation are verified by `payments-r3-r4-r6-r8.test.js`, `p11-security-hardening.test.js`, and live sandbox testing via `marking.env` (see Section 8).

#### R9 — Reminder emails

1. Check reminder listed in customer's account:

```http
GET /api/notifications?bookingId=GS-1023
Authorization: Bearer {{token:linh}}
```

Returns `200 OK` with `{ "notifications": [ ... ] }`.

2. Run reminder dispatcher twice (with `APP_NOW=2026-10-23T14:00` and SMTP pointing to Mailpit):

```sh
cd server
npm run reminders
npm run reminders
```

First run sends due reminders once via SMTP (naming booking ID, `DD/MM/YYYY` date, earliest milestone time, and location) and marks `email_status = 'sent'`; second run prints `Checked 0 due reminder(s): sent=0, failed=0` and sends no duplicates. Cancelled bookings are skipped.

#### S1 — No query built from strings

```http
POST /api/auth/login
Content-Type: application/json

{ "email": "' OR '1'='1", "password": "'; DROP TABLE users; --" }
```

```http
GET /api/bookings?status=' OR '1'='1
Authorization: Bearer {{token:linh}}
```

```http
POST /api/auth/login
Content-Type: application/json

{ "email": { "$ne": null }, "password": { "$ne": null } }
```

All return `400` or `401` in the standard error shape — never `500` and never leak rows.

#### S2 — No secret in code or Git

```sh
# 1. Confirm no .env files or real secrets appear in Git history across all branches
git log --all --full-history --stat -- "*.env" "marking.env"
git grep -n "JWT_SECRET" server/src/

# 2. Confirm server exits immediately without JWT_SECRET
cd server && JWT_SECRET="" node src/index.js
```

Expected: no committed `.env`/`marking.env` files, `env.js` reads `JWT_SECRET` with no fallback, and `JWT_SECRET="" node src/index.js` exits with code `1` printing `[env] Configuration error: JWT_SECRET is required and must not be empty.`.

#### S3 — No open CORS

```sh
curl -i -H "Origin: http://attacker.example" http://localhost:3001/api/catalogue
```

Expected: no `Access-Control-Allow-Origin: *` and no `Access-Control-Allow-Origin: http://attacker.example` header in the response.

#### S4 — Strict ownership and role checks

All requests below run directly on a fresh `npm run seed` (using seeded `GS-1023`, `CONV-1024`, `JOB-1021-SHOOT`, `PREV-1023-01`; the same `403` holds for `GS-1024` after running **R2**):

1. `customer2` reading Linh's booking & conversation (`403 Forbidden`):

```http
GET /api/bookings/GS-1023
Authorization: Bearer {{token:customer2}}
```

```http
GET /api/conversations/CONV-1024
Authorization: Bearer {{token:customer2}}
```

2. `customer2` initiating payment or choosing photos on Linh's booking (`403 Forbidden`):

```http
POST /api/payments
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{ "bookingId": "GS-1023", "type": "remaining" }
```

```http
PUT /api/bookings/GS-1023/gallery/selection
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{ "selectedPhotoIds": ["PREV-1023-01"] }
```

3. `staff3` updating unassigned job or uploading previews (`403 Forbidden`):

```http
PATCH /api/staff/jobs/JOB-1021-SHOOT
Authorization: Bearer {{token:staff3}}
Content-Type: application/json

{ "status": "Đang thực hiện" }
```

```http
POST /api/bookings/GS-1023/previews
Authorization: Bearer {{token:staff3}}
```

4. `linh` calling Admin booking mutations (`403 Forbidden`):

```http
POST /api/bookings
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "conversationId": "CONV-1024" }
```

```http
PATCH /api/bookings/GS-1021
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "action": "cancel", "cancelReason": "Khách hàng tự gọi API hủy." }
```

```http
PATCH /api/bookings/GS-1022/final-link
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "finalLink": "https://drive.gradstudio.test/final/GS-1022" }
```

5. `thao` (Admin) calling Superadmin routes (`403 Forbidden`):

```http
POST /api/admin/accounts
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "name": "Admin Mới", "email": "newadmin@gradstudio.test", "password": "password123" }
```

```http
PUT /api/admin/settings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "openingStart": "08:00", "openingEnd": "20:00", "reminderHoursBefore": 12 }
```

6. Opening a preview file without token (`401 Unauthorized`) or as `customer2` (`403 Forbidden`):

```http
GET /api/bookings/GS-1023/previews/PREV-1023-01/file
```

```http
GET /api/bookings/GS-1023/previews/PREV-1023-01/file
Authorization: Bearer {{token:customer2}}
```

7. Scoped lists: `GET /api/bookings` as `customer2` returns only `GS-2001`; `GET /api/staff/jobs` as `staff3` returns only `GS-2001` jobs.

#### S5 — Safe file uploads

Prerequisite: complete `JOB-1021-SHOOT` on fresh seed:

```http
PATCH /api/staff/jobs/JOB-1021-SHOOT
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Hoàn thành" }
```

1. Oversized file (`5,242,881` bytes = 1 byte over 5 MiB) → `400 VALIDATION_ERROR`, nothing stored:

```sh
curl -i -X POST http://localhost:3001/api/bookings/GS-1021/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "file=@too-large.png;type=image/png"
```

2. Spoofed HTML file renamed `photo.jpg` with `image/jpeg` → `400 VALIDATION_ERROR` (magic bytes rejected), nothing stored:

```sh
printf '<html><script>alert(1)</script></html>' > photo.jpg
curl -i -X POST http://localhost:3001/api/bookings/GS-1021/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "file=@photo.jpg;type=image/jpeg"
```

3. Real JPEG with path-traversal filename `../../index.js` → `201 Created`, stored under a server-generated UUID filename inside `UPLOAD_DIR`, and served back as `image/jpeg` with `X-Content-Type-Options: nosniff`:

```sh
curl -i -X POST http://localhost:3001/api/bookings/GS-1021/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "file=@valid.jpg;filename=../../index.js;type=image/jpeg"
```

---

## 6. Uploads

- **Endpoint:** `POST /api/bookings/:id/previews` (`multipart/form-data`, single field named `file`; extra body fields are rejected with `400`).
- **Accepted types & magic-byte validation:** Only real **JPEG** (`FF D8 FF`) and **PNG** (`89 50 4E 47 0D 0A 1A 0A`) validated from the file buffer's magic bytes in [`server/src/services/uploadService.js`](server/src/services/uploadService.js) — ignoring filename extensions and declared `Content-Type` when they contradict or spoof the binary signature.
- **Size limit:** `1` byte minimum, **`5 MiB` (`5,242,880` bytes)** maximum (`MAX_PREVIEW_BYTES`). Refused files return `400 VALIDATION_ERROR` in the standard error shape and are never left on disk (if the DB insert fails after write, the temp file is immediately unlinked).
- **Storage location:** Local directory configured by `UPLOAD_DIR` (default `server/uploads`, outside `server/src/`). Accepted files are saved under `crypto.randomUUID()` + `.jpg`/`.png` with strict path-containment verification (`resolveSafeUploadPath`). Metadata is persisted in `booking_previews`.
- **Who may upload:** `admin`, or `staff` assigned to at least one `staff_jobs` row on that booking (requires `shoot` job `Hoàn thành` and booking payment `Đã cọc 30%` or `Đã thanh toán đủ`).
- **Who may open preview files (`GET /api/bookings/:id/previews/:previewId/file`):** Requires Bearer JWT (`401` if unauthenticated); allows only the booking's owning `customer`, assigned `staff`, or `admin` (`403` for `customer2`, unassigned `staff3`, `superadmin`). Served with verified `Content-Type: image/jpeg` or `image/png`, `X-Content-Type-Options: nosniff`, and `Cache-Control: private, no-store` (never as HTML).
- **Public sample asset:** `GET /api/assets/studio.webp` serves the static allowlisted catalogue photo (`image/webp`, `X-Content-Type-Options: nosniff`) from `server/src/assets/` and rejects any other filename/traversal with `404`.

---

## 7. Sign-in

- **Server authentication:** `POST /api/auth/login` verifies passwords against `bcryptjs` hashes (10 rounds) with a dummy hash compare on unknown email so wrong password and unknown email return the exact same `401 INVALID_CREDENTIALS` response (`"Email hoặc mật khẩu không chính xác."`).
- **JWT format & verification:** Signed with `HS256` and `env.JWT_SECRET` (`exp = 12h`, within the 24h limit) in [`server/src/services/authService.js`](server/src/services/authService.js). Protected routes verify tokens strictly with `jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] })` in [`server/src/middleware/auth.js`](server/src/middleware/auth.js), rejecting missing, expired, tampered, wrong-secret, or `alg: none` tokens with `401`. Authorization always reads `req.user.role` from the verified token — never from `req.body`.
- **Where the front end keeps the token:** In `localStorage` under `gradstudio.auth.token` (with the cached user profile under `gradstudio.auth.user`), managed by [`client/src/context/AuthContext.jsx`](client/src/context/AuthContext.jsx) and attached as `Authorization: Bearer <token>` by [`client/src/api/client.js`](client/src/api/client.js).
- **Why this choice:**
  1. Survives full-page external navigation to VNPay Sandbox (`sandbox.vnpayment.vn`) and back to `http://localhost:4173/thanh-toan/ket-qua` without cross-site `SameSite` cookie issues.
  2. Matches the stateless `Authorization: Bearer` header contract in `docs/api/README.md` cleanly across Vite dev/preview proxies.
  3. Enables authenticated `fetch` → `blob:` URL rendering for protected preview images (`ProtectedImage.jsx`) with `URL.revokeObjectURL` cleanup on unmount.
  4. **XSS trade-off mitigations:** React escapes all rendered text (no `dangerouslySetInnerHTML`), Admin `finalLink` URLs are checked with `isSafeHttpUrl`, JWT lifetime is bounded (`12h`), and `GET /api/auth/me` re-validates the stored token on app mount.
- **Sign-out & `401` expiry:** `logout()` calls `POST /api/auth/logout` (best-effort), removes both `localStorage` keys, and redirects to `/login`. Any `401` response for the active session token (including after restarting the server with a rotated `JWT_SECRET`) clears both keys, redirects to `/login`, and shows `"Phiên đăng nhập đã hết hạn hoặc không còn hợp lệ. Vui lòng đăng nhập lại."` (or the server's `401` message).

---

## 8. Payments and reminders

### Payment gateway (VNPay Sandbox — `R8`)

- **Gateway:** **VNPay Sandbox** (`vnp_Version=2.1.0`, HMAC-SHA512).
- **Sandbox host (for marker proxy allowlist):** `sandbox.vnpayment.vn`
  - Checkout URL: `https://sandbox.vnpayment.vn/paymentv2/vpcpay.html`
  - Return URL: `http://localhost:4173/thanh-toan/ket-qua`
- **Test card (VNPay NCB domestic sandbox card):**
  - Bank: `NCB`
  - Card number: `9704198526191432198`
  - Cardholder: `NGUYEN VAN A`
  - Issue date: `07/15`
  - OTP: `123456`
- **Credentials:** Provided via `marking.env` attached beside the submission zip (never committed to Git), using keys `VNP_TMN_CODE`, `VNP_HASH_SECRET`, `VNP_URL`, `VNP_RETURN_URL`.
- **How the server confirms payments (no IPN/webhook required):**
  1. `POST /api/payments` computes `amount` strictly from the booking (`R3`), sets a **15-minute** session expiry (`expiresAt`, matching `vnp_ExpireDate`), and returns a signed `checkoutUrl`.
  2. When VNPay redirects the browser back to `/thanh-toan/ket-qua`, [`client/src/screens/PaymentResult.jsx`](client/src/screens/PaymentResult.jsx) sends the full query parameter map as `gatewayParams` to `POST /api/payments/:id/confirm`.
  3. [`server/src/services/paymentGateway.js`](server/src/services/paymentGateway.js) & [`server/src/services/paymentService.js`](server/src/services/paymentService.js) verify the `HMAC-SHA512` signature via `crypto.timingSafeEqual`, verify `vnp_TxnRef`, and verify `Number(vnp_Amount) === payment.amount * 100` (`R3`). Unsigned URL params like `?status=success` are rejected.
  4. Inside a PostgreSQL transaction protected by per-date `pg_advisory_xact_lock` + `FOR UPDATE`:
     - **Valid & free deposit slot (`R4`):** marks payment `succeeded`, sets booking `Đã đặt lịch` / `Đã cọc 30%`, creates `schedule_blocks`, creates 3 `staff_jobs` (`makeup` if booking includes makeup, `shoot`, and `edit`), and schedules a pending reminder using `system_settings.reminder_hours_before`.
     - **Valid deposit but slot taken (`R4`):** records payment `succeeded`, keeps booking `Chờ cọc 30%` with `depositReserved = true` and `depositClashReason` (no blocks/jobs/reminders created), returns `409`.
     - **Verified after 15-minute expiry (`R8`):** marks payment `failed` with `receivedAfterExpiry = true`, leaves booking unchanged, returns `409`.
     - **Duplicate confirmation (`R8`):** identical replays return `200` idempotently without duplicating jobs/reminders; conflicting replays return `409`.

### Reminder emails (SMTP — `R9`)

- **How reminders go out:** CLI command **`npm run reminders`** in `server/` (`node src/jobs/reminders.js` → `sendDueReminders()` in [`server/src/services/reminderService.js`](server/src/services/reminderService.js)). There is no background polling daemon; re-running the command is completely idempotent.
- **Clock & SMTP configuration:** Compares `notifications.remind_at <= APP_NOW` (timezone-less strings parsed as `+07:00`). Sends email via `nodemailer` using `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM` (Mailpit in marking).
- **Content & guarantees:** Email and account notification (`GET /api/notifications`) both name the booking ID, `DD/MM/YYYY` date, earliest milestone time (make-up if present, otherwise shoot), staff, and room. Cancelled (`Đã hủy`) and completed (`Hoàn thành`) bookings receive no reminders. Already-sent reminders (`email_status = 'sent'`) are never sent twice; SMTP errors persist a sanitized `email_error` with `email_status = 'failed'`.

---

## 9. Product owner decisions

The backend and contracts incorporate the following Product Owner rulings from the course `#WAD2431` Q&A threads (archived locally in the team's `CÂU HỎI NGHIỆP VỤ.txt` log). Direct Facebook `#WAD2431` post permalinks were not captured in the local archive and can be inserted in the *Source / Link* column before final packaging if needed.

| Thread / Ref | Source / Link | Decision Adopted |
|---|---|---|
| **PO #1 Q1–Q2 · PO #3 Q1–Q2** | `#WAD2431` PO Q&A thread #1 & #3 *(permalink not archived locally)* | Lock `makeup` and `shoot` jobs at `Hoàn thành` (`409` with `HH:MM`) while an unexpired pending 70% payment exists; evaluate payment expiry strictly at server verification time and flag late verified captures as `receivedAfterExpiry = true` (excluded from paid amounts). |
| **PO #2 Q1–Q3** | `#WAD2431` PO Q&A thread #2 *(permalink not archived locally)* | Block creating a duplicate payment while an unexpired `pending` payment exists for the same booking & type (`409` with `HH:MM`); keep `Chờ cọc 30%` + `depositReserved = true` + `depositClashReason` (with VND amount) on R4 slot clash; expose `lateReceivedAmount` on Admin booking detail. |
| **PO #3 Q3 · PO #7 Q5–Q6** | `#WAD2431` PO Q&A threads #3 & #7 *(permalink not archived locally)* | Each customer has at most one open unbooked conversation; changing date, time, package, or make-up invalidates an agreed proposal (reverts to `Đang tư vấn`, blocking `POST /api/bookings`); adding `ext-outfit` alone keeps the agreed slot and preserves existing `ext-makeup`. |
| **PO #4 Q1–Q2 · PO #5 Q1–Q2** | `#WAD2431` PO Q&A threads #4 & #5 *(permalink not archived locally)* | Reminders and emails share the same message format (`DD/MM/YYYY` + earliest milestone); extras (`ext-makeup`, `ext-outfit`) add `0đ` to package price and outfits are not clash-checked; bookings without makeup skip creating a `makeup` job and anchor reminders to `shootStart`. |
| **PO #7 Q1–Q4, Q7–Q13** | `#WAD2431` PO Q&A thread #7 *(permalink not archived locally)* | Admin reschedule recovers `depositReserved` bookings without re-paying; active pending payments block reschedule/cancel (`409` with `HH:MM`); half-open `[start, end)` intervals, opening hours enforced with Vietnamese weekday names, past dates allowed (`2026-10-24`), changing `openingHours` preserves existing bookings; reschedule blocked once `shoot` starts/finishes; staff jobs allow free 3-status transitions with two locks (`makeup`/`shoot` locked after 70%, `edit` unlocked only after selection + 70% and locked after `finalLink`); 3 jobs (`makeup` if applicable, `shoot`, `edit` with optional `editStaffId`) created on `Đã đặt lịch`; `finalLink` requires `Đã thanh toán đủ` **and** `edit` `Hoàn thành`; `1..editedPhotosLimit` photo selection locks after 70%; reschedule preserves `sent` reminders and creates a new `pending` reminder; changing `reminderHoursBefore` affects only future confirmations/reschedules. |
| **PO #8 Q1–Q10** | `#WAD2431` PO Q&A thread #8 *(permalink not archived locally)* | Superadmin lists and creates Admin accounts only (no edit/delete); cancelling keeps `staff_jobs` visible (`bookingStatus = 'Đã hủy'`, locked) and keeps `conversation.status = 'Đã chốt lịch'`; `POST /api/bookings/:id/receive` auto-completes the linked conversation to `Hoàn thành`; catalogue guarantees at least one package per service (`pkg-class-basic`, `pkg-grad-premium`, `pkg-portrait-cv`). |

---

## 10. Not done

All **35 API endpoints** documented in `docs/api/01..09*.md` (plus `GET /api/health`), all business rules (`R1`–`R9`), all security controls (`S1`–`S5`), and the full `G1–G11` real-API E2E walkthrough are implemented and verified (latest QA evidence: [`checks/pa4-security-contract-qa.md`](checks/pa4-security-contract-qa.md) and [`checks/pa4-e2e-qa.md`](checks/pa4-e2e-qa.md)).

Minor non-blocking items and known scope boundaries:

- **No `favicon.ico` in `client/public/`:** Browser requests to `/favicon.ico` return a benign `404` in DevTools during preview; zero functional impact.
- **CLI reminder runner (no background cron daemon):** Reminder emails are dispatched by running `npm run reminders` in `server/` (supported directly by the PA#4 rubric).
- **No automated payment refund tracking:** Refunds for cancelled bookings, `depositReserved` cancellations, or `receivedAfterExpiry` captures are recorded for Admin reconciliation and handled outside the system (per PO #2 Q3, #3 Q2, #8 Q3).
- **Legacy PA#3 browser tests superseded:** `client/tests/browser/customer-payment.test.mjs` and `client/tests/browser/routes-states.test.mjs` still reference the removed PA#3 `/test-payment` mock route and are superseded for PA#4 by [`checks/p12-e2e-qa.mjs`](checks/p12-e2e-qa.mjs).
