# GradStudio agent rules

## 1. Stack and conventions

Use Node 22, PostgreSQL 17 and `TZ=UTC`. The React/Vite/Tailwind client calls relative `/api` routes on Express. On 401, clear auth and redirect to sign-in. Display server error messages. Use English for code, technical docs and commits. Use Vietnamese for UI, statuses and AI log entries.

## 2. Contracts and server rules

Commit dated `docs/api/` changes before server changes. Validate body, params and query. Ignore or reject unknown fields. Return 400 for invalid input and 404 for missing IDs. Use `errorHandler.js` with `{ code, message, fields? }`.

Enforce R1–R9 server-side. Price in integer VND and split 30/70. Recheck half-open staff/room clashes before holding slots on an agreed booking and verified idempotent deposit. Only booked slots block. Enforce gallery ownership, photo limits, ordered transitions, payment and final link. Send idempotent reminders and skip cancelled bookings.

Use parameterized SQL, whitelisted sorts, verified HS256 JWTs (≤24h), uniform login 401s and explicit CORS. Read roles from verified tokens and enforce ownership in services. Check upload size and JPEG/PNG signatures, use UUID filenames and serve image content types. Declare env vars in `server/.env.example` and read them through `config/env.js` in application code. Use `APP_NOW` and keep `UPLOAD_DIR` outside source.

## 3. Quality gates

| Gate | Client | Server |
| --- | --- | --- |
| Format | `npm --prefix client run format:check` | `npm --prefix server run format:check` |
| Lint | `npm --prefix client run lint` | `npm --prefix server run lint` |
| Test | `npm --prefix client test` | `npm --prefix server test` |
| Build / seed | `npm --prefix client run build` | `npm --prefix server run seed` |

Enable the hook with `git config core.hooksPath .githooks`. Follow [HARNESS.md](HARNESS.md#3-how-to-run-them) for installs with `npm ci --ignore-scripts`, fresh-seed contract checks, idempotent seeding and the missing-JWT-secret exit-1 check.

## 4. TDD and peer review

Commit a failing regression with a positive assertion before the fix. Verify green against the original assertions. Open a PR and require independent review, a teammate merge and green CI.

## 5. Never List

- Never commit env files other than `.env.example`, credentials, uploads or dependencies.
- Never concatenate SQL, allow open CORS, expose raw errors or add secret fallbacks.
- Never weaken or skip tests, suppress ESLint, or disable gate rules to pass.
- Never bypass install-script restrictions or change schema outside `server/src/db/schema.sql`.
- Never silently change contracts or seed data to pass tests.
- Never send live payments or email outside VNPay Sandbox or Mailpit.
- Never push directly to main, self-merge, rewrite history or claim unverified results.

## 6. Rules Added From Real Incidents

- Verify auth bootstrap, logout and redirects (`18cb146`, `cf02dc7`).
- Seed before each contract file (`f70fde4`).
- Validate IPs, lock deposit/reschedule transactions and filter staff by role (`59b7ab8`).
- Preserve sent reminders and enforce one pending reminder (`95f947d`).

## 7. AI log and prompts

Append only under PA05 using `Tool`, `Request`, `Kept`, `Changed` and `Rejected`. Use `Tool: none` for manual work. Append verbatim prompts to `brief.md` and preserve both histories in merges.
