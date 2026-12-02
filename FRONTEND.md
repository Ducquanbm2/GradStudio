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
- Helper điều hướng T08: `node --test client/src/utils/authRouting.test.js`
- Logic validation T13: `npm --prefix client test` (`node --test tests/*.test.mjs`)
- Browser G1/G2/G8 (khi đã build): `npm --prefix client run test:browser`; các browser test chạy tuần tự để dùng chung port mock an toàn.
- Chuyển `MOCK_MODE` giữa `normal`, `slow`, `error`, `empty` để kiểm tra trạng thái chờ, Retry tại chỗ không reload trang và trạng thái rỗng. Bằng chứng browser G8 được lưu ở `checks/t13-*`.

## Giới hạn tích hợp hiện tại

- Chưa bao gồm nút hiện/ẩn mật khẩu, bộ lọc `?serviceId=` trên catalogue, và các màn nghiệp vụ G3–G7, G9–G11 ở các task khác.

## T14 — Bản vá tooling và trạng thái QA

Trên nhánh `fix/qa-integration`, Vite được cập nhật từ 7.3.1 lên 7.3.8 để xử lý advisory audit,
không nâng major hoặc thêm framework. Node cần `^20.19.0` hoặc `>=22.12.0`; môi trường kiểm tra
Node 22.22.1. Đã đối chiếu release/changelog chính thức và peer dependency Tailwind. Cài bản vá
với `--ignore-scripts`, không dùng `audit fix --force`.

Lockfile cập nhật dependency bắc cầu trong khoảng cho phép: postcss 8.5.34, nanoid 3.3.20,
source-map-js 1.3.0, esbuild 0.28.2. Không thêm direct dependency/override. Audit sau cùng
exit 0, total 0; before/after ở `checks/t14-npm-audit*.json`. Build, 29 test, G8 21 browser +
keyboard và Auth 28 browser PASS trên lock QA. Đây là bằng chứng trên PR #5, chưa được review/merge.
Full G1–G11 vẫn chờ G7/G9 của T09 và G10/G11 của T12; không coi FRONTEND handoff này là T15 hoàn tất.

Sau khi T08 merge vào `pa3`, browser tích hợp mới kiểm tra G1/G2/G8: build PASS,
G8 14/14 ca, G1/G2 9/10 ca. Lỗi còn lại: logout từ protected deep link làm lần login khách
sau đó quay về `/staff` (403); chi tiết ở
`checks/t14-integrated-browser.log`. Đây là QA một phần, không phải nghiệm thu G1–G11.

Sau khi T10/T11 merge, browser suite kiểm tra T10 Customer Chat (7/7), T11 Admin
Inbox/Clash/Booking (7/7), G8 Staff (14/14), và G1/G2 (9/10). Toàn lệnh có 42 TAP nodes,
40 pass và 2 fail do một lỗi logout G2 cộng trạng thái fail của test cha. Contract gate
trên mock mới PASS 121/121 examples và 33/33 endpoint entries. Log:
`checks/t14-post-t10-t11-browser.log`; contract output ở
`checks/t14-contract-post-t10-t11.log`.


### Bằng chứng T14 sau T12 (01/12/2026)

Nền pa3 187c9b5; PR #5 giữ Draft. Các ca G3/G4/G6 bổ sung và ma trận
route/mode/viewport/G10/G11 được ghi tại checks/t14-followup.md. Build/unit PASS,
contract 121/121 và 33/33 PASS. Browser 58/62 nodes PASS; hai lỗi thật là G2 logout
và G10 filter sau hủy (cùng hai test cha FAIL). Có ảnh/HTML mới nhưng chưa Nu;
không nghiệm thu full G1–G11 hoặc T15 vì T09 chưa tích hợp.


### T14 — QA bản ghép thử sau hai bản sửa (01/12/2026)

PR18 b852f93 và PR19 3be2ab5 đã push chờ peer review. Trên bản ghép tạm với
QA84a2c0c (local27f7f2f), browser84/84 và route focused15/15PASS; fresh contract
121/121,33/33; unit/Auth và mock24/24PASS. Có full journeyG1–G11 qua UI,14routes,
21modecases/105geometry và8focus targets G7/payment/gallery; Nu cục bộ119HTML
0errors/11warnings. Bằng chứng/version/hash/giới hạn: checks/t14-premerge/report.md.

Nhánh QA chưa nhận source hai PR chưa duyệt; các test T09 mới cần hai dependency
được tích hợp trước khi chạy nghiệm thu chính thức. Build riêng nguồn QA vẫn PASS,
dist không đổi. Không chép dist bản ghép vào nguồn cũ. PR5 giữ Draft cho tới khi
đồng đội merge PR18/19, Trường đồng bộ pa3 và tái chạy đầy đủ trên commit đó.
Không gửi HTML ra ngoài, không thêm dependency app; Nu runtime ở ngoài repo.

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
Đây là kết quả nhánh T09, chưa thay thế nghiệm thu pa3 hoặc xác nhận G10 đã sửa.


## Sửa G10 — danh sách sau hủy và response đến muộn

Sau cập nhật booking, danh sách được đối chiếu với filter đang có hiệu lực; count lấy
trực tiếp từ danh sách. Hủy trong Đã đặt lịch loại đúng booking; Tất cả giữ nhãn Đã hủy;
đổi filter trong lúc chờ vẫn nhận kết quả khớp. Response của booking cũ không thay chi tiết
booking đang mở. Không F5 hoặc đổi API. Test focused 10/10, browser gốc trên nhánh T12
46/46, bốn unit files PASS. Xem checks/g10-filter-*.log; commit dùng danh tính Trường
là người thực hiện theo yêu cầu làm cả ba phần, PR sửa mới cần đồng đội review.
