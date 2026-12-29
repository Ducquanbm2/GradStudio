# GradStudio · PA#5 self-assessment

Nguyễn Đức Quân (24120218) · Trần Lê Đức Việt (24120245) · Trần Nhật Trường (24120486)

**Draft · 29 December 2026.** The six criteria follow the [PA#5 assessment plan](docs/PA%235/plan.md). A dash marks a score awaiting review. The final assessment will use the same revision as the clean-copy checks.

## Assessment

| # | Criterion | Maximum | Score | Evidence and remaining checks |
|---|---|---:|---:|---|
| 1 | The rules file and how it changed | 15 | — | [Rules timeline](HARNESS.md#4-rules-file-timeline) tracks seven changes from `2d26c17` to `d70e44d`. H08 still needs to align [AGENTS.md](AGENTS.md) with the gate commands and link at least two rules to incidents. |
| 2 | Gates that run and can fail | 25 | — | [Gate inventory](HARNESS.md#2-the-gates) records failures and fixes for both workspaces. [PR #40](https://github.com/Ducquanbm2/GradStudio/actions/runs/52255142748) and the [PA05 push](https://github.com/Ducquanbm2/GradStudio/actions/runs/52266752104) passed both jobs. H11 must reproduce the [documented commands](HARNESS.md#3-how-to-run-them) on a fresh clone. |
| 3 | Self-review of what the harness caught | 25 | — | [Five incidents](HARNESS.md#5-self-review) span PA#3–PA#5. For example, the [admin browser test](checks/g10-filter-red.log) exposed a stale booking filter at `3619525`, fixed in `044f037`. The concurrent deposit test in `bac98a5` led to schedule locking in `59b7ab8`. Cross-check each incident against its AI log entry and the rule or regression test retained. |
| 4 | AI log for the whole project | 20 | — | [AI-LOG.md](AI-LOG.md) covers PA#2–PA#5. The [submission comparison](HARNESS.md#submitted-log-comparison--29-december-2026) documents the PA#3 exception below. The full PA#4 log matches the first 246,735 bytes of the current log. |
| 5 | Human gates | 10 | — | [Responsibilities and controls](HARNESS.md#6-human-gates) identify who handles database resets, merges, live services and submission. The [hook](.githooks/pre-commit) blocks sensitive paths. H09 still needs the reviewer’s own record of a manual decision and why the team reserved it for a person. |
| 6 | Commit history of the harness | 5 | — | Separate commits introduced client formatting (`cc8c28a`), server lint (`484571f`), CI (`c5c462f`, `0fa9e98`), the hook (`ec69769`) and the harness inventory (`d1e9bd6`). Verify the final rules and log commits in the submitted Git history. |
| | **Total** | **100** | **—** | Sum the six reviewed scores before naming the submission archive. |

## What we did not manage

- **CI history and coverage.** Prettier, ESLint, the hook and GitHub Actions arrived in PA#5. The [first CI run](https://github.com/Ducquanbm2/GradStudio/actions/runs/52224366183) stopped on missing scripts. The actual formatting and lint failures were reproduced locally. Since `3a091fd`, [CI](.github/workflows/ci.yml) runs on pushes to main or PA05 and pull requests targeting those branches. Other branch pushes have no standalone run.
- **Archive continuity.** The submitted PA#3 log contains one extra six-line entry about packaging on the separate submission branch. It was already absent from the PA#4 submission. The PA#5 log records this discrepancy.
- **Contract coverage.** All 147 examples passed with an independent seed per file. A shared-state run passed 126/147, and the coverage check found examples for 34/35 endpoints. The missing example is `GET /api/assets/:filename`.
- **Client checks.** The JavaScript client has no TypeScript check. Two PA#3 browser suites still refer to the retired `/test-payment` route ([payments](client/tests/browser/customer-payment.test.mjs), [routing](client/tests/browser/routes-states.test.mjs)). The [PA#4 browser checks](checks/p12-e2e-qa.mjs) cover the later flow separately.

## Evidence pending before scoring

| Owner | Required evidence | Where to verify |
|---|---|---|
| Quân · H08 | Record the PA#5 rules commit and check that command names match the workflow. | AGENTS.md and HARNESS.md §4 |
| Trường · H09 | Capture failed and successful runs, document the manual audit and its rationale. | checks/ci-runs.png and the corresponding AI-LOG.md entry |
| Team · H07 | Write the reflection together and record who made the decision. | HARNESS.md §7 and the team's own log entry |
| Trường · H11 | Record the tested revision, output and exit codes from a fresh clone. | checks/gates-final.txt |
| Việt · H10 | Check every cited commit against the final history, reconcile the six scores and record the total. | HARNESS.md and this report |
