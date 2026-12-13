# PA#4 Development Guidelines — GradStudio (Express Back-end & Full-Stack Integration)

## 1. Technology Stack, Architecture & Conventions

* **Backend (`server/`):** Express.js on Node.js 22 (`server/package.json` with committed `server/package-lock.json`). Listens on `PORT` (default `3001`) on all interfaces (`app.listen(PORT)`) and serves all API routes under `/api`.

* **Database:** PostgreSQL (`postgres:17`), accessed strictly via `DATABASE_URL`. Schema/migrations must live in the repository (`server/src/db/`). No cloud databases and no committed database files.

* **Pure-JS Dependencies Only (`npm ci --ignore-scripts`):** Every package in `server/package.json` MUST install and run without post-install build scripts. Use `bcryptjs` or Node's built-in `node:crypto` (`scrypt`) for password hashing—NEVER native `bcrypt`, `sharp`, `better-sqlite3`, or ORMs that download binaries during install.

* **Backend Folder Structure (`server/`):**

  * `server/src/config/` — single environment loader module (`env.js`); validates required env vars on startup.

  * `server/src/db/` — PostgreSQL pool, schema/migrations, and idempotent seed script (`seed.js`).

  * `server/src/middleware/` — JWT authentication, role/ownership authorization, request validation, upload handling, and the single centralized error handler.

  * `server/src/routes/` — Express routers split by resource (`auth.js`, `chat.js`, `schedule.js`, `bookings.js`, `payments.js`, `staff.js`, `admin.js`, etc.).

  * `server/src/services/` — business logic and external integrations (`paymentGateway.js`, `scheduleService.js`, `bookingService.js`, `uploadService.js`, `reminderService.js`).

  * `server/test/` — automated HTTP integration tests (`npm test`).

* **Frontend (`client/`):** Existing PA#3 React + Vite + Tailwind CSS + `react-hook-form` SPA. Continues calling relative `/api/...` paths. Must be rebuilt (`client/dist/`) against the real Express server. On `401 Unauthorized`, clear auth state, redirect to sign-in with an informative message, and render server-provided error reasons (clash explanations, refused status transitions) directly on screen.

* **Contract (`docs/api/`):** `docs/api/README.md` and `docs/api/*.md` remain the single source of truth.

* **Language Conventions:**

  * Use **English** for code, comments, technical documentation (`AGENTS.md`, `BACKEND.md`, `docs/api/`), and Git commit messages.

  * Use **Vietnamese** for user-facing UI labels, business status names, and `AI-LOG.md` entries (keeping English field prefixes).

## 2. Environment, Database & Idempotent Seed

* **Environment Variables (`server/.env.example`):** List every variable read by the server with safe placeholders:

  * `PORT=3001`

  * `DATABASE_URL=postgres://...`

  * `JWT_SECRET=<replace-with-long-random-secret>` (no fallback in code; server MUST exit with a clear error if missing)

  * `APP_NOW=2026-10-23T14:00` (used whenever the server compares dates against "today" for reminders or past-slot checks)

  * `UPLOAD_DIR=./uploads` (stored outside `server/src/`)

  * `CORS_ORIGIN=` (empty by default; only allow explicit origins if configured)

  * `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` (pointing to Mailpit in marking)

  * Payment gateway sandbox vars (e.g., VNPay Sandbox HMAC-SHA512 vars and `VNP_RETURN_URL=http://localhost:4173/thanh-toan/ket-qua`)

* **Idempotent Seed (`npm run seed`):** Must create tables (if not present) and load the exact starting state on both an empty database and an already-seeded database without errors.

* **Demo Accounts (7 Required Accounts):**
  The seed must create at least these 7 accounts with hashed passwords (never plaintext):

  * `linh` (Customer) — Linh, from the brief's example

  * `customer2` (Customer) — Another customer with their own booking/conversation (used for S4 ownership tests)

  * `thao` (Admin) — Admin Thảo

  * `mai` (Staff) — Make-up artist, busy `08:00–12:00` on `2026-10-24`

  * `tuan` (Staff) — Photographer assigned to `GS-1024`

  * `staff3` (Staff) — Staff member NOT assigned to `GS-1024` (used for S4 ownership tests)

  * `superadmin` (Superadmin) — System administrator

## 3. Contract, Validation & Error Handling

* **Contract-First Rule:** If the backend requires any endpoint, field, or status change from PA#3, update `docs/api/` and record a dated line under `## Changes` **and commit it before writing the server code**. Every contract file must work standalone on a fresh seed (creating any prerequisite state via API requests at the top of the file if needed).

