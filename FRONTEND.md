# GradStudio PA#3 — Frontend handoff

Tài liệu cập nhật theo tiến độ tích hợp trên nhánh `pa3`: **T07 (Core Auth & Layout)**, **T08 (G1 · Home/Catalogue công khai và G2 · Đăng nhập/Điều hướng)**, **T09 (G7 · MyBookings, TestPayment Gateway và G9 · BookingGallery)**, **T10 (G3 · Customer Chat & Booking Request và G6 · Customer phản hồi đề xuất lịch)**, **T11 (G4 · Admin Inbox, G5 · Clash Check & Đề xuất lịch và G6 · Admin khởi tạo Booking)**, **T12 (G10 · Admin Quản lý Booking & Bàn giao ảnh và G11 · Superadmin Quản trị tài khoản Admin & Cấu hình hệ thống)** và **T13 (G8 · Công việc nhân sự StaffJobs & tích hợp Tailwind CSS v4)**. Bản handoff này mô tả toàn bộ route đã tích hợp; các bổ sung sau này sẽ được ghi ở T15.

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
| `/` | `Home` (G1) | Công khai (`public`) | Tải `GET /api/catalogue` không cần đăng nhập; hiển thị CTA theo vai trò và nút đặt lịch gói chụp sang `/chat?packageId=...`. |
| `/login` | `Login` (G2) | Công khai (`public`) | Nếu đã đăng nhập, chuyển hướng về `from` hợp lệ hoặc route mặc định theo vai trò. |
| `/chat` | `CustomerChat` (G3, G6) | `customer` | Danh sách hội thoại, form gửi Booking Request mới (lấy gói & extras từ API) và trao đổi trực tuyến với Studio. |
| `/chat/:conversationId` | `CustomerChat` (G3, G6) | `customer` | Mở trực tiếp một hội thoại cụ thể, gửi tin nhắn và đồng ý/từ chối khung giờ đề xuất ngay tại chỗ. |
| `/my-bookings` | `MyBookings` (G7) | `customer` | Route mặc định của `customer`: danh sách booking, số tiền, nhắc lịch + email status, tạo phiên thanh toán cọc/còn lại, hỗ trợ `?bookingId=...`. |
| `/bookings/:id/gallery` | `BookingGallery` (G9) | `customer` | Chi tiết booking, thanh toán 70% còn lại, chọn tối đa `editedPhotosLimit` ảnh (`X/30`), link cuối và nút `Nhận ảnh` → `Hoàn thành`. |
| `/bookings/:id` | Alias redirect | `customer` | Chuyển `replace` sang `/bookings/:id/gallery`, giữ nguyên query/hash. |
| `/test-payment/:id` | `TestPayment` | `customer` | Cổng thanh toán thử nghiệm khôi phục phiên theo `paymentId`, mô phỏng `Thành công`/`Thất bại`. |
| `/test-payment` | `TestPayment` | `customer` | Không gọi tạo giao dịch; hiển thị hướng dẫn thiếu phiên và liên kết về `/my-bookings`. |
| `/review` | Alias redirect | `customer` | Alias tương thích cũ, chuyển `replace` sang `/my-bookings` (giữ query/hash); customer default là G7. |
| `/advice` | `AdminInbox` (G4, G5, G6) | `admin` | Route mặc định của `admin`: hộp thư lọc 4 trạng thái, phản hồi chat, kiểm tra trùng lịch bằng chữ, gửi đề xuất giờ và khởi tạo booking `Chờ cọc 30%`. |
| `/advice/:conversationId` | `AdminInbox` (G4, G5, G6) | `admin` | Mở trực tiếp một hội thoại trong hộp thư điều phối Admin (hỗ trợ kèm `?status=...`). |
| `/admin` | `AdminBookings` (G10) | `admin` | Quản lý danh sách booking, đối soát giao dịch thanh toán, đổi lịch có clash check, hủy lịch và gắn link file ảnh cuối. |
| `/admin/:bookingId` | `AdminBookings` (G10) | `admin` | Mở trực tiếp một booking cụ thể trong màn quản lý Admin (hỗ trợ kèm `?status=...`). |
| `/staff` | `StaffJobs` (G8) | `staff` (Mai/Tuấn) | Route mặc định của `staff`: danh sách việc, lọc ngày, cập nhật trạng thái, gửi preview. |
| `/superadmin` | `SuperadminPanel` (G11) | `superadmin` | Route mặc định của `superadmin`: xem/tạo tài khoản Admin mới và cập nhật giờ mở cửa studio + số giờ nhắc lịch trước buổi chụp. |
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

