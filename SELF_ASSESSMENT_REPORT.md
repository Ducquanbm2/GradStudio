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
