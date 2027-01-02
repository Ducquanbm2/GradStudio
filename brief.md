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

## Prompt 5 — Viết test RED cho Auth, Security (S1–S3), Validation và Catalogue (P03)

Đọc kỹ AGENTS.md, docs/api/README.md, file contract của Auth và Catalogue trong docs/api/, cùng server/package.json, server/src/config/env.js, server/src/db/schema.sql, server/src/db/seed.js và server/src/app.js.

Nhiệm vụ duy nhất ở bước này: chỉ viết file `server/test/auth-security.test.js` (TDD bước RED).
KHÔNG viết code triển khai trong `server/src/`, KHÔNG sửa `docs/api/`, KHÔNG sửa `seed.js`, KHÔNG cài thêm package có install script. Nếu contract và schema có điểm mâu thuẫn, hãy dừng lại và báo tôi.

Yêu cầu cho `server/test/auth-security.test.js`:
1. Chạy hoàn toàn offline qua `npm test` trên DB trắng lấy từ `DATABASE_URL` (tự chạy khởi tạo schema/seed trong beforeAll/beforeEach), gửi HTTP request thật tới Express `app`.
2. Đặt tên các test bảo mật bắt đầu đúng bằng mã `S1`, `S2`, `S3` để khớp rubric:
   - `S1 login and catalogue resist SQL and NoSQL injection`: trong cùng test, kiểm tra đăng nhập hợp lệ (`linh`) trả 200 + `GET /api/catalogue` hợp lệ trả 200; đồng thời bắn `' OR '1'='1`, `'; DROP TABLE users; --`, và object `{"$ne": null}` vào field đăng nhập và mọi query param search/filter/sort của catalogue -> không được trả 500, đăng nhập phải thất bại (400/401 đúng error shape), danh sách không trả dư dữ liệu.
   - `S2 server refuses to start without JWT_SECRET`: spawn tiến trình server với `JWT_SECRET` rỗng/bị xóa -> process phải thoát mã khác 0 kèm thông báo lỗi rõ ràng.
   - `S3 rejects untrusted Origin header`: gửi request tới `GET /api/catalogue` kèm `Origin: http://attacker.example` -> trong cùng test assert status là 200 (để test chắc chắn FAIL khi chưa có route) VÀ không có `Access-Control-Allow-Origin: *`, không echo `http://attacker.example`.
3. Kiểm thử đầy đủ Auth & JWT:
   - Đăng nhập hợp lệ (`linh`, `thao`) trả JWT ký bằng HS256 có `exp` <= 24h, không trả `password_hash`; mật khẩu trong bảng `users` không lưu plaintext.
   - Sai mật khẩu và sai email trả cùng status 401 và cùng cấu trúc/nội dung lỗi.
   - `GET /me` (hoặc đúng path theo contract) trả 200 với token hợp lệ; trả 401 khi: thiếu token, token ký bằng secret sai, token `alg: none`, token hết hạn, token bị sửa payload.
   - `POST /logout` hoạt động đúng contract.
   - Gửi thêm field `role: "Superadmin"` trong body không làm thay đổi role; gọi endpoint sai role trả 403 đúng error shape.
4. Kiểm thử Validation, Error shape & Catalogue:
   - Thiếu field bắt buộc, sai kiểu dữ liệu, JSON lỗi cú pháp -> trả 400 đúng error shape của `docs/api/README.md` (có thông báo theo field khi lỗi validation), tuyệt đối không trả 500 và không lộ `stack`.
   - `GET /api/catalogue` trả đúng cấu trúc contract; `GET /api/packages/:id` trả 200 với ID hợp lệ và 404 với ID không tồn tại.

## Prompt 6 — Triển khai tầng middleware lõi (auth, validate, errorHandler, CORS)

Dựa trên `docs/api/README.md`, `AGENTS.md`, `server/src/config/env.js` và các yêu cầu trong `server/test/auth-security.test.js`, hãy triển khai tầng middleware lõi trong `server/src/middleware/` và gắn vào `server/src/app.js`:

1. `server/src/middleware/auth.js`:
   - `requireAuth`: đọc Bearer token, xác thực bằng `jwt.verify` với `JWT_SECRET` từ `config/env.js` và khóa chặt `algorithms: ['HS256']` (tuyệt đối không dùng `jwt.decode`, không hardcode fallback secret). Trả 401 đúng error shape nếu thiếu token, sai chữ ký, `alg: none`, hết hạn hoặc payload bị sửa.
   - `requireRole(...allowedRoles)`: chỉ đọc `req.user.role` từ JWT đã verify; nếu không đủ quyền trả 403 đúng error shape.
2. `server/src/middleware/validate.js`:
   - Validate `body`, `params`, `query` theo schema; loại bỏ (strip) hoặc từ chối field lạ không có trong contract.
   - Trả 400 kèm thông báo chi tiết theo từng field theo đúng 1 error shape duy nhất của `docs/api/README.md`.
   - Đảm bảo kiểm tra kiểu dữ liệu chặt (ví dụ email/password phải là string) để payload object như `{"$ne": null}` trả 400 thay vì gây 500.
3. `server/src/middleware/errorHandler.js`:
   - 1 error handler duy nhất cho toàn app: bắt `SyntaxError` do JSON vỡ -> trả 400; lỗi nghiệp vụ có status -> trả đúng status + error shape; lỗi không xác định -> trả 500 và KHÔNG bao giờ trả `stack` trong response.
4. Cấu hình CORS trong `server/src/app.js` (hoặc `server/src/middleware/cors.js`):
   - Không dùng `cors()` mở rộng; chỉ set `Access-Control-Allow-Origin` khi `CORS_ORIGIN` được cấu hình khớp chính xác; không bao giờ trả `*` hoặc echo `Origin` lạ (S3).

Ràng buộc bắt buộc:
- KHÔNG chỉnh sửa bất kỳ file nào trong `server/test/`, `docs/api/` hay `server/src/db/seed.js`.
- KHÔNG thêm package có install script (chỉ dùng pure-JS hoặc các thư viện đã có trong `server/package.json`).
- Chưa viết route `auth.js` và `catalogue.js` ở bước này.

## Prompt 7 — Triển khai Auth API (`POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`)

Đọc contract Auth trong `docs/api/` và schema bảng `users` trong `server/src/db/schema.sql`, sau đó triển khai `server/src/routes/auth.js` (tách truy vấn DB sang tầng data access/repository nếu dự án đang theo mẫu đó) và gắn vào `server/src/app.js`.

Yêu cầu chi tiết:
1. Dùng đường dẫn đúng 100% theo `docs/api/` (ví dụ `/api/auth/login`, `/api/auth/me`, `/api/auth/logout` hoặc `/api/login`, `/api/me`, `/api/logout` — kiểm tra kỹ file contract).
2. `POST /login`:
   - Validate input bằng middleware `validate.js` (chỉ nhận đúng field contract quy định, bỏ qua field lạ như `role`).
   - Truy vấn PostgreSQL hoàn toàn bằng parameterized query (`$1, $2...`) — tuyệt đối không nối chuỗi (S1).
   - So sánh mật khẩu bằng thư viện hash hiện có (`bcryptjs` hoặc `crypto.scrypt`).
   - Sai email và sai mật khẩu phải trả về CÙNG status 401 và CÙNG payload/message lỗi.
   - Ký JWT bằng `JWT_SECRET` từ `config/env.js`, thuật toán `HS256`, `expiresIn` <= 24h (ví dụ `'24h'` hoặc `'12h'`).
   - Response khớp chính xác field names của contract và không bao giờ chứa `password_hash`.
3. `GET /me`:
   - Bảo vệ bởi `requireAuth`, truy vấn thông tin user hiện tại từ `req.user.id` (parameterized query), trả đúng shape contract, không lộ `password_hash`.
4. `POST /logout`:
   - Triển khai đúng hành vi được mô tả trong contract Auth (stateless hay thu hồi token).

Ràng buộc bắt buộc:
- KHÔNG chỉnh sửa `server/test/`, `docs/api/` hay `server/src/db/seed.js`. Nếu test thất bại do khác contract, dừng lại và báo tôi.

## Prompt 8 — Triển khai Catalogue API (`GET /api/catalogue`, `GET /api/packages/:id`) và chạy PASS toàn bộ test (P03 GREEN)

Đọc contract Catalogue trong `docs/api/` và các bảng liên quan trong `server/src/db/schema.sql`, sau đó triển khai `server/src/routes/catalogue.js` (và module data access tương ứng nếu tách tầng) rồi gắn vào `server/src/app.js`.

