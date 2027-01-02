# GradStudio PA#3 — Tài liệu Frontend (`FRONTEND.md`)

Tài liệu bàn giao và đối chiếu chấm điểm PA#3 cho ứng dụng React tại `client/` trên nhánh `pa3` (đã tích hợp đầy đủ **T07–T14**: Core Auth, G1–G11, Tailwind CSS v4, Test Payment Gateway, kiểm thử QA toàn hệ thống và bằng chứng tại [`checks/t14-final/report.md`](checks/t14-final/report.md)).

## 1. Team

| MSSV | Họ và tên | Vai trò chính trong PA#3 |
|---|---|---|
| `24120218` | Nguyễn Đức Quân | Nhóm trưởng · Nền tảng `client/`, Auth/Router, Contract core, G1, G2, G7, TestPayment, G9, T15 |
| `24120245` | Trần Lê Đức Việt | Contract chat/schedule/bookings/admin, G3, G4, G5, G6, G10, G11 |
| `24120486` | Trần Nhật Trường | Contract staff/notifications, Mock Server (`mock/server.mjs`), G8 (`StaffJobs`), QA tích hợp T14 |

## 2. How to run it

Yêu cầu Node.js `^20.19.0` hoặc `>=22.12.0` (đã kiểm chứng trên Node `22.22.1`).

```sh
# Terminal 1 (từ thư mục gốc repo) — chỉ dùng Node built-in, không cần npm install
node mock/server.mjs
# Tùy chọn kiểm thử các chế độ phản hồi của mock:
# MOCK_MODE=normal|slow|error|empty node mock/server.mjs

# Terminal 2 (từ thư mục client/) — cài đặt và chạy dev server (proxy /api -> http://localhost:3001)
cd client
npm ci
npm run dev

# Build bản production và mở preview server tại client/ (proxy /api -> http://localhost:3001)
npm run build
npx vite preview --host 127.0.0.1 --port 4173 --strictPort
```

> Lưu ý môi trường hạn chế script lifecycle: có thể dùng `npm --prefix client ci --ignore-scripts` từ thư mục gốc repo.

### Lệnh kiểm thử tự động (chạy từ thư mục gốc repo)

- Helper điều hướng & bảo vệ route: `node --test client/src/utils/authRouting.test.js`
- Validation client-side: `npm --prefix client test`
- Mock server & nghiệp vụ API: `node --test mock/tests/*.test.mjs`
- Contract checker trên mock mới riêng: `node tools/contract-check.mjs --base http://localhost:3001`
- Toàn bộ bộ test trình duyệt (tự build trước khi chạy tuần tự): `npm --prefix client run test:browser`
- Kiểm tra bàn phím G7/Payment/Gallery/G10/G11: `node checks/keyboard-journey.mjs`

## 3. Demo accounts

Tài khoản mẫu dùng cho mock server, khớp với [`docs/api/01-auth.md`](docs/api/01-auth.md) và [`mock/data/seed.mjs`](mock/data/seed.mjs):

| Name in examples | Role | E-mail | Password |
|---|---|---|---|
| `linh` | `customer` | `linh@gradstudio.test` | `linh-demo` |
| `customer2` | `customer` | `customer2@gradstudio.test` | `customer2-demo` |
| `thao` | `admin` | `thao@gradstudio.test` | `thao-demo` |
| `mai` | `staff` | `mai@gradstudio.test` | `mai-demo` |
| `tuan` | `staff` | `tuan@gradstudio.test` | `tuan-demo` |
| `staff3` | `staff` | `staff3@gradstudio.test` | `staff3-demo` |
| `superadmin` | `superadmin` | `superadmin@gradstudio.test` | `superadmin-demo` |

> Quy tắc: không có nút đổi nhanh vai trò khi đã đăng nhập; muốn đổi vai trò cần nhấn **Đăng xuất** rồi đăng nhập lại bằng tài khoản tương ứng. Trên `/login`, danh sách gợi ý chỉ điền sẵn email/mật khẩu vào form cho thao tác gửi thông thường.

## 4. Routes

Ứng dụng dùng `BrowserRouter`. Mọi route dưới đây đều mở trực tiếp được trên mock vừa khởi động (`node mock/server.mjs`) và hoạt động khi tải lại trang (F5); riêng route chỉ phát sinh phiên mới sau bước trước đó được ghi chú rõ ràng.

