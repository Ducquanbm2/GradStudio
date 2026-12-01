# GradStudio PA#3 — Frontend handoff

Tài liệu cập nhật theo tiến độ tích hợp trên nhánh `pa3`: **T07 (Core Auth & Layout)**, **T08 (G1 · Home/Catalogue công khai và G2 · Đăng nhập/Điều hướng)**, **T10 (G3 · Customer Chat & Booking Request và G6 · Customer phản hồi đề xuất lịch)**, **T11 (G4 · Admin Inbox, G5 · Clash Check & Đề xuất lịch và G6 · Admin khởi tạo Booking)**, **T12 (G10 · Admin Quản lý Booking & Bàn giao ảnh và G11 · Superadmin Quản trị tài khoản Admin & Cấu hình hệ thống)** và **T13 (G8 · Công việc nhân sự StaffJobs & tích hợp Tailwind CSS v4)**. Các màn nghiệp vụ còn lại (G7, G9) thuộc task T09; bản `FRONTEND.md` đủ bảy mục sẽ được hoàn thiện ở T15.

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
- Điểm vào CSS tại `client/src/main.jsx` import `./tailwind.css`: chỉ import `tailwindcss/theme.css` (layer `theme`) và `tailwindcss/utilities.css` (layer `utilities`), không bật Preflight; `styles.css` được import ở layer `components` để giữ nguyên design tokens và style T07/G1/G2 đồng thời cho phép utility ghi đè có chủ đích. Không dùng CDN.

## Routes hiện có và phân quyền

| Đường dẫn | Màn hình | Quyền truy cập | Ghi chú |
|---|---|---|---|
| `/` | `Home` (G1) | Công khai (`public`) | Tải `GET /api/catalogue` không cần đăng nhập; hiển thị CTA theo vai trò và nút đặt lịch gói chụp sang `/chat?packageId=...`. |
| `/login` | `Login` (G2) | Công khai (`public`) | Nếu đã đăng nhập, chuyển hướng về `from` hợp lệ hoặc route mặc định theo vai trò. |
| `/chat` | `CustomerChat` (G3, G6) | `customer` | Danh sách hội thoại, form gửi Booking Request mới (lấy gói & extras từ API) và trao đổi trực tuyến với Studio. |
| `/chat/:conversationId` | `CustomerChat` (G3, G6) | `customer` | Mở trực tiếp một hội thoại cụ thể, gửi tin nhắn và đồng ý/từ chối khung giờ đề xuất ngay tại chỗ. |
| `/review` | `Review` | `customer` | Route mặc định của `customer` (khung T07/PA#2). |
| `/advice` | `AdminInbox` (G4, G5, G6) | `admin` | Route mặc định của `admin`: hộp thư lọc 4 trạng thái, phản hồi chat, kiểm tra trùng lịch bằng chữ, gửi đề xuất giờ và khởi tạo booking `Chờ cọc 30%`. |
| `/advice/:conversationId` | `AdminInbox` (G4, G5, G6) | `admin` | Mở trực tiếp một hội thoại trong hộp thư điều phối Admin (hỗ trợ kèm `?status=...`). |
| `/admin` | `AdminBookings` (G10) | `admin` | Quản lý danh sách booking, đối soát giao dịch thanh toán, đổi lịch có clash check, hủy lịch và gắn link file ảnh cuối. |
| `/admin/:bookingId` | `AdminBookings` (G10) | `admin` | Mở trực tiếp một booking cụ thể trong màn quản lý Admin (hỗ trợ kèm `?status=...`). |
| `/staff` | `StaffJobs` (G8) | `staff` (Mai/Tuấn) | Route mặc định của `staff`: danh sách việc, lọc ngày, cập nhật trạng thái, gửi preview. |
| `/superadmin` | `SuperadminPanel` (G11) | `superadmin` | Route mặc định của `superadmin`: xem/tạo tài khoản Admin mới và cập nhật giờ mở cửa studio + số giờ nhắc lịch trước buổi chụp. |
| `*` | `NotFound` | Công khai (`public`) | Mọi đường dẫn không khớp hiển thị màn 404 trong `Layout`. |

### Route mặc định theo vai trò

- `customer` → `/review`
- `staff` → `/staff`
- `admin` → `/advice`
- `superadmin` → `/superadmin`

## Ghi chú nghiệp vụ G8 (`/staff`)

- Mở trực tiếp `/staff` khi chưa đăng nhập sẽ về `/login` rồi quay lại route ban đầu.
- Seed hiện có công việc đã xác nhận từ `GS-1021`/`1022`/`1023`; `GS-1024` được tạo và có việc sau flow thỏa thuận/booking/cọc. Để trống ngày để xem tất cả, không lấy ngày máy để ẩn fixture.
- Upload preview: đúng một JPEG (`.jpg`/`.jpeg`) hoặc PNG (`.png`), MIME/đuôi file khớp, `1–5242880` byte. Client chặn trước request; server kiểm tra quyền, điều kiện booking đã cọc và công việc chụp `Hoàn thành`. Khi lỗi giữ file/input; không tự retry POST khi mất kết nối.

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
- Helper điều hướng T08: `node --test client/src/utils/authRouting.test.js`
- Logic validation T13: `npm --prefix client test` (`node --test tests/*.test.mjs`)
- Browser G8 (khi đã build): `npm --prefix client run test:browser`
- Chuyển `MOCK_MODE` giữa `normal`, `slow`, `error`, `empty` để kiểm tra trạng thái chờ, Retry tại chỗ không reload trang và trạng thái rỗng. Bằng chứng browser G8 được lưu ở `checks/t13-*`.

## Giới hạn tích hợp hiện tại

- Chưa bao gồm nút hiện/ẩn mật khẩu, bộ lọc `?serviceId=` trên catalogue, và các màn nghiệp vụ G3–G7, G9–G11 ở các task khác.


## Sửa G10 — danh sách sau hủy và response đến muộn

Sau cập nhật booking, danh sách được đối chiếu với filter đang có hiệu lực; count lấy
trực tiếp từ danh sách. Hủy trong Đã đặt lịch loại đúng booking; Tất cả giữ nhãn Đã hủy;
đổi filter trong lúc chờ vẫn nhận kết quả khớp. Response của booking cũ không thay chi tiết
booking đang mở. Không F5 hoặc đổi API. Test focused 10/10, browser gốc trên nhánh T12
46/46, bốn unit files PASS. Xem checks/g10-filter-*.log; commit dùng danh tính Trường
là người thực hiện theo yêu cầu làm cả ba phần, PR sửa mới cần đồng đội review.
