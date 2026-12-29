# GradStudio · PA#5 — Harness and AI dossier

Nguyễn Đức Quân (24120218) · Trần Lê Đức Việt (24120245) · Trần Nhật Trường (24120486)

## Self-assessment · 30 December 2026

| # | Criterion | Maximum | Claimed | Evidence and rationale |
|---|---|---:|---:|---|
| 1 | The rules file and how it changed | 15 | 13 | [Nine changes](HARNESS.md#4-rules-file-timeline) trace the rules from PA#2 through PA#5. Commit `a58c4d3` linked the GS-1022 fixture failure and concurrent deposits to [specific rules](AGENTS.md#6-rules-added-from-real-incidents). Commit `de3298f` aligned the eight root commands and per-file setup with the harness. The rules still cover substantial detail for a two-minute read. |
| 2 | Gates that run and can fail | 25 | 20 | [Gate inventory](HARNESS.md#2-the-gates) and [reproduction steps](HARNESS.md#3-how-to-run-them). Local Prettier and ESLint checks caught actual violations. The [first run](https://github.com/Ducquanbm2/GradStudio/actions/runs/52224366183) stopped on missing scripts. Both jobs passed on [PR #40](https://github.com/Ducquanbm2/GradStudio/actions/runs/52255142748) and [PA05](https://github.com/Ducquanbm2/GradStudio/actions/runs/52498795128). CI history covers one milestone and the final clean-copy record is outstanding. |
| 3 | Self-review: what the harness caught | 25 | 24 | [Five incidents across three milestones](HARNESS.md#5-self-review) identify the error, check, fix and reason for retaining a rule or test. The [G10 browser test](checks/g10-filter-red.log) exposed stale filters at `3619525`, fixed in `044f037`. The automated concurrent-deposit case in `bac98a5` led to schedule locking in `59b7ab8`. The PR #33 review log records the fixture failure. Its raw output was not archived. |
| 4 | AI-LOG.md for the whole project | 20 | 18 | [AI-LOG.md](AI-LOG.md) spans PA#2–PA#5. Examples include the T13 date fix (`3ff8019`), GS-1022 seed correction (`f70fde4`) and H02 lint fixes (`cffc6a9`). The [archive comparison](HARNESS.md#submitted-log-comparison--29-december-2026) found one packaging entry missing after PA#3. A dated correction at `34f5f42` preserves that entry and the original PA#4 prefix. |
| 5 | Human gates | 10 | 6 | [Human gates](HARNESS.md#6-human-gates) records merge responsibilities and the controls on database and live-service access. The [hook](.githooks/pre-commit) rejected a Vietnamese upload path after `8dda322`. The manual audit and a matching explanation of work reserved for a person still need evidence. |
| 6 | Commit history of the harness | 5 | 4 | Client formatting (`cc8c28a`), server lint (`484571f`), CI (`c5c462f`), the hook (`ec69769`) and harness documentation (`d1e9bd6`) have separate commits. Earlier work sometimes combined features, rules and logs, including `b4c8182`. |
| | **Total** | **100** | **85** | **24120218-24120245-24120486_85.zip** |

## What we did not manage

- GitHub Actions began in PA#5. The [workflow](.github/workflows/ci.yml) covers pushes to main and PA05 and pull requests targeting them. A standalone push to another branch does not trigger CI. We cannot show runs across multiple milestones.
- The nine independently seeded contract files passed 147/147 examples. A shared-state run passed 126/147, and the global check found examples for 34/35 endpoints. The missing example is `GET /api/assets/:filename`.
- The team reflection and manual audit are pending. At this assessment date the repository also lacks the Actions screenshot and the output of every gate on a fresh checkout of the final tag.
