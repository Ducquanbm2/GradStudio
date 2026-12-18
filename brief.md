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