* **Strict Input Validation:** Validate every `req.body`, `req.params`, and `req.query` value before use.

  * Missing required fields, wrong types, or out-of-range values return `400 Bad Request` with field-level messages.

  * Unknown fields are refused or ignored—never persisted.

  * Missing resource IDs return `404 Not Found`; malformed JSON returns `400`, never `500`.

* **One Error Shape & Centralized Handler:** All errors (`>= 400`) pass through one Express error-handling middleware and match the exact JSON shape in `docs/api/README.md` (`code`, `message`, and `fields` for `400`). Never leak stack traces or raw database errors in any response.

## 4. Server-Enforced Business Rules (R1–R9)

Every rule below MUST be enforced on the server for direct API calls (never rely on hiding UI buttons):

* **R1 (Clash Check by Person & Room):** On `2026-10-24`, make-up with Mai at `09:00` clashes—response must name Mai, `08:00–12:00`, and suggest a free slot. Make-up `13:00–14:00` (Mai) and shoot `14:00–16:00` (Tuấn, Phòng B) are free. Bookings in `Đã đặt lịch` block people and rooms; `Chờ cọc 30%` does NOT block.

* **R2 (Booking Only After Agreement):** Creating a booking from a conversation without customer agreement on the proposed time returns `409 Conflict`. After agreement, create the booking linked to the conversation in status `Chờ cọc 30%`.

* **R3 (Server Decides Money):** Package price, 30% deposit (`540.000₫`), and 70% remainder (`1.260.000₫`) are calculated strictly on the server from the package record. Client-supplied prices/amounts are refused or ignored.

* **R4 (Deposit Holds Slot):** A confirmed deposit re-checks R1 availability. If free: transition to `Đã đặt lịch`, assign staff, and schedule a reminder ahead of the earliest milestone using Superadmin's configured lead time (default 24h). If taken in the meantime: stay in `Chờ cọc 30%` and return the reason. Failed payments change nothing.

* **R5 (Photo Choice):** Only the booking's owning customer may select photos, only from that booking's previews, and never exceeding the package limit (`30`).

* **R6 (Steps in Order):** Remaining 70% can be paid only after the shoot and photo selection. `Nhận ảnh` works only when fully paid and the final file link exists, transitioning the booking to `Hoàn thành`. Any invalid status jump returns `409 Conflict`.

* **R7 (Changes & Cancellations):** Admin rescheduling runs R1 clash checks and refuses conflicts with reasons. Cancelling a booking frees its staff, room, and pending reminders.

* **R8 (Real Payment Gateway Sandbox):** Deposit and remainder payments go through a real sandbox gateway (e.g., VNPay Sandbox with HMAC-SHA512 signature verification on return URL or server-side status query—do NOT rely on IPN/webhook-only callbacks). Reject forged/tampered amounts or signatures. Payment confirmation MUST be idempotent (duplicate confirmation returns success or `409`, never `500`, and makes no duplicate state/job/reminder changes). Never trust unsigned query params like `status=success`.

* **R9 (Reminder E-mails):** Send reminders via SMTP (`nodemailer`) naming the booking, time, and location, and expose them in the customer's account. Re-running reminders (`npm run reminders` or scheduler) must not send duplicates; cancelled bookings receive no reminders.

## 5. Mandatory Security Controls (Auth & S1–S5)

* **JWT & Role Enforcement:**

  * Sign JWTs with `JWT_SECRET` using `HS256` and `exp <= 24h`.

  * Wrong password and unknown email MUST return the exact same `401` error message.

  * Protected routes MUST verify tokens with `jwt.verify` (reject missing token, wrong secret, `alg: none`, expired token, or tampered payload with `401`).

  * Always read `role` from the verified JWT—never from `req.body`.

* **S1 (No SQL/NoSQL Injection):** Every database query MUST use parameterized placeholders (`$1, $2, ...`). Never interpolate or concatenate request data into SQL strings. Whitelist all dynamic `sort` and `filter` field names.

* **S2 (No Secrets in Code or Git):** Never commit `.env`, `marking.env`, credentials, or hardcoded secrets. Never use secret fallbacks like `process.env.JWT_SECRET || 'secret'`.

* **S3 (No Open CORS):** NEVER use `cors()` with no options or `Access-Control-Allow-Origin: *`. With Vite proxy, CORS is unnecessary; if enabled, allow only the explicit `CORS_ORIGIN` env var.

* **S4 (Strict Ownership & Role Checks):** Enforce ownership inside data queries/services. `customer2` accessing `GS-1024` or Linh's chat, `staff3` modifying `GS-1024`'s job/previews, `linh` calling admin booking actions, `thao` calling superadmin routes, or unauthenticated/`customer2` requests to `GS-1024` preview files MUST return `403` or `404` (`401` if unauthenticated) and change nothing. List endpoints return only records the caller is permitted to view.

