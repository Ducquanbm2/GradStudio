# Dàn ý 4 Slides PA#6 (`24120218-24120245-24120486_slides.pdf`)

> **Yêu cầu Rubric:** Tối đa **3 slide bắt buộc** + tùy chọn **slide thứ 4 về LLM workflow**. Thời gian trình bày trong slot: **tối đa 1 phút** (~15 giây/slide). Chữ to, ít chữ, rõ ràng khi share toàn màn hình Google Meet.

---

## Slide 1 — Scope & Product Owners' Decisions (~15s)

- **Tiêu đề:** GradStudio — Scope Built & PO Decisions (`24120218 · 24120245 · 24120486`)
- **Phạm vi đã hoàn thiện (11/11 tính năng `F1`–`F11`, 4 vai trò):**
  - **Visitor / Customer:** Catalogue (`F1`), Auth & Role guards (`F2`), Chat & Booking Request (`F3`), Đồng ý đề xuất (`F6`), Thanh toán cọc 30% VNPay Sandbox & Nhắc lịch email/in-app (`F7`), Chọn ảnh preview, trả 70% & Nhận ảnh hoàn thành (`F9`).
  - **Admin:** Quản lý 4 trạng thái hội thoại (`F4`), Kiểm tra trùng lịch theo nhân sự & phòng kèm gợi ý bằng chữ (`F5`), Tạo booking `Chờ cọc 30%` (`F6`), Đối soát, đổi lịch, hủy lịch & gắn `finalLink` (`F10`).
  - **Staff:** Xem job được giao, cập nhật tiến độ make-up/chụp/chỉnh ảnh, upload preview JPEG/PNG `<= 5 MiB` (`F8`).
  - **Superadmin:** Quản lý tài khoản Admin & cài đặt giờ mở cửa / thời điểm nhắc lịch (`F11`).
- **Quyết định Product Owners (`#WAD2431`) đã áp dụng:**
  - **PO #1–#3:** Khóa job `makeup`/`shoot` khi có phiên thanh toán 70% đang chờ; chặn tạo payment trùng; R4 trùng lịch khi cọc giữ `depositReserved = true` + `depositClashReason`; giao dịch xác nhận sau hạn gắn `receivedAfterExpiry`.
  - **PO #4–#5:** Extras (`ext-makeup`, `ext-outfit`) cộng `0đ` vào giá gói, không kiểm trùng trang phục; không chọn make-up thì không tạo job make-up và nhắc lịch bám `shootStart`.
  - **PO #7–#8:** Khoảng thời gian nửa mở `[start, end)`; tạo 3 job (`makeup`, `shoot`, `edit`) khi `Đã đặt lịch`; `finalLink` yêu cầu `Đã thanh toán đủ` + `edit` `Hoàn thành`; đổi lịch giữ nguyên reminder đã `sent`; hủy lịch giữ job hiển thị ở trạng thái khóa; Superadmin chỉ list/create Admin.

---

## Slide 2 — System Architecture Diagram (~20s)

- **Tiêu đề:** Architecture — Front End, API, Database, Auth & Roles
- **1 sơ đồ duy nhất, rõ ràng (vẽ lại đẹp bằng Figma / Canva / Excalidraw từ sơ đồ dưới):**

```mermaid
flowchart LR
    subgraph Client["React 19 + Vite + Tailwind v4 SPA (:4173)"]
        R["BrowserRouter + ProtectedRoute<br/>4 Role Windows:<br/>Customer · Staff · Admin · Superadmin"]
        API_C["apiClient (Bearer JWT)<br/>Auto-logout on 401"]
    end

    subgraph Server["Express.js REST API (:3001 · Node 22)"]
        MW["CORS (Strict) → JSON Validator →<br/>JWT HS256 Auth (<=24h) + Role/Ownership Guard"]
        SVC["Services (R1–R9, S1–S5)<br/>Auth · Catalogue · Chat · Schedule<br/>Bookings · Payments · Staff/Uploads · Admin · Reminders"]
    end

    subgraph Infra["Data & External Sandboxes"]
        PG[("PostgreSQL 17<br/>Parameterized SQL +<br/>pg_advisory_xact_lock")]
        FS[("Local UPLOAD_DIR<br/>UUID filenames + magic-byte check")]
        VNP["VNPay Sandbox<br/>HMAC-SHA512 Return URL"]
        SMTP["Mailpit SMTP (:1025/:8025)<br/>Idempotent Reminder Worker"]
    end

    R --> API_C -->|/api/* proxy| MW --> SVC
    SVC --> PG
    SVC --> FS
    SVC --> VNP
    SVC --> SMTP
```

