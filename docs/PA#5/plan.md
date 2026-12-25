# Kế hoạch chi tiết & Phân chia công việc PA#5 — Harness and AI Dossier (GradStudio)

- **Môn học:** CSC13008 · **Trọng số:** 5% (100 điểm)
- **Deadline:** **Thứ Tư, 30/12/2026, 22:00**
- **Nhánh tích hợp PA#5:** `PA05` (tách từ `origin/pa4` tại `b0e23e1`; mọi PR của thành viên tạo vào `PA05` và có peer review trước khi merge)
- **Nhóm (3 thành viên, thứ tự MSSV tăng dần):**
  - `24120218` — Nguyễn Đức Quân (`Ducquanbm2`)
  - `24120245` — Trần Lê Đức Việt (`dviet193`)
  - `24120486` — Trần Nhật Trường (`TNTruong196`)
- **Tên file nộp:** `24120218-24120245-24120486_<total>.zip` (nộp kèm thư mục ẩn **`.git/`**, gắn `git tag final` trước khi zip; **loại bỏ** `node_modules/`, `.env`, `marking.env`, `uploads/`, giữ `.env.example`).

---

## 1. Phân tích Rubric PA#5 & Hiện trạng thực tế của repo (`origin/pa4` `b0e23e1`)

| # | Tiêu chí Rubric | Điểm | Hiện trạng thực tế đã kiểm tra trên repo | Khoảng trống cần bổ sung ở PA#5 | Điểm mục tiêu (trung thực) |
|---|---|---:|---|---|---:|
| **1** | **The rules file (`AGENTS.md`) and how it changed** | **15** | **Rất tốt:** `AGENTS.md` đã có **7 commit thật** xuyên suốt PA#2 (`2d26c17`), PA#3 (`b621fcb`, `b4c8182`, `18cb146`, `cf02dc7`, `05376b3`), PA#4 (`d70e44d`). | Chưa liệt kê đúng bộ lệnh gate mới (`format:check`, `lint`, `test`) trùng khớp `HARNESS.md`; cần rút gọn đọc trong ~2 phút và gắn tường minh >= 2 dòng rule với sự cố thật trong `Self-review`. | **14–15 / 15** |
| **2** | **Gates that run and can fail** | **25** | **Điểm yếu lớn nhất hiện tại:** Có test runner tốt (`server` 57/57, `client` 53/53 + 6 routing, `contract-check` 147/147, P11/P12 QA), **NHƯNG chưa có Formatter (Prettier), chưa có Linter (ESLint), chưa có `.github/workflows/ci.yml` (`gh run list` = `[]`), chưa có pre-commit hook.** | Cài Prettier + ESLint **pure-JS** (`npm ci --ignore-scripts` phải pass!), tạo `.github/workflows/ci.yml` chạy đúng cùng lệnh trên mọi push/PR, tạo `.githooks/pre-commit`, và tạo bằng chứng **RED → GREEN thật** cho từng gate. *Lưu ý trung thực:* CI mới tạo ở PA#5 (không có lịch sử run từ PA#2/PA#3) → không giả mạo lịch sử, tự chấm sát thực tế band 15–21 (`~19–20/25`) để tránh phạt `Honesty adjustment`. | **19–21 / 25** |
| **3** | **Self-review: what the harness caught** | **25** | **Rất mạnh:** Có sẵn nhiều sự cố thật, rõ commit, bắt bởi automated gate/review trải đều PA#3 (`18cb146`, `cf02dc7`/`05376b3`, `3619525`→`044f037`), PA#4 (`f70fde4` `contract-check` bắt thiếu `JOB-1022-EDIT`, `bac98a5`→`59b7ab8` P11 TDD bắt TOCTOU double-booking & `X-Forwarded-For` `500`, `9f742a9`→`95f947d` PO reminder overwrite), và PA#5 (CI/lint/format bắt lỗi). | Chọn **4–5 sự cố sắc nét nhất** từ >= 3 milestone, mỗi sự cố ghi rõ: AI tạo sai gì → check nào bắt → commit fix → dòng rule thêm sau đó (hoặc lý do không cần rule). Kiểm tra 100% hash tồn tại trong git. | **24–25 / 25** |
| **4** | **`AI-LOG.md` for the whole project** | **20** | **Rất mạnh:** Đã có **112+ commit thật** xuyên suốt PA#2 (`2026-11-11`), PA#3 (`2026-11-27..12-02`), PA#4 (`2026-12-13..12-23`), đủ cả 3 thành viên (`Trường`, `Quân`, `Việt`), `Changed`/`Rejected` cụ thể. | **Tuyệt đối không sửa/xóa entry cũ PA#2–PA#4** (giảng viên so sánh với file zip PA#2–PA#4 đã nộp!). Chỉ **append** dưới `## PA#5`, ghi rõ commit thật và thêm mục `Tool: none`. | **19–20 / 20** |
| **5** | **Human gates** | **10** | **Tốt nhưng thiếu 1 mảnh ghép:** Lịch sử git **0 secret / 0 file `.env`**; có `server/.env.example`. **Chưa có entry `Tool: none` trong `AI-LOG.md`** (rubric 9–10 điểm yêu cầu tường minh ít nhất 1 việc nhóm chọn không giao AI + lý do + entry `Tool: none` hoặc `Rejected` khớp trong `AI-LOG.md`). | Liệt kê đủ thao tác không thể undo bằng 1 lệnh (reset/migrate DB, push/merge `main`, gửi email thật ngoài Mailpit, thanh toán ngoài sandbox, `git tag final` & đóng gói zip), ghi rõ **ai chạy** + **nơi ghi nhận** (commit author / dòng never-list / hook / CI); thực hiện ít nhất 1–2 việc **thủ công hoàn toàn** và log `Tool: none`. | **10 / 10** |
| **6** | **Commit history of the harness** | **5** | Lịch sử các milestone trước rõ ràng, đúng tên/email từng thành viên. | Trong PA#5 bắt buộc **1 commit riêng cho mỗi phần harness** (1 commit Prettier, 1 commit ESLint, 1 commit CI, 1 commit hook, 1 commit `AGENTS.md`, 1 commit `HARNESS.md`, 1 commit `AI-LOG.md`...), rải đều từ 25/12 đến 30/12, **không squash/rebase/viết lại lịch sử**. | **4–5 / 5** |
| | **TỔNG DỰ KIẾN** | **100** | | *Chấm tự đánh giá thận trọng trong biên `±10` (dự kiến tự chấm ~88–92/100 tùy kết quả thực tế).* | **90–96 / 100** |

