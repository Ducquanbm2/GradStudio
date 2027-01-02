# Cẩm nang Demo 18 Phút & Ôn Tập Oral Level A — GradStudio (PA#6)

Tài liệu dùng để diễn tập (05–06/01) và mở đối chiếu trước giờ Demo (07/01/2027).
**Lưu ý tuyệt đối:** Tắt toàn bộ AI assistant trên cả 3 máy trước khi vào Google Meet. Chuẩn bị sẵn **Thẻ sinh viên** để giơ camera đầu slot.

---

## 0. Setup trước giờ G (làm xong trước slot ít nhất 15 phút trên CẢ 3 MÁY)

```bash
# 1. Đảm bảo đang ở đúng commit cuối đã push và working tree sạch
git status
git log -1

# 2. Seed sạch PostgreSQL 17 (APP_NOW=2026-10-23T14:00, TZ=UTC)
npm --prefix server run seed

# 3. Terminal 1: Khởi chạy Express API (:3001)
npm --prefix server start

# 4. Terminal 2: Khởi chạy Vite preview (:4173, proxy /api -> :3001)
npm --prefix client run build
npx --prefix client vite preview --host 127.0.0.1 --port 4173 --strictPort

# 5. Terminal 3: Khởi chạy Mailpit (SMTP :1025, Web UI http://localhost:8025)
mailpit
```

Mở sẵn **4 cửa sổ/profile trình duyệt riêng biệt** + 2 tab phụ:
1. **Window 1 — Customer (`linh@gradstudio.test` / `linh-demo`)** + 1 tab Guest/Ẩn danh mở `/` (F1) & `/login` (F2).
2. **Window 2 — Admin (`thao@gradstudio.test` / `thao-demo`)** đang mở `/advice`.
3. **Window 3 — Staff** (đăng nhập sẵn `mai@gradstudio.test` / `mai-demo` tại `/staff`, sẵn mật khẩu `tuan-demo` & `staff3-demo`).
4. **Window 4 — Superadmin (`superadmin@gradstudio.test` / `superadmin-demo`)** đang mở `/superadmin`.
5. **Tab phụ:** Mailpit (`http://localhost:8025`) & trang GitHub Actions (run xanh của commit demo).

---

## 1. Lịch trình 18 phút trong slot

### Bước 1 — Check commit (30 giây)
Share **toàn màn hình** máy demo chính, chạy ngay trong terminal:
```bash
git log -1
git status
```
→ Chứng minh: commit đã push lên `origin`, `nothing to commit, working tree clean`.

### Bước 2 — Slides (≤ 1 phút)
Việt trình bày nhanh 4 slides trong `24120218-24120245-24120486_slides.pdf` (~15s/slide).

### Bước 3 — Demo Main Flow & Other Features (6 phút · 60 điểm `F1`–`F11`)

Chạy liền mạch theo câu chuyện **Linh (`GS-1024`)**, giữ đúng nhịp để kịp toàn bộ 11 tính năng:

| Thời gian | Mục | Cửa sổ / Vai trò | Thao tác nhanh (nhớ nhấn mạnh dữ liệu lưu DB thật) |
|---|---|---|---|
| `0:00–0:30` | **F1 (3đ)** & **F2 (6đ)** | Guest → Customer | Mở `/` không đăng nhập: chỉ 3 dịch vụ, gói, extras (`0đ`), ảnh mẫu, reviews. Thử vào `/my-bookings` khi chưa đăng nhập → chuyển `/login` → đăng nhập `linh@gradstudio.test` → tự quay về `/my-bookings`. Nhấn mạnh 4 cửa sổ là 4 phiên đăng nhập riêng (thử mở `/admin` ở cửa sổ Customer nếu giám khảo hỏi → `403`). |
| `0:30–1:10` | **F3 (5đ)** & **F4 (4đ)** | Customer → Admin | **Customer (`/chat`):** mở `CONV-1024` (hoặc gửi tin nhắn mới hỏi lịch chụp tốt nghiệp kèm make-up `24/10 09:00`). **Admin (`/advice`):** lọc qua các tab 4 trạng thái (`Chưa trả lời`, `Đang tư vấn`, `Đã chốt lịch`, `Hoàn thành`), mở `CONV-1024`, gửi phản hồi → trạng thái sang `Đang tư vấn`. |
| `1:10–2:10` | **F5 (8đ)** | Admin (`/advice/CONV-1024`) | Kiểm tra lịch ngày `2026-10-24`, make-up `09:00–10:00` (Mai), chụp `10:00–12:00` (Tuấn, `Phòng B`) → hệ thống báo **trùng lịch bằng chữ** (`Mai bận 08:00–12:00`) + **gợi ý khung trống** `13:00–16:00`. Chọn khung trống & gửi đề xuất vào chat. |
| `2:10–2:50` | **F6 (7đ)** | Customer → Admin | Chỉ nút `Tạo booking` đang **bị khóa** khi khách chưa đồng ý. Qua cửa sổ **Customer**: bấm **Đồng ý đề xuất** (`Đã chốt lịch`). Quay lại **Admin**: nút mở khóa, chọn nhân sự chỉnh ảnh `Hùng (u-staff3)` → bấm `Tạo booking` → tạo `GS-1024` ở `Chờ cọc 30%` (`1.800.000đ` / `540.000đ` / `1.260.000đ`). |
| `2:50–3:50` | **F7 (7đ)** | Customer (`/my-bookings`) + Terminal + Mailpit | Xem `GS-1024` ở `Chờ cọc 30%`. Bấm **Thanh toán cọc 30%** → chuyển VNPay Sandbox (dùng thẻ test NCB `9704198526191432198`, `NGUYEN VAN A`, `07/15`, OTP `123456`) → quay về `/thanh-toan/ket-qua` → xác thực HMAC-SHA512 & re-check clash → `GS-1024` sang **`Đã đặt lịch`**. F5 trang xác nhận giữ nguyên dữ liệu. Chạy `npm --prefix server run reminders` ở terminal → mở Mailpit thấy email nhắc lịch `GS-1024` & trạng thái trên `/my-bookings` chuyển `Đã gửi`. *(Nếu VNPay Sandbox chậm/down: bật đúng đoạn tương ứng trong video dự phòng theo đúng quy định trang 2 rubric).* |
| `3:50–4:30` | **F8 (5đ)** | Staff (`/staff`) | `mai`: cập nhật `JOB-1024-MAKEUP` → `Hoàn thành`. Đăng nhập `tuan`: cập nhật `JOB-1024-SHOOT` → `Hoàn thành` và **upload 1 ảnh preview JPEG/PNG** lên `GS-1024` (tải lên hiện ảnh qua `blob:`). |
| `4:30–5:20` | **F9 (6đ)** & **F10 (6đ)** | Customer → Staff (`staff3`) → Admin → Customer | **Customer (`/bookings/GS-1024/gallery`):** xem ảnh preview, chọn ảnh (trong giới hạn 30), bấm **Thanh toán 70% còn lại** qua VNPay Sandbox → `Đã thanh toán đủ`. **Staff (`staff3`):** hoàn tất `JOB-1024-EDIT`. **Admin (`/admin/GS-1024`):** chỉ trạng thái thanh toán đủ, gắn `finalLink` (`https://drive.gradstudio.test/final/GS-1024`) → đồng thời mở nhanh `GS-1021` demo **đổi lịch / hủy lịch** (có clash check & lý do hủy). **Customer:** bấm **`Nhận ảnh`** → `GS-1024` & `CONV-1024` chuyển **`Hoàn thành`** (F5 kiểm chứng). |
| `5:20–6:00` | **F11 (3đ)** | Superadmin (`/superadmin`) | Xem danh sách Admin, tạo 1 tài khoản Admin mới, đổi `openingHours` / `reminderHoursBefore` → F5 kiểm chứng lưu trong PostgreSQL 17. |

---

### Bước 4 — Trình bày LLM Workflow (4 phút · 40 điểm `W1`–`W4`)