* **S5 (Safe File Uploads):** Enforce strict file size limits and validate actual file **magic bytes** (JPEG/PNG), ignoring filename extensions and declared `Content-Type`. Reject oversized or spoofed files (e.g., HTML renamed to `.jpg`) with `413` or `400` in the standard error shape and ensure nothing remains stored on disk. Save accepted files under server-generated UUID filenames inside `UPLOAD_DIR` (preventing path traversal like `../../index.js`) and serve them with an image `Content-Type`, never as HTML.

## 6. Test-Driven Development (TDD) & Strict Prohibitions (Never List)

### TDD Workflow (Mandatory for Criterion 7)

1. **Write RED tests first:** For every rule (`R1`–`R9`) and security flaw (`S1`–`S5`), write HTTP integration tests in `server/test/` named with the rule/flaw ID first (e.g., `R3 deposit amount comes from the package`). Include a positive/succeeding assertion in the same test so it cannot pass trivially on a missing endpoint.

2. **Verify failure & commit:** Run `npm test`, confirm the new test fails for the right reason, and **commit the test file BEFORE writing implementation code**.

3. **Implement & protect tests:** Write the server code to make the test pass. After every assistant edit, run `git diff -- server/test` to verify the assistant did NOT alter, skip, or weaken any test.

### The Never List

* **NEVER** commit `.env`, `marking.env`, real credentials, `node_modules/`, or uploaded files.

* **NEVER** use `cors()` without options or echo arbitrary `Origin` headers.

* **NEVER** build SQL queries via string concatenation or template literals.

* **NEVER** edit, weaken, `.skip`, `.only`, or `.todo` a test to make it pass (if a contract rule genuinely changes, update `docs/api/` `## Changes` and log the reason in `AI-LOG.md` first).

* **NEVER** add packages that require install scripts (`npm ci --ignore-scripts` must always succeed).

* **NEVER** modify `docs/api/` or `server/src/db/seed.js` silently to work around a failing test—stop and ask the user first.

* **NEVER** rewrite Git history, squash major milestones into one commit, push without instruction, or report unverified test results.

## 7. Protocol for Automatic Updates to `AI-LOG.md`

After completing every code, test, or documentation task, the AI assistant **must automatically update `AI-LOG.md`**:

* Retain all existing `## PA#2` and `## PA#3` entries untouched.

* Strictly **append** new entries at the bottom under `## PA#4` (when resolving Git merge conflicts on `AI-LOG.md` across team branches, always preserve all entries from both branches in chronological order).

* **Language:** Write the entry content in **Vietnamese**, keeping the standard English field prefixes below:

```
### YYYY-MM-DD — <Tên ngắn gọn của task>
Tool: <Tên công cụ AI>
Request: <Tóm tắt yêu cầu/prompt>
Kept: <Các phần đạt yêu cầu được giữ lại>
Changed: <Các thay đổi đã thực hiện; nếu có lỗi do AI viết sai, ghi rõ lỗi gì, test/request nào bắt được và cách sửa; luôn ghi rõ các bước kiểm chứng đã chạy như `npm test`, `git diff -- server/test`, `git diff -- docs/api`>
Rejected: <Các phương án/code bị loại bỏ (đặc biệt nếu từ chối sửa/làm yếu test) và lý do, hoặc ghi rõ không loại bỏ gì kèm kiểm chứng đã thực hiện>
```

## 8. Protocol for Updating `brief.md`
- Whenever the user gives a task prompt, append the user's **exact, verbatim prompt** (100% word-for-word; NEVER summarize, paraphrase, or omit any part) to the bottom of `brief.md` in chronological order under a heading (e.g., `## Prompt #N — <Short Task Name>`).
- When resolving Git merge conflicts on `brief.md`, keep all prompts from both branches in chronological order.


## 9. Commit & Verification Workflow (Definition of Done)

* Commit before each major assistant request so every AI change produces a clean, isolated diff. Keep at least one commit per resource or rule, with clear commit messages and proper `git config user.name` / `user.email`.

* Run the exact clean-room verification sequence before handing in:

  1. `cd server && rm -rf node_modules && npm ci --ignore-scripts`

  2. `cp .env.example .env` (set `DATABASE_URL` and a long random `JWT_SECRET`)

  3. `npm test` (must pass offline against an empty database within 5 minutes, with 0 skipped tests)

  4. `npm run seed && npm run seed` (verify idempotency) and `npm start` (responds within 30s)

  5. Verify starting the server without `JWT_SECRET` exits immediately with an error (S2).

  6. Run all `docs/api/` contract examples and all `BACKEND.md` R1–R9 / S1–S5 checks.

  7. Rebuild `client/dist/` (`cd client && npm run build`) and walk through G1–G11 via `npx vite preview` against the real Express server, then restart the server without re-seeding to confirm persistence.