| Đường dẫn (mở trực tiếp trên mock mới) | Màn hình | Role | Bước phục vụ | Endpoints gọi | Ghi chú |
|---|---|---|---|---|---|
| `/` | `Home` | `public` | G1 | `GET /api/catalogue` (+ `GET /api/auth/me`, `POST /api/auth/logout` khi có token) | Công khai, không cần đăng nhập; hiển thị dịch vụ, gói chụp, extras, ảnh mẫu và reviews từ API. |
| `/login` | `Login` | `public` | G2 | `POST /api/auth/login`, `GET /api/auth/me` | Đăng nhập tài khoản demo; nếu đã đăng nhập tự chuyển về route mặc định của role hoặc `from` hợp lệ. |
| `/chat` | `CustomerChat` | `customer` | G3, G6 | `GET /api/conversations`, `GET /api/catalogue`, `POST /api/conversations` | Danh sách hội thoại, form gửi Booking Request (dữ liệu gói/extras từ API), hỗ trợ `?packageId=...`. |
| `/chat/CONV-1024` | `CustomerChat` | `customer` | G3, G6 | `GET /api/conversations`, `GET /api/conversations/:id`, `GET /api/catalogue`, `POST /api/conversations/:id/messages`, `POST /api/conversations/:id/proposal/respond` | Pattern `/chat/:conversationId`; seed có sẵn `CONV-1024` và `CONV-1023`. |
| `/my-bookings` | `MyBookings` | `customer` | G7 | `GET /api/bookings`, `GET /api/notifications`, `GET /api/payments`, `POST /api/payments` | Route mặc định của `customer`; hiển thị danh sách booking, số tiền, nhắc lịch + trạng thái email, hỗ trợ `?bookingId=...`. |
| `/bookings/GS-1023/gallery` | `BookingGallery` | `customer` | G9 | `GET /api/bookings/:id`, `GET /api/bookings/:id/gallery`, `PUT /api/bookings/:id/gallery/selection`, `GET /api/payments`, `POST /api/payments`, `POST /api/bookings/:id/receive` | Pattern `/bookings/:id/gallery`; seed có sẵn `GS-1023`, `GS-1022`, `GS-1021`. Chọn tối đa `editedPhotosLimit` ảnh, trả 70% còn lại và bấm `Nhận ảnh`. |
| `/bookings/GS-1023` | Alias redirect | `customer` | G9 | — (chuyển hướng nội bộ) | Pattern `/bookings/:id`; tự chuyển `replace` sang `/bookings/GS-1023/gallery` và giữ nguyên query/hash. |
| `/test-payment/PAY-1023-DEP` | `TestPayment` | `customer` | G7 (after G7 cho phiên `pending` mới) | `GET /api/payments/:id`, `GET /api/bookings/:id`, `POST /api/payments/:id/confirm` | Pattern `/test-payment/:id`; seed có sẵn `PAY-1023-DEP` (`succeeded`) nên mở trực tiếp vẫn hiển thị thông tin giao dịch & đường quay lại. Phiên `pending` mới (ví dụ `PAY-1024-DEP`) chỉ tồn tại **after G7** (sau khi tạo thanh toán); nếu mở ID chưa tồn tại trước bước đó, màn hình báo lỗi rõ ràng và có liên kết về `/my-bookings`, không trắng trang. |
| `/test-payment` | `TestPayment` | `customer` | G7 | — (không gọi tạo giao dịch) | Guard khi thiếu mã giao dịch: hiển thị thông báo hướng dẫn và liên kết quay về `/my-bookings`. |
| `/review` | Alias redirect | `customer` | G7 | — (chuyển hướng nội bộ) | Alias tương thích PA#2; tự chuyển `replace` sang `/my-bookings` và giữ nguyên query/hash. |
| `/advice` | `AdminInbox` | `admin` | G4, G5, G6 | `GET /api/conversations`, `GET /api/schedule/resources`, `POST /api/schedule/clash-check`, `POST /api/conversations/:id/messages`, `POST /api/conversations/:id/proposal`, `POST /api/bookings`, `GET /api/bookings/:id` | Route mặc định của `admin`; lọc 4 trạng thái hội thoại, kiểm tra trùng lịch bằng chữ, gửi đề xuất và tạo booking khi khách đã đồng ý. |
| `/advice/CONV-1024` | `AdminInbox` | `admin` | G4, G5, G6 | Các endpoint của `/advice` + `GET /api/conversations/:id` | Pattern `/advice/:conversationId`; mở trực tiếp hội thoại `CONV-1024` (hoặc `CONV-1023`), hỗ trợ `?status=...`. |
| `/admin` | `AdminBookings` | `admin` | G10 | `GET /api/bookings`, `GET /api/bookings/:id`, `GET /api/payments`, `GET /api/schedule/resources`, `POST /api/schedule/clash-check`, `PATCH /api/bookings/:id`, `PATCH /api/bookings/:id/final-link` | Quản lý danh sách booking, đối soát thanh toán, đổi lịch (có clash check), hủy lịch và gắn link file ảnh cuối. |
| `/admin/GS-1022` | `AdminBookings` | `admin` | G10 | Các endpoint của `/admin` + `GET /api/bookings/GS-1022`, `GET /api/payments?bookingId=GS-1022` | Pattern `/admin/:bookingId`; mở trực tiếp chi tiết `GS-1022` (hoặc `GS-1023`, `GS-1021`), hỗ trợ `?status=...`. |
| `/staff` | `StaffJobs` | `staff` | G8 | `GET /api/staff/jobs`, `PATCH /api/staff/jobs/:id`, `POST /api/bookings/:id/previews` | Route mặc định của `staff` (`mai`, `tuan`); lọc theo ngày, cập nhật tiến độ job và upload preview JPEG/PNG `<= 5 MiB`. |
| `/superadmin` | `SuperadminPanel` | `superadmin` | G11 | `GET /api/admin/accounts`, `POST /api/admin/accounts`, `GET /api/admin/settings`, `PUT /api/admin/settings` | Route mặc định của `superadmin`; xem/tạo tài khoản Admin và cập nhật giờ mở cửa + số giờ nhắc lịch trước buổi chụp. |
| `/not-found-check` | `NotFound` | `public` | — | — | Bất kỳ đường dẫn không khớp route nào (`*`) đều hiển thị màn hình 404 trong `Layout` kèm liên kết quay lại. |

