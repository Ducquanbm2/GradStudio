# Ma trận QA PA#3 — 01/12/2026, bản ghép thử ba phần

Nguồn pre-merge: QA84a2c0c + PR18b852f93 + PR19 3be2ab5, local27f7f2f.
Chi tiết/hash/log/ảnh/HTML: [t14-premerge/report.md](t14-premerge/report.md).
**pa3 vẫn187c9b5; PR5 Draft, chưa nghiệm thu nguồn tích hợp chính thức.**

| Case | Kiểm tra đã đạt trên bản ghép thử | Gate còn lại |
|---|---|---|
| G1 | Catalogue/API, loading/error/empty/Retry, direct/F5 và ba widths | Tái chạy trên pa3 sau tích hợp |
| G2 | Logout Staff → Linh về home khách, không403; deep-link/query/hash, login lỗi/slow/chống gửi đôi, bốn role | PR18 cần peer review/merge rồi kiểm tra pa3 |
| G3 | Yêu cầu mới qua UI, chat, field errors, chống gửi đôi chỉ một POST | Tái chạy trên pa3 |
| G4 | Đủ bốn status filter và reply; luồng mới Thảo trả lời Linh | Tái chạy trên pa3 |
| G5 | Clash Mai08–12 bằng chữ, gợi ý13–14/14–16, gửi proposal | Tái chạy trên pa3 |
| G6 | Từ chối/đồng ý; cấm tạo trước accepted; tạoGS-1024 Chờ cọc30%, không staff job trước cọc | Tái chạy trên pa3 |
| G7 | Cọc fail rồi success540000, booking1800000, reminders từ mốc make-up13:00; bốn modes | PR18 peer review/merge |
| G8 | Mai/Tuấn việc riêng, chuyển status, upload thật; valid/type/size/field/network/session regressions | Tái chạy trên pa3 |
| G9 | 30/31 ảnh, chọn/lưu, trả1260000, không nhận trước finalLink, receive →Hoàn thành; bốn modes | PR18 peer review/merge |
| G10 | Đổi lịch/clash, giao link, hủy loại khỏi filter/count; all/cancelled/empty/error và response đến muộn | PR19 peer review/merge |
| G11 | Admin list/create/409, settings, quyền superadmin; luồng mới tạo Admin demo và đổi giờ/nhắc | Tái chạy trên pa3 |
| Routes | 14 route đại diện ×360/768/1280;12 protected reloads, public reload,4 forbidden cases,404 | Không phải mọi role×route |
| States | 21 ca slow/error/empty cho7màn, 63 geometry; giữ token qua restart và Retry không reload; các suite riêng kiểm tra payment | Không phải mọi request/state tổ hợp |
| Geometry | 105 phép đo, không overflow; main control label/font>=16; tap>=44ở360; contrast chữ enabled>=4.5, không mục bỏ đo | Chưa audit placeholder/ảnh/screen reader toàn diện |
| Keyboard | 2 targets G10/G11 và8 targets G7/payment/gallery; focus3px, Tab/Enter/Space/Arrow | Chưa duyệt mọi control bằng bàn phím |
| Semantics/HTML | 119 renderedHTML có heading liên tục; Nu cục bộ0errors,11warnings;49PNG | Cảnh báo được giữ nguyên trong Nu output |
| Console | Route suite0runtime exception/console error/request ngoài; journey0exception | Các lỗi API chủ động gây vẫn là ca âm tính |
| Contract | Fresh mock121/121 examples,33/33 endpoint entries; mock regression24/24 | Contract/mock/checker không đổi |
| Runner | PR18:38/38; PR19:46/46; bản ghép:84/84 TAPnodes; focused assertions15/15 | Count gồm test cha, không cộng lặp các lượt chạy |

Các mục dưới đây là **lịch sử**, không thay thế nguồn/hash của lượt mới.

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
