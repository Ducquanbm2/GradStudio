# PA#4 Brief — GradStudio Express Back-end

## Prompt 1 — Dọn dẹp .gitignore trước task P01

Tôi đang làm PA#4 task P01. Trước khi thực hiện tôi muốn bỏ bớt những file không cần thiết của PA3 vào gitignore để làm gọn (Bỏ mấy file plan, file zip gì đấy vào gitignore)


## Prompt 2 - Khởi tạo server/, cấu hình Env, Express App & Error Handler
Hãy đọc kỹ `AGENTS.md` và `docs/api/README.md` trước khi thực hiện. Tôi đang làm task P01 (khởi tạo nền tảng server PA#4). Hãy thực hiện các việc sau:

1. Khởi tạo thư mục `server/` với `package.json` và cài đặt gói để sinh `package-lock.json`. Chỉ sử dụng các thư viện pure-JS không có install script (`express`, `pg`, `jsonwebtoken`, `bcryptjs`, `dotenv`, `multer`, `nodemailer`, `supertest`), tuyệt đối KHÔNG dùng `bcrypt`, `sharp`, `better-sqlite3` hay ORM tải binary khi cài đặt.
2. Cấu hình các scripts trong `server/package.json`:
   - `"start": "node src/index.js"`
   - `"seed": "node src/db/seed.js"`
   - `"test": "node --test test/**/*.test.js"`
   - `"reminders": "node src/jobs/reminders.js"`
3. Tạo `server/.env.example` khai báo đầy đủ tất cả biến môi trường với giá trị placeholder: `PORT=3001`, `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/gradstudio`, `JWT_SECRET=change-me-to-a-long-random-secret`, `APP_NOW=2026-10-23T14:00`, `UPLOAD_DIR=uploads`, `CORS_ORIGIN=http://localhost:4173`, nhóm biến SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`), và nhóm biến sandbox cổng thanh toán (`VNP_TMN_CODE`, `VNP_HASH_SECRET`, `VNP_URL`, `VNP_RETURN_URL=http://localhost:4173/thanh-toan/ket-qua`).
4. Tạo duy nhất 1 module đọc biến môi trường tại `server/src/config/env.js`. Nếu thiếu `JWT_SECRET` hoặc `DATABASE_URL` (hoặc chuỗi rỗng), phải in thông báo lỗi rõ ràng ra `stderr` và thoát ngay bằng `process.exit(1)` — tuyệt đối không đặt giá trị fallback mặc định (tuân thủ luật S2).
5. Tổ chức cấu trúc modular trong `server/src/`: `config/`, `db/`, `middleware/`, `routes/`, `services/`, `utils/`.
6. Tạo `server/src/app.js` (export instance Express `app`) và `server/src/index.js` (chỉ gọi `app.listen(env.PORT)`).
   - Không bật `cors()` mở cho mọi origin (tuân thủ luật S3); chỉ cấu hình header CORS nếu request khớp với `CORS_ORIGIN`.
   - Cài 1 middleware Error Handler chung duy nhất cho toàn app (`server/src/middleware/errorHandler.js`): mọi lỗi đều trả về đúng chuẩn "One Error Shape" trong `docs/api/README.md` (`{ "error": { "code": "...", "message": "...", "fields": ... } }`), bắt lỗi parse JSON hỏng (`SyntaxError`) trả về HTTP `400`, và tuyệt đối không bao giờ trả `stack` trace trong response.
   - Thêm endpoint `GET /api/health` trả về `{ "ok": true }`.
7. Sau khi hoàn tất và tự kiểm tra, hãy cập nhật 1 mục log mới vào cuối phần `## PA#4` trong `AI-LOG.md` bằng tiếng Việt theo đúng mẫu trong `AGENTS.md`.

# Prompt 2 - Tạo PostgreSQL Schema & Idempotent Seed (đủ 7 Demo Accounts)
Hãy đọc kỹ toàn bộ hợp đồng API trong `docs/api/*.md`, dữ liệu mẫu trong `mock/data/` (để lấy đúng câu chuyện tháng 10/2026: Linh, Thảo, Mai, Tuấn, Studio Room B, booking GS-1023/GS-1024, bảng giá các gói chụp), và các quy định trong `AGENTS.md`. Hãy xây dựng tầng Database và Seed:

1. Tạo `server/src/db/pool.js` khởi tạo kết nối PostgreSQL (`pg.Pool`) chỉ đọc duy nhất `DATABASE_URL` từ `server/src/config/env.js`.
2. Tạo `server/src/db/schema.sql` (lưu trong repo) định nghĩa đầy đủ các bảng, kiểu dữ liệu, khóa chính, khóa ngoại và ràng buộc cho toàn bộ 30 endpoints của GradStudio.
3. Tạo `server/src/db/seed.js` (chạy qua `npm run seed`):
   - Thực thi `schema.sql` để tạo bảng nếu chưa có, sau đó làm sạch dữ liệu cũ và nạp lại bộ dữ liệu khởi tạo theo đúng câu chuyện mẫu trong brief.
   - Phải đảm bảo tính idempotent: chạy `npm run seed` trên database trống hay chạy lặp lại nhiều lần trên database đã có dữ liệu đều chạy mượt và đưa database về cùng một trạng thái y hệt nhau.
   - Tạo đầy đủ tối thiểu 7 tài khoản demo theo rubric PA#4 (`linh`, `customer2`, `thao`, `mai`, `tuan`, `staff3`, `superadmin`) với mật khẩu được băm (hash) bằng `bcryptjs` — tuyệt đối không lưu plain-text password.
4. Cập nhật 1 mục log mới vào cuối phần `## PA#4` trong `AI-LOG.md` bằng tiếng Việt theo đúng template trong `AGENTS.md`.


## Prompt 4 — Kiểm tra git và thực hiện P02 (Cập nhật API Contract PA#4)

Kiểm tra git, log, pull code mới nhất về để bắt đầu làm phần task của tôi trong PA#4, sử dụng ponytail và các skill phù hợp