Yêu cầu chi tiết:
1. `GET /api/catalogue`:
   - Trả về đúng status 200 và đầy đủ cấu trúc field theo ví dụ trong contract.
   - Mọi tham số query (search, filter, sort nếu contract có) phải được validate trước: giá trị lọc truyền qua parameterized query (`$1, $2...`), tên cột sort/filter bắt buộc kiểm tra qua whitelist cố định (S1) — tuyệt đối không nội suy vào SQL.
2. `GET /api/packages/:id`:
   - Validate param `:id` đúng kiểu dữ liệu của schema/contract; truy vấn bằng parameterized query (`$1`).
   - ID tồn tại trả 200 đúng shape contract; ID không tồn tại trả 404 đúng error shape chuẩn.
3. Chạy `npm test` trong `server/` để xác nhận toàn bộ test trong `server/test/auth-security.test.js` đều PASS.

Ràng buộc bắt buộc:
- KHÔNG chỉnh sửa `server/test/`, `docs/api/` hay `server/src/db/seed.js`.
- Nếu có bất kỳ test nào còn fail, dừng lại báo nguyên nhân cụ thể thay vì sửa test.

## Prompt 9 — Đọc PA#4 trên Git và thư mục PA04 tìm phân chia nhiệm vụ

tiến hành đọc trên git cái PA04 và đọc các tìa liệu trong /home/tran-nhat-truong/TranNhatTruong/TranNhatTruong_2026-2027/HK1_2026-2027/Web/main_project/PA04 về PA04 rồi tìm các cái phân chia nhiệm vụ này kia tìm nhiệm vụ của tôi

## Prompt 10 — Đọc bảng phân công PA#4, nghiệp vụ và quy định Git để lên kế hoạch

https://docs.google.com/spreadsheets/d/1XHRN_Z_ZSNhXOoaV49XnGsqYvxQjILcqStzETimakQo/edit?gid=1851822348#gid=1851822348 tiến hành đọc nội dung, nghiệp vụ, cách làm việc trong này và các quy đinj về git, nghiệp vụ để tiến hành phân tích phần việc của tôi và cách làm việc. tìm hiểu và lên kế hoạch triển khai cho tôi trước

## Prompt 11 — Lên kế hoạch review, triển khai từng task qua subagent và chốt toàn bộ

hãy lên kế hoạch chi tiết để review code rồi chạy thử này kia rồi các phần trước, sau đó tiến hành lên kế hoạch để thực hiện các task của tôi, tiến hành soạn prompt chi tiết sau đó với mỗi task thì gửi prompt cho subagent hydrogen high làm từng task, sau đó bạn review lại rồi yêu cầu sửa hay chấp nhận gì thì làm tiếp, cứ thế làm đến hết, sau khi hoàn thành bạn review lại toàn bộ phần nhiệm vụ của tôi và đồng đội thêm 1 lần nữa để chốt

## Prompt 12 — Nhắc kỷ luật commit sau mỗi task

nhớ commit sau khi xong mỗi task nhé

## Prompt 13 — Nhắc quy tắc PR không tự merge

sau này chỉ tạo PR để người khác duyệt chứ k tự merger nhé

## Prompt 14 — Cập nhật Contract-First (`06-payments.md`) và Schema (`schema.sql`) cho P04

Đọc `docs/api/06-payments.md`, `server/src/db/schema.sql`, `server/src/db/seed.js` và `contract-check.mjs` (nếu có).

Nhiệm vụ duy nhất ở bước này: cập nhật Contract-First (`docs/api/06-payments.md`) và Schema (`server/src/db/schema.sql`) theo các quyết định của Product Owner cho P04.
KHÔNG sửa `server/src/db/seed.js`, KHÔNG viết file test, KHÔNG viết code route/service ở bước này.

1. Cập nhật `server/src/db/schema.sql`:
   - Trong bảng `payments`: giữ nguyên các cột hiện có (`gateway_txn_ref`, `gateway_transaction_no`, `gateway_response_code`, `status`, `created_at`, `paid_at`), chỉ bổ sung thêm:
     + `expires_at TIMESTAMPTZ` (cho phép NULL để không phá `seed.js`)
     + `received_after_expiry BOOLEAN NOT NULL DEFAULT FALSE`
   - Trong bảng `bookings`: bổ sung thêm:
     + `deposit_reserved BOOLEAN NOT NULL DEFAULT FALSE`

2. Cập nhật `docs/api/06-payments.md` (và thêm 1 dòng tóm tắt thay đổi kèm ngày dưới mục `## Changes`):
   - Giữ tương thích ngược với toàn bộ ví dụ hiện có và `contract-check.mjs`.
   - Mục `POST /api/payments`:
     + Bổ sung trường `expiresAt` (hạn phiên 15 phút, khớp `vnp_ExpireDate`) trong response tạo phiên.
     + Bổ sung quy tắc trả `409` nếu cùng booking & cùng đợt (`deposit` hoặc `remaining`) đang có phiên `pending` còn hạn (`expires_at > now`), message nêu rõ giờ hết hạn (`HH:MM`); hoặc booking đã có `depositReserved = true` mà gọi tạo phiên `deposit` lại.
     + Bổ sung điều kiện `409` cho `remaining` (70%): ngoài `Đã đặt lịch` và đã chọn ảnh, bắt buộc việc `Chụp ảnh` đã `Hoàn thành` và số ảnh chọn >= 1 (<= giới hạn gói).
   - Mục `POST /api/payments/:id/confirm`:
     + Đặc tả rõ trường hợp **trùng lịch lúc confirm cọc (R4)**: trả `409` đúng error shape kèm lý do trùng; `payment.status = 'succeeded'`, `booking.status` giữ `'Chờ cọc 30%'`, `booking.paymentStatus = 'Đã cọc 30%'`, `booking.depositReserved = true`.
     + Đặc tả rõ trường hợp **nhận sau hạn (R8)**: xác minh thành công từ cổng nhưng `now > expires_at` -> trả `409` đúng error shape, `payment.status = 'failed'`, `payment.receivedAfterExpiry = true`, booking không đổi trạng thái và không tính vào phần đã trả.
     + Đặc tả rõ trường hợp **idempotent (R8)**: gửi lại cùng kết quả VNPay hợp lệ lần 2 trả `200` (hoặc trạng thái đã lưu, không `500`, không nhân đôi job/reminder).
     + Đặc tả rõ trường hợp **hủy/thất bại từ cổng**: `payment.status = 'failed'`, không đổi trạng thái booking, cho phép tạo phiên mới ngay.

Sau khi sửa, chạy thử `cd server && npm run seed && npm run seed` để xác nhận `seed.js` vẫn chạy idempotent không lỗi trên schema mới.

## Prompt 15 — P04 (TDD RED): Viết bộ test tích hợp `server/test/payments-r3-r4-r6-r8.test.js`

Đọc kỹ AGENTS.md, docs/api/README.md, docs/api/06-payments.md, cùng server/package.json, server/.env.example, server/src/config/env.js, server/src/db/schema.sql, server/src/db/seed.js và server/src/app.js. Chú ý dùng đúng endpoint POST /api/payments và POST /api/payments/:id/confirm trong docs/api/06-payments.md, và đúng tên cột DB gateway_txn_ref, gateway_transaction_no, gateway_response_code, expires_at, received_after_expiry, bookings.deposit_reserved trong server/src/db/schema.sql.

Nhiệm vụ duy nhất ở bước này: chỉ viết file `server/test/payments-r3-r4-r6-r8.test.js` (TDD bước RED).
KHÔNG viết code triển khai trong `server/src/`, KHÔNG sửa `docs/api/`, KHÔNG sửa `seed.js`, KHÔNG cài thêm package có install script. Nếu `06-payments.md` có điểm mâu thuẫn với `schema.sql`, dừng lại và báo tôi.

