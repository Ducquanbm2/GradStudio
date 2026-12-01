# Ma trận QA PA#3 — cập nhật 2026-12-01 (chưa hoàn tất UI)

Mỗi case: normal/slow/error/empty, 360/768/1280px, route trực tiếp/F5 theo bảng routes
FRONTEND.md khi được tích hợp. Bằng chứng phải ghi commit build + role + mode + width.

| Case | Role | Nội dung cần xác minh | Trạng thái |
|---|---|---|---|
| G1 | Guest/Customer | Catalogue từ API, ảnh cục bộ, không cần login | QA một phần PASS: API/ảnh, empty/error+Retry không reload, slow/loading, 360/768/1280, một main/h1 và nút >=44px. Còn F5/routes, accessibility/contrast/Nu và nghiệm thu full |
| G2 | Bốn role | Login đúng/sai, về home đúng role, sign-out xóa context | QA một phần: protected deep link + sai mật khẩu, bốn role mặc định, slow/double-submit và layout đều PASS. FAIL: sau logout từ `/staff?source=home#jobs`, login khách tiếp theo bị đưa lại `/staff` và nhận 403. Xem `checks/t14-integrated-browser.log`; chuyển cho chủ sở hữu T07/T08 sửa |
| G3 | Customer | Chat + Booking Request, label/400/giữ input/chống gửi đôi | Chờ T10 |
| G4 | Admin | Inbox bốn trạng thái, reply cập nhật ngay | Chờ T11 |
| G5 | Admin | 09:00 trùng Mai 08–12, lý do và giờ trống bằng chữ | Chờ T11 |
| G6 | Customer/Admin | Đồng ý/từ chối giờ; Tạo booking disabled có lý do trước đồng ý; tạo Chờ cọc 30% | Chờ T10/T11 |
| G7 | Customer | Mốc makeup 13–14/chụp 14–16, cọc 540000/giá1800000, reminders/email; payment success/fail | Chờ T09 |
| G8 | Mai/Tuấn | Việc riêng, PATCH status, upload hợp lệ/sai type/0/5MiB/+1, lỗi field | G8 PASS 21 browser + keyboard, checks/t13-review.md và t14-g8-regression/ |
| G9 | Customer | Gallery, tối đa 30 ảnh, trả1260000, final link + Nhận ảnh → Hoàn thành | Chờ T09 |
| G10 | Admin | Booking/payment list, đổi/hủy có clash-check, gắn final link | Chờ T12 |
| G11 | Superadmin | List/create Admin, settings opening hours/reminder; validate và giữ input | Chờ T12 |
| Routes | Mỗi role | Signed-out redirect/back, forbidden, direct URL/F5, unknown route NotFound | Protected deep link G2 PASS; logout khiến lần đăng nhập role khách kế tiếp rơi vào forbidden staff route FAIL. Còn route/F5/unknown của toàn bộ role và màn |
| States | Mỗi role | slow loading; error Retry không reload; empty rõ; không request lặp | G1: empty/slow/error+Retry PASS. G8/Auth có bằng chứng trước đó; các màn khác chờ |
| Semantics | Mỗi màn | landmarks, một h1, heading liên tục, label/alt/focus, a/Link vs button | G1/G2: một main/h1 kiểm tra được; G8 PASS; còn audit accessibility/Nu toàn màn |
| Geometry | Mỗi màn | Không tràn ngang ba widths, tap>=44px ở360, text>=16, contrast>=4.5:1 | G1/G2 360/768/1280 không tràn, button >=44px PASS; G8 PASS; các màn khác chờ |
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