### Route mặc định theo vai trò

- `customer` → `/my-bookings`
- `staff` → `/staff`
- `admin` → `/advice`
- `superadmin` → `/superadmin`

## 5. Product owner decisions

Nhóm bám sát đặc tả trong [`docs/GradStudio-final-project-brief-1.pdf`](docs/GradStudio-final-project-brief-1.pdf), rubric [`docs/PA#3/PA3-rubric-react-front-end.pdf`](docs/PA#3/PA3-rubric-react-front-end.pdf) và hợp đồng [`docs/api/`](docs/api/README.md); **không dựa vào bài post quyết định bổ sung nào từ Product Owner trên Facebook `#WAD2431` / Classroom**.

Các quy ước xử lý chi tiết được thống nhất nội bộ trong phạm vi mở của brief:

- **Khi thanh toán thất bại tại Test Payment Gateway (`/test-payment/:id`)**: API xác nhận trả HTTP `200` với `payment.status = 'failed'` kèm `failureReason`; booking giữ nguyên trạng thái (`Chờ cọc 30%` hoặc `Đã cọc 30%`), hiển thị thông báo lý do thất bại và liên kết quay về `/my-bookings` hoặc `/bookings/:id/gallery` để khách tạo phiên thanh toán mới.
- **Mở route `/test-payment` thiếu ID hoặc ID chưa phát sinh**: thay vì màn hình trắng, hiển thị thông báo rõ trạng thái thiếu phiên / không tìm thấy phiên và nút quay về `/my-bookings`.
- **Route chuyển tiếp từ PA#2 và rút gọn**: `/review` tự chuyển `replace` sang `/my-bookings`, `/bookings/:id` tự chuyển `replace` sang `/bookings/:id/gallery` (đều giữ nguyên query/hash).
- **Trạng thái email nhắc lịch và cổng thanh toán**: trong PA#3, email (`pending`/`sent`/`failed`) và test gateway được mô phỏng hoàn toàn qua API mock, giữ nguyên luồng redirect và callback để thay thế bằng Express server ở PA#4.

## 6. Libraries

- `react` (`19.2.7`) & `react-dom` (`19.2.7`): thư viện UI React lõi cho toàn bộ ứng dụng SPA tại `client/`.
- `react-router-dom` (`^7.18.7`): định tuyến `BrowserRouter`, route động, bảo vệ phân quyền (`ProtectedRoute`) và chuyển hướng sau đăng nhập.
- `react-hook-form` (`^7.92.0`): quản lý các biểu mẫu chính (đăng nhập, chat/booking request, clash check & tạo booking, upload preview, chọn ảnh, sửa/hủy booking & gắn link cuối, tài khoản Admin & cài đặt hệ thống), ánh xạ lỗi `400` theo từng field (`setError`), giữ nguyên giá trị nhập khi lỗi và khóa submit khi request đang chạy.
- `tailwindcss` (`4.3.5`) & `@tailwindcss/vite` (`4.3.5`): tiện ích CSS đóng gói cục bộ qua Vite plugin (import riêng `theme` và `utilities` trong `client/src/tailwind.css`, không bật Preflight và đặt `styles.css` vào `layer(components)` để bảo toàn token PA#2, không dùng CDN).
- `vite` (`7.3.8`): công cụ build bundle `client/dist/` và cấu hình `server.proxy` / `preview.proxy` chuyển `/api` sang `http://localhost:3001`.

## 7. Not done

- Chưa bổ sung nút hiện/ẩn mật khẩu tại màn đăng nhập `/login` và chưa thêm bộ lọc nhanh `?serviceId=` trên trang catalogue `/` (toàn bộ 3 dịch vụ, gói chụp, extras, ảnh mẫu và reviews vẫn hiển thị đầy đủ trên `/`).
- Chưa thực hiện kiểm thử bằng phần mềm đọc màn hình (screen reader) độc lập; kiểm thử tiếp cận đã thực hiện qua điều hướng bàn phím, semantic landmarks/headings, đo độ tương phản và Nu HTML Checker cục bộ (0 errors; còn 11 cảnh báo `info` về `aria-invalid` trên radio và `role="list"` dư trên `<ul>`).
- Chưa gửi email thật và chưa kết nối cổng thanh toán sandbox ngoài (theo đúng thiết kế PA#3 dùng mock và `/test-payment/:id`).

---

## Ghi chú nghiệp vụ và lịch sử kiểm thử tích hợp (T09–T14)

- **G7 & Payment (`MyBookings`, `TestPayment`):** Seed có sẵn `GS-1023` (`Đã đặt lịch` / `Đã cọc 30%`, 2 preview), `GS-1022` (`Đã đặt lịch` / `Đã thanh toán đủ`, 2 preview, `finalLink=null`), `GS-1021` (`Đã đặt lịch` / `Đã cọc 30%`, không make-up, 0 preview) và `PAY-1023-DEP` (`succeeded`). `GS-1024` (`Chờ cọc 30%`) được tạo khi Admin chốt proposal trên `CONV-1024`, khách đồng ý và Admin tạo booking; chỉ sau khi cọc 30% thành công mới giữ slot và sinh jobs/assignments/reminder.
- **G9 (`BookingGallery`):** Chọn `1..editedPhotosLimit` ảnh preview thuộc chính booking (mặc định seed `30` ảnh); `POST /api/bookings/:id/receive` chỉ hợp lệ khi booking đã `Đã đặt lịch`, `Đã thanh toán đủ` và có `finalLink`.
- **G8 (`/staff`):** Upload preview chấp nhận đúng một JPEG (`.jpg`/`.jpeg`) hoặc PNG (`.png`), MIME/đuôi khớp, `1–5242880` byte.
- **T14 QA nghiệm thu nguồn tích hợp (02/12/2026):** Chi tiết trong [`checks/t14-final/report.md`](checks/t14-final/report.md) — `test:browser` 86/86 TAP nodes PASS, unit 5/5 PASS, `authRouting.test.js` 6/6 PASS, mock 24/24 PASS, `contract-check.mjs` 121/121 ví dụ & 33/33 endpoint PASS, Nu HTML Checker 126 file 0 errors, `npm audit` 0 lỗ hổng.