Yêu cầu cho `server/test/payments-r3-r4-r6-r8.test.js`:
1. Chạy hoàn toàn offline 100% qua `npm test` trên DB trắng (`DATABASE_URL`), tự khởi tạo schema/seed và tạo các trạng thái booking cần thiết trực tiếp trong test (KHÔNG gọi mạng ra VNPay thật; tự ký chữ ký HMAC-SHA512 hợp lệ bằng `process.env.VNP_HASH_SECRET` hoặc fallback test-only trong file test để giả lập tham số Return URL của VNPay).
2. Đặt tên các test bắt đầu đúng bằng mã `R3`, `R4`, `R6`, `R8` (và kèm case `S4` ownership):
   - `R3 deposit and remainder amounts come from the package`: tạo phiên thanh toán cọc cho GS-1024 dù body gửi `amount: 1000` (hoặc `price: 1000`) -> server vẫn tính 30% = 540000 (`vnp_Amount=54000000`) hoặc từ chối field sai theo đúng `06-payments.md`; tương tự cho phần còn lại 70% = 1260000 (`vnp_Amount=126000000`).
   - `R4 successful deposit re-checks resources, books slot, assigns staff and creates reminder`:
     + Trường hợp tài nguyên còn trống: xác nhận cọc thành công -> booking chuyển `Đã đặt lịch`, tạo đủ staff jobs (Mai & Tuấn), tạo reminder pending trước mốc sớm nhất đúng `reminder_hours_before` trong bảng settings (mặc định 24h -> `2026-10-23T13:00`).
     + Trường hợp tài nguyên bị chiếm trong lúc chờ cọc (chèn 1 booking `Đã đặt lịch` trùng giờ Mai/Tuấn/Phòng B trước khi xác nhận cọc): trả 409 kèm lý do trùng, booking giữ nguyên `Chờ cọc 30%`, không tạo job/reminder mới.
     + Thanh toán thất bại/hủy (`vnp_ResponseCode: '24'`): không đổi trạng thái, không tạo job/reminder.
   - `R6 remainder 70% can only be paid after shoot and photo choice`:
     + Gọi tạo/xác nhận thanh toán 70% khi booking mới ở `Chờ cọc 30%`, hoặc mới `Đã đặt lịch` (chưa chụp xong / chưa chọn ảnh) -> bị từ chối `409` đúng error shape.
     + Khi booking đã chụp xong và khách đã chọn ảnh -> cho phép tạo thanh toán 70% (`1260000`) và xác nhận thành công.
   - `R8 gateway confirmation rejects tampered results and is idempotent`:
     + Trong cùng test, verify 1 luồng xác nhận chữ ký HMAC-SHA512 hợp lệ thành công (tránh bẫy test tự xanh khi chưa có route).
     + Từ chối kết quả thiếu chữ ký, sai chữ ký, hoặc bị sửa `vnp_Amount` (không thay đổi DB).
     + Gửi cùng một payload kết quả VNPay hợp lệ lần thứ 2 -> trả đúng status theo contract (`200` hoặc `409`, tuyệt đối không `500`), trạng thái booking giữ nguyên, số lượng staff jobs và reminders không bị nhân đôi.
     + Thanh toán hủy/thất bại không làm thay đổi gì trong DB.
   - `S4 customer2 cannot initiate or confirm payment for GS-1024`: trong cùng test kiểm tra `linh` tạo phiên thanh toán hợp lệ thành công, còn `customer2` bị `403`/`404` và không có token bị `401`.

## Prompt 16 — P04: Triển khai `server/src/services/paymentGateway.js` tích hợp VNPay Sandbox (HMAC-SHA512)

Đọc `AGENTS.md`, `docs/api/06-payments.md`, `server/package.json`, `server/.env.example` và `server/src/config/env.js`.

Nhiệm vụ duy nhất ở bước này: triển khai module `server/src/services/paymentGateway.js` (và chỉ bổ sung đọc biến `VNP_*` vào `server/src/config/env.js` nếu chưa có) để tích hợp VNPay Sandbox bằng pure-JS (`node:crypto` HMAC-SHA512, ESM).
KHÔNG chỉnh sửa `server/test/`, `docs/api/`, `server/src/db/seed.js`, KHÔNG cài thêm package, và CHƯA viết `paymentService.js` hay `routes/payments.js` ở bước này.

Yêu cầu kỹ thuật:
1. Đọc cấu hình từ `server/src/config/env.js` (`VNP_TMN_CODE`, `VNP_HASH_SECRET`, `VNP_URL`, `VNP_RETURN_URL`) — tuyệt đối KHÔNG hardcode secret hoặc viết fallback secret trong code (S2).
2. Viết hàm chuẩn hóa/encode & sort tham số `vnp_*` theo đúng đặc tả VNPay (sort key theo thứ tự ASCII, encode giá trị với khoảng trắng là `+`) và dùng chung cho cả tạo URL lẫn verify chữ ký để tránh lỗi sai chữ ký (Code 70) trên sandbox thật.
3. Export hàm `buildVnpayPaymentUrl({ txnRef, amountVnd, orderInfo, ipAddr, createDate, expireDate })`:
   - `vnp_Amount = Math.round(amountVnd) * 100`.
   - Format `vnp_CreateDate` và `vnp_ExpireDate` theo `YYYYMMDDHHmmss` múi giờ GMT+7 (`Asia/Ho_Chi_Minh`) khớp chính xác với `expires_at` của giao dịch (15 phút).
   - Ký HMAC-SHA512 bằng `VNP_HASH_SECRET` và gắn `vnp_SecureHash`.
4. Export hàm `verifyVnpayReturn(queryParams)`:
   - Kiểm tra bắt buộc có `vnp_SecureHash`, `vnp_TxnRef`, `vnp_Amount`, `vnp_ResponseCode`.
   - Tách `vnp_SecureHash` và `vnp_SecureHashType`, tính lại HMAC-SHA512 từ các key `vnp_*` còn lại.
   - So sánh chữ ký bằng `crypto.timingSafeEqual` và PHẢI kiểm tra `bufA.length === bufB.length` trước khi so sánh để không bao giờ throw lỗi 500 khi nhận chữ ký sai độ dài.
   - Trả về `{ validSignature, isSuccess, txnRef, amountVnd, responseCode, transactionStatus, transactionNo }`.

## Prompt 17 — P04 (TDD GREEN): Triển khai `paymentService.js`, `routes/payments.js` và mount vào `routes/index.js`

Đọc kỹ `AGENTS.md`, `docs/api/README.md`, `docs/api/06-payments.md`, `server/src/db/schema.sql`, `server/src/services/paymentGateway.js`, `server/src/routes/index.js` và `server/test/payments-r3-r4-r6-r8.test.js`.

Nhiệm vụ: triển khai `server/src/services/paymentService.js`, `server/src/routes/payments.js` và mount vào `server/src/routes/index.js` để toàn bộ test trong `server/test/payments-r3-r4-r6-r8.test.js` (và tất cả test hiện có) chuyển GREEN.

Bám chính xác schema & contract hiện có:
- Endpoints: `POST /api/payments` và `POST /api/payments/:id/confirm` (và các endpoint đọc payment khác nếu `06-payments.md` có khai báo).
- Cột DB trong `payments`: `status ('pending' | 'succeeded' | 'failed')`, `gateway_txn_ref`, `gateway_transaction_no`, `gateway_response_code`, `created_at`, `paid_at`, `expires_at`, `received_after_expiry`.
- Cột DB trong `bookings`: `status`, `payment_status`, `deposit_amount`, `remaining_amount`, `deposit_reserved`.

Yêu cầu nghiệp vụ & bảo mật bắt buộc:
1. Dùng 100% parameterized queries (`$1, $2...`) của `pg` (S1). Bọc toàn bộ logic confirm trong PostgreSQL transaction (`BEGIN` / `SELECT ... FOR UPDATE` / `COMMIT` / `ROLLBACK`).
2. Quyền sở hữu (S4): chỉ khách hàng chủ booking mới được tạo phiên hoặc xác nhận thanh toán cho booking đó (`403`/`404` cho `customer2`, `401` khi thiếu token).
3. `POST /api/payments` (khởi tạo phiên thanh toán):
   - R3: Tính tiền 100% trên server từ giá gói trong bảng `packages` (`deposit = 30%`, `remaining = 70%`); bỏ qua hoặc từ chối mọi `amount`/`price` do client tự gửi theo đúng `06-payments.md`.
   - Trước khi kiểm tra trùng phiên, tự đánh `failed` các phiên `pending` cũ đã quá `expires_at <= now` của booking & đợt này.
   - Chặn `409` nếu đợt này đã thanh toán thành công, hoặc booking đã có `deposit_reserved = TRUE` mà gọi trả cọc lại.
   - Chặn `409` nếu cùng booking & cùng đợt đang có phiên `pending` còn hạn (`expires_at > now`), message nêu rõ giờ hết hạn (`HH:MM`).
   - R6 (khi là `remaining` 70%): kiểm tra booking ở `Đã đặt lịch`, việc `Chụp ảnh` có trạng thái `Hoàn thành`, và số ảnh khách đã chọn nằm trong `1..giới_hạn_gói`; chưa đạt trả `409` kèm lý do.
   - Lưu bản ghi `payments` với `status = 'pending'`, `expires_at = now + 15 phút`, `gateway_txn_ref` duy nhất và trả URL VNPay có `vnp_ExpireDate` khớp `expires_at`.