Mở sẵn terminal & VS Code tại repo gốc, đi lần lượt đúng 4 khối **W1 → W4** (mỗi khối ~1 phút):

#### W1 (16đ) — 1 thay đổi thật xuyên suốt quy trình: **H02 ESLint RED → GREEN (`client/`)**
- **W1.1 (4đ) — Brief giao trợ lý:** Mở `brief.md` dòng `470–503` (Goal: cài ESLint 9 flat config RED rồi sửa sạch lỗi lint + gộp `authRouting.test.js`; Constraints: không sửa `client/src/` ở bước RED, không đụng `server/`, cấm `eslint-disable`, cấm sửa/skip test; Done: 5 lệnh gate PASS).
- **W1.2 (2đ) — Commit trước handoff:**
  ```bash
  git log --oneline -n 6 ee7d71a
  git diff --stat df389fc..084dcbf
  git diff --stat 084dcbf..cffc6a9
  ```
- **W1.3 (4đ) — Check chạy sau thay đổi & kết quả:**
  - `084dcbf`: `npm --prefix client run lint` báo **16 lỗi RED** trên 10 file.
  - `cffc6a9`: 5/5 lệnh gate PASS (`ci --ignore-scripts`, `format:check`, `lint`, `59/59` client tests, `build`); mở tab GitHub Actions (hoặc `checks/ci-runs.png` runs #3–#5) + `checks/gates-final.txt`.
- **W1.4 (4đ) — Changed / Rejected & lý do:**
  ```bash
  git show cffc6a9 -- client/src/components/ClashChecker.jsx
  git show 14976be --stat
  ```
  - Giải thích 2 điểm rõ nét: (1) Gỡ dòng `// eslint-disable-line react-hooks/exhaustive-deps` trợ lý PA#3 từng lén chèn ở `38bdab7` và sửa dependency bằng `initialValuesRef`/`useMemo` trong `cffc6a9`; (2) Khi Việt review PR #39 (`14976be`), phát hiện `ee7d71a` lỡ ghi đè toàn bộ `brief.md` → từ chối ghi đè và nối lại đúng 444 dòng gốc.
- **W1.5 (2đ) — Entry `AI-LOG.md` khớp commit:** Mở `AI-LOG.md` dòng `1157–1190`.

#### W2 (12đ) — Checks bắt lỗi trợ lý
- **W2.1 (4đ) — Test/CI run xanh của commit demo:** Mở tab GitHub Actions trên commit mới nhất + `checks/gates-final.txt` (57/57 server, 59/59 client, build, S2 exit 1, 147/147 contracts).
- **W2.2 (4đ) — 1 lần check RED do trợ lý & commit fix:**
  ```bash
  git show --stat bac98a5 59b7ab8
  ```
  - Hoặc `07cb446` RED → `21f1490` GREEN (pre-commit hook kiểm tra working tree thay vì Git index); hoặc `1f8467f` → `f70fde4` (`contract-check` 28/30 RED vì thiếu seed `JOB-1022-EDIT`).
- **W2.3 (4đ) — Cách chặn trợ lý sửa test để ép pass:**
  1. Rule trong `AGENTS.md` §5 (*"Never weaken or skip tests, suppress ESLint..."*).
  2. Bằng chứng diff-check thực tế `0 bytes` trên cả 8 file test TDD tại `checks/pa4-security-contract-qa.md` §5 (mục 5, bảng dòng 83–95).
  3. Bước kiểm tra tự động trong `.github/workflows/ci.yml` (P03) chặn `.skip`/`.only`/`.todo` và `eslint-disable`.

#### W3 (6đ) — File hướng dẫn cho trợ lý
- **W3.1 (2đ):** Mở `AGENTS.md` (49 dòng đặc thù GradStudio: Node 22, PG17, `TZ=UTC`, `/api`, R1–R9, bảng 8 lệnh gate, Never List).
- **W3.2 (2đ):** Mở `HARNESS.md` §4 (10 commits lịch sử `AGENTS.md`) & chạy `git show a58c4d3`.
- **W3.3 (2đ):** Chỉ dòng quy tắc đã ngăn lỗi về sau:
  - Dòng bắt buộc peer review (`cf02dc7`) → thực tế ngăn lỗi ghi đè `brief.md` tại `14976be` và sai lệch lệnh gate tại PR #44 (`de3298f`).
  - Dòng cấm `eslint-disable` (`a58c4d3`) → giữ 0 dòng suppression trên toàn bộ các PR sau đó.

#### W4 (6đ) — Quyết định của con người
- **W4.1 (2đ):** Các dòng `Changed` / `Rejected` thật trong `AI-LOG.md` khớp commit (`1161`, `1189`, `1334`, `1348`, `1355`, `1362`).
- **W4.2 (2đ):** Mở `HARNESS.md` §6 (Human gates: secrets, DB schema, VNPay/Mailpit, `main` merge) + `.githooks/pre-commit` + `git log --merges -n 10 --format="%h %an %s"` chứng minh người merge khác người tạo PR.
- **W4.3 (2đ):** Mở `AI-LOG.md` dòng `1309` (`Tool: none`, commit `1c74bd0`): Trường tự kiểm toán secret toàn bộ `git log --all` & đối chiếu human gates bằng tay — **lý do:** không bao giờ dán thông tin nhạy cảm/key vào AI và con người chịu trách nhiệm ký xác nhận cuối.

---

## 2. Ngân hàng câu hỏi ôn tập Oral Level A (Cap 1.2 · ~2 phút/thành viên)

> **Mẹo đạt Level A:** Giải thích theo cấu trúc **3 ý**: (1) Đoạn code/commit đó **làm gì**, (2) **Tại sao** phải viết như vậy (nếu xóa/đổi thì hỏng quy tắc nào `R1`–`R9` / `S1`–`S5`), (3) **Test/check nào** chứng minh nó chạy đúng. Nếu chưa nhớ ngay số dòng, cứ nói *"Em xin mở file kiểm tra chính xác"* rồi dùng `rg` / `git show` trên màn hình share!

### Bộ câu hỏi chung (CẢ 3 THÀNH VIÊN PHẢI NẮM CHẮC)
1. **Tiền cọc 30% / còn lại 70% tính ở đâu? Test nào fail nếu tính sai?**
   - Server tính bằng số nguyên VND (`server/src/services/bookingService.js`, `paymentService.js`), không tin số tiền từ client (`R3`). Test: `server/test/payments-r3-r4-r6-r8.test.js`.
2. **Slot chỉ được giữ sau khi cọc thành công — enforce ở FE, BE hay cả hai?**
   - Enforce bắt buộc ở **BE** (`server/src/services/paymentService.js` + `scheduleService.js`: chỉ booking `status IN ('Đã đặt lịch', 'Hoàn thành')` mới chặn lịch; khi xác nhận cọc dùng `pg_advisory_xact_lock(hashtext('schedule:' || date))` rồi gọi lại `checkScheduleClash` bên trong transaction). FE chỉ hiển thị trạng thái và chính sách giữ lịch.
3. **Auth & phân quyền (`S4`) hoạt động thế nào?**
   - `server/src/middleware/auth.js` verify JWT HS256 (`exp <= 24h`) bằng `env.JWT_SECRET` (không fallback — thiếu là exit 1 ở `server/src/config/env.js`), gắn `req.user = { id, role }`. Route kiểm tra role (`requireRole`), còn service/SQL kiểm tra **ownership** (ví dụ `customer_id = $1`, `staff_id = $1`).
4. **Chống SQL Injection (`S1`) và CORS (`S3`) làm ở đâu?**
   - `S1`: 100% query dùng placeholder `$1..$N` của thư viện `pg` (`server/src/db/pool.js`), sort chỉ lấy từ whitelist.
   - `S3`: `server/src/middleware/cors.js` chỉ cho phép danh sách explicit `env.CORS_ORIGINS`, bỏ qua `*`, không echo Origin lạ.

### Trọng tâm riêng — Nguyễn Đức Quân (`24120218`)
- `server/src/db/schema.sql` & `seed.js`: Tại sao `seed.js` idempotent (chạy 2 lần không lỗi/không nhân đôi)?
- `server/src/services/paymentGateway.js` & `paymentService.js`: Ký & kiểm chứng HMAC-SHA512 của VNPay Sandbox hoạt động ra sao? Chuyện gì xảy ra khi replay Return URL 2 lần (`idempotent` 200 vs mismatch 409) hoặc thanh toán sau hạn (`receivedAfterExpiry`)?
- `client/src/context/AuthContext.jsx` & `client/src/api/client.js`: Khi API trả `401` hoặc `JWT_SECRET` bị xoay, làm sao tránh race condition của token cũ và chuyển về `/login`?
- `client/src/components/ProtectedImage.jsx`: Tại sao phải tải ảnh preview bằng `Authorization: Bearer` → `Blob` → `URL.createObjectURL` và gọi `URL.revokeObjectURL` khi unmount?
- `084dcbf` → `cffc6a9`: Giải thích vì sao bỏ `eslint-disable` ở `ClashChecker.jsx` và dùng `useMemo` / `initialValuesRef`.

### Trọng tâm riêng — Trần Lê Đức Việt (`24120245`)
- `server/src/services/scheduleService.js`: So sánh khoảng thời gian nửa mở `[start, end)` hoạt động thế nào (tại sao `13:00–14:00` và `14:00–16:00` không trùng)? Tại sao phải kiểm tra `AND role = 'staff'`?
- `server/src/services/chatService.js` & `bookingService.js`: Điều kiện nào khiến một proposal đã đồng ý bị vô hiệu hóa (`invalidated`)? Điều kiện nào để `POST /api/bookings` cho phép tạo booking (`R2`)?
- `server/src/services/bookingService.js`: Khi Admin đổi lịch (`PATCH /api/bookings/:id`) hoặc hủy lịch, những bảng nào bị tác động (`bookings`, `staff_jobs`, `notifications`)? Tại sao đổi lịch bị chặn nếu đang có phiên payment `pending` chưa hết hạn?
- `server/src/routes/admin.js` & `adminService.js`: Tại sao thay đổi `openingHours` / `reminderHoursBefore` không phá booking/reminder cũ?
- `.github/workflows/ci.yml` & `HARNESS.md`: Tại sao phải chạy `npm ci --ignore-scripts` và `npm run seed` 2 lần liên tiếp trong CI?

### Trọng tâm riêng — Trần Nhật Trường (`24120486`)
- `server/src/services/uploadService.js`: Kiểm tra `S5` (giới hạn 5 MiB, kiểm tra **magic bytes** JPEG/PNG thật thay vì tin MIME/extension, tên file UUID lưu ngoài `server/src/` trong `UPLOAD_DIR`, header `X-Content-Type-Options: nosniff`).
- `server/src/services/reminderService.js` & `server/src/jobs/reminders.js`: Làm sao đảm bảo chạy `npm run reminders` nhiều lần không gửi trùng email (`R9`), bỏ qua booking `Đã hủy`, và bảo toàn reminder đã `sent` khi đổi lịch (partial unique index `idx_notifications_one_pending_per_booking` + `FOR UPDATE` ở `95f947d`)?
- `bac98a5` → `59b7ab8` (P11 Security Hardening): Giải thích lỗi TOCTOU double-booking khi 3 request cọc đồng thời và cách `pg_advisory_xact_lock` giải quyết; giải thích lỗi crash `500` từ header `X-Forwarded-For` và cách `net.isIP()` sửa.
- `.githooks/pre-commit` (`ec69769`, `8dda322`, `21f1490`): Tại sao bản hook đầu bị lỗi với tên file tiếng Việt (`-z` NUL-delimited) và tại sao phải kiểm tra bản copy từ **Git index** thay vì working tree (`07cb446`→`21f1490`)?
- `1c74bd0` (`Tool: none`): Bạn đã tự kiểm toán secrets & human gates bằng những lệnh nào và tại sao nhóm không giao việc này cho AI?
