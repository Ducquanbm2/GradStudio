# Kế hoạch chi tiết & Phân chia công việc PA#6 — Final Demo & Individual Oral (GradStudio)

- **Môn học:** CSC13008 · **Trọng số:** **15% toàn khóa** (100 điểm Team × hệ số cá nhân)
- **Tài liệu gốc:** [PA6-rubric-final-demo-and-oral.pdf](PA6-rubric-final-demo-and-oral.pdf) · [PA6-SELF_ASSESSMENT_REPORT-template-cq2024-31.md](PA6-SELF_ASSESSMENT_REPORT-template-cq2024-31.md)
- **Deadline nộp trước slot:** **Thứ Ba, 05/01/2027, 22:00** (nộp từ tài khoản 1 thành viên trên Classroom PA#6 Assignment)
- **Ngày Demo & Vấn đáp (Oral):** **Thứ Năm, 07/01/2027** (Online Google Meet — 9:00 lớp Thầy Trương Phước Lộc / 13:30 lớp Thầy Trần Văn Quý)
- **Nhánh tích hợp PA#6:** `pa6` (tách từ `main` tại `57531d3`; push sạch lên `origin/pa6`, mọi PR nhỏ vào `pa6` có CI xanh & peer review; cuối cùng merge `pa6` → `main` trước giờ demo và đảm bảo **cả 3 máy đều ở đúng commit đó với `git status` sạch**)
- **Nhóm (3 thành viên, thứ tự MSSV tăng dần):**
  - `24120218` — Nguyễn Đức Quân (`Ducquanbm2`)
  - `24120245` — Trần Lê Đức Việt (`dviet193`)
  - `24120486` — Trần Nhật Trường (`TNTruong196`)

---

## 1. Cấu trúc chấm điểm PA#6 & Phân tích hiện trạng nhóm

### A. Công thức điểm & 3 tệp bắt buộc nộp trước 22:00 ngày 05/01/2027

1. **Điểm nhóm (100 điểm) = Final Build (60đ) + LLM Workflow (40đ):**
   - **Final Build (60đ):** Chấm trực tiếp trên máy demo cho 11 tính năng `F1`–`F11` (chạy trên Express + PostgreSQL 17 thật, mỗi vai trò 1 cửa sổ trình duyệt đăng nhập riêng, dữ liệu còn sau F5).
     - `Full` = trọn điểm · `Partial` = 1/2 điểm (thiếu phần nhỏ, cần restart/thử lại lần 2, hoặc chỉ chạy được trong video) · `None` = 0 (thiếu hoặc giả lập/mock).
   - **LLM Workflow (40đ):** Trình bày trong **4 phút** bằng cách mở trực tiếp bằng chứng ngay trong repo tại commit demo (`git show`, `git diff`, file:line, test/CI run, `AI-LOG.md`, `AGENTS.md`):
     - `W1` (16đ): 1 thay đổi thật xuyên suốt quy trình (`W1.1` 4đ + `W1.2` 2đ + `W1.3` 4đ + `W1.4` 4đ + `W1.5` 2đ)
     - `W2` (12đ): Checks bắt lỗi trợ lý (`W2.1` 4đ + `W2.2` 4đ + `W2.3` 4đ)
     - `W3` (6đ): File quy tắc cho trợ lý (`W3.1` 2đ + `W3.2` 2đ + `W3.3` 2đ)
     - `W4` (6đ): Quyết định con người giữ lại (`W4.1` 2đ + `W4.2` 2đ + `W4.3` 2đ)
2. **Điểm cá nhân = `min(100, team mark × min(1.2, 3 × share/100, Oral Level cap))`:**
   - Mức Oral: **A** (`1.2`), **B** (`1.0`), **C** (`0.75`), **D** (`0.5`), **E** (`0`).
   - **Cảnh báo quan trọng:** *Code nào bạn không giải thích được sẽ hạ mức Oral, kể cả khi nó chạy.* Do đó trong PA#6 **KHÔNG thêm hạ tầng/code phức tạp thừa thãi** (như Docker/Cloud SSL không bắt buộc); chỉ làm các vá lỗi gọn, sạch, dễ giải thích 100%.
3. **3 tệp nộp trước 22:00 Thứ Ba, 05/01/2027:**
   - `24120218-24120245-24120486_slides.pdf` — **tối đa 3 slide** + tùy chọn **slide thứ 4 về LLM workflow**: (1) Scope & các quyết định PO đã dùng; (2) 1 sơ đồ kiến trúc (FE, API, DB, đăng nhập & vai trò); (3) What does not work yet; (4) LLM workflow.
   - `24120218-24120245-24120486_main-flow.mp4` (hoặc link) — quay màn hình chạy main flow trên build thật, **tối đa 4 phút** (chỉ bật nếu máy demo và máy dự phòng đều lỗi).
   - `SELF_ASSESSMENT_REPORT.pdf` — điền đúng mẫu [PA6-SELF_ASSESSMENT_REPORT-template-cq2024-31.md](PA6-SELF_ASSESSMENT_REPORT-template-cq2024-31.md), export sang PDF (kiểm tra bảng còn nguyên định dạng bảng).

### B. Kiểm toán nhanh hiện trạng nhóm so với Rubric PA#6

| Hạng mục | Hiện trạng tại `57531d3` | Khoảng trống cần xử lý ở PA#6 | Mục tiêu điểm |
|---|---|---|---:|
| **Final Build (`F1`–`F11`)** | Rất mạnh: 15/15 P12 E2E, 57/57 server tests, 59/59 client tests, 108/108 security checks, 147/147 contract examples. | (1) `client/index.html` thiếu favicon gây lỗi `404 /favicon.ico` trên DevTools khi share màn hình; (2) `docs/api/02-catalogue.md` thiếu ví dụ `GET /api/assets/:filename` (`34/35`); (3) Chưa diễn tập đủ 6 phút trên 4 cửa sổ trình duyệt + chưa đồng bộ 2 máy dự phòng cùng commit. | **60 / 60** |
| **W1 (16đ)** — 1 thay đổi trọn quy trình | **Ứng viên số 1: H02 ESLint RED→GREEN trên `client/` (`df389fc` → `084dcbf` → `cffc6a9` → `ee7d71a` → merge `14976be`)** — có đủ 100%: brief chi tiết trong `brief.md:470-503` (goal + constraints + 5 lệnh done), commit trước handoff `df389fc`/`084dcbf`, 16 lỗi lint RED + 59/59 GREEN + CI run, gỡ `eslint-disable` cũ ở `ClashChecker.jsx` + Việt chặn ghi đè `brief.md` ở `14976be`, entry khớp trong `AI-LOG.md:1157-1190`. | Gom sẵn chuỗi lệnh `git diff` / `git show` / số dòng vào cheat-sheet để mở trong < 90 giây. | **16 / 16** |
| **W2 (12đ)** — Checks bắt lỗi trợ lý | `W2.1`: CI xanh 100% + `checks/gates-final.txt`. `W2.2`: 6 sự cố RED→GREEN thật (`d345d4c`→`3ff8019`, `1f8467f`→`f70fde4`, `bac98a5`→`59b7ab8`, `07cb446`→`21f1490`...). `W2.3`: có rule `AGENTS.md` + diff check 0 bytes cho 8 file test ở `checks/pa4-security-contract-qa.md §5`. | Bổ sung thêm **1 bước kiểm tra tự động thật trong `.github/workflows/ci.yml`** chặn `.skip`/`.only`/`.todo` và `eslint-disable` để `W2.3` không bao giờ bị đánh `Partial` (*"a rule that nothing checks"*). | **12 / 12** |
| **W3 (6đ)** — File quy tắc cho trợ lý | `W3.1`: `AGENTS.md` ngắn gọn (49 dòng, đặc thù GradStudio). `W3.2`: 10 commits trong `HARNESS.md §4` (`18cb146`, `cf02dc7`, `a58c4d3`, `de3298f`, `aba8033`). `W3.3`: có rule thêm trước đó và lần áp dụng về sau (vd: `cf02dc7` peer review bắt lỗi ghi đè `brief.md` ở `14976be` & lỗi lệnh `AGENTS.md` ở PR #44; `a58c4d3` cấm `eslint-disable` giữ 0 suppression đến hết PA#5). | Ghi sẵn 2 cặp dẫn chứng `(commit thêm rule → commit/PR ngăn lỗi về sau)` vào cheat-sheet. | **6 / 6** |
| **W4 (6đ)** — Quyết định của con người | `W4.1`: nhiều dòng `Changed`/`Rejected` khớp commit (`3ff8019`, `f70fde4`, `59b7ab8`, `cffc6a9`, `14976be`). `W4.2`: Human gates rõ trong `HARNESS.md §6` + `.githooks/pre-commit` + tác giả merge riêng biệt. `W4.3`: `1c74bd0` (`Tool: none`, kiểm toán secret & human gates của Trường). | Chuẩn bị mở sẵn đúng số dòng `AI-LOG.md:1309` và `HARNESS.md §6` trong cheat-sheet. | **6 / 6** |
| **TỔNG DỰ KIẾN** | | *Cân nhắc tự chấm trung thực (96–100/100 sau khi kiểm chứng sạch trên bản demo, tránh mọi lệch > 10 điểm).* | **96–100 / 100** |

---

## 2. Tài liệu setup đã tạo sẵn trong `docs/PA#6/`

- [docs/PA#6/plan.md](plan.md) — Bản kế hoạch & chia việc này.
- [docs/PA#6/SELF_ASSESSMENT_REPORT.md](SELF_ASSESSMENT_REPORT.md) — Bản nháp chuẩn theo template chính thức (rà soát số liệu xong export thành `SELF_ASSESSMENT_REPORT.pdf`).
- [docs/PA#6/slides-outline.md](slides-outline.md) — Dàn ý chi tiết đúng 4 slides (nói trong ≤ 1 phút) để dựng `24120218-24120245-24120486_slides.pdf`.
- [docs/PA#6/workflow-demo-cheatsheet.md](workflow-demo-cheatsheet.md) — Kịch bản chạy trọn slot **18 phút**, bảng lệnh mở bằng chứng `W1.1`–`W4.3` trong **4 phút**, và bộ câu hỏi ôn tập **Oral Level A** cho từng thành viên.

---

## 3. Sơ đồ phụ thuộc (DAG) & Lịch trình (`02/01` → `05/01` nộp · `06/01` ôn Oral · `07/01` Demo)

```mermaid
flowchart LR
    P1["P01 (Quân · 02–03/01)<br/>Fix Favicon 404 + Rà soát F1/F2/F7/F9"]
    P2["P02 (Việt · 02–03/01)<br/>Contract 35/35 + Rà soát F3–F6/F10–F11"]
    P3["P03 (Trường · 02–03/01)<br/>CI Guard W2.3 (.skip/eslint-disable)<br/>+ Rà soát F8 & P12 E2E"]

    P4["P04 (Việt · 03–04/01)<br/>Thiết kế 4 slides →<br/>24120218-24120245-24120486_slides.pdf"]
    P5["P05 (Trường · 04/01)<br/>Quay & dựng video dự phòng <= 4 phút<br/>24120218-24120245-24120486_main-flow.mp4"]
    P6["P06 (Quân · 04/01)<br/>Hoàn thiện & export<br/>SELF_ASSESSMENT_REPORT.pdf"]

    P7["P07 (Cả nhóm · sáng 05/01)<br/>Merge pa6 → main (CI xanh) &<br/>Diễn tập 18 phút trên Google Meet"]
    P8["P08 (Quân · 05/01 <20:00)<br/>Kiểm tra 3 file & nộp Classroom <22:00"]

    P9["P09 (Cả nhóm · 06/01)<br/>Cài đồng bộ 3 máy (1 chính + 2 fallback)<br/>& Đấu tập câu hỏi Oral Level A"]
    P10["P10 (Cả nhóm · 07/01)<br/>Vào Meet sớm 15 phút, sẵn 4 cửa sổ role,<br/>thẻ SV & Demo + Oral chính thức"]

    P1 --> P5
    P2 --> P5
    P3 --> P5
    P1 --> P4
    P2 --> P4
    P3 --> P6
    P4 --> P7
    P5 --> P7
    P6 --> P7
    P7 --> P8
    P8 --> P9
    P9 --> P10
```

---

## 4. Phân chia công việc chi tiết (Cân bằng 3 thành viên)

> **Quy tắc bắt buộc trước khi code:** Cả 3 thành viên chạy `git config core.hooksPath .githooks`. Mọi thay đổi code trong PA#6 phải nhỏ, rõ ràng, có CI xanh, peer review, và **cả 3 thành viên đều đọc hiểu được**.

### Nguyễn Đức Quân (`24120218`)

| ID | Nhiệm vụ | Nhánh / Đầu ra | Hạn hoàn thành | Chi tiết & Tiêu chí hoàn thành (DoD) |
|---|---|---|---|---|
| **P01** | Fix Favicon `404` & kiểm tra đầu cuối **F1, F2, F7, F9** | `fix/quan-pa6-favicon-check` | **03/01** | Thêm favicon SVG/ICO gọn nhẹ vào `client/index.html` để xóa hoàn toàn lỗi `404 /favicon.ico` trên DevTools. Chạy thử toàn bộ `F1`, `F2`, `F7` (VNPay Sandbox cọc 30% + thất bại + reminder), `F9` (gallery blob + 70% + Nhận ảnh) trên PostgreSQL 17 thật + Mailpit, đảm bảo dữ liệu giữ nguyên sau F5 và pass ngay lần đầu. |
| **P06** | Hoàn thiện & export `SELF_ASSESSMENT_REPORT.pdf` | `docs/PA#6/SELF_ASSESSMENT_REPORT.md` → `SELF_ASSESSMENT_REPORT.pdf` | **04/01** | Đối chiếu từng hàng `F1`–`F11` & `W1.1`–`W4.3` cùng cả nhóm, xác nhận tỷ lệ `Share (%)` đồng thuận (có xác nhận của cả 3 người), điền mục `4. What does not work yet` trung thực, export sang PDF và kiểm tra **toàn bộ bảng còn nguyên cấu trúc bảng trong PDF**. |
| **P08** | Merge `pa6` → `main` & nộp đủ 3 file lên Classroom | `pa6` → `main` | **05/01 (trước 20:00)** | Mở PR `pa6` → `main` (đồng đội review & merge, CI xanh 100%). Kiểm tra kỹ tên 3 file: `24120218-24120245-24120486_slides.pdf`, `24120218-24120245-24120486_main-flow.mp4` (hoặc link mở công khai), `SELF_ASSESSMENT_REPORT.pdf`. Nộp trên PA#6 Assignment **trước 22:00 ngày 05/01**. |
| **Oral** | Chủ trì **Phần Demo Customer (`F1, F2, F3, F6-agree, F7, F9`) + W1 (H02)** | [workflow-demo-cheatsheet.md](workflow-demo-cheatsheet.md) | **06–07/01** | Nắm vững code auth/JWT, schema/seed, payment VNPay (`R3, R4, R6, R8`), `client/` ESLint/Prettier (`084dcbf`→`cffc6a9`), và đọc hiểu main flow phần của Việt & Trường. |

### Trần Lê Đức Việt (`24120245`)

| ID | Nhiệm vụ | Nhánh / Đầu ra | Hạn hoàn thành | Chi tiết & Tiêu chí hoàn thành (DoD) |
|---|---|---|---|---|
| **P02** | Bổ sung contract `GET /api/assets/:filename` (`35/35`) & rà soát **F3, F4, F5, F6, F10, F11** | `docs/viet-pa6-contract-polish` | **03/01** | Thêm ví dụ `GET /api/assets/studio.webp` vào `docs/api/02-catalogue.md` để `contract-check.mjs` đạt **35/35 endpoints**. Kiểm tra thực tế `F3`, `F4`, `F5` (clash check 8đ), `F6` (agreement & tạo booking 7đ), `F10` (đổi/hủy lịch + `finalLink` 6đ), `F11` (Superadmin 3đ) trên DB thật, xác nhận F5 giữ nguyên dữ liệu và không cần retry. |
| **P04** | Thiết kế & xuất `24120218-24120245-24120486_slides.pdf` | [slides-outline.md](slides-outline.md) → `*_slides.pdf` | **04/01** | Dựng đúng **4 slides** gọn, chữ lớn, dễ nhìn khi share màn hình trong **≤ 1 phút**: (1) Scope & các PO decisions (`#WAD2431`); (2) 1 sơ đồ kiến trúc (React/Vite SPA ↔ Express API ↔ PostgreSQL 17 + VNPay Sandbox + Mailpit + JWT/4 roles); (3) What does not work yet (trung thực); (4) LLM Workflow (1 sơ đồ ngắn về H02 + Gates + Human gates). |
| **P07** | Điều phối diễn tập tổng lực 18 phút trên Google Meet | Kịch bản [workflow-demo-cheatsheet.md](workflow-demo-cheatsheet.md) | **Sáng 05/01** | Cả nhóm gọi Meet thật, share toàn màn hình bấm giờ chuẩn: 30s commit check + 1p slides + 6p main flow (`F1`–`F11`) + 4p workflow (`W1`–`W4`). Chỉnh lại điểm nào còn chậm. |
| **Oral** | Chủ trì **Phần Slides (≤ 1p) + Demo Admin/Superadmin (`F4, F5, F6-create, F10, F11`) + W3 (`AGENTS.md` / `HARNESS.md`)** | [workflow-demo-cheatsheet.md](workflow-demo-cheatsheet.md) | **06–07/01** | Nắm vững chat/schedule (`R1, R2`), bookings/gallery (`R5, R6, R7`), admin/settings, CI workflow, `HARNESS.md` & các PO rulings, và đọc hiểu main flow phần của Quân & Trường. |

### Trần Nhật Trường (`24120486`)

| ID | Nhiệm vụ | Nhánh / Đầu ra | Hạn hoàn thành | Chi tiết & Tiêu chí hoàn thành (DoD) |
|---|---|---|---|---|
| **P03** | Thêm CI Guard cho **W2.3** (chặn `.skip`/`.only`/`.todo` & `eslint-disable`) + rà soát **F8** & chạy lại P12 E2E | `ci/truong-pa6-test-integrity-guard` | **03/01** | Thêm 1 bước kiểm tra ngắn gọn, dễ giải thích trong `.github/workflows/ci.yml` tự động fail CI nếu xuất hiện `.skip(`, `.only(`, `.todo(` trong `server/test/` / `client/tests/` hoặc `eslint-disable` trong mã nguồn (chứng minh tuyệt đối cho **W2.3 — 4đ**). Kiểm tra thực tế **F8 (Staff jobs)** và chạy lại `checks/p12-e2e-qa.mjs` xác nhận `15/15 PASS`, `favicon404Count === 0`. |
| **P05** | Quay & xuất video dự phòng `24120218-24120245-24120486_main-flow.mp4` (**≤ 4 phút**) | `*_main-flow.mp4` (hoặc link Google Drive/YouTube Unlisted) | **04/01** | Quay trực tiếp trên build đã push (4 cửa sổ role + PostgreSQL 17 + VNPay Sandbox + Mailpit), cắt gọn đúng **≤ 4 phút** (ví dụ ~3p30–3p50), hiện rõ toàn bộ main flow `F1` → `F11` (kèm reload nhanh chứng minh dữ liệu lưu DB thật) và email Mailpit. Kiểm tra mở được từ chế độ ẩn danh nếu nộp bằng link. |
| **P09** | Chuẩn bị & đồng bộ môi trường **Máy Demo Chính + 2 Máy Fallback** | Cả 3 máy cùng commit `main` | **06/01** | Kiểm chứng trên **cả 3 máy** (Quân, Việt, Trường): cùng 1 commit hash đã push, `git status` sạch, PostgreSQL 17 đã chạy & seed sạch, Express + Vite preview + Mailpit chạy ổn định, lưu sẵn lệnh mở nhanh 4 cửa sổ trình duyệt (Customer `linh`, Admin `thao`, Staff `mai`/`tuan`/`staff3`, Superadmin `superadmin`). |
| **Oral** | Chủ trì **Máy Demo Chính (hoặc Fallback) + Demo Staff (`F8`) & Reminders Mailpit (`F7`) + W2 & W4 (`Tool: none` `1c74bd0`)** | [workflow-demo-cheatsheet.md](workflow-demo-cheatsheet.md) | **06–07/01** | Nắm vững staff jobs, secure upload (`S5`), reminders (`R9`), P11 security hardening (`bac98a5`→`59b7ab8`), pre-commit hook (`21f1490`), và đọc hiểu main flow phần của Quân & Việt. |

---

## 5. Checklist trước 22:00 Thứ Ba 05/01 & trước giờ G Thứ Năm 07/01

### Checklist nộp bài (trước 22:00 ngày 05/01/2027)
- [ ] `24120218-24120245-24120486_slides.pdf` có tối đa 3 slide chính (+ tối đa 1 slide workflow = tổng ≤ 4 slides), đọc rõ ở màn hình share.
- [ ] `24120218-24120245-24120486_main-flow.mp4` (hoặc link) thời lượng **≤ 4 phút**, chạy trên build thật, không dùng mock.
- [ ] `SELF_ASSESSMENT_REPORT.pdf` điền đúng mẫu chính thức, dòng đầu có đủ 3 MSSV `24120218-24120245-24120486`, các bảng không bị vỡ định dạng khi export PDF, cả 3 thành viên đã đọc và đồng ý với Mục 1 (`Share %`).
- [ ] Toàn bộ commit đã push lên GitHub, CI xanh 100%.

### Checklist sẵn sàng trước giờ Demo 15 phút (Thứ Năm 07/01/2027)
- [ ] Vào phòng Google Meet **trước ít nhất 15 phút**; mỗi thành viên dùng **máy riêng**, bật sẵn **camera + micro**, chuẩn bị sẵn **Thẻ sinh viên** để giơ lên camera đầu giờ.
- [ ] **ĐÓNG HOÀN TOÀN tất cả AI assistant / Copilot / ChatGPT / Antigravity / Codex** trên cả 3 máy trước khi share màn hình.
- [ ] Trên máy demo chính và 2 máy dự phòng:
  - `git log -1` khớp commit đã push trên remote, `git status` hiển thị `nothing to commit, working tree clean`.
  - PostgreSQL 17 đã `npm --prefix server run seed` sạch mới, Express (`:3001`), Vite preview (`:4173`) và Mailpit (`:8025`) đang chạy sẵn.
  - Mở sẵn **4 cửa sổ/profile trình duyệt riêng** đã đăng nhập 4 role (`linh`, `thao`, `mai`/`tuan`, `superadmin`) + tab Mailpit + tab GitHub Actions (CI xanh) + cửa sổ terminal sẵn sàng chạy `git log -1`, `git status`, `git show`/`git diff`.
  - Mở sẵn [workflow-demo-cheatsheet.md](workflow-demo-cheatsheet.md) (trên màn hình phụ hoặc file note) để dẫn mạch đúng **6 phút demo + 4 phút workflow**.