4. `POST /api/payments/:id/confirm` (xác nhận Return URL VNPay):
   - Verify chữ ký HMAC-SHA512 bằng `paymentGateway.verifyVnpayReturn`; sai/thiếu chữ ký hoặc `vnp_TxnRef` / `amountVnd` không khớp bản ghi payment -> từ chối đúng error shape, không sửa DB.
   - Idempotency (R8): nếu payment này đã xử lý hoàn tất trước đó (`succeeded` hoặc `received_after_expiry = TRUE`) -> trả lại kết quả idempotent đúng `06-payments.md` (không `500`, không nhân đôi staff jobs hay reminders).
   - Nếu `vnp_ResponseCode !== '00'` hoặc `vnp_TransactionStatus !== '00'` -> cập nhật `payments.status = 'failed'` (lưu `gateway_response_code`, `gateway_transaction_no`), KHÔNG đổi trạng thái booking, KHÔNG tạo job/reminder.
   - Xét hạn theo thời điểm server xác minh (`now`):
     + Nếu `now > payment.expires_at` (nhận sau hạn): giữ `payments.status = 'failed'`, đặt `received_after_expiry = TRUE`, lưu `gateway_transaction_no` & `gateway_response_code`, KHÔNG đổi trạng thái booking và KHÔNG tính vào đã thanh toán; trả `409` đúng `06-payments.md`.
     + Nếu booking đã ở `Đã hủy`: ghi nhận khoản đã thu (`succeeded`), giữ nguyên booking `Đã hủy`.
   - Nếu trong hạn & là **cọc 30%**:
     + Re-check trùng lịch nhân sự & phòng (khoảng nửa mở `[start, end)`, kiểm tra các booking `Đã đặt lịch` khác và lịch bận cố định như Mai `08:00–12:00` ngày `24/10/2026`; không kiểm tra giờ mở cửa/ngày quá khứ; không kiểm tra thợ makeup nếu booking không có makeup).
     + Nếu trùng (R4 clash): cập nhật `payments.status = 'succeeded'`, `paid_at = now`, giữ `bookings.status = 'Chờ cọc 30%'`, cập nhật `bookings.payment_status = 'Đã cọc 30%'`, `bookings.deposit_reserved = TRUE`, KHÔNG tạo job/reminder, trả `409` kèm lý do trùng và `depositReserved: true`.
     + Nếu trống: cập nhật `payments.status = 'succeeded'`, `bookings.status = 'Đã đặt lịch'`, `bookings.payment_status = 'Đã cọc 30%'`, `bookings.deposit_reserved = FALSE`; tạo staff jobs ở trạng thái `Chưa bắt đầu` (`Trang điểm` nếu có makeup + `Chụp ảnh` + `Chỉnh ảnh`, chống trùng); đọc `reminder_hours_before` từ `settings` (mặc định 24h) để tạo 1 reminder pending tính từ mốc sớm nhất thực tế của booking.
   - Nếu trong hạn & là **70% còn lại**:
     + Cập nhật `payments.status = 'succeeded'`, `bookings.payment_status = 'Đã thanh toán đủ'`, khóa danh sách ảnh chọn ở bản lưu gần nhất.
5. Chạy `cd server && npm test` để xác nhận 100% test PASS.

Ràng buộc tuyệt đối:
- KHÔNG chỉnh sửa bất kỳ file nào trong `server/test/`, `docs/api/` hay `server/src/db/seed.js`.
- Nếu có bất kỳ test nào còn fail, dừng lại và báo tôi nguyên nhân cụ thể thay vì sửa test.

## Prompt 18 — Rà soát tiến độ và fix hợp đồng P02 theo quyết định PO

Đọc task trong folder PA#4 của folder Web và kiểm tra git để xem tiến độ tới đâu để tôi tiếp tục làm task của tôi, lưu ý là dùng các skill (ponytail, superpowers,...) để đọc toàn bộ lại dự án và phân tích cả các task cũ để fix các task tôi đã làm ở PA#4 để sửa các task trước đó, lưu ý là chia task thành các lần commit nhỏ để tôi commit trước khi qua task khác chứ ko commit 1 lần nhiều task, nhiều công việc. Còn các task tiếp theo sẽ làm sau khi hoàn thiện các task cũ. Nhớ đọc file "CÂU HỎI NGHIỆP VỤ.txt" trong folder Web để làm cho đúng yêu cầu của PO với dự án này. Bắt đầu chia nhỏ để fix bằng skill và cho tôi commit các task cũ trước đã nha

## Prompt 19 — Kiểm tra phần việc còn thiếu của đồng đội và bản thân

tiến hành kiểm tra xem còn phần nào động đội tôi thiếu hay tôi 

## Prompt 20 — Kiểm tra lại tiến độ đồng đội

tiến hành check kĩ lại xem đồng đội tôi đã làm thêm gì chưa

## Prompt 21 — Kiểm tra tiến độ mới nhất của đồng đội

check xem các động đội tôi đã làm thêm gì rồi

## Prompt 22 — Lập kế hoạch chi tiết và triển khai P11 theo chuẩn TDD

tiến hành làm P11 đi, tách nhánh git này kia với triển khai đầy đủ đúng quy chuẩn quy định, ghi test này kia đầy đủ trước khi làm nhé, lên kế hoạch chi tiết trước khi làm

## Prompt 23 — Tiếp tục hoàn thiện P11 sau vòng review bản vá

làm tiep di

## Prompt 24 — Cập nhật API Contract (05, 06, 07) và AI-LOG theo quyết định PO về Staff & Edit Workflow

Đọc kỹ `docs/api/07-staff.md`, `docs/api/05-bookings.md`, `docs/api/06-payments.md` và `AI-LOG.md`.

Nhiệm vụ duy nhất ở bước này: Cập nhật API Contract theo quyết định nghiệp vụ chính thức của Product Owner (tham chiếu PO #1 Q1, PO #3 Q1, PO #5 Q1, PO #7 Q8 & Q11) và ghi nhận lý do đổi luật vào `AI-LOG.md`.
KHÔNG sửa bất kỳ file nào trong `server/test/` hay `server/src/` ở bước này.

Nội dung cần cập nhật vào Contract:
1. Trong `docs/api/07-staff.md`:
   - Sửa quy định chuyển trạng thái công việc Staff: nhân viên được chuyển giữa 3 trạng thái (`Chưa thực hiện` / `Đang thực hiện` / `Hoàn thành` — dùng đúng giá trị enum hiện tại của contract) theo THỨ TỰ BẤT KỲ (cho phép nhảy bước và chuyển ngược), NGOẠI TRỪ 2 khóa:
     a) Việc `Trang điểm` (`makeup`) và `Chụp ảnh` (`shoot`) bị khóa (trả 409 kèm giờ hết hạn) khi booking đang có phiên thanh toán 70% `pending` còn hạn, và khóa vĩnh viễn sau khi booking đã trả đủ 70% (`Đã thanh toán đủ`).
     b) Việc `Chỉnh ảnh` (`edit`) chỉ được bắt đầu sau khi khách đã chọn ảnh và trả đủ 70% (trước đó trả 409), và bị khóa sau khi Admin đã gắn `finalLink` (trả 409).
   - Bổ sung dòng giải thích rõ vào mục `## Changes` (ghi rõ tham chiếu quyết định PO).
2. Trong `docs/api/05-bookings.md` (và `docs/api/06-payments.md` nếu có liệt kê danh sách jobs được tạo):
   - Khi booking chuyển sang `Đã đặt lịch` (cọc thành công hoặc đổi lịch từ cọc bảo lưu), hệ thống tạo đủ 3 việc: `Trang điểm` (nếu có makeup), `Chụp ảnh`, và `Chỉnh ảnh` (`edit`).
   - Endpoint gắn `finalLink` của Admin chỉ thành công khi booking đã trả đủ 70% VÀ công việc `Chỉnh ảnh` (`edit`) đã `Hoàn thành` (trước đó trả 409).
   - Bổ sung dòng giải thích rõ vào mục `## Changes` của các file contract đã sửa.
