# Ma trận QA PA#3 — cập nhật 2026-12-01 (chưa hoàn tất UI)

Mỗi case: normal/slow/error/empty, 360/768/1280px, route trực tiếp/F5 theo bảng routes
FRONTEND.md khi được tích hợp. Bằng chứng phải ghi commit build + role + mode + width.

| Case | Role | Nội dung cần xác minh | Trạng thái |
|---|---|---|---|
| G1 | Guest/Customer | Catalogue từ API, ảnh cục bộ, không cần login | QA một phần PASS: API/ảnh, empty/error+Retry không reload, slow/loading, 360/768/1280, một main/h1 và nút >=44px. Còn F5/routes, accessibility/contrast/Nu và nghiệm thu full |
| G2 | Bốn role | Login đúng/sai, về home đúng role, sign-out xóa context | QA một phần: protected deep link + sai mật khẩu, bốn role mặc định, slow/double-submit và layout đều PASS. FAIL: sau logout từ `/staff?source=home#jobs`, login khách tiếp theo bị đưa lại `/staff` và nhận 403. Xem `checks/t14-integrated-browser.log`; chuyển cho chủ sở hữu T07/T08 sửa |
| G3 | Customer | Chat + Booking Request, label/400/giữ input/chống gửi đôi | T10 browser 7/7: route/login, responsive/accessibility, 400 focus+retain, tạo request, gửi message, error/Retry/empty/404. Chưa có ca double-submit riêng; QA một phần |
| G4 | Admin | Inbox bốn trạng thái, reply cập nhật ngay | T11 browser 7/7 chung: reply cập nhật tại chỗ và lọc trạng thái được thử; chưa kiểm tra riêng đủ cả bốn filter. QA một phần |
| G5 | Admin | 09:00 trùng Mai 08–12, lý do và giờ trống bằng chữ | T11 browser core PASS: nêu clash Mai 08–12 bằng chữ, áp dụng slot 13–16 và gửi proposal. Còn ma trận mode/role đầy đủ |
| G6 | Customer/Admin | Đồng ý/từ chối giờ; Tạo booking disabled có lý do trước đồng ý; tạo Chờ cọc 30% | T10/T11 browser core PASS: Linh accept tại chỗ, admin bị khóa trước accept, sau đó tạo GS-1024 Chờ cọc 30% / 540000đ. Chưa test nhánh reject; QA một phần |
| G7 | Customer | Mốc makeup 13–14/chụp 14–16, cọc 540000/giá1800000, reminders/email; payment success/fail | Chờ T09 |
| G8 | Mai/Tuấn | Việc riêng, PATCH status, upload hợp lệ/sai type/0/5MiB/+1, lỗi field | G8 PASS 21 browser + keyboard, checks/t13-review.md và t14-g8-regression/ |
| G9 | Customer | Gallery, tối đa 30 ảnh, trả1260000, final link + Nhận ảnh → Hoàn thành | Chờ T09 |
| G10 | Admin | Booking/payment list, đổi/hủy có clash-check, gắn final link | Chờ T12 |
| G11 | Superadmin | List/create Admin, settings opening hours/reminder; validate và giữ input | Chờ T12 |
| Routes | Mỗi role | Signed-out redirect/back, forbidden, direct URL/F5, unknown route NotFound | Direct route/login/back ở G1–G6/G8 có ca PASS; logout G2 khiến login khách kế tiếp vào staff/403 FAIL. Chưa phủ toàn bộ route/F5/role |
| States | Mỗi role | slow loading; error Retry không reload; empty rõ; không request lặp | T10/T11 có ca request, error/Retry/empty; G1/G8 cũng có bằng chứng. Chưa chạy từng state cho mọi role/màn |
| Semantics | Mỗi màn | landmarks, một h1, heading liên tục, label/alt/focus, a/Link vs button | T10/T11 browser kiểm tra landmark/h1/label/font/tap; G1/G2 main/h1; G8 PASS. Chưa có Nu cho màn mới |
| Geometry | Mỗi màn | Không tràn ngang ba widths, tap>=44px ở360, text>=16, contrast>=4.5:1 | G1/G2/G3/G4/G8 responsive 360/768/1280 theo browser logs; T10/T11 audit nhãn, font và tap PASS. Còn G7/G9/G10/G11 |
| HTML | Mỗi màn | Nu trên DOM sau React render, doctype; 0 lỗi, lưu output thật | G8 6 snapshots Nu0; chờ UI khác |
| Contract | API | Toàn bộ ví dụ/endpoint coverage PASS, log không lộ token/password | PASS Gate 2: 121/121 strict examples, 33/33 endpoint, checks/t06-*; source mock/contract không đổi sau merge |

