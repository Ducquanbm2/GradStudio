# PA#4 Task P11 — Security Audit & Contract QA Report

- **Branch:** `fix/truong-pa4-security-qa` (branched from `pa4` `6d17558`)
- **Author:** Trần Nhật Trường (`24120486`)
- **Date:** `2026-12-21`
- **Runtime Environment:** Node.js `v22.22.1`, PostgreSQL `17.12` (local clean database `gradstudio_test`), `TZ=UTC`, offline execution.

---

## 1. Executive Summary

| Gate | Command / Harness | Result | Evidence |
| --- | --- | --- | --- |
| Clean-room pure-JS install | `cd server && rm -rf node_modules && npm ci --ignore-scripts` | **PASS** (126 packages, 0 vulnerabilities, 0 install scripts) | Local clean install |
| Idempotent seed (x2) | `cd server && npm run seed && npm run seed` | **PASS** (7 bcryptjs demo accounts + Oct 2026 fixtures) | PostgreSQL 17.12 |
| Empty-DB offline tests | `DATABASE_URL=... TZ=UTC npm test` | **38 / 38 PASS** (`0 fail`, `0 skipped`, `~30s < 5 min`) | 8 suites in `server/test/` |
| Standalone contract-check (9/9) | Fresh `npm run seed` + `npm start` + `node tool/contract-check.mjs --only <file>` | **145 / 145 PASS** (`0 FAIL`, **34 / 34 endpoints**) | `checks/p11/contract-*.json` |
| S1–S5 & Auth Attack Matrix | `DATABASE_URL=... node checks/p11-security-qa.mjs` | **108 / 108 PASS** (`0 fail`) | `checks/p11/security-audit.json` |
| TDD `RED -> GREEN` History | Checkout first RED commit of all 8 test files + `git diff <first>..HEAD` | **8 / 8 PASS** (all failed RED; `0 bytes` diff; `0 .skip/.only/.todo`) | Section 5 below |

---

## 2. Standalone Fresh-Seed Contract Verification (`docs/api/01..09*.md`)

Every contract file was tested independently against a freshly seeded PostgreSQL 17 database (`npm run seed` → `npm start` → `contract-check.mjs --only <file>` → stop server & clean `server/uploads/`):

| Contract File | Examples | Fails | Status | JSON Evidence |
| --- | ---: | ---: | --- | --- |
| `01-auth.md` | 7 | 0 | **PASS** | `checks/p11/contract-01-auth.json` |
| `02-catalogue.md` | 4 | 0 | **PASS** | `checks/p11/contract-02-catalogue.json` |
| `03-chat.md` | 19 | 0 | **PASS** | `checks/p11/contract-03-chat.json` |
| `04-schedule.md` | 8 | 0 | **PASS** | `checks/p11/contract-04-schedule.json` |
| `05-bookings.md` | 29 | 0 | **PASS** | `checks/p11/contract-05-bookings.json` |
| `06-payments.md` | 27 | 0 | **PASS** | `checks/p11/contract-06-payments.json` |
| `07-staff.md` | 32 | 0 | **PASS** | `checks/p11/contract-07-staff.json` |
| `08-admin.md` | 12 | 0 | **PASS** | `checks/p11/contract-08-admin.json` |
| `09-notifications.md` | 7 | 0 | **PASS** | `checks/p11/contract-09-notifications.json` |
| **Total** | **145** | **0** | **PASS (34/34 endpoints)** | `checks/p11/contract-summary.log` |

---

## 3. Security Audit Matrix (`S1`–`S5` & Auth/Validation)

Executed via `node checks/p11-security-qa.mjs` (`checks/p11/security-audit.json`):