3. Trong `AI-LOG.md` (dưới mục `## PA#4`):
   - Thêm một entry giải thích rõ lý do bắt buộc phải cập nhật lại assertion của `staff-uploads-s4-s5.test.js` và `payments-r3-r4-r6-r8.test.js` ở bước sau là do đồng bộ theo quyết định PO (#1 Q1, #3 Q1, #5 Q1, #7 Q8 & Q11), không phải làm yếu test.

## Prompt 25 — TDD RED: Cập nhật các file test theo luật PO mới (`staff`, `payments`, `bookings`)

Dựa trên các file contract vừa cập nhật (`docs/api/07-staff.md`, `docs/api/05-bookings.md`, `docs/api/06-payments.md`), hãy cập nhật các file test sau để phản ánh đúng luật PO (TDD bước RED):
- `server/test/staff-uploads-s4-s5.test.js`
- `server/test/payments-r3-r4-r6-r8.test.js`
- `server/test/bookings-r2-r5-r6-r7.test.js` (nếu test `finalLink` nằm ở đây)

KHÔNG sửa bất kỳ file code nào trong `server/src/` ở bước này.

Yêu cầu chi tiết:
1. `staff-uploads-s4-s5.test.js`:
   - Cập nhật các test chuyển trạng thái: kiểm tra nhân viên ĐƯỢC PHÉP nhảy bước (`Chưa bắt đầu` -> `Hoàn thành`) và chuyển ngược (`Hoàn thành` -> `Đang làm` / `Chưa bắt đầu`).
   - Thêm test khóa `makeup` & `shoot`: trả 409 (kèm giờ hết hạn) khi có phiên thanh toán 70% `pending` còn hạn, và trả 409 vĩnh viễn sau khi đã trả đủ 70%.
   - Thêm test khóa `edit`: trả 409 nếu chuyển trạng thái trước khi khách chọn ảnh + trả đủ 70%; cho phép cập nhật sau khi đã trả đủ 70%; và trả 409 sau khi Admin gắn `finalLink`.
2. `payments-r3-r4-r6-r8.test.js`:
   - Cập nhật assertion khi cọc thành công chuyển `Đã đặt lịch`: kiểm tra tạo đủ 3 việc (`makeup` nếu có makeup, `shoot`, và `edit`) thay vì 2 việc.
3. `bookings-r2-r5-r6-r7.test.js`:
   - Thêm/cập nhật test cho `setBookingFinalLink`: trả 409 nếu đã trả đủ 70% nhưng việc `edit` chưa `Hoàn thành`; chỉ trả 200 khi đã trả đủ 70% VÀ việc `edit` đã `Hoàn thành`.

## Prompt 26 — TDD GREEN: Triển khai code trong `staffService.js`, `paymentService.js` và `bookingService.js`

Triển khai code để toàn bộ test trong `server/test/` chuyển GREEN theo đúng Contract vừa cập nhật:
1. `server/src/services/staffService.js`:
   - Bỏ khóa cứng chuyển trạng thái 1 chiều tuần tự; cho phép chuyển giữa 3 trạng thái theo thứ tự bất kỳ.
   - Với `makeup` và `shoot`: kiểm tra nếu booking đang có phiên thanh toán 70% trạng thái `pending` còn hạn (`expires_at > now`) -> ném lỗi 409 kèm giờ hết hạn; nếu booking đã trả đủ 70% (`Đã thanh toán đủ`) -> ném lỗi 409 (khóa vĩnh viễn).
   - Với `edit`: kiểm tra nếu booking chưa chọn ảnh hoặc chưa trả đủ 70% -> ném lỗi 409; nếu booking đã có `finalLink` -> ném lỗi 409.
2. `server/src/services/paymentService.js` và `server/src/services/bookingService.js`:
   - Khi booking chuyển sang `Đã đặt lịch` (cọc thành công hoặc Admin đổi lịch từ cọc bảo lưu), tạo đủ 3 việc: `makeup` (chỉ khi booking có makeup), `shoot`, và `edit`.
3. `server/src/services/bookingService.js` (`setBookingFinalLink`):
   - Ngoài kiểm tra đã trả đủ 70% (`Đã thanh toán đủ`), bắt buộc kiểm tra công việc `edit` của booking đã ở trạng thái `Hoàn thành`; nếu chưa -> ném lỗi 409.

Ràng buộc bắt buộc:
- KHÔNG chỉnh sửa bất kỳ file nào trong `server/test/`, `docs/api/` hay `server/src/db/seed.js`.
- Chạy `npm test` trong `server/` để đảm bảo 100% PASS.

## Prompt 27 — Kiểm tra PR trên Git của Quân

tiến hành kiểm tra pr trên git của quân

## Prompt 28 — Review lại PR của Quân

tiến hành review lại 1 lần nữa pr của quân đi xem đã khắc phục chưa

## Prompt 29 — Lên kế hoạch fix PR #33 và merge vào pa4

tiến hành lên kế hoạch để fix cái đó cho đồng đội tôi rồi merge cái PR đó luôn đi

## Prompt 30 — Nối tầng API và Auth của client/ vào server/ thật (Bearer token, 401/JWT_SECRET, error shape)

Hãy đọc trực tiếp codebase thực tế trong `client/` và `server/` trước khi sửa — KHÔNG tự suy đoán tên file, route hay field nếu chưa kiểm chứng trong repo:
- `client/src/` (nơi cấu hình API client/baseURL, `AuthContext.jsx`, `Login.jsx`, nơi gọi fetch/axios)
- `server/src/routes/*` và `docs/api/README.md` (xem error shape chuẩn)
- `client/vite.config.*` (kiểm tra proxy `/api` nếu có)

Nhiệm vụ: nối tầng gọi API và Auth của `client/` vào `server/` thật (tuyệt đối không dùng mock/server.mjs):
1. Đảm bảo mọi request tới endpoint có bảo vệ đều gửi header `Authorization: Bearer <token>`.
2. Xử lý `401` (bao gồm trường hợp server restart với `JWT_SECRET` khác khiến token cũ bị từ chối):
   - Tự xóa token đã lưu phía client.
   - Điều hướng về `/login` và hiển thị thông báo tiếng Việt rõ ràng (ví dụ: phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại).
   - Khi người dùng đăng xuất (`logout`), xóa sạch token.
3. Đọc và hiển thị **đúng message lỗi thật từ server** theo error shape chuẩn (400 lỗi theo từng field, 403, 409 kèm lý do trùng lịch 09:00 hoặc đang chờ thanh toán đến `HH:MM`...), thay vì thông báo lỗi chung chung.

Ràng buộc bắt buộc:
- KHÔNG chỉnh sửa `server/test/`, `docs/api/`, `server/src/db/seed.js`.
- Chỉ sửa `server/` nếu thực sự cần bật/chỉnh CORS cho `http://localhost:4173` — nếu có, hãy dừng lại báo rõ lý do trước khi sửa.
- Tinh chỉnh mọi đường dẫn file và tên field theo đúng codebase thực tế.

## Prompt 31 — Nối luồng thanh toán cổng sandbox thật (VNPay Return URL, tiếp tục phiên chờ, R4 cọc bảo lưu, R8 nhận sau hạn, R6 khóa 70%)

Hãy đọc trực tiếp codebase thực tế liên quan tới thanh toán và booking trong `client/` và `server/`:
- `client/src/` (hook/component checkout như `usePaymentCheckout.js`, trang Lịch chụp của tôi, màn chi tiết booking phía Admin, router FE)
- `docs/api/06-payments.md`, `server/src/routes/payments.js`, `server/.env.example` (kiểm tra path của `VNP_RETURN_URL`, ví dụ `http://localhost:4173/thanh-toan/ket-qua`)

Nhiệm vụ: nối luồng thanh toán của `client/` vào cổng sandbox thật và đồng bộ đúng các quyết định Product Owner:
1. **Checkout & Return URL (R8):**
   - Khi khách bấm thanh toán cọc 30% hoặc 70%, chuyển hướng trình duyệt tới URL cổng sandbox do server trả về (không giả lập thanh toán ở FE).
   - Tạo/cập nhật trang nhận Return URL khớp chính xác với path của `VNP_RETURN_URL` (ví dụ `/thanh-toan/ket-qua`), lấy nguyên query params cổng trả về gửi lên endpoint xác thực trên `server/` để hiển thị kết quả thật (thành công, thất bại, nhận sau hạn, cọc bảo lưu do trùng lịch...).
2. **Đang có phiên chờ thanh toán còn hạn:**
   - Khi cùng booking + cùng đợt đã có giao dịch `"Chờ thanh toán"` còn hạn, cho phép khách **tiếp tục giao dịch đó** thay vì tạo mới; nếu server trả `409` kèm giờ hết hạn `HH:MM`, hiển thị rõ thông báo đó trên giao diện.
   - Đóng tab hoặc mất kết nối không tự đánh dấu giao dịch là thất bại.
3. **Cọc thành công nhưng lịch vừa bị chiếm (R4):**
   - Booking giữ `"Chờ cọc 30%"`, hiển thị rõ đã nhận cọc + số tiền + lý do trùng + "studio sẽ liên hệ đổi giờ", và **ẩn nút thanh toán cọc** (không cho trả lại).
4. **Khoản "nhận sau hạn" (R8) ở màn Admin:**
   - Trong chi tiết booking phía Admin, nếu có khoản nhận sau hạn thì hiển thị rõ số tiền đã nhận sau hạn và ghi chú **"hoàn tiền ngoài hệ thống"** (không cần làm màn theo dõi thanh toán riêng; hiển thị thêm ở danh sách là tùy chọn).
5. **Khóa nút trả 70% (R6):**
   - Nếu việc chụp ảnh chưa ở `Hoàn thành` hoặc khách chưa lưu danh sách ảnh chọn hợp lệ (1 đến tối đa số ảnh gói), khóa nút trả 70% kèm lý do.

Ràng buộc bắt buộc:
- KHÔNG chỉnh sửa `server/test/`, `docs/api/`, `server/src/db/seed.js`.
- Tinh chỉnh mọi đường dẫn file và tên field theo đúng codebase thực tế.

## Prompt 32 — Hiển thị ảnh preview bảo vệ bằng Bearer token + blob URL (`URL.revokeObjectURL`) và rebuild `client/dist/`

Hãy đọc trực tiếp component hiển thị ảnh preview/gallery (ví dụ `BookingGallery.jsx`) và endpoint đọc ảnh preview trong `server/src/routes/`.

Nhiệm vụ:
1. Vì endpoint ảnh preview được bảo vệ bởi Bearer token (S4/S5), không dùng `<img src="/api/...">` trực tiếp. Hãy fetch ảnh kèm header `Authorization: Bearer <token>`, tạo blob URL bằng `URL.createObjectURL(...)` để hiển thị cho người có quyền, và gọi `URL.revokeObjectURL(...)` khi unmount hoặc khi danh sách ảnh thay đổi để tránh rò rỉ bộ nhớ.
2. Chạy `npm run build` trong `client/` để rebuild `client/dist/` mới nhất và đảm bảo không còn lỗi build.

Ràng buộc bắt buộc:
- KHÔNG chỉnh sửa `server/test/`, `docs/api/`, `server/src/db/seed.js`.
- Báo lại danh sách file đã sửa và kết quả build.

## Prompt 33 — Khắc phục các mục Required/High (R1–R3) và Medium (M4–M8) từ review PR #34 (P10)

tiến hành lên kế hoạch chi tiết khắc phục như phương án này đi Sửa trực tiếp các mục Required/High (và Medium quan trọng) theo kế hoạch rõ ràng? tiến hành lên kế hoạch siêu chi tiết để sửa sau đó sửa đi nhé

## Prompt 34 — Lên kế hoạch chi tiết và triển khai sửa toàn bộ sai lệch nghiệp vụ PO (Wave 1–4 + Opt-A)

tiến hành lên kế hoạch chi tiết để sửa toàn bộ đi

## Prompt 35 — Lên kế hoạch và sửa hết các lỗi nghiệp vụ PO còn tồn đọng (Wave A–E)

tiến hành lên kế hoạch sửa hết các lỗi còn tồn động cho chuẩn nghiệp vụ đi

## Prompt 36 — Tạo PR cho các nhánh sửa PR #34 & đồng bộ PO, sau đó chuyển sang P12 (E2E G1–G11 & SMTP QA)

tiến hành tạo pr rồi chuyển sang p12 đi

## Prompt 37 — P13: Soạn tài liệu BACKEND.md

Hình như mọi người đã làm và xong hết rồi, còn mỗi P13 của tôi, đọc lại kiểm tra và làm giúp tôi

## Prompt 38 — Review PR, chấm lại kỹ theo nhận xét PA#3, viết SELF_ASSESSMENT_REPORT.md và đóng gói zip nộp bài (P14)

Review pr hiện có trên github rồi đưa ra tiến độ hiện tại

okee merge pr đó vào đi. Sau đó kiểm tra rồi chấm lại thật kỹ lại đi. Trên hình là nhận xét của PA3, bạn hãy chấm kĩ như ấy. Sau đó viết self_assessment_report rồi đóng zip lại cho tôi (đóng những file cần thiết nhé, đừng gói các file thừa)

## Prompt 39 — Nghiên cứu rubric PA#5, lập kế hoạch chi tiết và chia việc song song ít phụ thuộc

tiến hành nghiên cứu bài này, sau đó tiến hành lên kế hoạch chi tiết sau đó tiến hành chia việc tương tự PA4 cho tôi sao cho its phần phụ thuộc vào nhau nhất, đảm bảo ít việc chờ đợi lẫn nhau nhất có thể

## Prompt 40 — Tạo nhánh PA05 và đẩy bảng phân công chi tiết lên remote

tiến hành tạo nhánh PA05 đẩy cái phân công chi tiết naỳ lên

## Prompt 41 — Review toàn diện trạng thái hiện tại của đồ án

Hãy review kĩ trạng thái hiện tại của đồ án đi

## Prompt 42 — Đồng bộ 2 commit nộp bài cuối PA#4 vào PA05 và làm sạch .gitignore (Bước 0)

Bạn hãy làm bước 0 đi

# PA#5 Brief — Harness and AI dossier
Hãy đọc trực tiếp codebase thực tế trong `client/` (`client/package.json`, `client/vite.config.*`, cấu trúc `client/src/` và `client/tests/`) trước khi làm — linh động tinh chỉnh cấu hình theo đúng phiên bản React/Vite/Node và style hiện có trong repo, KHÔNG đoán cứng.

Nhiệm vụ duy nhất ở bước này (dựng gate Prettier ở trạng thái RED):
1. Cài `prettier` (pure-JS, không có install script) vào `devDependencies` của `client/package.json` và cập nhật `client/package-lock.json`.
2. Tạo `client/.prettierrc.json` (chọn rule tự nhiên, sát với style hiện tại của dự án) và `client/.prettierignore` (bỏ qua `dist/`, `node_modules/`, `package-lock.json` và thư mục build nếu có).
3. Thêm script `"format:check"` (ví dụ `prettier --check .`) và `"format"` (`prettier --write .`) vào `client/package.json`. Giữ nguyên tên script `"format:check"`, `"test"`, `"build"`.
4. Chạy thử `npm --prefix client run format:check` và in ra danh sách file bị báo lỗi (RED thật).

Ràng buộc bắt buộc:
- KHÔNG chạy `prettier --write` hay sửa bất kỳ file nào trong `client/src/` ở bước này (ta cần commit trạng thái RED trước).
- KHÔNG đụng vào `server/`, `AGENTS.md`, hay các file ngoài `client/`.

## Prompt 2 — H02 (Bước 2 — Prettier GREEN): Chuẩn hóa định dạng `client/` và kiểm chứng

Chạy `npm --prefix client run format` để chuẩn hóa định dạng mã nguồn trong `client/`.
Sau đó chạy kiểm tra:
- `npm --prefix client run format:check` (phải PASS)
- `npm --prefix client test` và `npm --prefix client run build` (đảm bảo format không làm hỏng test hay build).

Ràng buộc:
- Chỉ thay đổi định dạng, KHÔNG thay đổi logic nghiệp vụ hay nội dung test.
- KHÔNG sửa file ngoài `client/` (có thể sửa AI-LOG và brief)

## Prompt 3 — H02 (Bước 3 — ESLint RED): Thiết lập ESLint flat config và kiểm chứng gate `lint` fail thật trên `client/`

Hãy đọc trực tiếp `client/package.json` và cấu trúc thực tế trong `client/src/` và `client/tests/` (`.js`, `.jsx`, `.mjs`) để thiết lập ESLint linh động theo đúng codebase hiện tại.

Nhiệm vụ duy nhất ở bước này (dựng gate ESLint ở trạng thái RED):
1. Cài các gói pure-JS vào `devDependencies` của `client/package.json` (cập nhật `client/package-lock.json`): `eslint`, `@eslint/js`, `globals`, `eslint-plugin-react`, `eslint-plugin-react-hooks` (chọn phiên bản tương thích với ESLint flat config và không có install script).
2. Tạo `client/eslint.config.mjs` (flat config) phù hợp với codebase React/Vite thực tế:
   - Bỏ qua `dist/`, `node_modules/`.
   - Bật các rule thực sự có giá trị (`no-unused-vars`, `no-undef`, `eqeqeq`, `react-hooks/rules-of-hooks`, `react-hooks/exhaustive-deps`, cấu hình React JSX phù hợp React 17+ / Vite).
   - Khai báo đúng `globals` (`globals.browser` cho `src/`, `globals.node` cho file config và file test chạy bằng Node).
3. Thêm script `"lint"` (ví dụ `eslint .`) vào `client/package.json` — giữ đúng tên script `"lint"`.
4. Chạy `npm --prefix client run lint` và báo lại toàn bộ lỗi lint bắt được trên codebase hiện tại (RED thật).

Ràng buộc bắt buộc:
- KHÔNG sửa code trong `client/src/` ở bước này (ta cần commit trạng thái RED trước).
- Đảm bảo `rm -rf client/node_modules && npm --prefix client ci --ignore-scripts` chạy PASS.
- KHÔNG đụng vào `server/` hay file ngoài `client/`.

## Prompt 4 — H02 (Bước 4 — ESLint GREEN): Sửa sạch toàn bộ lỗi lint, gộp `authRouting.test.js` vào `test` và kiểm chứng 5 lệnh gate

Dựa trên kết quả `npm --prefix client run lint` ở bước trước, hãy sửa sạch toàn bộ lỗi lint trong `client/` mà vẫn giữ nguyên hành vi ứng dụng.

Đồng thời kiểm tra script `"test"` trong `client/package.json`: nếu `src/utils/authRouting.test.js` chưa được chạy trong `npm --prefix client test`, hãy gộp nó vào script `"test"` để toàn bộ unit test của client chạy gọn trong duy nhất 1 lệnh `npm --prefix client test` (phục vụ đồng bộ CI và `HARNESS.md`).

Yêu cầu bắt buộc:
- KHÔNG dùng `eslint-disable` hay tắt rule để né lỗi; nếu có trường hợp thật sự bất khả kháng, phải báo rõ lý do cho tôi trước.
- KHÔNG xóa, skip hoặc làm yếu bất kỳ test nào trong `client/`.
- Sau khi sửa xong, chạy kiểm tra đủ 5 lệnh sau và báo kết quả chi tiết (kèm danh sách lỗi lint đã bắt được & cách sửa):
  1. `rm -rf client/node_modules && npm --prefix client ci --ignore-scripts`
  2. `npm --prefix client run format:check` (chạy lại format nếu bước sửa lint làm lệch format)
  3. `npm --prefix client run lint`
  4. `npm --prefix client test`
  5. `npm --prefix client run build`

## Prompt 43 — Đồng bộ và đọc phân công PA#5 của Việt

Oke nhiệm vụ của bạn đây, pull code mới nhất từ git về máy, sau đó đọc lại toàn bộ code của GradStudio, nhớ đọc kĩ code của các nhánh PA#1,2,3,4 đã có, đọc kĩ file [CÂU HỎI NGHIỆP VỤ.txt](<CÂU HỎI NGHIỆP VỤ.txt>) để làm theo nghiệp vụ của PO, bây giờ là đến làm PA#5, nhóm tôi đã push task của pa5 lên nhánh pa5 github, pull về và đọc và phân tích task của tôi (Việt), nhớ dùng các skill ponytail, superpowers, agent skills, để phân tích code cũ và nhiệm vụ task mới tốt nhất, chưa cần làm ngay cứ pull code, task mới và đọc task cũ trước khi tôi xác nhận thì bắt đầu làm PA#5

## Prompt 44 — Bắt đầu phần việc PA#5 của Việt

Oke tôi xác nhận bắt đầu làm việc, nhớ kiểm tra git xem có phụ thuộc vào task nào ko, và nhớ chia task của tôi thành các commit nhỏ để tăng số lượng commit của tôi lên vì hiện tại commit của tôi hơi ít

## Prompt — Review và merge H02 của Quân

Oke, bạn review và merger code của Quân giúp mình đi

## Prompt — Xác nhận đã đẩy bản merge PR #39

push rồi

## Prompt — Cập nhật bằng chứng H06 và H07

oke tôi đã nhắn rồi, giờ tiếp tục h06 07, cập nhật bằng chứng đi

## Prompt 42 — Kiểm tra tiến độ git/CI PA#5 và triển khai H03 (server Prettier/ESLint) + H05 (pre-commit hook)

tiến hành check task git này kia xem tiến độ thế nào rồi
tiến hành triển khai theo cái đó đi

## Prompt — Review và merge PR #41 (H03) & PR #42 (H05) của Trường

Hãy review thật kỹ pr 41 và pr 42 rồi merge cho tôi

## Prompt — Review H03/H05 và sửa PR #40 (H04) của Việt

tiến hành review phần của tôi mới làm luôn xem có vấn đề gì không
tiến hành triển khia theo khuyện nghị của b đi
tiến hành sửa cho việt luôn đi

## Prompt — Review kỹ và merge PR #40 (H04) còn lại

okee, tiếp tuc hãy review kỹ và merge pr còn lại

## Prompt — Kiểm tra hai bản nộp và tiến độ của Trường

Tôi đã có 2 file zip nộp bài là [PA3.zip](PA3.zip) và [PA4.zip](PA4.zip), kiểm tra thử nhé. Check xem tiến độ tới đâu rồi, Trường đã làm chưa để tiếp tục

## Prompt — Chuẩn bị khung H10

Oke, bạn hãy nghiên cứu kĩ rubric, phân tích và chuẩn bị khung `SELF_ASSESSMENT_REPORT.md` đi

## Prompt — Đối chiếu rubric chính thức PA#5

à mình mới vừa có được file rubric giảng viên cung cấp nằm ở [PA5-rubric-harness-and-ai-dossier.pdf](PA5-rubric-harness-and-ai-dossier.pdf) kiểm tra và hoàn thiện lại giúp mình

## Prompt — H08: Rút gọn và đồng bộ AGENTS.md cho PA#5

Hãy đọc trực tiếp các file thực tế hiện có trong repo trước khi sửa `AGENTS.md` (linh động theo đúng codebase hiện tại, KHÔNG đoán cứng):
- `AGENTS.md` (bản hiện tại)
- `client/package.json`, `server/package.json`
- `.github/workflows/ci.yml`, `.githooks/pre-commit`, `HARNESS.md` (nếu đã có trên nhánh)
- Xác minh bằng `git show --stat` các commit sự cố thật: `18cb146`, `cf02dc7`, `f70fde4`, `59b7ab8`, `95f947d` (chỉ trích dẫn hash thật sự tồn tại trong git).

Nhiệm vụ duy nhất ở bước này: rút gọn và cập nhật `AGENTS.md` cho PA#5 (viết bằng tiếng Anh theo quy ước của repo) sao cho một người mới hoặc AI đọc trọn trong <= 2 phút (~100–140 dòng).

Yêu cầu cắt gọn & cập nhật cụ thể từ bản PA#4 hiện tại:
1. **Đổi tiêu đề & rút gọn phần cũ:**
   - Đổi tiêu đề thành `# GradStudio — Agent Rules & Development Guidelines` (bỏ chữ `PA#4`).
   - Rút gọn mạnh mục 1–5 cũ: giữ đúng bản chất stack (`client/` React+Vite+Tailwind, `server/` Express+Node 22+PostgreSQL 17+JWT+VNPay Sandbox+SMTP/Mailpit, pure-JS `npm ci --ignore-scripts`), cấu trúc thư mục ngắn gọn, tóm tắt cốt lõi Contract-first (`docs/api/`), R1–R9 (1–2 dòng nguyên tắc cốt lõi: server-side pricing VND nguyên, clash check nửa mở, slot chỉ giữ sau cọc, không nhảy trạng thái), và S1–S5 (1–2 dòng: parameterized SQL, không secret/fallback, không open CORS, ownership trong SQL, upload magic bytes + UUID).
   - XÓA danh sách chi tiết 7 demo accounts (đã có trong `BACKEND.md`/`seed.js`) và XÓA mục `8. Protocol for Updating brief.md` (không còn dùng ở PA#5).
2. **Đồng bộ 100% lệnh Gate (phải khớp chính xác `package.json`, CI và `HARNESS.md`):**
   - Liệt kê đúng 1 lệnh chuẩn cho mỗi gate trong `client/` (`format:check`, `lint`, `test`, `build`) và `server/` (`format:check`, `lint`, `test`, `seed`, `contract-check` nếu có).
   - Ghi lệnh bật pre-commit hook (`git config core.hooksPath .githooks`) nếu `.githooks/pre-commit` đã có trong repo.
3. **Never List (cụ thể cho GradStudio):**
   - Giữ các mục cấm cốt lõi cũ (`.env`/`marking.env`/secret/`uploads/`, `cors()`, nối chuỗi SQL, sửa/skip test, thêm gói có install script, sửa `docs/api/` hay `seed.js` im lặng, rewrite git history).
   - Bổ sung: không thêm `eslint-disable` hoặc tắt rule lint/format để ép gate xanh; không đổi schema ngoài `server/src/db/schema.sql`; không gọi thanh toán ngoài VNPay Sandbox và không gửi email thật ngoài Mailpit; không push/merge thẳng vào `main` nếu chưa qua PR + peer review.
4. **Rules Added From Real Incidents (tối thiểu 3–4 dòng, gắn rõ commit hash thật đã kiểm tra):**
   - Peer review bắt buộc trước khi merge & kiểm tra luồng auth/logout (`18cb146`, `cf02dc7`).
   - Sau khi sửa ràng buộc nghiệp vụ hoặc seed, bắt buộc chạy `contract-check` trên DB vừa `npm run seed` (`f70fde4`).
   - Validate `X-Forwarded-For` bằng `net.isIP`, khóa giao dịch giữ slot bằng `pg_advisory_xact_lock`, và lọc `role = 'staff'` trong SQL (`59b7ab8`).
   - Bảo vệ reminder đã gửi khỏi ghi đè khi đổi lịch bằng partial unique index + `FOR UPDATE` (`95f947d`).
5. **Cập nhật mục `AI-LOG.md` Protocol:**
   - Đổi `## PA#4` thành `## PA#5` (giữ nguyên toàn bộ entry PA#2, PA#3, PA#4; hỗ trợ `Tool: none` cho việc làm thủ công).

Ràng buộc bắt buộc:
- CHỈ sửa duy nhất file `AGENTS.md` ở bước này. KHÔNG đụng vào `AI-LOG.md`, `client/`, `server/` hay file nào khác.
- Sau khi sửa xong, báo lại tổng số dòng của `AGENTS.md` và danh sách các lệnh gate đã đối chiếu với `package.json`.

## Prompt — H08: Ghi nhật ký AI-LOG.md và cập nhật brief.md

Hãy đọc phần cuối file `AI-LOG.md` và CHỈ append thêm 1 entry mới dưới `## PA#5` cho task H08 (rút gọn & đồng bộ `AGENTS.md`). Sau đó cập nhật toàn bộ các prompt vào brief nhe

Yêu cầu bắt buộc:
- TUYỆT ĐỐI KHÔNG sửa, xóa hay định dạng lại bất kỳ entry cũ nào của PA#2, PA#3, PA#4 hoặc entry PA#5 trước đó.
- Ghi đúng định dạng hiện có (tiếng Việt, giữ nguyên prefix tiếng Anh `Tool:`, `Request:`, `Kept:`, `Changed:`, `Rejected:`): ghi rõ đã rút gọn những phần PA#4 nào (7 demo accounts, `brief.md`, mô tả dài R1–R9), đồng bộ bộ lệnh gate PA#5 nào, thêm 4 dòng rule gắn commit hash thật nào, và đã đối chiếu lệnh khớp với `client/package.json`, `server/package.json`.

## Prompt — Kiểm tra tiến độ, review PR #43/#44, đối chiếu nghiệp vụ và sửa merge PR #44 (H08)

check tiến độ các người khác đi
tiến hành review kĩ lên đi
tiến hành đọc nghiệp vụ trong https://docs.google.com/document/d/1m4ucHwBi0a_MkLaSLlHSypWXAc5EyMdbpxiWOiUO52g/edit?tab=t.0 rồi đánh giá toàn bộ xem oke ch
bây h tôi nên làm gì
tiến hành sửa cho quân rồi merge luôn

## Prompt — Merge PR #43 (H06, H07)

merge pr43 luôn đi

## Prompt — Kiểm tra tiến độ sau khi tích hợp H08

kiểm tra lại tiến độ xem tới đâu rồi, tôi tiếp tục công việc của tôi

## Prompt — Đồng bộ H10 sau khi merge H09

oke tôi đã merge của trường rồi, giờ thì sao nữa

## Prompt — Hoàn tất H09, review merge PR #46 (H10) và chạy H11

hướng dẫn chi tiết tôi làm phần H09
như này thfi sao
Lưu ảnh này đúng đường dẫn checks/ci-runs.png trong repo (trên nhánh docs/truong-ci-evidence đã tạo ở Bước 1).
Tự chạy 4 lệnh kiểm toán ở Bước 3 và tự đọc kết quả.
Tự gõ entry Tool: none vào cuối AI-LOG.md (ghi đúng chuỗi run #1–#4 đỏ → #5–#13 xanh, kèm output thật của 4 lệnh bạn vừa chạy).
Commit tách riêng checks/ci-runs.png và AI-LOG.md, push nhánh docs/truong-ci-evidence và mở PR vào PA05 theo Bước 6. bạn chạy các bước này được không
Lưu ảnh này đúng đường dẫn checks/ci-runs.png trong repo (trên nhánh docs/truong-ci-evidence đã tạo ở Bước 1). bạn bỏ cái ảnh trên của tôi vô đi
check lại vnpay xem setup đã hoàn theienj chưa
có vi phạm PA nào của giảng viên không
giờ tôi làm gì tiếp theo
cái gì đây
gợi ý cho tôi vài mẫu câu xem
kiểm tra xem oke chưa
tôi giờ còn nhiệm vụ gì chekc xem
tiến hành làm đi

## Prompt — Kiểm tra tiến độ, review H11 và hoàn thiện HARNESS.md & SELF_ASSESSMENT_REPORT.md

kiểm tra tiến độ
rồi á kiểm tra lại đi
Review task của Trường để tôi merge, các mục harness của nhóm làm chung thì để tôi làm luôn, làm mục 7,6 cho tôi luôn đi, gắn dẫn chứng H11. Dùng ponytail để kiểm tra và phản biện lại lần cuối để điểm của nhóm được cao nhất
1. Tôi đã merge rồi
2. Dùng superpowers để xem có cách nào làm điểm cao lên ko, có thì làm cho tôi, bắt đầu công việc đi. Dựa vào những phản biện của ponytail nữa nha
Không thể nâng điểm lên cao hơn nữa hả
ý tôi là ko thể làm gì để điểm thật tăng lên hả? tối ưu code? báo cáo ??
À vậy thôi, giờ check lại toàn bộ lần nữa để tôi push và cho Quân tổng hợp, chỉ tối ưu những phần chỉ cần tôi làm

## Prompt — Áp dụng kết quả review PR #48 và PR #49

tiến hành triển khai đi

## Prompt — Xác minh gate và rút gọn rules file PA#5

- **Củng cố mức 21/25 cho tiêu chí 2.** Sau khi PR #49 được review và merge, checkout `final` trong bản clone mới, chạy đủ các gate và lưu transcript đúng SHA. Nếu còn thời gian, sửa lỗi hook kiểm tra nhầm bản trong thư mục làm việc khi file được stage một phần.
- **Lấy điểm ở tiêu chí 1 và 3.** Rút `AGENTS.md` để người mới đọc được trong khoảng hai phút. Bổ sung quy tắc cấm suppression vào dòng `a58c4d3` trong timeline để nối rõ với sự cố ESLint. tiến hành triển 2 cái này đi

## Prompt — H12 Gắn tag final và chạy lại các gate

tiến hành gắn tag final cho commit đã merge, clone sạch checkout final rồi chạy lại đủ các gate và cập nhật checks/gates-final.txt đúng SHA đi

## Prompt — Bổ sung bằng chứng gate PA03–PA04

tiến hành bổ sung các log test PA03–PA04 với commit đỏ và commit sửa vào mục 2 của HARNESS.md để thầy cô dễ xét nhé, giữ tự chấm 21/25
