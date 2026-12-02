# Ma trận QA PA#3 — nghiệm thu T14 ngày02/12/2026

Nguồn pa3 `7143fcc` đã được tích hợp vào QA, ứng dụng/API/mock/checker không đổi.
[Báo cáo hiện tại](t14-final/report.md), manifest và log cùng thư mục.

| Case | Kết quả mới trên nguồn tích hợp |
|---|---|
| G1 | PASS catalogue công khai từAPI, loading/error/Retry/empty, direct/F5/3widths |
| G2 | PASS4role, deep-link/query/hash, login lỗi/chống gửi đôi, logout Staff→Linh không403 |
| G3 | PASS yêu cầu mới/chat/400giữ input và chống gửi đôi |
| G4 | PASS đủ4filter inbox và reply cập nhật ngay |
| G5 | PASS clash Mai08–12, giải thích bằng chữ, gợi ý13–14/14–16 |
| G6 | PASS từ chối/đồng ý, cấm tạo trướcaccepted, GS1024 Chờ cọc30%, không giữslot trước cọc |
| G7 | PASS540000 cọc fail/success, booking1800000, reminder từ13:00 và bốnmode |
| G8 | PASS Mai/Tuấn việc riêng, status, uploadPNG và type/size/field/network/session regressions |
| G9 | PASS30/31ảnh, lưu selection,1260000, chặn nhận trước finalLink, receive→Hoàn thành |
| G10 | PASS đổi lịch/clash/finalLink/hủy; filter/count, late-response, giữdetail/input khi lỗi |
| G11 | PASS Admin list/create/409, settings và quyền Superadmin |
| Routes | PASS16URL đại diện mọi route khai báo gồm2alias,48lượt direct/F5 ở3widths; query/hash/403/404 |
| States | PASS21ca mode thật cho7màn/63phép đo, token qua restart, Retry không reload; Home/Login/payment có suite riêng |
| Geometry | PASS111phép đo,0overflow, label/font/heading/alt/contrast/tap44px; xem giới hạn trong report |
| Keyboard | PASS2focus targets G10/G11 +8targets G7/payment/gallery |
| Console | 0runtime/console error trong ma trận, journey và keyboard |
| HTML | Nu125renderedHTML +dist/index=126file:0errors/11warnings;51PNG |
| Contract | 121/121examples,33/33endpoint entries;mock24/24;source không đổi |
| Runner/tooling | 86/86TAPnodes,0skip/cancelled,tự thoát;unit5file/Auth1file; audit0 |

Không còn blocker kỹ thuật T14 đã biết. Chờ peer review/merge PR mới, không tự merge.
Các mục dưới đây là lịch sử; kết quả pre-merge và FAIL cũ được giữ trong checks/.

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