- **G3/G6 (`/chat`)**: Customer tạo Booking Request từ catalogue, gửi tin nhắn, xem đề xuất và phản hồi `accepted`/`rejected`; slot chỉ được giữ sau cọc 30%.
- **G4/G5/G6 (`/advice`)**: Admin lọc hội thoại, trả lời, kiểm tra clash bằng chữ, gửi đề xuất và chỉ tạo booking sau khi khách chấp nhận.
- **G10/G11 (`/admin`, `/superadmin`)**: Admin quản lý booking, thanh toán, đổi/hủy lịch và link ảnh cuối; Superadmin quản lý tài khoản Admin và cấu hình giờ mở cửa/nhắc lịch.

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

- Chưa bao gồm nút hiện/ẩn mật khẩu hoặc bộ lọc `?serviceId=` trên catalogue; các luồng G1–G11 đã có route tương ứng theo bảng trên.


## Ổn định browser runner T09

`npm --prefix client run test:browser` chạy file tuần tự để tránh tranh chấp cổng.
Helper lifecycle đóng group Chrome riêng, retry xóa profile và luôn đóng mock/preview;
không dùng profile người dùng. Test nhắc lịch chờ đúng trạng thái tải độc lập của
notifications trước khi đọc nội dung G7. Lệnh gốc cuối PASS 38/38, không skip/cancelled,
tự kết thúc; unit năm file và Auth routing PASS. Bằng chứng ở checks/t09-runner-*.
Lượt T09 này là lịch sử; xem nghiệm thu nguồn tích hợp T14 bên dưới.


## Sửa G10 — danh sách sau hủy và response đến muộn

Sau cập nhật booking, danh sách được đối chiếu với filter đang có hiệu lực; count lấy
trực tiếp từ danh sách. Hủy trong Đã đặt lịch loại đúng booking; Tất cả giữ nhãn Đã hủy;
đổi filter trong lúc chờ vẫn nhận kết quả khớp. Response của booking cũ không thay chi tiết
booking đang mở. Không F5 hoặc đổi API. Test focused 10/10, browser gốc trên nhánh T12
46/46, bốn unit files PASS. Xem checks/g10-filter-*.log; commit dùng danh tính Trường
là người thực hiện theo yêu cầu làm cả ba phần, bản sửa đã merge qua PR19; xem kết quả T14 mới bên dưới.


## T14 — nghiệm thu nguồn đã tích hợp (02/12/2026)

PR18/T09 và PR19/G10 đã merge vào pa3 7143fcc. Nhánh fix/qa-integration đã đồng bộ,
source client/src/API/mock/checker khớp pa3; giữ patch QA Vite7.3.8 và lockfile để sửa
audit từ trước. Node yêu cầu ^20.19.0 hoặc>=22.12.0; môi trường mới Node22.22.1.
Không thêm direct dependency/override/framework hoặc dùng audit fix --force.
Audit mới exit0,total0 tại checks/t14-final/npm-audit.json.

Build và browser86/86TAPnodes PASS, unit5file/Auth1file, mock24/24, fresh contract
121/121 và33/33PASS.16URL đủ mọi mẫu route kể cả /review và /bookings/:id đã
mở trực tiếp/F5 ở360/768/1280;111phép đo,21ca mode thật, token qua restart/Retry
không reload. G2logout/G10filter đã đạt trên nguồn tích hợp. Có luồngG1–G11 quaUI,
keyboard,125renderedHTML/51PNG và Nu cục bộ126file0errors/11warnings. Không gửi HTML ra ngoài.

Báo cáo, giới hạn, nguồn/hash và output thật: checks/t14-final/report.md.
Lệnh kiểm tra keyboard: node checks/keyboard-journey.mjs (tự xác định root khi gọi từ client/).
Bộ QA native urlPatterns được kiểm chứng trên Chrome155 (xem manifest),
Chrome cũ không hỗ trợ sẽ fail-closed và cần kiểm tra gate network-boundary.
Toàn bộ test mới chạy qua npm --prefix client run test:browser; dùng QA_ARTIFACT_DIR
và QA_SOURCE_COMMIT nếu cần lưu bộ chụp mới. Contract checker dùng mock mới riêng.
Dist cuối được build từ đúng source/lock của PR. T14 sẵn sàng peer review/merge PR mới
thay PR5 đã đóng; T15/7mục tài liệu/self-assessment/zip nộp cuối vẫn do Quân phụ trách.
