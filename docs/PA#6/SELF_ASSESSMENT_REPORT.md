# Self-assessment — PA#6 — 24120218-24120245-24120486

Team total we claim: **100 / 100** (build + workflow) *(Review and adjust after final rehearsal on 05/01/2027 before exporting to `SELF_ASSESSMENT_REPORT.pdf`)*

## 1. Who did what

| Student ID | Full name | Share (%) | What this member did (commits, files, log entries) |
|---|---|---|---|
| 24120218 | Nguyễn Đức Quân | 33 | 76+ commits (`Ducquanbm2`): PA#2 static prototype; PA#3 client foundation, Auth/Router, G1/G2/G7/G9 (`Home`, `Login`, `MyBookings`, `BookingGallery`, `PaymentResult`); PA#4 PostgreSQL schema & idempotent seed (`server/src/db/schema.sql`, `seed.js`), Auth/JWT & VNPay Sandbox payments (`R3`, `R4`, `R6`, `R8`), PO edit workflow PR #33, FE real API integration PR #34; PA#5 client Prettier/ESLint gates (`cc8c28a`..`cffc6a9`), streamlined `AGENTS.md` (`a58c4d3`), packaging; PA#6 favicon fix, F1/F2/F7/F9 verification, report export & submission. Logged across `AI-LOG.md` PA#2–PA#5. |
| 24120245 | Trần Lê Đức Việt | 33 | 90+ commits (`Trần Lê Đức Việt`): PA#3 API contracts (`03-chat.md`..`08-admin.md`), G3–G6 & G10–G11 (`CustomerChat`, `AdminInbox`, `ClashChecker`, `AdminBookings`, `SuperadminPanel`); PA#4 contract alignment, Chat & Schedule clash-check (`R1`, `R2`), Bookings & Gallery (`R5`, `R6`, `R7`), Admin accounts & System settings (`S4`), `BACKEND.md`; PA#5 GitHub Actions CI (`.github/workflows/ci.yml`), `HARNESS.md`, `SELF_ASSESSMENT_REPORT.md`, `PA05 -> main` merge (`57531d3`); PA#6 `35/35` contract coverage, slides & rehearsal coordination. Logged across `AI-LOG.md` PA#3–PA#5. |
| 24120486 | Trần Nhật Trường | 34 | 166+ commits (`Tran Nhat Truong` / `Trần Nhật Trường`): PA#3 mock server (`mock/`), `StaffJobs` (G8), integration QA (`T14`); PA#4 Staff jobs & secure preview uploads (`S4`, `S5`), SMTP reminder worker (`R9`, `server/src/jobs/reminders.js`), P11 TDD security hardening (`bac98a5`→`59b7ab8`), PO alignment PR #36, P12 Headless Chrome E2E QA (`checks/p12-e2e-qa.mjs`); PA#5 server Prettier/ESLint gates (`fcf390b`..`5140fcd`), pure-bash `.githooks/pre-commit` (`ec69769`, `8dda322`, `21f1490`), manual secret audit (`Tool: none`, `1c74bd0`), clean-copy verification (`checks/gates-final.txt`); PA#6 CI test-integrity guard (W2.3), fallback video recording & multi-machine demo setup. Logged across `AI-LOG.md` PA#3–PA#5. |

Total: 100. Every member has read this file and agrees with it.

## 2. The final build — 60

| # | Feature | Max | Points |
|---|---|---:|---:|
| F1 | Home and catalogue | 3 | 3 |
| F2 | Sign-in and roles | 6 | 6 |
| F3 | Ask the studio | 5 | 5 |
| F4 | Conversations | 4 | 4 |
| F5 | Clash check | 8 | 8 |
| F6 | Agreement and booking | 7 | 7 |
| F7 | My bookings and the deposit | 7 | 7 |
| F8 | Staff jobs | 5 | 5 |
| F9 | Gallery and completion | 6 | 6 |
| F10 | Manage bookings | 6 | 6 |
| F11 | Admins and settings | 3 | 3 |
| | **Build total** | **60** | **60** |

## 3. Our LLM workflow — 40

### W1. One real change, through the whole workflow — 16
The change we present: **PA#5 H02 — Adding ESLint 9 flat config and resolving 16 real client lint errors + removing legacy `eslint-disable` suppression (`df389fc` → `084dcbf` → `cffc6a9` → `ee7d71a`, peer-reviewed and merged in `14976be` / PR #39).**

| # | What we show | Max | Points |
|---|---|---:|---:|
| W1.1 | The brief we gave the assistant: goal, constraints (files it may touch, tests it must not edit), how we knew it was done (`brief.md:470-503`) | 4 | 4 |
| W1.2 | The commit before the handoff, so `git diff` isolates what the assistant changed (`df389fc` before `084dcbf`; `084dcbf` before `cffc6a9`) | 2 | 2 |
| W1.3 | The check that ran after the assistant's change (tests, CI, script) and its result (`npm --prefix client run lint` RED 16 errors at `084dcbf` → GREEN 0 errors + `59/59` client tests + build at `cffc6a9`; CI job `3d91dee` / `7c2f3ba`; `checks/gates-final.txt`) | 4 | 4 |
| W1.4 | What we changed or rejected in the assistant's code, and why (removed legacy `// eslint-disable-line react-hooks/exhaustive-deps` in `ClashChecker.jsx` via proper ref/memo fix in `cffc6a9`; during PR #39 review rejected `ee7d71a` overwriting earlier `brief.md` history and restored all 444 prior lines in merge `14976be`) | 4 | 4 |
| W1.5 | The `AI-LOG.md` entry for this change (*Changed / Rejected*), matching the commits (`AI-LOG.md:1157-1190`) | 2 | 2 |

