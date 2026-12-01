# GradStudio PA#3 — Frontend handoff

Tài liệu cập nhật theo tiến độ tích hợp trên nhánh `feat/quan-g7-g9-payment`: **T07 (Core Auth & Layout)**, **T08 (G1 · Home/Catalogue công khai và G2 · Đăng nhập/Điều hướng)**, **T13 (G8 · Công việc nhân sự StaffJobs & tích hợp Tailwind CSS v4)** và **T09 (G7 · MyBookings, TestPayment Gateway và G9 · BookingGallery)**. Các màn nghiệp vụ còn lại (G3–G6, G10–G11) thuộc các task tiếp theo; bản `FRONTEND.md` đủ bảy mục sẽ được hoàn thiện ở T15.

## Demo accounts

Tài khoản giả dùng riêng cho mock, thống nhất với `docs/api/01-auth.md`.

| Name in examples | Role | E-mail | Password |
|---|---|---|---|
| linh | customer | linh@gradstudio.test | linh-demo |
| thao | admin | thao@gradstudio.test | thao-demo |
| mai | staff | mai@gradstudio.test | mai-demo |
| tuan | staff | tuan@gradstudio.test | tuan-demo |
| superadmin | superadmin | superadmin@gradstudio.test | superadmin-demo |

> Quy tắc: không có nút đổi nhanh vai trò khi đã đăng nhập; muốn đổi vai trò cần đăng xuất rồi đăng nhập lại bằng tài khoản tương ứng. Trên màn `/login`, phần gợi ý chỉ điền sẵn email/mật khẩu vào form cho thao tác gửi thông thường.

## Tích hợp Tailwind CSS v4 (T13)

- Dev dependencies khóa chính xác: `tailwindcss` `4.3.5` và `@tailwindcss/vite` `4.3.5`.
- Cài đặt chuẩn dùng `npm --prefix client ci --ignore-scripts`; native package cần thiết được cung cấp qua optional dependency đúng platform, không thêm lifecycle script của dự án.
- Cấu hình Vite plugin tại `client/vite.config.js` (`@tailwindcss/vite`).
- Điểm vào CSS tại `client/src/main.jsx` import `./tailwind.css`: chỉ import `tailwindcss/theme.css` (layer `theme`) và `tailwindcss/utilities.css` (layer `utilities`), không bật Preflight; `styles.css` được import ở layer `components` để giữ nguyên design tokens và style T07/G1/G2/T09 đồng thời cho phép utility ghi đè có chủ đích. Không dùng CDN.

## Routes hiện có và phân quyền