| Control | Checks Passed | Scope Verified |
| --- | ---: | --- |
| **S1 — SQL/NoSQL Injection** | **38 / 38** | `' OR '1'='1`, `'; DROP TABLE users; --`, `{"$ne": null}` across `login`, `catalogue`, `packages`, `conversations`, `schedule`, `bookings`, `payments`, `staff/jobs`, `notifications`; `0` HTTP `500` responses; `users` table intact (`7` accounts); static audit confirms `$1..$N` parameterized SQL across all 10 services. |
| **S2 — Secrets & Env** | **5 / 5** | Full `git log --all` scan confirms `0` committed `.env`, `marking.env`, or `uploads/` files; `process.env` accessed solely in `server/src/config/env.js:13`; `0` secret fallbacks; missing `JWT_SECRET` exits immediately with code `1`; all 16 env vars in `env.js` documented in `server/.env.example`. |
| **S3 — Strict CORS** | **4 / 4** | `Origin: http://attacker.example` on `GET`/`OPTIONS /api/catalogue`, `POST /api/auth/login`, `GET /api/bookings` never emits `*` and never echoes untrusted origin. |
| **S4 — Ownership & Roles** | **30 / 30** | Real `GS-1024` created end-to-end via API (`proposal -> agree -> booking -> signed VNPay deposit -> shoot Hoàn thành -> preview upload`). Verified every Rubric S4 denial for `customer2`, `staff3`, `linh`, `thao`, and unauthenticated callers (`401`/`403`/`404`) with **zero** DB or disk mutations, plus strict list scoping on all list endpoints. |
| **S5 — Safe Uploads** | **3 / 3** | `5,242,881B` PNG refused (`400`, 0 disk files); HTML disguised as `photo.jpg` (`image/jpeg`) refused (`400`, 0 disk files); real JPEG with raw multipart `filename="../../index.js"` accepted (`201`), saved under server-generated UUID inside `UPLOAD_DIR`, no path traversal written, served with `Content-Type: image/jpeg` + `X-Content-Type-Options: nosniff`. |
| **Auth / JWT / Validation** | **28 / 28** | All 5 invalid JWT classes (`no token`, `wrong secret`, `alg: none`, `expired`, `tampered payload`) rejected with `401` across 4 protected resources; uniform `401` for wrong password vs unknown email; `{broken` JSON returns `400` without `stack`; missing IDs return `404`; all 7 DB passwords stored as `bcryptjs` hashes. |
| **Total** | **108 / 108** | Exit code `0`, `server/uploads/` verified clean after run. |

---

## 4. Real Defects Caught During P11 Audit & Fixed via Strict TDD (`RED -> GREEN`)

All 5 defects discovered by our static security audit (`security-auditor`) and dynamic QA harness (`checks/p11-security-qa.mjs`) were first reproduced as failing **RED** regression tests in `server/test/p11-security-hardening.test.js` (commit `bac98a5`, **5/5 FAIL**), then fixed minimally in commit `59b7ab8` (**38/38 PASS**, **108/108 PASS**, **145/145 PASS**):

1. **[HIGH-1 / R1, R4, R7] TOCTOU Double-Booking Race on Concurrent Deposit Confirmations & Reschedules:**
   - *Reproduced:* 3 concurrent deposit confirmations on `2026-10-25 14:00–16:00` (`u-tuan`, `room-b`) produced **3 winners (`200`)** double-booking the same slot.
   - *Fixed:* Added per-date PostgreSQL `pg_advisory_xact_lock(hashtext('schedule:' || date))` before `bookings FOR UPDATE` / `payments FOR UPDATE` in `server/src/services/paymentService.js` and `server/src/services/bookingService.js` (sorted ascending date lock order + bounded retry loop if `booking_date` drifted before lock acquisition + post-lock `now` timestamp, plus explicit deposit booking-state guard).
2. **[HIGH-2 / R1, S4] Non-Staff Users Accepted in `checkScheduleClash`:**
   - *Reproduced:* Passing `photographerId: "u-linh"` (customer) or `makeupStaffId: "u-superadmin"` returned `200` instead of `400 VALIDATION_ERROR`.
   - *Fixed:* Added `AND role = 'staff'` to staff lookup query in `server/src/services/scheduleService.js`.