### W2. Checks that catch the assistant — 12

| # | What we show | Max | Points |
|---|---|---:|---:|
| W2.1 | The test run of the commit you demo (a CI run or a saved log), green — or which tests are red and why (GitHub Actions green run on demo commit + `checks/gates-final.txt`: 57/57 server tests, 59/59 client tests, Vite build, S2 exit 1, 147/147 per-file contracts) | 4 | 4 |
| W2.2 | One time a check went red because of the assistant, and the commit that fixed it (e.g., PA#4 P11 TOCTOU double-booking & `X-Forwarded-For` crash `bac98a5` RED → `59b7ab8` GREEN; PA#4 PR #33 missing seed fixture `1f8467f` → `f70fde4`; PA#5 staged-index hook bug `07cb446` RED → `21f1490` GREEN) | 4 | 4 |
| W2.3 | How we stop the assistant editing the tests to make them pass (rule in `AGENTS.md` §5, verified `0 bytes` diff audit across all 8 TDD test files in `checks/pa4-security-contract-qa.md` §5, peer review diff checks on `server/test/` & `client/tests/`, and automated CI guard against `.skip`/`.only`/`.todo` and `eslint-disable`) | 4 | 4 |

### W3. Our instructions to the assistant — 6

| # | What we show | Max | Points |
|---|---|---:|---:|
| W3.1 | Our instructions file (`AGENTS.md`, 49 lines specific to GradStudio: Node 22, PostgreSQL 17, `TZ=UTC`, `/api`, R1–R9, 8 root gate commands, Never List) | 2 | 2 |
| W3.2 | A change to that file after an incident, with the commit (`a58c4d3` adding incident rules linking `18cb146`, `cf02dc7`, `f70fde4`, `59b7ab8`, `95f947d`; full 10-commit timeline in `HARNESS.md` §4) | 2 | 2 |
| W3.3 | One line in that file that prevented a later mistake (`cf02dc7` mandatory independent PR review caught `brief.md` overwrite at `14976be` and `AGENTS.md` command drift at PR #44 `de3298f`; `a58c4d3` banning `eslint-disable` kept 0 suppressions across all subsequent PRs) | 2 | 2 |

### W4. Decisions we kept for ourselves — 6

| # | What we show | Max | Points |
|---|---|---:|---:|
| W4.1 | Real *Changed / Rejected* lines in `AI-LOG.md`, matching commits (`3ff8019`, `f70fde4`, `59b7ab8`, `cffc6a9`, `14976be`, `21f1490`) | 2 | 2 |
| W4.2 | One human gate: a part the assistant was not allowed to decide (secrets, DB migrations, VNPay Sandbox / Mailpit boundaries, `main` merges — enforced via `.githooks/pre-commit`, `AGENTS.md` §5, distinct teammate merge authors documented in `HARNESS.md` §6) | 2 | 2 |
| W4.3 | One task we chose not to give the assistant (`Tool: none`), and why (Trường's manual secret & human-gate audit across full Git history in `1c74bd0`, `AI-LOG.md:1309` — kept human so sensitive credentials/keys are never pasted into an LLM and final sign-off stays accountable) | 2 | 2 |

| Part | Max | Points |
|---|---:|---:|
| Build total | 60 | 60 |
| Workflow total (W1–W4) | 40 | 40 |
| **Team total** | **100** | **100** |

## 4. What does not work yet

- **No automated online refund processing:** Refunds for cancelled bookings, `depositReserved` cancellations, or `receivedAfterExpiry` captures are recorded for Admin reconciliation and handled manually outside the app (per Product Owner decisions PO #2 Q3, PO #3 Q2, PO #8 Q3).
- **Email reminders run via idempotent CLI worker (`npm --prefix server run reminders`) against local SMTP/Mailpit** rather than a hosted cron daemon, using `APP_NOW=2026-10-23T14:00` to evaluate October 2026 fixtures deterministically.
- **No self-service customer registration or password reset flow:** Demo accounts for all 4 roles are seeded via `server/src/db/seed.js`, and Admin accounts are created by Superadmin (`/superadmin`), matching the project brief scope.
- **Legacy PA#3 mock-based browser tests (`client/tests/browser/customer-payment.test.mjs`, `routes-states.test.mjs`)** still target the retired PA#3 `/test-payment` route; full-stack E2E verification against Express + PostgreSQL 17 + VNPay Sandbox is covered by `checks/p12-e2e-qa.mjs` instead.