---

## 2. Nguyên tắc thiết kế chia việc ít phụ thuộc nhất (Zero-Wait Architecture)

Để **cả 3 thành viên làm song song ngay từ Ngày 1 (25/12) mà không phải chờ nhau**, ta áp dụng 2 kỹ thuật giống PA#4:

### A. Hợp đồng tên lệnh Gate (đã chốt sẵn trên nhánh `PA05`)
Cả nhóm cố định đúng 6 tên script sau (không đổi giữa chừng):
- Trong `client/package.json`:
  - `npm --prefix client run format:check` (kiểm tra Prettier, **không ghi đè**)
  - `npm --prefix client run lint` (kiểm tra ESLint)
  - `npm --prefix client test` (unit tests `tests/*.test.mjs` — có thể kèm `node --test src/utils/authRouting.test.js`)
  - `npm --prefix client run build` (build `client/dist/`)
- Trong `server/package.json`:
  - `npm --prefix server run format:check` (kiểm tra Prettier)
  - `npm --prefix server run lint` (kiểm tra ESLint)
  - `npm --prefix server test` (HTTP integration tests trên PostgreSQL 17)

> **Lợi ích cốt lõi:** Nhờ chốt tên lệnh ngay trên `PA05`, **Việt viết `.github/workflows/ci.yml` song song ngay với Quân (`client/`) và Trường (`server/`)** mà không cần đợi ai cài xong ESLint/Prettier.

