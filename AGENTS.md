# GradStudio — Agent Rules & Development Guidelines

Concise operational rules for contributors and AI agents on GradStudio. See `docs/api/` for API contracts and `BACKEND.md` / `server/src/db/seed.js` for seeded demo accounts and full flows.

## 1. Stack, Layout & Conventions

### Stack & Runtime
- **Frontend (`client/`):** React 19 + Vite 7 + Tailwind CSS 4 + `react-hook-form` SPA calling relative `/api/...` paths. Clear auth state and redirect to sign-in on `401`; display server error reasons directly.
- **Backend (`server/`):** Express.js on Node.js 22 + PostgreSQL 17 (`DATABASE_URL`) + JWT (`HS256`, `exp <= 24h`) + VNPay Sandbox (HMAC-SHA512) + SMTP/Mailpit (`nodemailer`), serving `/api` on `PORT` (default `3001`).
- **Pure-JS Only:** Every dependency in `client/` and `server/` must install and run with `npm ci --ignore-scripts` (no native build scripts or binary downloads; use `bcryptjs` or Node built-ins).

### Repository Layout
- `client/src/` — `api/`, `components/`, `context/`, `hooks/`, `screens/`, `staff/`, `utils/`; tests in `client/tests/` and `client/src/utils/authRouting.test.js`.
- `server/src/` — `config/env.js`, `db/{pool.js,schema.sql,seed.js}`, `jobs/reminders.js`, `middleware/{auth,cors,errorHandler,validate}.js`, `routes/`, `services/`, `utils/appError.js`; tests in `server/test/`.
- Root harness & contract — `docs/api/`, `tools/contract-check.mjs`, `.githooks/pre-commit`, `.github/workflows/ci.yml`.

### Environment, Database & Language
- Declare all server env vars in `server/.env.example` and read them only through `server/src/config/env.js` (ESLint blocks direct `process.env` outside `env.js` and `test/`).
- Missing `JWT_SECRET` must exit `1` on startup; `APP_NOW` anchors date/reminder checks; `UPLOAD_DIR` stays outside `server/src/`.
- Keep all DDL in `server/src/db/schema.sql`; `npm run seed` must be idempotent on empty and already-seeded databases.
- **Language:** English for code, comments, technical docs (`AGENTS.md`, `BACKEND.md`, `docs/api/`), and Git commits; Vietnamese for UI labels, business statuses, and `AI-LOG.md` body text (keeping English prefixes).

## 2. Contract, Business Rules & Security Core

### Contract-First & Validation
- Update `docs/api/*.md` with a dated entry under `## Changes` and commit *before* changing server code; every contract file must pass standalone on a fresh seed.
- Validate all `req.body`, `req.params`, and `req.query` (`400` with field messages on invalid input or malformed JSON, `404` on missing IDs, unknown fields ignored/rejected).
- Route all errors (`>= 400`) through `server/src/middleware/errorHandler.js` using `{ code, message, fields? }`; never leak stack traces or raw DB errors.

### Business Rules (R1–R9, Server-Enforced)
- **Pricing, Clashes & Slot Hold (R1–R4, R7–R8):** Compute integer VND prices and 30%/70% splits strictly server-side; run half-open `[start, end)` clash checks by staff/room where only `Đã đặt lịch` blocks; create bookings only after proposal agreement (`Chờ cọc 30%`) and hold slots only after an idempotent, HMAC-SHA512-verified VNPay Sandbox deposit passes clash re-check.
- **Lifecycle & Reminders (R5–R6, R9):** Restrict photo choice to the owning customer within package limits; enforce ordered status transitions (`409` on any skipped step; `Nhận ảnh` requires full payment and final link); send idempotent SMTP/Mailpit reminders and skip cancelled bookings.

### Security Controls (S1–S5)
- **SQL, Secrets, Auth & CORS (S1–S3):** Use parameterized SQL (`$1, $2, ...`) with whitelisted sort/filter columns; no secrets or fallbacks in code/Git; verify HS256 JWTs (`exp <= 24h`) via `jwt.verify`, return identical `401` on bad email/password, read `role` only from the verified JWT; no open CORS (explicit `CORS_ORIGIN` only).
- **Ownership & Uploads (S4–S5):** Enforce role and ownership inside SQL/services (including list endpoints and preview files); enforce upload size limits and JPEG/PNG magic-byte checks, store under UUID names in `UPLOAD_DIR`, and serve with an image `Content-Type`.

## 3. Quality Gates & Pre-Commit Hook

Run one canonical command per gate (synced with `client/package.json`, `server/package.json`, and `.github/workflows/ci.yml` on Node 22 + PostgreSQL 17 with `TZ=UTC`):

