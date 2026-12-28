# GradStudio verification history

## 1. Team

PA#2 delivered three prototype screens for the catalogue, scheduling advice and appointment review. The Git history attributes the prototype commits to Quân. The table uses the responsibility records in [FRONTEND.md](FRONTEND.md), [BACKEND.md](BACKEND.md) and the [PA#5 plan](docs/PA%235/plan.md) for subsequent milestones.

| Member | PA#3 | PA#4 | PA#5 assignment |
| --- | --- | --- | --- |
| Nguyễn Đức Quân · 24120218 | Auth, catalogue, customer payments and gallery | Schema, seed, auth, payments and client integration | Client checks, rules and submission |
| Trần Lê Đức Việt · 24120245 | Chat, scheduling, booking and admin flows | API contracts, chat, scheduling, bookings, settings and backend guide | CI, history, harness and assessment |
| Trần Nhật Trường · 24120486 | Mock server, staff UI and integration QA | Jobs, uploads, reminders and end-to-end QA | Server checks, hook, audit and clean-copy verification |

## 2. The gates

Commands run at the repository root. The client format and lint checks require Quân's H02 branch at `ee7d71a`. The CI column describes the workflow definition. Hosted run evidence is pending.

| Checks | Tool | Command | Where it runs | Commit added | First available failure evidence |
| --- | --- | --- | --- | --- | --- |
| Client formatting | Prettier | `npm --prefix client run format:check` | H02 locally, client CI | `cc8c28a` | `cc8c28a` before `df389fc` |
| Client lint | ESLint | `npm --prefix client run lint` | H02 locally, client CI | `084dcbf` | 16 errors at `084dcbf` |
| Server formatting | Prettier | `npm --prefix server run format:check` | Server CI requires H03 | Pending H03 | Pending H03 |
| Server lint | ESLint | `npm --prefix server run lint` | Server CI requires H03 | Pending H03 | Pending H03 |
| Server HTTP tests | Node test runner | `npm --prefix server test` | Local and server CI | `2aed5de`, serialized in `b5b30de` | `bac98a5` |
| Client unit and routing tests | Node test runner | `npm --prefix client test` | Local and client CI | `34ae0fd`, routing included in `cffc6a9` | Staff date validation at `d345d4c` |
| Production build | Vite | `npm --prefix client run build` | Local and client CI | `2d26c17`, moved in `d267479` | No recorded failed build verified |
| Staged changes | Git | `git commit` | Local after H05 activation | Pending H05 | Pending H05 |
| Push and pull request checks | GitHub Actions | Push a branch or open a PR | GitHub | `c5c462f`, `0fa9e98`, `887393f` | Awaiting first hosted run |
| API examples | contract-check | `node tool/contract-check.mjs --only 05-bookings.md` | Local, fresh seed per file | `b621fcb` | `1f8467f` introduced the prerequisite missing from the fixture |