### B. Tách rạch ròi quyền sở hữu file (Disjoint File Ownership — 0 merge conflict)
- **Quân (`24120218`):** Sở hữu `client/` (`client/package.json`, `client/eslint.config.mjs`, `client/.prettierrc.json`, `client/.prettierignore`, chỉnh format/lint trong `client/src/`), `AGENTS.md` (PA#5 sync), và bước đóng gói cuối (`git tag final` + zip).
- **Trường (`24120486`):** Sở hữu `server/` (`server/package.json`, `server/eslint.config.mjs`, `server/.prettierrc.json`, `server/.prettierignore`, chỉnh format/lint trong `server/src/`), `.githooks/pre-commit`, audit bảo mật/CI screenshot (`checks/ci-runs.png`), và kiểm chứng bản copy sạch (`checks/gates-final.txt`).
- **Việt (`24120245`):** Sở hữu `.github/workflows/ci.yml`, khảo cổ lịch sử Git/AI-LOG/Incidents, biên soạn **`HARNESS.md`** (7 mục), và **`SELF_ASSESSMENT_REPORT.md`**.
- **Quy ước `AI-LOG.md`:** Chỉ **append** dưới `## PA#5` theo đúng thứ tự thời gian; mỗi PR tự append phần của mình (khi merge conflict trên `AI-LOG.md` luôn giữ cả hai nhánh theo thứ tự ngày).

---

## 3. Sơ đồ phụ thuộc (DAG) & Lịch trình 5 ngày (25/12 → 30/12)

```mermaid
flowchart LR
    H01["H01 (Đã khởi tạo)<br/>Nhánh PA05 + chốt tên lệnh<br/>(25/12)"]

    H02["H02 (Quân)<br/>Prettier + ESLint cho client/<br/>+ 1 RED→GREEN thật"]
    H03["H03 (Trường)<br/>Prettier + ESLint cho server/<br/>+ 1 RED→GREEN thật"]
    H05["H05 (Trường)<br/>Pre-commit hook (.githooks/)<br/>+ test chặn secret/lint"]
    H04["H04 (Việt)<br/>GitHub Actions (.github/workflows/ci.yml)<br/>chạy cùng lệnh + PG17"]
    H06["H06 (Việt)<br/>Khảo cổ git log AGENTS.md,<br/>AI-LOG.md & 5 sự cố Self-review"]

    H08["H08 (Quân)<br/>Cập nhật AGENTS.md gọn 2 phút<br/>+ nối >=2 rule với incident"]
    H07["H07 (Việt)<br/>Viết HARNESS.md (đủ 7 mục)<br/>(Mục 7 viết thủ công: Tool: none)"]
    H09["H09 (Trường)<br/>Audit secrets/Human gates + Tool: none<br/>+ chụp checks/ci-runs.png"]

    H11["H11 (Trường)<br/>Fresh-clone checkout & chạy lại<br/>mọi gate → checks/gates-final.txt"]
    H10["H10 (Việt)<br/>Viết SELF_ASSESSMENT_REPORT.md<br/>+ cross-check mọi commit hash"]
    H12["H12 (Quân)<br/>Merge PA05 → main, git tag final,<br/>tạo .zip có .git/ & nộp bài"]

    H01 --> H02
    H01 --> H03
    H01 --> H05
    H01 --> H04
    H01 --> H06

    H02 --> H08
    H03 --> H08
    H06 --> H08

    H02 --> H07
    H03 --> H07
    H04 --> H07
    H05 --> H07
    H06 --> H07

    H02 --> H09
    H03 --> H09
    H04 --> H09

    H07 --> H11
    H08 --> H11
    H09 --> H11

    H07 --> H10
    H11 --> H10
    H10 --> H12
```

---

## 4. Bảng phân chia công việc chi tiết (H01–H12)

### Nhóm nhiệm vụ của Nguyễn Đức Quân (`24120218` — 4 task)

| ID | Task | Nhánh Git | Phụ thuộc | Ngày dự kiến | File sở hữu & Yêu cầu kỹ thuật | Tiêu chí hoàn thành (DoD) |
|---|---|---|---|---|---|---|
| **H01** | Khởi tạo nhánh `PA05` & chốt tên lệnh gate | `PA05` (từ `origin/pa4`) | Không | **25/12** *(đã tạo sẵn)* | Đã khởi tạo nhánh `PA05` từ `origin/pa4` (`b0e23e1`) kèm bảng phân công này (`docs/PA#5/plan.md`). Cả nhóm xác nhận 6 tên script gate trước khi mở PR. | Nhánh `origin/PA05` sẵn sàng; cả 3 thành viên đồng thuận 6 tên script gate. |
| **H02** | Thiết lập **Formatter (Prettier) + Linter (ESLint)** cho `client/` | `chore/quan-client-gates` | `H01` | **25–26/12** *(song song H03–H06)* | `client/package.json`, `client/package-lock.json`, `client/.prettierrc.json`, `client/.prettierignore`, `client/eslint.config.mjs`, `client/src/**`.<br>• Chỉ dùng gói **pure-JS** (`prettier`, `eslint`, `@eslint/js`, `globals`, `eslint-plugin-react`, `eslint-plugin-react-hooks`).<br>• **Tách commit riêng:** (1) commit thêm config Prettier + chạy thử fail (lưu log/commit RED), (2) commit format `client/src/`, (3) commit thêm config ESLint + lỗi lint RED thật, (4) commit sửa lỗi lint GREEN (không dùng `eslint-disable` vô cớ!), (5) commit `AI-LOG.md`. | `rm -rf client/node_modules && npm --prefix client ci --ignore-scripts` PASS; `format:check`, `lint`, `test` (53+6), `build` đều PASS; có commit/CI run RED → GREEN thật cho cả 2 gate. |
| **H08** | Rút gọn & đồng bộ **`AGENTS.md`** cho PA#5 | `docs/quan-agents-pa5` | `H02`, `H03`, `H06` | **27–28/12** *(song song H07, H09)* | `AGENTS.md`, `AI-LOG.md`.<br>• Đọc trọn trong **<= 2 phút** (~120–160 dòng), nêu rõ stack, **đúng các lệnh gate giống `HARNESS.md`**, quy ước dự án và `Never list` cụ thể cho GradStudio (`.env`, không sửa/skip test, không sửa schema ngoài `schema.sql`, không gọi thanh toán ngoài VNPay Sandbox, không gửi email thật ngoài Mailpit, không push/merge thẳng `main`).<br>• Ít nhất **2 dòng rule** trỏ trực tiếp tới sự cố thật trong `Self-review` / `AI-LOG.md` (vd: race condition `pg_advisory_xact_lock`, không sửa test/contract im lặng, bắt buộc peer review trước khi merge).<br>• **Commit riêng** cho `AGENTS.md` (Criterion 6!). | `AGENTS.md` ngắn gọn, lệnh khớp 100% `HARNESS.md`, commit riêng có message nêu rõ lý do từng thay đổi. |
| **H12** | Gắn `git tag final`, đóng gói `.zip` chuẩn & nộp bài | `PA05` → `main` | `H10`, `H11` | **29–30/12** (trước 20:00) | Merge `PA05` → `main` (qua PR có peer review), kéo sạch về máy, gắn **`git tag final`** (và `git push origin final`).<br>• Chạy script nén trực tiếp thư mục repo **bao gồm `.git/`**, loại tuyệt đối `node_modules/`, `server/.env`, `marking.env`, `server/uploads/`, giữ `server/.env.example`.<br>• Giải nén file `24120218-24120245-24120486_<total>.zip` sang `/tmp/verify-zip` kiểm tra `git status`, `git tag -l` có `final`, `git log -n 5`, đủ 8 tệp gốc bắt buộc. | File `.zip` giải nén kiểm tra sạch 100%, tên file đúng khớp tổng điểm trong `SELF_ASSESSMENT_REPORT.md`, nộp từ email `@student.hcmus.edu.vn`. |

---

### Nhóm nhiệm vụ của Trần Nhật Trường (`24120486` — 4 task)

| ID | Task | Nhánh Git | Phụ thuộc | Ngày dự kiến | File sở hữu & Yêu cầu kỹ thuật | Tiêu chí hoàn thành (DoD) |
|---|---|---|---|---|---|---|
| **H03** | Thiết lập **Formatter (Prettier) + Linter (ESLint)** cho `server/` | `chore/truong-server-gates` | `H01` | **25–26/12** *(song song H02, H04, H06)* | `server/package.json`, `server/package-lock.json`, `server/.prettierrc.json`, `server/.prettierignore`, `server/eslint.config.mjs`, `server/src/**`, `server/test/**`.<br>• Chỉ dùng gói **pure-JS** (`prettier`, `eslint`, `@eslint/js`, `globals`) — kiểm chứng `rm -rf server/node_modules && npm ci --ignore-scripts` PASS!<br>• Bật rule thực sự có giá trị (`no-unused-vars`, `no-undef`, `eqeqeq`, `no-eval`, `no-implied-eval`, `no-restricted-syntax` chặn `process.env` ngoài `env.js`).<br>• **Tách commit riêng:** (1) thêm Prettier config → ghi nhận RED thật trên `server/src/`, (2) commit format sạch, (3) thêm ESLint config → ghi nhận RED thật, (4) commit fix sạch (0 `eslint-disable`, 0 sửa/skip test!), (5) commit `AI-LOG.md`. | `npm --prefix server ci --ignore-scripts` PASS; `format:check`, `lint`, `npm test` (**57/57 PASS**), `contract-check` (**147/147**) đều PASS; có bằng chứng RED → GREEN thật cho từng gate. |
| **H05** | Tạo **Pre-commit Hook thuần bash** (`.githooks/pre-commit`) | `chore/truong-precommit-hook` | `H01` | **26/12** *(song song H02, H04, H06)* | `.githooks/pre-commit`, `AI-LOG.md`.<br>• Không dùng `husky` (tránh mọi rủi ro install script khi `--ignore-scripts`).<br>• Hook bash (`chmod +x`) tự động: (1) chặn commit nếu staged chứa `.env`, `marking.env`, khóa bí mật hoặc file trong `uploads/`; (2) chạy `format:check` & `lint` trên `client/` hoặc `server/` tương ứng với file staged.<br>• Chạy thử với 1 file sai format / `.env` giả ở local (không commit `.env` thật!) để ghi bằng chứng hook chặn RED thành công. | `.githooks/pre-commit` chạy sạch trên Linux/macOS/Git Bash; kích hoạt bằng `git config core.hooksPath .githooks`; commit riêng biệt. |
| **H09** | Kiểm toán **Human Gates + Secret Audit (`Tool: none`)** & chụp **`checks/ci-runs.png`** | `docs/truong-ci-evidence` | `H02`, `H03`, `H04` | **28/12** *(song song H07, H08)* | `checks/ci-runs.png`, `AI-LOG.md`.<br>• Thực hiện **thủ công (không dùng AI)** bước kiểm toán secret toàn bộ `git log --all`, kiểm tra `.env.example` không chứa giá trị thật, kiểm tra nhánh bảo vệ / quy trình VNPay Sandbox & Mailpit → ghi **ít nhất 1 entry `Tool: none`** chuẩn trong `AI-LOG.md` (đáp ứng điều kiện bắt buộc 9–10 điểm Criterion 5!).<br>• Sau khi CI từ `H04` đã có cả **run RED** và **run GREEN**, chụp ảnh trang GitHub Actions lưu tại **`checks/ci-runs.png`** (thể hiện rõ danh sách các run, có ít nhất 1 dấu đỏ `✗` nối tiếp bằng dấu xanh `✓`). | `checks/ci-runs.png` rõ nét, thể hiện run RED → commit GREEN; có entry `Tool: none` thật trong `AI-LOG.md`; xác nhận 0 secret trong toàn bộ git history. |
| **H11** | Kiểm chứng **Fresh-Copy Clean-Room** & xuất **`checks/gates-final.txt`** | `test/truong-gates-final` | `H07`, `H08`, `H09` | **29/12** | `checks/gates-final.txt`, `AI-LOG.md`.<br>• Làm đúng y quy trình chấm điểm trang 3 rubric: `git clone` repo ra thư mục mới tinh `/tmp/gradstudio-fresh` → `git checkout` commit ứng viên `final` → chạy **đúng từng lệnh** ghi trong `HARNESS.md` mục 3 (`How to run them`: `npm ci --ignore-scripts`, `seed`, `format:check`, `lint`, `server test`, `client test`, `authRouting`, `client build`) → lưu nguyên văn stdout/stderr & exit code vào **`checks/gates-final.txt`**. | Mọi lệnh trong `HARNESS.md` chạy mượt 100% trên bản clone sạch (0 chỉnh tay), output lưu nguyên văn trong `checks/gates-final.txt`. |

---

### Nhóm nhiệm vụ của Trần Lê Đức Việt (`24120245` — 4 task)

| ID | Task | Nhánh Git | Phụ thuộc | Ngày dự kiến | File sở hữu & Yêu cầu kỹ thuật | Tiêu chí hoàn thành (DoD) |
|---|---|---|---|---|---|---|
| **H04** | Thiết lập **GitHub Actions CI** (`.github/workflows/ci.yml`) | `ci/viet-github-actions` | `H01` | **25–26/12** *(song song H02, H03, H05)* | `.github/workflows/ci.yml`, `AI-LOG.md`.<br>• Trigger trên mọi `push` và `pull_request` (tránh bỏ sót nhánh).<br>• Dùng Node 22 + service container `postgres:17` (`DATABASE_URL` test, `JWT_SECRET` test không hardcode secret thật, `APP_NOW=2026-10-23T14:00`, `TZ=UTC`, `VNP_*` placeholder test).<br>• Chạy **đúng các lệnh gate giống hệt `HARNESS.md`**:<br>  1. `server`: `npm ci --ignore-scripts`, `npm run format:check`, `npm run lint`, `npm test`, kiểm tra S2 thiếu `JWT_SECRET` phải exit khác `0`.<br>  2. `client`: `npm ci --ignore-scripts`, `npm run format:check`, `npm run lint`, `npm test`, `node --test src/utils/authRouting.test.js`, `npm run build`.<br>• **Lưu ý vàng:** Đẩy PR `H04` sớm (khi `H02`/`H03` chưa merge hoặc trước commit fix lint/format) sẽ tạo ra **run RED thật tự nhiên** trên GitHub Actions, sau đó xanh lại khi `H02`/`H03` merge! Tuyệt đối không đặt `continue-on-error: true`! | Workflow chạy ổn định trên GitHub Actions, không có step nào bị vô hiệu hóa, tạo được cả bằng chứng RED lẫn GREEN thật. |
| **H06** | **Khảo cổ lịch sử Git** (`AGENTS.md`, `AI-LOG.md`, 5 sự cố `Self-review`) | `docs/viet-harness-forensics` *(hoặc trực tiếp cho `H07`)* | Không *(làm ngay 25/12!)* | **25–26/12** *(song song 100%)* | Kiểm tra không sửa file cũ:<br>• Chạy `git log --follow -p -- AGENTS.md` lập bảng **Rules file timeline** đầy đủ từ `2026-11-11` (`2d26c17`) đến `2026-12-28` (`H08`).<br>• Đối chiếu `AI-LOG.md` hiện tại với các bản zip đã nộp ở PA#2, PA#3, PA#4 xác nhận không bị mất/sửa entry cũ.<br>• Chọn **5 sự cố `Self-review`** trải đều PA#3, PA#4, PA#5 (gợi ý sẵn ở Mục 5 bên dưới), xác minh từng commit hash bằng `git show <hash>` đảm bảo khớp 100% sự thật. | Toàn bộ hash commit, ngày tháng, dòng rule, tên check đều đã kiểm chứng bằng `git show` (0 sai lệch với lịch sử). |
| **H07** | Biên soạn **`HARNESS.md`** (đủ 7 mục bắt buộc) | `docs/viet-harness-md` | `H02`, `H03`, `H04`, `H05`, `H06` | **27–28/12** *(song song H08, H09)* | `HARNESS.md`, `AI-LOG.md`.<br>• Đủ đúng **7 mục** theo trang 1–2 rubric:<br>  1. **Team:** Họ tên + MSSV + phần việc từng người từ PA#2→PA#5.<br>  2. **The gates:** 1 dòng/gate (Prettier `client`, Prettier `server`, ESLint `client`, ESLint `server`, Server tests `node --test`, Client unit tests, Client build, Pre-commit hook, GitHub Actions CI, Contract-check) — đủ 6 cột: *Checks / Tool / Command / Where it runs / Commit added / 1 run or commit where it went RED*.<br>  3. **How to run them:** Setup từ bản clone sạch (`npm ci --ignore-scripts`, PostgreSQL 17, biến từ `server/.env.example`), 1 lệnh/gate, kèm **link trang GitHub Actions** (`https://github.com/Ducquanbm2/GradStudio/actions`).<br>  4. **Rules file timeline:** Bảng đầy đủ từng commit thay đổi `AGENTS.md` từ `2d26c17` đến PA#5.<br>  5. **Self-review:** 4–5 sự cố chi tiết (xem Mục 5).<br>  6. **Human gates:** Bảng thao tác không thể undo bằng 1 lệnh + ai chạy + nơi ghi nhận + việc chọn không giao AI (`Tool: none`).<br>  7. **What we would change:** 1 đoạn ngắn (cả 3 thành viên cùng chốt & **tự viết tay**, ghi `Tool: none` trong `AI-LOG.md`!): giải thích gate nhóm sẽ dựng đầu tiên ở dự án sau (chính là **GitHub Actions CI + Formatter/Linter ngay từ ngày đầu PA#2**). | `HARNESS.md` khớp 100% với lịch sử git & `AGENTS.md`, không mâu thuẫn bất kỳ commit hash nào. |
| **H10** | Biên soạn **`SELF_ASSESSMENT_REPORT.md`** (PA#5) & kiểm chéo toàn bộ dossier | `docs/viet-pa5-self-assessment` | `H07`, `H11` | **29/12** | `SELF_ASSESSMENT_REPORT.md`, `AI-LOG.md`.<br>• Thay thế nội dung PA#3 cũ bằng bảng tự đánh giá **PA#5** (6 tiêu chí theo rubric: 15 / 25 / 25 / 20 / 10 / 5 = 100 điểm).<br>• Mỗi dòng chỉ thẳng file, mục trong `HARNESS.md`, commit hash hoặc CI run.<br>• Bổ sung mục **`What we did not manage`** trung thực (nhấn mạnh CI + Prettier/ESLint mới thiết lập ở PA#5 nên `checks/ci-runs.png` chưa có run từ PA#2–PA#4; chưa bật TypeScript/`tsc --noEmit`; 2 browser test PA#3 cũ còn trỏ `/test-payment`).<br>• Kiểm chéo bằng `git cat-file -e <hash>^{commit}` cho **100% commit hash** xuất hiện trong `HARNESS.md` và `SELF_ASSESSMENT_REPORT.md`. | 100% commit hash hợp lệ, tổng điểm hiệu chỉnh thực tế (không tự chấm khống tránh phạt Honesty adjustment `-3` đến `-10`). |

---

## 5. Ngân hàng 5 sự cố `Self-review` thực tế đã xác minh sẵn trong Git (cho `H06` & `H07`)

1. **[PA#3 — PR Review & Automated Browser Test] Lỗi race condition `from` khi logout & kiểm soát merge không qua duyệt**
   - **Trợ lý tạo sai:** Luồng auth T07 gặp lỗi điều hướng `from` sau logout (`b4c8182`), và nhánh G8 staff từng được merge trước khi đồng đội duyệt (`05376b3`).
   - **Check bắt được:** Teammate đọc diff PR + browser test (`routes-states.test.mjs`).
   - **Commit fix:** `18cb146` (Quân) & `cf02dc7` / `05376b3` (Trường).
   - **Rule thêm sau đó:** Bổ sung quy tắc bắt buộc peer review trước khi merge và kiểm chứng auth/a11y trong `AGENTS.md` (`18cb146`, `cf02dc7`).
2. **[PA#3 — Automated Browser Test] Lỗi nhập ngày lịch không tồn tại `2026-02-30` (`badInput`) & lọc danh sách booking sau hủy**
   - **Trợ lý tạo sai:** Bộ lọc ngày chấp nhận giá trị rỗng khi trình duyệt báo `badInput` cho ngày `2026-02-30`; màn Admin giữ bộ lọc cũ sau khi hủy booking.
   - **Check bắt được:** Automated unit & browser test (`3619525` RED → `t13-improve-native-date-red.log`, `g10-filter-red.log`).
   - **Commit fix:** `044f037` (lọc booking sau hủy) & các commit fix ngày lịch T13.
   - **Rule thêm sau đó:** Quy định kiểm tra ngày lịch hợp lệ (`YYYY-MM-DD`) và viết test RED trước khi sửa (`AGENTS.md` PA#4 `d70e44d`).
3. **[PA#4 — Automated Contract Gate `tool/contract-check.mjs`] PR #33 thêm cổng `finalLink` làm vỡ seed `GS-1022`**
   - **Trợ lý tạo sai:** Khi bổ sung ràng buộc PO #7 Q11 yêu cầu công việc `edit` phải `Hoàn thành` mới gắn được `finalLink`, trợ lý quên seed `JOB-1022-EDIT` cho booking `GS-1022` trong `server/src/db/seed.js`.
   - **Check bắt được:** Gate tự động `node tool/contract-check.mjs --only 05-bookings.md` báo FAIL **28/30** ngay sau fresh seed.
   - **Commit fix:** `f70fde4` (Trường).
   - **Rule thêm sau đó:** Bắt buộc chạy trọn 9/9 `contract-check.mjs` trên DB vừa `npm run seed` trước khi merge PR (bổ sung vào `AGENTS.md` ở `H08`).
4. **[PA#4 — Automated TDD RED & Security Harness `p11-security-qa.mjs`] Lỗi TOCTOU double-booking, crash `500` từ `X-Forwarded-For` và thiếu lọc `role='staff'`**
   - **Trợ lý tạo sai:** `confirmPayment` không khóa ngày lịch (cho phép 2 cọc đồng thời cùng giữ 1 phòng/thợ); `routes/payments.js` đọc thẳng header `X-Forwarded-For` dài 2000 ký tự gây lỗi PostgreSQL `22001` (`500`); `checkScheduleClash` chấp nhận ID `customer`/`superadmin` làm thợ chụp.
   - **Check bắt được:** Bộ test TDD RED `server/test/p11-security-hardening.test.js` (`bac98a5` — 5/5 FAIL) & harness `checks/p11-security-qa.mjs`.
   - **Commit fix:** `59b7ab8` (thêm `pg_advisory_xact_lock`, `net.isIP`, `AND role = 'staff'`, từ chối trường lạ ở `PUT /api/admin/settings`).
   - **Rule thêm sau đó:** Không tin header `X-Forwarded-For` thô, bắt buộc advisory lock theo ngày lịch khi giữ slot, và validate vai trò `staff` trong SQL (bổ sung vào `AGENTS.md` ở `H08`).
5. **[PA#4 / PA#5 — Automated TDD RED / CI Formatter & Linter Gate]**
   - **PA#4 (`9f742a9` RED → `95f947d` GREEN):** Trợ lý đặt `UNIQUE(booking_id)` trên bảng `notifications` khiến đổi lịch ghi đè nhắc lịch đã `sent` (vi phạm PO #7 Q12) và race condition với worker `reminders.js`; bắt được bởi `server/test/po-alignment.test.js` + `code-reviewer` độc lập → sửa bằng partial unique index + `FOR UPDATE`.
   - **PA#5 (CI Gate mới):** Lần chạy đầu của ESLint/Prettier trên GitHub Actions (`H02`/`H03`/`H04`) bắt lỗi format/biến thừa tự động (RED run trong `checks/ci-runs.png`) → commit fix chuyển xanh.

---

## 6. Checklist bắt buộc trước khi gắn `git tag final` và nộp bài

- [ ] Mọi PR đã merge sạch vào nhánh cuối (`PA05` → `main`), không còn nhánh/PR treo.
- [ ] **Không** chỉnh sửa bất kỳ entry cũ nào của PA#2, PA#3, PA#4 trong `AI-LOG.md`.
- [ ] Có ít nhất **1 entry `Tool: none`** trong `AI-LOG.md` khớp với mục `6. Human gates` của `HARNESS.md`.
- [ ] `server/.env.example` chỉ chứa placeholder, **0 secret** từng tồn tại trong `git log --all`.
- [ ] `rm -rf server/node_modules client/node_modules && npm --prefix server ci --ignore-scripts && npm --prefix client ci --ignore-scripts` PASS 100%.
- [ ] `checks/gates-final.txt` được tạo từ **bản clone mới tinh** sau `git checkout final`, chứa output mọi gate trong `HARNESS.md`.
- [ ] `checks/ci-runs.png` cho thấy rõ danh sách run trên GitHub Actions, gồm ít nhất **1 run RED** theo sau bởi **commit fix GREEN**.
- [ ] `SELF_ASSESSMENT_REPORT.md` khớp chính xác tổng điểm với tên file `24120218-24120245-24120486_<total>.zip`.
- [ ] File `.zip` **CÓ thư mục `.git/`** và **KHÔNG CÓ** `node_modules/`, `.env`, `marking.env`, `server/uploads/`.