| Đường dẫn | Màn hình | Quyền truy cập | Ghi chú |
|---|---|---|---|
| `/` | `Home` (G1) | Công khai (`public`) | Tải `GET /api/catalogue` không cần đăng nhập; hiển thị CTA theo vai trò khi đã xác minh phiên. |
| `/login` | `Login` (G2) | Công khai (`public`) | Nếu đã đăng nhập, chuyển hướng về `from` hợp lệ hoặc route mặc định theo vai trò. |
| `/my-bookings` | `MyBookings` (G7) | `customer` | Route mặc định của `customer`: danh sách booking, số tiền, nhắc lịch + email status, tạo phiên thanh toán cọc/còn lại, hỗ trợ `?bookingId=...`. |
| `/bookings/:id/gallery` | `BookingGallery` (G9) | `customer` | Chi tiết booking, thanh toán 70% còn lại, chọn tối đa `editedPhotosLimit` ảnh (`X/30`), link cuối và nút `Nhận ảnh` → `Hoàn thành`. |
| `/bookings/:id` | Alias redirect | `customer` | Chuyển `replace` sang `/bookings/:id/gallery`, giữ nguyên query/hash. |
| `/test-payment/:id` | `TestPayment` | `customer` | Cổng thanh toán thử nghiệm khôi phục phiên theo `paymentId`, mô phỏng `Thành công`/`Thất bại`. |
| `/test-payment` | `TestPayment` | `customer` | Không gọi tạo giao dịch; hiển thị hướng dẫn thiếu phiên và liên kết về `/my-bookings`. |
| `/review` | Alias redirect | `customer` | Alias tương thích cũ, chuyển `replace` sang `/my-bookings` (giữ query/hash). |
| `/advice` | `Advice` | `admin` | Route mặc định của `admin` (khung T07/PA#2). |
| `/admin` | `RoleLanding` | `admin` | Placeholder khu vực Admin. |
| `/staff` | `StaffJobs` (G8) | `staff` (Mai/Tuấn) | Route mặc định của `staff`: danh sách việc, lọc ngày, cập nhật trạng thái, gửi preview. |
| `/superadmin` | `RoleLanding` | `superadmin` | Placeholder khu vực Superadmin. |
| `*` | `NotFound` | Công khai (`public`) | Mọi đường dẫn không khớp hiển thị màn 404 trong `Layout`. |

### Route mặc định theo vai trò

- `customer` → `/my-bookings`
- `staff` → `/staff`
- `admin` → `/advice`
- `superadmin` → `/superadmin`

## Ghi chú nghiệp vụ G7, TestPayment, G9 và G8

- **G7 & Payment (`MyBookings`, `TestPayment`):**
  - Seed có sẵn `GS-1023` (`Đã đặt lịch` / `Đã cọc 30%`, 2 preview), `GS-1022` (`Đã đặt lịch` / `Đã thanh toán đủ`, 2 preview, `finalLink=null`), `GS-1021` (`Đã đặt lịch` / `Đã cọc 30%`, không make-up, 0 preview) và `PAY-1023-DEP` (`succeeded`).
  - `GS-1024` (`Chờ cọc 30%`) được tạo khi Admin chốt proposal trên `CONV-1024`, khách đồng ý và Admin tạo booking; chỉ sau khi cọc 30% thành công mới sinh jobs/assignments/reminder.
  - Cổng thanh toán mô phỏng tại `/test-payment/:id` chỉ xác nhận khi phiên đang `pending` và trạng thái booking còn phù hợp; giao dịch `failed` trả HTTP `200` và giữ nguyên trạng thái booking để khách tạo phiên mới.
- **G9 (`BookingGallery`):**
  - Chọn `1..editedPhotosLimit` ảnh preview thuộc chính booking (mặc định seed `30` ảnh); chặn vượt trần tại UI và kiểm tra lại phía server.
  - `POST /api/bookings/:id/receive` chỉ hợp lệ khi booking đã `Đã đặt lịch`, `Đã thanh toán đủ` và có `finalLink` do Admin gắn.
  - Trạng thái email (`pending`/`sent`/`failed`) được mô phỏng trong dữ liệu API; PA#3 không gửi email thật và không tích hợp cổng thanh toán ngoài.
- **G8 (`/staff`):**
  - Mở trực tiếp `/staff` khi chưa đăng nhập sẽ về `/login` rồi quay lại route ban đầu.
  - Upload preview: đúng một JPEG (`.jpg`/`.jpeg`) hoặc PNG (`.png`), MIME/đuôi file khớp, `1–5242880` byte.

## Cách chạy và kiểm thử

```sh
# Terminal 1 (root) — Node built-in, không npm install cho mock
MOCK_MODE=normal node mock/server.mjs

# Terminal 2 (root) — cài đặt, build và preview client (proxy /api -> http://localhost:3001)
npm --prefix client ci --ignore-scripts
npm --prefix client run build
npm --prefix client run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Kiểm thử tự động:
- Helper điều hướng T08/T09: `node --test client/src/utils/authRouting.test.js`
- Logic validation T09 + T13: `npm --prefix client test` (`node --test client/tests/*.test.mjs`)
- Browser G8 + T09 tuần tự (khi đã build): `node --test --test-concurrency=1 client/tests/browser/*.test.mjs`
- Mock & contract checker: `node --test mock/tests/*.test.mjs` và `node tools/contract-check.mjs --base http://localhost:3001` (chạy trên mock mới riêng, sau đó restart mock trước browser test).
- Chuyển `MOCK_MODE` giữa `normal`, `slow`, `error`, `empty` để kiểm tra trạng thái chờ, Retry tại chỗ không reload trang và trạng thái rỗng.

## Giới hạn tích hợp hiện tại

- Chưa bao gồm nút hiện/ẩn mật khẩu, bộ lọc `?serviceId=` trên catalogue, và các màn nghiệp vụ G3–G6, G10–G11 ở các task khác.