- **Chú thích ngắn dưới sơ đồ:**
  - **Auth & Roles (`S4`):** Mật khẩu hash `bcryptjs`, JWT HS256 (`exp <= 24h`), kiểm tra vai trò & quyền sở hữu dữ liệu trực tiếp trong service/SQL (`customer2`, `staff3` bị chặn chéo).
  - **Concurrency (`R4`/`R7`):** Khóa giao dịch theo ngày bằng `pg_advisory_xact_lock` chống double-booking khi nhiều cọc/đổi lịch đồng thời.

---

## Slide 3 — What Does Not Work Yet (~10s)

- **Tiêu đề:** Known Limitations & Out-of-Scope Items
- **4 gạch đầu dòng trung thực (khớp 100% mục 4 của `SELF_ASSESSMENT_REPORT.pdf`):**
  1. **Hoàn tiền tự động:** Các trường hợp hủy lịch, `depositReserved` bị hủy, hoặc thanh toán sau hạn (`receivedAfterExpiry`) được ghi nhận để Admin đối soát, xử lý hoàn tiền ngoài hệ thống (theo PO #2 Q3, #3 Q2, #8 Q3).
  2. **Nhắc lịch email chạy bằng worker CLI (`npm --prefix server run reminders`):** Gửi qua SMTP Mailpit với `APP_NOW=2026-10-23T14:00` để đảm bảo idempotent & kiểm chứng được trên dữ liệu tháng 10/2026 (chưa chạy cron daemon cloud).
  3. **Đăng ký / quên mật khẩu tự phục vụ:** Dùng 7 tài khoản demo seeded cho 4 vai trò; Admin mới do Superadmin tạo theo đúng phạm vi brief.
  4. **2 browser test cũ thời PA#3 (`customer-payment.test.mjs`, `routes-states.test.mjs`):** Vẫn tham chiếu `/test-payment` mock cũ; kiểm thử E2E trên API thật đã chuyển sang `checks/p12-e2e-qa.mjs` (`15/15 PASS`).

---

## Slide 4 — Our LLM Workflow (Optional 4th Slide · ~15s)

- **Tiêu đề:** LLM Workflow & Verification Harness (`40 Points Evidence`)
- **4 khối gọn tương ứng `W1`–`W4`:**
  - **W1 · Full Change Lifecycle (H02 ESLint RED→GREEN):** Brief ràng buộc rõ (`brief.md:470-503`) → base `df389fc` → `084dcbf` (16 lỗi RED) → `cffc6a9` (GREEN + gỡ `eslint-disable` cũ ở `ClashChecker.jsx`) → PR #39 `14976be` (review chặn ghi đè `brief.md`) → `AI-LOG.md:1157-1190`.
  - **W2 · Automated Gates Catching AI:** GitHub Actions CI xanh trên mọi push + `checks/gates-final.txt` (`57/57` server, `59/59` client, `147/147` contracts, S2 exit 1); 6 sự cố RED→GREEN thật (`bac98a5`→`59b7ab8`, `1f8467f`→`f70fde4`, `07cb446`→`21f1490`); chặn sửa test bằng `AGENTS.md` + `0-byte` diff audit + CI guard.
  - **W3 · Evolving Rules (`AGENTS.md`):** 49 dòng đặc thù GradStudio, 10 lần cập nhật qua PA#2–PA#5 (`HARNESS.md §4`), quy tắc peer review (`cf02dc7`) & cấm `eslint-disable` (`a58c4d3`) trực tiếp ngăn lỗi ở các PR sau.
  - **W4 · Human Gates & `Tool: none`:** Con người giữ quyền duyệt PR/merge `main`, DB schema, secrets, VNPay Sandbox/Mailpit; kiểm toán secret toàn lịch sử Git làm thủ công hoàn toàn (`Tool: none`, `1c74bd0`, `AI-LOG.md:1309`).