| Workspace | Gate | Canonical Command |
| :--- | :--- | :--- |
| `client/` | Format check | `cd client && npm run format:check` |
| `client/` | Lint | `cd client && npm run lint` |
| `client/` | Test | `cd client && npm test` |
| `client/` | Build | `cd client && npm run build` |
| `server/` | Format check | `cd server && npm run format:check` |
| `server/` | Lint | `cd server && npm run lint` |
| `server/` | Seed | `cd server && npm run seed` |
| `server/` | Test | `cd server && npm test` |

### Additional Verification & Pre-Commit Hook
- **CI Parity Checks:** Install with `npm ci --ignore-scripts`; verify idempotent seeding via `cd server && npm run seed && npm run seed`; verify S2 fail-fast via `cd server && JWT_SECRET='' node src/index.js` (exits `1` with `JWT_SECRET is required`).
- **Contract Check:** `server/package.json` has no `contract-check` script; run `node tools/contract-check.mjs --base http://localhost:3001` from repo root against a freshly seeded server.
- **Pre-Commit Hook (`.githooks/pre-commit`):** Enable once per clone with:

  ```bash
  git config core.hooksPath .githooks
  ```

  Blocks staged secrets, env files (except `.env.example`), and `uploads/` files, and runs `format:check` + `lint` for staged `client/` or `server/` changes.

## 4. TDD & PR Workflow

- **TDD (RED -> GREEN):** Write failing tests named with the rule/flaw ID first (including a positive assertion), verify RED and commit *before* implementation, then implement GREEN and verify `git diff -- server/test client/tests` shows no altered or weakened tests.
- **PR Discipline:** Commit before major AI edits to keep diffs isolated; open a PR targeting `main` / `PA05` and require peer review plus green CI gates before merging.

## 5. Never List

- **NEVER** commit `.env`, `marking.env`, credentials/keys, `node_modules/`, or uploaded files (`uploads/`, `server/uploads/`).
- **NEVER** use `cors()` without options or echo arbitrary `Origin` headers.
- **NEVER** build SQL queries via string concatenation or template interpolation.
- **NEVER** edit, weaken, `.skip`, `.only`, or `.todo` a test to make gates pass (if a contract changes, update `docs/api/` `## Changes` and log in `AI-LOG.md` first).
- **NEVER** add `eslint-disable` comments or disable/weaken ESLint or Prettier rules to force a green gate.
- **NEVER** add dependencies requiring install scripts (`npm ci --ignore-scripts` must always succeed).
- **NEVER** modify `docs/api/` or `server/src/db/seed.js` silently to work around a failing test — stop and ask the user first.
- **NEVER** change database schema outside `server/src/db/schema.sql`.
- **NEVER** call live payment gateways outside VNPay Sandbox or send real emails outside SMTP/Mailpit.
- **NEVER** push or merge directly into `main` without a PR and peer review.
- **NEVER** rewrite Git history, squash milestone commits, or report unverified gate/test results.

## 6. Rules Added From Real Incidents

- **Peer review & auth/logout verification (`18cb146`, `cf02dc7`):** Require peer review and teammate merge before merging PRs (never self-merge); verify auth session bootstrap, logout state reset, and redirects after auth changes.
- **Fresh-seed contract check (`f70fde4`):** After changing business constraints or `server/src/db/seed.js`, re-run `cd server && npm run seed` and `node tools/contract-check.mjs --base http://localhost:3001` so every `docs/api/*.md` file passes standalone on a fresh seed.
- **IP validation, transactional locks & staff role filter (`59b7ab8`):** Validate client IPs with `net.isIP` instead of trusting raw `X-Forwarded-For`; serialize deposit and reschedule slot holds with `pg_advisory_xact_lock`; filter staff lookups in SQL with `AND role = 'staff'`.
- **Protect sent reminders on reschedule (`95f947d`):** Never overwrite already-sent reminders when rescheduling; enforce one pending reminder per booking via partial unique index (`idx_notifications_one_pending_per_booking`) and lock reminder rows with `FOR UPDATE`.

## 7. Protocol for Updating `AI-LOG.md`

After completing every code, test, harness, or documentation task, update `AI-LOG.md`:

- Keep all existing `## PA#2`, `## PA#3`, and `## PA#4` entries untouched.
- Strictly **append** new entries at the bottom under `## PA#5` (on merge conflicts across branches, preserve all entries from both branches chronologically).
- Write entry content in **Vietnamese** keeping the English prefixes below (use `Tool: none` for manual work):

```text
### YYYY-MM-DD — <Tên ngắn gọn của task>
Tool: <Tên công cụ AI | none>
Request: <Tóm tắt yêu cầu/prompt hoặc mục tiêu task>
Kept: <Các phần đạt yêu cầu được giữ lại>
Changed: <Thay đổi đã thực hiện; nêu lỗi nếu có, cách sửa, và lệnh gate/kiểm chứng đã chạy>
Rejected: <Phương án/code bị loại bỏ và lý do, hoặc ghi rõ không loại bỏ gì kèm kiểm chứng>
```