Không thay các ô Chờ bằng PASS khi chưa có bằng chứng. Không dùng kết quả QA PA#2 thay cho PA#3.


## Kiểm tra nền đã chạy

- npm ci --ignore-scripts theo lock hiện hữu, không thay manifest/lock.
- npm run build: PASS, dist không đổi so với Git (checks/t14-build-baseline.log).
- Vite preview loopback + mock normal mới: HTTP /api/catalogue 200, ảnh
  /api/mock-assets/studio.webp 200 image/webp (checks/t14-proxy-baseline.json).
- Đây là build/proxy của source hiện tại, chưa có G1–G11 PA#3. Không suy ra
  UI role/direct URL/F5/Retry/viewport/console/Nu đã PASS.
- npm audit exit 1: 5 package findings (4 high, 1 low), chưa xử lý phiên bản;
  xem checks/t14-npm-audit.json và checks/t14-blockers.md.


## Kết quả mới 2026-12-01

Phần baseline ngày29/11 phía trên là lịch sử. Hiện T07/G8 đã merge; trên nhánh QA,
build +29 tests, G8(21+keyboard), Auth28 và Nu6 đều PASS sau bản vá tooling.
npm audit mới exit0/total0, xem t14-npm-audit-after.json; patch còn chờ review PR #5.
Full G1–G11 vẫn chưa hoàn thiện, không thay các ô chờ bằng PASS.

### Kiểm tra sau khi PR #13 (T08) được merge

- `npm --prefix client run test:browser`: build PASS; G8 browser 14/14 và G1/G2 9/10 ca PASS.
- Ca còn lỗi là logout sau deep link: sau khi đăng xuất từ `/staff?source=home#jobs`,
  login bằng khách sau đó vào trang staff và nhận 403.
  TAP giữ cả lỗi thật lẫn trạng thái suite thất bại trong `checks/t14-integrated-browser.log`.
- `npm --prefix client test` PASS; `node --test client/src/utils/authRouting.test.js` PASS.
- Đây là QA một phần trên `pa3` tại `71c715f`; không phải nghiệm thu G1–G11. G3–G7/G9–G11
  vẫn chờ T09–T12. Không sửa auth của đồng đội trong nhánh QA.

### Kiểm tra sau khi PR #14 (T10) và #15 (T11) được merge

- `npm --prefix client run test:browser`: build PASS; 42 TAP nodes: 40 PASS, 2 FAIL.
  Một ca con G2 thực sự FAIL, và Node cũng đánh dấu test cha của nó FAIL.
- T10 Customer Chat: 7/7 subtests PASS. T11 Admin Inbox/Clash/Booking: 7/7 PASS.
  G8 Staff: 14/14 PASS. G1/G2: 9/10 PASS; logout/deep-link bug vẫn còn như trên.
- `npm --prefix client test`: ba validation suites PASS; Auth routing PASS.
- Contract gate trên mock mới: 121/121 examples và 33/33 endpoint entries PASS; log `checks/t14-contract-post-t10-t11.log`.
- T09 và T12 chưa có PR/nhánh từ xa trong lần fetch này; G7/G9/G10/G11 chưa có màn để QA.
  Vì vậy không đánh dấu T14 hoàn tất dù các phần T10/T11 đã có kiểm tra.