3. **[HIGH-3 / R8] Untrusted `X-Forwarded-For` Caused `500 INTERNAL_ERROR` (`VARCHAR(2048)` Overflow):**
   - *Reproduced:* Sending a 2000-char `X-Forwarded-For` header to `POST /api/payments` crashed with PG `22001` (`500`).
   - *Fixed:* Removed raw `X-Forwarded-For` parsing in `server/src/routes/payments.js` and enforced `net.isIP()` validation + safe IPv4-mapped IPv6 handling in `server/src/services/paymentGateway.js` (`normalizeClientIp`).
4. **[HIGH-4 / R8] Conflicting Failed-Payment Replay Returned `200` Instead of `409 CONFLICT`:**
   - *Reproduced:* Replaying a different `vnp_ResponseCode` / `vnp_TransactionNo` or replaying a failure on an auto-expired session (`gateway_response_code IS NULL`) returned `200`.
   - *Fixed:* Tightened failed-payment replay check in `server/src/services/paymentService.js` to return `409 CONFLICT` on any mismatch while keeping identical replays idempotent (`200`).
5. **[S2 & S4] Missing `NODE_ENV` in `server/.env.example` & Silent Unknown Fields on `PUT /api/admin/settings`:**
   - *Fixed:* Documented `NODE_ENV=development` in `server/.env.example`; rejected unknown top-level and nested `openingHours` keys (including prototype keys) with `400 VALIDATION_ERROR` in `server/src/routes/admin.js`; converted `updateSystemSettings` in `server/src/services/adminService.js` to resilient upsert (`ON CONFLICT (id) DO UPDATE`).

---

## 5. TDD `RED -> GREEN` & Test Immutability Audit (All 8 Test Files)

Verified by checking out the first commit that added each test file and running `git diff <firstCommit>..HEAD -- <file>`:

| Test File | First RED Commit | Author | RED Run at First Commit | Diff Since First Commit |
| --- | --- | --- | --- | ---: |
| `server/test/auth-security.test.js` | `b903a2b` | Ducquanbm2 | **FAIL (exit 1)** | `0 bytes` |
| `server/test/staff-uploads-s4-s5.test.js` | `573720b` | Tran Nhat Truong | **FAIL (exit 1)** | `0 bytes` |
| `server/test/reminders-r9.test.js` | `426b349` | Tran Nhat Truong | **FAIL (exit 1)** | `0 bytes` |
| `server/test/payments-r3-r4-r6-r8.test.js` | `969f7cf` | Ducquanbm2 | **FAIL (exit 1)** | `0 bytes` |
| `server/test/chat-schedule-r1-r2.test.js` | `7f47c98` | Trần Lê Đức Việt | **FAIL (exit 1)** | `0 bytes` |
| `server/test/bookings-r2-r5-r6-r7.test.js` | `cc97321` | Trần Lê Đức Việt | **FAIL (exit 1)** | `0 bytes` |
| `server/test/admin-s4.test.js` | `1357e4c` | Trần Lê Đức Việt | **FAIL (exit 1)** | `0 bytes` |
| `server/test/p11-security-hardening.test.js` | `bac98a5` | Tran Nhat Truong | **FAIL (exit 1, 5/5 fail)** | `0 bytes` |

- `grep -rnE '\.(skip|only|todo)\s*\(' server/test/` → **0 matches**.
- Rule & Flaw ID prefix coverage in `server/test/`: **R1, R2, R3, R4, R5, R6, R7, R8, R9** and **S1, S2, S3, S4, S5** — **14 / 14 covered**.

---

## 6. Remaining Pre-Submission Notes (Tracked for P10 / P12 / P13 / P14)

- **P10 / P12 Note (`/api/assets/studio.webp`):** `server/src/db/seed.js` sets `sample_photos.image_url = '/api/assets/studio.webp'`; ensure the static/sample asset route is served or verified during P10 (FE Real API) and P12 (E2E QA).
- **P12 Dependency:** Full E2E (`client/dist/` via `npx vite preview` port `4173` + PostgreSQL 17 + Mailpit + VNPay Sandbox) will execute on `fix/truong-pa4-e2e-qa` once P10 merges into `pa4`.
