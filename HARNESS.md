# GradStudio verification history

## 1. Team

PA#2 delivered three prototype screens for the catalogue, scheduling advice and appointment review. The Git history attributes the prototype commits to Quân. The table uses the responsibility records in [FRONTEND.md](FRONTEND.md), [BACKEND.md](BACKEND.md) and the [PA#5 plan](docs/PA%235/plan.md) for subsequent milestones.

| Member | PA#3 | PA#4 | PA#5 assignment |
| --- | --- | --- | --- |
| Nguyễn Đức Quân · 24120218 | Auth, catalogue, customer payments and gallery | Schema, seed, auth, payments and client integration | Client checks, rules and submission |
| Trần Lê Đức Việt · 24120245 | Chat, scheduling, booking and admin flows | API contracts, chat, scheduling, bookings, settings and backend guide | CI, history, harness and assessment |
| Trần Nhật Trường · 24120486 | Mock server, staff UI and integration QA | Jobs, uploads, reminders and end-to-end QA | Server checks, hook, audit and clean-copy verification |

## 2. The gates

Commands run at the repository root. [PR #39](https://github.com/Ducquanbm2/GradStudio/pull/39) added the H02 client scripts to PA05 at `14976be`. The table lists the intended execution environment for each check. The job results below show which steps actually ran.

| Checks | Tool | Command | Where it runs | Commit added | First available failure evidence |
| --- | --- | --- | --- | --- | --- |
| Client formatting | Prettier | `npm --prefix client run format:check` | Pre-commit hook, local, client CI | `cc8c28a` | 60 files at `cc8c28a`, clean at `df389fc` |
| Client lint | ESLint | `npm --prefix client run lint` | Pre-commit hook, local, client CI | `084dcbf` | 16 errors at `084dcbf`, clean at `cffc6a9` |
| Server formatting | Prettier | `npm --prefix server run format:check` | Pre-commit hook, local, server CI | `fcf390b` | 39 files at `fcf390b`, clean at `51535c6` |
| Server lint | ESLint | `npm --prefix server run lint` | Pre-commit hook, local, server CI | `484571f` | no-control-regex in uploadService.js, fixed in `5140fcd` |
| Server HTTP tests | Node test runner | `npm --prefix server test` | Local and server CI | `2aed5de`, serialized in `b5b30de` | `bac98a5`, fixed in `59b7ab8` |
| Client unit and routing tests | Node test runner | `npm --prefix client test` | Local and client CI | `34ae0fd`, routing included in `cffc6a9` | Staff date validation at `d345d4c`, fixed in `3ff8019` |
| Production build | Vite | `npm --prefix client run build` | Local and client CI | `2d26c17`, moved in `d267479` | Controlled local run on 29 December, described below |
| Staged changes | Git/Bash | `git commit` | Local after activation | `ec69769` | An invalid staged file passed at `07cb446` and was blocked after `21f1490`. The Vietnamese upload-path case was fixed in `8dda322`. |
| Push and pull request checks | GitHub Actions | Any push, or a PR targeting main or PA05 | GitHub | `c5c462f`, `0fa9e98`, `887393f` | [Push at `31eb78b`](https://github.com/Ducquanbm2/GradStudio/actions/runs/52224366183) |
| API examples | contract-check | `node tool/contract-check.mjs --only 05-bookings.md` | Local, fresh seed per file | `b621fcb` | `1f8467f` introduced the prerequisite missing from the fixture, fixed in `f70fde4` |

**Build failure probe.** On 29 December, we installed dependencies in a disposable copy of `449d434` with Node 22.24.0. Moving `client/src/main.jsx` outside the client directory made the build exit 1 with “Failed to resolve /src/main.jsx”. Restoring the file and repeating the command produced the bundle with exit 0. This was an intentional local check of the build gate.

[PR #41](https://github.com/Ducquanbm2/GradStudio/pull/41) integrated the server checks at `e7fb153`. [PR #42](https://github.com/Ducquanbm2/GradStudio/pull/42) integrated the hook at `01ab817`. The original hook missed quoted paths. In an isolated Git repository, staging an empty `server/uploads/ảnh.jpg` returned exit 0 from the original hook and exit 1 after `8dda322` switched to NUL-delimited paths.

### GitHub Actions evidence

The [Actions screenshot](checks/ci-runs.png) captured by Trường in `20d2976` shows runs 1–4 failing and 5–13 passing during PA#5. The table links the first six runs to the commits that changed the outcome.

[PR #40](https://github.com/Ducquanbm2/GradStudio/pull/40) ran both jobs on each event. Each result links to the individual job.

| Head | Event | Client | Server |
| --- | --- | --- | --- |
| `31eb78b` | Push | [Failed](https://github.com/Ducquanbm2/GradStudio/actions/runs/52224366183/job/161497456797) | [Failed](https://github.com/Ducquanbm2/GradStudio/actions/runs/52224366183/job/161497456492) |
| `31eb78b` | Pull request | [Failed](https://github.com/Ducquanbm2/GradStudio/actions/runs/52224639123/job/161498312151) | [Failed](https://github.com/Ducquanbm2/GradStudio/actions/runs/52224639123/job/161498312010) |
| `3d91dee` | Push | [Passed](https://github.com/Ducquanbm2/GradStudio/actions/runs/52225539307/job/161501173895) | [Failed](https://github.com/Ducquanbm2/GradStudio/actions/runs/52225539307/job/161501173562) |
| `3d91dee` | Pull request | [Passed](https://github.com/Ducquanbm2/GradStudio/actions/runs/52225545002/job/161501191532) | [Failed](https://github.com/Ducquanbm2/GradStudio/actions/runs/52225545002/job/161501191704) |
| `7c2f3ba` | Pull request | [Passed](https://github.com/Ducquanbm2/GradStudio/actions/runs/52255142748/job/161595354845) | [Passed](https://github.com/Ducquanbm2/GradStudio/actions/runs/52255142748/job/161595355406) |
| `e786680` | PA05 push | [Passed](https://github.com/Ducquanbm2/GradStudio/actions/runs/52266752104/job/161633531031) | [Passed](https://github.com/Ducquanbm2/GradStudio/actions/runs/52266752104/job/161633531490) |

At `31eb78b`, both installs succeeded. Both packages lacked the format:check script, so the jobs stopped before Prettier could inspect any files. Merging PA05 into H04 at `3d91dee` supplied H02. Both client jobs then passed installation, formatting, lint, tests and build with the same workflow. The server still lacked format:check, so GitHub skipped lint, HTTP tests and the S2 startup check. The first four runs failed overall.

Commit `d55141d` brought the server scripts into H04. Commit `3a091fd` added a second seed run, masked temporary keys and restricted triggers to pushes to main or PA05 and PRs targeting those branches. This is narrower than the original all-branch plan. Both jobs passed on the PR and again on PA05 after merge `064e873`, including both seed runs and the S2 check. On 30 December `7e8f7e7` removed the push filter so every branch push triggers both CI jobs. The per-file contract checks and the pre-commit hook run locally.

### Local automated gate evidence from PA#3 and PA#4

The team ran these checks locally during PA#3 and PA#4. The PA#3 links open the original TAP logs. The PA#4 links open the dated reports of the local runs. The GitHub Actions runs and screenshot above cover PA#5.

| Milestone and check | Red commit and result | Fix commit and green result |
| --- | --- | --- |
| PA#3 · 1 Dec · Staff date filter unit and browser tests | [`d345d4c`](https://github.com/Ducquanbm2/GradStudio/commit/d345d4c) caught the invalid native date treated as an empty filter. The [unit log](checks/t13-improve-native-unit-red.log) reports 5/6 passed and the [browser log](checks/t13-improve-native-date-red.log) reports 2/4 TAP tests passed. | [`3ff8019`](https://github.com/Ducquanbm2/GradStudio/commit/3ff8019) preserved the list for invalid input. The [unit rerun](checks/t13-improve-native-unit-green.log) passed 6/6 and the [browser rerun](checks/t13-improve-native-date-green.log) passed 4/4. |
| PA#3 · 1 Dec · G10 booking cancellation browser tests | [`3619525`](https://github.com/Ducquanbm2/GradStudio/commit/3619525) reproduced stale filtered rows and late cancellation updates. The [red TAP log](checks/g10-filter-red.log) reports 5/10 passed. | [`044f037`](https://github.com/Ducquanbm2/GradStudio/commit/044f037) reconciled the active view after cancellation. The [green TAP log](checks/g10-filter-green.log) reports 10/10 passed. |
| PA#4 · 20–21 Dec · P11 server regression tests | [`bac98a5`](https://github.com/Ducquanbm2/GradStudio/commit/bac98a5) added five failing regression cases. The [21 December QA report](checks/pa4-security-contract-qa.md#4-real-defects-caught-during-p11-audit--fixed-via-strict-tdd-red---green) records all five failing, including the concurrent deposit case. | [`59b7ab8`](https://github.com/Ducquanbm2/GradStudio/commit/59b7ab8) fixed the defects. The same report records 38/38 server tests passing, including the five regression cases. |
| PA#4 · 21–22 Dec · Fresh-seed bookings contract check | The edit-job guard at [`1f8467f`](https://github.com/Ducquanbm2/GradStudio/commit/1f8467f) caused two `GS-1022` examples to return 409 because the seed lacked a completed edit job. The [22 December AI log](https://github.com/Ducquanbm2/GradStudio/blob/fcc1bc3/AI-LOG.md#L1057-L1062) records 28/30 passed. | [`f70fde4`](https://github.com/Ducquanbm2/GradStudio/commit/f70fde4) added the missing seed fixture. The same log records 30/30 passed after a fresh seed. |

## 3. How to run them

Use Bash, Node 22, npm, OpenSSL and a disposable PostgreSQL 17 database. Run from the repository root. Tests and seed commands replace fixture data. Use the variable names in [server/.env.example](server/.env.example). For a local PostgreSQL 17 installation with a role allowed to create databases, run `createdb gradstudio_pa5` once and set `export DATABASE_URL=postgresql://localhost/gradstudio_pa5` using local authentication. Alternatively, provide the URL of an empty test database. The contract example below assumes the default PORT of 3001. The following environment matches the [workflow](.github/workflows/ci.yml). The tests use local SMTP fixtures and signed test responses.

```bash
export DATABASE_URL="${DATABASE_URL:?Set an isolated PostgreSQL test URL}"
export TZ=UTC APP_NOW=2026-10-23T14:00
export JWT_SECRET="$(openssl rand -hex 32)"
export VNP_HASH_SECRET="$(openssl rand -hex 32)"
export VNP_TMN_CODE=DEMO_TMN_CODE
export VNP_URL=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
export VNP_RETURN_URL=http://localhost:4173/thanh-toan/ket-qua
npm --prefix server ci --ignore-scripts
npm --prefix client ci --ignore-scripts
npm --prefix server run format:check
npm --prefix server run lint
npm --prefix server run seed && npm --prefix server run seed
npm --prefix server test
npm --prefix client run format:check
npm --prefix client run lint
npm --prefix client test
npm --prefix client run build
```

The client test command includes six routing cases. The S2 step starts the server with an empty secret and checks both exit status and diagnostic.

```bash
(
  set -e
  cd server
  status=0
  output=$(JWT_SECRET='' timeout 10s node src/index.js 2>&1) || status=$?
  test "$status" -eq 1
  grep -Fq 'JWT_SECRET is required' <<< "$output"
)
```

For contracts, run `npm --prefix server run seed` twice and start `npm --prefix server start`. In a second shell with the same test environment, run the following from the root.

```bash
(
  set -e
  for file in docs/api/0*.md; do
    npm --prefix server run seed
    node tool/contract-check.mjs --base http://127.0.0.1:3001 --only "${file##*/}"
  done
)
```

All 147 examples passed across nine independent runs on the PA#4 server. A single shared-state run passed 126/147. Earlier files change the booking and staff fixtures that later files expect. The global coverage check also flagged the missing example for `GET /api/assets/:filename` (34/35). The per-file results cover only the examples.

**Clean-copy verification (`checks/gates-final.txt`).** H12 cloned the GitHub repository, checked out [the `final` tag](https://github.com/Ducquanbm2/GradStudio/tree/final) at `40378c44391db45b3eae0d57bfc810a06518da21` and ran the gates on Node 22.22.1 with an isolated PostgreSQL 17.12 database. Both installs, formatter and lint checks, repeated seeding, 57/57 server tests, 59/59 client tests, Vite build, the expected missing-secret startup failure, 147/147 contract examples and both hook regression cases passed. The [transcript](checks/gates-final.txt) was written after tagging and records the full SHA tested. The earlier H11 run is recorded in commit `9c2509c`.

Activate the hook in each clone with `git config core.hooksPath .githooks`. It screens staged paths for sensitive filenames and uploads and runs formatting and lint against the staged contents of the affected workspaces. Run `bash checks/pre-commit-index.test.sh` to reproduce the two partial-staging cases. Commit `07cb446` failed because the hook accepted invalid staged contents. At `21f1490`, the same test passes both the rejection of invalid staged contents and the acceptance of valid staged contents when the working copy differs. Review push and pull request results in [GitHub Actions](https://github.com/Ducquanbm2/GradStudio/actions).

## 4. Rules file timeline

Reproduce the history with `git log --follow -p -- AGENTS.md`. Dates use the author’s calendar day. Two branches recorded the same review rule independently.

| Date | Commit | Rule added or changed (excerpt) | Reason and record |
| --- | --- | --- | --- |
| 2026-11-11 | `2d26c17` | “Mỗi route phải mở trực tiếp ở đúng trạng thái.” | PA#2 used three independently accessible prototype screens. See [prototype routes](PROTOTYPE.md). |
| 2026-11-27 | `b621fcb` | “Every endpoint must be documented and committed” before a front-end caller. | The team split the SPA and mock server across contributors. T02 in [AI-LOG.md](AI-LOG.md) records the router and proxy setup. |
| 2026-12-01 | `b4c8182` | “The frontend must clear authentication state” on 401. | T07 introduced protected routes. A rejected session had to return the user to sign-in. See the T07 core auth log. |
| 2026-12-01 | `18cb146` | “append the exact user prompt(s)” to brief.md. | T07 review exposed gaps in the development record. See the T07 review fix entry about restoring AI-LOG. |
| 2026-12-01 | `cf02dc7` | “another teammate must review and merge it” for Trường’s PRs. | The team required an independent handoff after the G8 integration. See the G8 rollback preparation entry. |
| 2026-12-01 | `05376b3` | “Do not merge these PRs yourself or enable auto-merge.” | The rollback branch retained the same restriction when withdrawing G8 for review. See the G8 rollback verification entry. |
| 2026-12-13 | `d70e44d` | “A confirmed deposit re-checks R1 availability.” The PA#4 rewrite replaced the client-only rules and added server test protection. | Payment confirmation moved to Express. The later P11 test in §5 checks this existing R4 rule under concurrency. |
| 2026-12-29 | `a58c4d3` | Added the gate table, transaction locking, fresh-seed checks and a rule against adding `eslint-disable` comments to force a green gate. | §5 records the P11 slot race, the GS-1022 fixture failure and the [ClashChecker suppression](#pa3--the-assistant-silenced-a-lint-rule-instead-of-fixing-the-dependency). |
| 2026-12-29 | `de3298f` | Standardized root commands with `npm --prefix`, bounded the missing-secret check with `timeout 10s` and required a fresh seed “before each file”. | [PR #44](https://github.com/Ducquanbm2/GradStudio/pull/44) review found differences from §3. Running the examples against shared state passed 126/147, while isolated runs passed 147/147. |
| 2026-12-30 | `aba8033` | Condensed the stack, canonical commands, never list and incident rules to 49 lines. Linked the detailed setup and gate reproduction in §3. | The prior file was 1,366 words. The team prioritized the rubric’s two-minute read and kept the commands in the root rules file. |

### Submitted log comparison · 29 December 2026

Both ZIP archives passed CRC verification. We compared the bytes of `gradstudio-team/AI-LOG.md` in each submission with the beginning of the current log.

| Submission | Result |
| --- | --- |
| PA#2 | The extracted submission and the snapshot at `a8d7717` match the beginning of the current log. |
| PA#3 | Lines 1–891 match through T15. Lines 892–897 contain one additional entry dated 2 December about the final packaging review. The ZIP's Git HEAD points to `codex/pa3-submission`. The shared branch at `8daeb16` ends before T15. |
| PA#4 | All 246,735 bytes match both `fcc1bc3` and the beginning of the current log. The extra PA#3 packaging entry was already absent in this submission. |

The PA#5 log records the discrepancy separately to preserve the submitted PA#4 history. To repeat the comparison, read each ZIP member as bytes and compare the first 891 lines for PA#3 and the full member length for PA#4.

## 5. Self-review

### PA#3 · An invalid staff date looked like a cleared filter

The assistant-generated staff filter missed a browser edge case. The date input could return an empty value while the browser still reported bad input. The staff screen treated an impossible date as a request for all jobs. Unit and browser cases in `d345d4c` caught the distinction ([browser log](checks/t13-improve-native-date-red.log)). Commit `3ff8019` passed the native validity flag to validation and kept the current list visible. The regression case captures browser behavior more precisely than another date-format rule would.

### PA#3 · A late cancellation changed the current booking view

The assistant’s admin update kept cancelled bookings in a filtered list and could apply a late response after navigation. The [G10 browser run](checks/g10-filter-red.log) in `3619525` reproduced the stale state. Commit `044f037` checked the current selection and filter when applying the response. The browser test now checks both navigation and mutation timing, so the team could retain the existing rules and enforce this case directly.

### PA#3 · The assistant silenced a lint rule instead of fixing the dependency

In T11 (`38bdab7`, logged in [AI-LOG.md](AI-LOG.md) as Antigravity work), the assistant-generated ClashChecker reset effect used `[resetKey]` with a `react-hooks/exhaustive-deps` suppression. Replaying ESLint at `084dcbf` reported the `roomOptions` dependency error and recorded a separate reset-effect diagnostic as suppressed. Removing the comment exposed the missing `reset`, `clearErrors`, and `initialValues` field dependencies. In `cffc6a9`, Quân removed the suppression, included the form callbacks in the dependency list, and read the latest `initialValues` from a ref so `resetKey` could still control the reset. The same lint check passed on the fixed component. The [never list](AGENTS.md#5-never-list) added a rule against suppressing ESLint diagnostics in `a58c4d3`.

### PA#4 · The fixture omitted the completed edit job

The final-link check in `1f8467f` required completed editing. The assistant added the guard without updating the GS-1022 fixture. Two of 30 bookings examples returned 409, blocking both final-link delivery and receipt. The PR #33 review in [AI-LOG.md](AI-LOG.md) records the failure. Commit `f70fde4` seeded JOB-1022-EDIT as complete. All 30 examples passed in the isolated rerun. The [fresh-seed rule](AGENTS.md#6-rules-added-from-real-incidents) landed in `a58c4d3`. Commit `de3298f` made the reset explicit for every file, as shown in §3.

### PA#4 · Concurrent deposits could reserve the same slot

The assistant’s original check left a gap between reading availability and reserving a slot. Two confirmations could each observe availability before either transaction committed. The R4 case in `bac98a5` sends three confirmations for the same slot and requires one success and two conflicts. Commit `59b7ab8` serialized slot checks by schedule date across payment confirmation and rescheduling. The test protects R4 from `d70e44d`. The [transactional lock rule](AGENTS.md#6-rules-added-from-real-incidents) in `a58c4d3` records the implementation constraint. A losing customer’s verified deposit remains available when the admin finds a free replacement slot.

### PA#5 · The room list changed identity on re-render

The H02 checks caught two separate issues locally. Replaying `npm run format:check` on Node 22 after installing from the lockfile flagged 60 files at `cc8c28a`. The same command passed after the formatting commit `df389fc`. To reproduce each result, use a separate checkout of the corresponding commit and run `npm --prefix client ci --ignore-scripts` followed by `npm --prefix client run format:check` from the root.

At `084dcbf`, ESLint reported 16 client errors locally. In the assistant-generated ClashChecker, a newly allocated fallback array could retrigger the room-selection effect. The react-hooks/exhaustive-deps diagnostic identified the dependency. Commit `cffc6a9` memoized room options, corrected the other violations, and removed the repository's sole legacy `eslint-disable-line` comment in `ClashChecker.jsx` rather than suppressing any rule (leaving zero `eslint-disable` comments and zero `.skip`/`.only` tests across both workspaces). Replaying lint at the failing revision and at `ee7d71a` reproduced the failure and clean result. The existing exhaustive-deps rule now catches recurrences in CI, so a second written rule would duplicate the check.

## 6. Human gates

| Operation | Responsible person | Control and where it is recorded |
| --- | --- | --- |
| Reset or migrate a persistent database | Database owner / developer | Automated seeding runs only on disposable CI Postgres ([ci.yml](.github/workflows/ci.yml), [run `52266752104`](https://github.com/Ducquanbm2/GradStudio/actions/runs/52266752104/job/161633531490)) and isolated clean-room test DBs ([checks/gates-final.txt](checks/gates-final.txt)). [AGENTS.md](AGENTS.md#5-never-list) forbids changing schema outside `server/src/db/schema.sql`. |
| Push and merge into `PA05` or `main` | Peer reviewer (distinct from PR author); Quân coordinates the final `PA05` → `main` merge | [AGENTS.md](AGENTS.md#5-never-list) and [§6](AGENTS.md#6-rules-added-from-real-incidents) (`18cb146`, `cf02dc7`, `05376b3`) require peer review and prohibit self-merging. Distinct merge authors across PA#5: Việt merged H02 (`14976be`), H09 (`37fb2d8`), H11 (`4a70576`); Quân merged H03 (`e7fb153`), H05 (`01ab817`), H04 (`064e873`); Trường merged H08 (`e8d7891`), H07 (`87acee0`), H10 (`7fa24aa`). |
| Send email outside Mailpit or charge outside VNPay Sandbox | Studio operator with explicit authority | [AGENTS.md](AGENTS.md#5-never-list) forbids live payment gateways and live SMTP. [server/.env.example](server/.env.example) contains only placeholders (`SMTP_HOST=localhost`, `SMTP_PORT=1025`, empty `SMTP_USER`/`SMTP_PASS`, `VNP_URL` pinned to VNPay Sandbox); tests use local SMTP fixtures and HMAC-signed sandbox test payloads. |
| Block secrets, `.env` files and uploads from Git | Every committer locally; enforced automatically by hook | [.githooks/pre-commit](.githooks/pre-commit) (`ec69769`, hardened in `8dda322`) blocks staged `.env*` (except `.env.example`), `marking.env`, `*.pem`, `*.key`, `credentials.json`, and `uploads/*`; [AGENTS.md](AGENTS.md#5-never-list) forbids committing secrets or uploads. |
| Pre-submission secret and `.env.example` audit | Trường | Logged manually with `Tool: none` in [AI-LOG.md](AI-LOG.md) at `1c74bd0` (replacing the initial template scaffold committed in `48c01f3` with verified outputs of all four inspection commands) and confirmed against [server/.env.example](server/.env.example). |
| Tag `final` and package/submit the archive | Trường authorized the tag and gate run (H12). Quân coordinates packaging and submission. | The [tag](https://github.com/Ducquanbm2/GradStudio/tree/final), [gate transcript](checks/gates-final.txt) and H12 AI log record the tag and verification. The archive extraction check records `.git/` and the excluded dependencies, env files and uploads. |

### Why these steps stayed with humans

- **Secret and credential history audit (`1c74bd0`, `Tool: none`):** Publishing a live key inside a `.zip` containing `.git/` cannot be undone with one command once submitted. An assistant cannot reliably tell whether an unfamiliar string is a personal/third-party credential or a benign placeholder, and text searches over Git history require human judgment on scope (as the 10-vs-15 `JWT_SECRET=` count at `48c01f3` illustrates). Trường reviewed the files locally so potentially sensitive material stayed out of AI prompts and a team member could verify the submission contents directly. He recorded the manual audit (`Tool: none`) and the results of the four checks in `1c74bd0`.
- **PR diff approval and rejecting destructive history rewrites (`14976be`, `05376b3`, `Rejected` entries in `AI-LOG.md`):** Assistants optimize for making a branch pass and can accidentally overwrite shared records or bypass review boundaries. In PR #39 (`ee7d71a`), the proposed branch deleted 429 lines of `brief.md`; Việt caught the deletion during review, rejected automatic merge (logged under `Rejected` in [AI-LOG.md](AI-LOG.md)), and preserved all 444 original lines in `14976be`. Earlier in PA#3, Trường reverted an unreviewed G8 merge (`05376b3`) and recorded the peer-merge gate in `cf02dc7`.
- **Final tag and submission archive verification (H12):** Opening the packaged `.zip` in a fresh folder to confirm `.git/` integrity, zero leaked secrets, and exact filename alignment with [SELF_ASSESSMENT_REPORT.md](SELF_ASSESSMENT_REPORT.md) stays with a human before uploading under a student account.

### Review evidence from PR #39

The H02 client checks passed locally, but review of `git diff --numstat 38d11c5 ee7d71a -- brief.md` revealed 429 deletions. The proposed file replaced earlier prompts with four H02 requests. The reviewer preserved the 444 original lines and appended the new material in merge `14976be`. Verify with `git diff --numstat 38d11c5 14976be -- brief.md` (61 additions, zero deletions). The review used AI assistance, recorded in [AI-LOG.md](AI-LOG.md). Việt merged the separate [H09 audit](https://github.com/Ducquanbm2/GradStudio/pull/45) at `37fb2d8` and the [H11 clean-copy verification](https://github.com/Ducquanbm2/GradStudio/pull/47) at `4a70576`.

### Reproducing the H09 count

The ten commits listed in the manual record can be reproduced with `git log 48c01f3 -S 'JWT_SECRET=' --format='%h' -- . ':(exclude)AI-LOG.md'`. Including the log at that revision yields 15 commits. The five additional matches come from log entries. The search counts changes to a string, so the audit also required reviewing the matched content.

## 7. What we would change

On our next project, the first gate we would set up is GitHub Actions running Prettier and ESLint on every branch push and pull request. We would add the test command as soon as the first tests exist. Adding CI in PA#5 left us with one milestone of run history and 99 files flagged by Prettier (`cc8c28a`, `fcf390b`). ESLint reported 16 client errors at `084dcbf`. In the same revision, an older suppression from `38bdab7` hid a separate dependency diagnostic in ClashChecker. We would pair early CI with peer review of any suppression and run the API examples with a fresh seed for each file as soon as the contract exists. That setup would flag a fixture regression like the missing `JOB-1022-EDIT` case (`1f8467f` → `f70fde4`) during verification.
