> Cập nhật02/12: QA-04/G2 và QA-06/G10 đã được tái kiểm tra trên source pa3 7143fcc,
> toàn browser86/86 và Nu125renderedHTML0errors. T14 sẵn sàng peer review PR mới.
> [Báo cáo nghiệm thu hiện tại](t14-final/report.md); phần dưới là lịch sử tái hiện.

> Cập nhật01/12: các lỗi dưới đây đã GREEN trên nhánh sửa PR18b852f93 và PR19 3be2ab5;
> browser bản ghép84/84 và Nu119HTML0errors. Xem [báo cáo mới](t14-premerge/report.md).
> pa3 vẫn187c9b5, chưa đóng acceptance trước peer review/tích hợp. Phần dưới giữ lịch sử tái hiện.

# T14 — Kết quả QA sau khi T12 được tích hợp (01/12/2026)

**Chưa đạt nghiệm thu toàn app.** PR #5 giữ Draft. Nhánh `fix/qa-integration`.
Nền sản phẩm: `pa3` `187c9b5`; đồng bộ trên nhánh QA bằng `6203ece`.
Mã ứng dụng `client/src/`, API contract, mock và checker giữ nguyên so với nền này.
Build bằng lock QA (Vite 7.3.8). Commit triển khai test G3/G4/G6/cleanup: `41b61db`.
Ma trận routes-states và bằng chứng ở commit `0f63d6f`; dùng các lệnh dưới để tái kiểm tra.

## Đã thực hiện

| Nhóm | Kết quả và bằng chứng |
|---|---|
| G3 | Giữ POST tạo hội thoại đang chờ, click hai lần qua UI; chỉ một POST và một hội thoại mới. Giữ các ca 400/retain, gửi tin, lỗi/Retry/empty cũ |
| G4 | Bốn bộ lọc có dữ liệu thật tạo qua API; URL, ID và trạng thái trên UI khớp API; không đổi document |
| G6 | Từ chối đề xuất qua UI, hội thoại về Đang tư vấn, API tạo booking bị 409; sau đề xuất mới vẫn đồng ý thành công |
| G10/G11 | Bốn ca chức năng cũ PASS: xem booking/payment, final link, đổi/hủy, tài khoản Admin/409 và settings. Phát hiện lỗi lọc sau hủy, chưa đóng G10 |
| Routes | Home/Login và 8 route bảo vệ mở trực tiếp/F5; 404 URL lạ; mỗi role thử một route bị cấm |
| Geometry | 10 route × 360/768/1280: không tràn ngang, 1 main/1 h1, input có label và >=16px; button/link trong main >=44px ở 360 |
| Trạng thái thật | /chat, /advice, /staff, /superadmin, /admin: slow/loading, error/Retry tại chỗ, empty. Mock được khởi động lại với mode thật; token phiên cũ tiếp tục dùng; không giả response cho các ca này |
| Kiểu chữ/contrast | 30 phép đo: không thấy text nhỏ hơn 16px hoặc tỷ lệ dưới 4.5 trong các text node đo được ở main. Cách đo lấy màu CSS thực, nền tổ tiên, bỏ control disabled; không đo placeholder, ảnh hoặc toàn bộ trạng thái tương tác |
| Bàn phím | Tab đến trường finalLink G10 và tên Admin G11 ở 360px, outline solid 3px. Chưa đại diện cho toàn bộ luồng bàn phím |
| Runtime | Ma trận routes/modes không thấy uncaught exception, console error/warning qua Runtime events hoặc request ra ngoài; mạng ngoài bị chặn. Các HTTP 500 chủ động trong mode error là kỳ vọng |

## Kết quả lệnh cuối

- `npm --prefix client run test:browser`: build PASS, **62 TAP nodes: 58 PASS, 4 FAIL**, 0 skipped/cancelled.
  Hai ca con thực sự FAIL (G2 và G10); Node đồng thời đánh FAIL hai test cha.
  Log đầy đủ: `checks/t14-current-browser.log`.
- `npm --prefix client test`: 4 file validation PASS; `authRouting.test.js`: PASS.
  Node tính theo file vì các validation dùng assert trực tiếp; không gán 4 thành số assertion.
  Log: `checks/t14-current-unit.log`.
- Contract checker trên mock normal khởi động mới tại 3015: **121/121 examples, 33/33 endpoints, exit 0**.
  Log: `checks/t14-current-contract.log`.
- Lượt focused G3/G4/G6/G10/G11 trước ma trận mở rộng: 23/23 PASS (`t14-extended-focused.log`).
- HTML/log lưu trong Git được chuẩn hóa whitespace trên dòng trống; nội dung lỗi và nội dung màn không bị sửa.
- Build có warning sẵn có về directive `use client` của react-router; không phải build failure.

## Hai lỗi sản phẩm cần chủ màn sửa

### QA-04 / P2 — Quân (T07/T08): logout giữ đường dẫn phiên cũ

1. Khi chưa login mở `/staff?source=home#jobs`.
2. Login **Tuấn**, vào Staff, logout bằng nút trên header.
3. Login **Linh**.

Thực tế: header đúng Linh nhưng path `/staff`, hiển thị 403.
Mong đợi ở nền hiện tại: `/review`, không dùng `from` của phiên Staff đã kết thúc.
Test: `home-login.test.mjs`, ca `G2 next account after logout ...`.
Nếu T09 đổi route mặc định, cần vẫn bảo đảm khách vào đúng khu vực của mình;
không sửa test để chấp nhận `/staff` hoặc 403.

### QA-06 / P2 — Việt (T12/G10): danh sách lọc giữ booking đã hủy

1. Login Thảo, mở `/admin/GS-1021?status=Đã%20đặt%20lịch` trên mock normal mới.
2. Nhập lý do hợp lệ và bấm Xác nhận hủy booking.

Thực tế: chi tiết báo Đã hủy nhưng danh sách đang lọc Đã đặt lịch vẫn có GS-1021,
đếm 3 đơn. API GET với cùng filter chỉ còn GS-1022 và GS-1023.
Mong đợi: sau response hủy, bỏ GS-1021 khỏi danh sách lọc và cập nhật số lượng tại chỗ;
chi tiết có thể giữ để hiển thị kết quả hủy.

Nguồn: `AdminBookings.jsx`, hàm `applyInPlaceBookingUpdate` chỉ map đối tượng, chưa áp dụng
lại điều kiện `statusFilter`. Gợi ý chủ task cập nhật danh sách theo filter hiện tại sau mutation.
Không sửa API/mock vì API đã lọc đúng.
Bằng chứng: `checks/t14-routes/admin-cancel-filter.png`, `.html`, mục `cancel-filter` trong
`routes-states.json`, ca cuối của `routes-states.test.mjs` và TAP cuối.

## Lỗi bộ test đã sửa

Chrome có thể còn tiến trình con đang ghi profile sau khi launcher thoát; `rm` gây
ENOTEMPTY, rồi server không được đóng và Node test runner treo. Lưu log thất bại ở
`checks/t14-before-cleanup-fix.log` (lượt bị ngắt, không có tổng kết hoàn tất).
`lifecycle.mjs` dùng group Chrome riêng, dừng group, retry xóa profile và đóng server cả
khi cleanup lỗi. Không thay assertion sản phẩm hoặc bỏ qua eventErrors.

Trong quá trình viết test modes, kiểm tra pathname đơn thuần chưa bảo đảm React đã mount
màn mới; sửa bằng chờ selector của đúng màn, không thay hành vi ứng dụng.

## Còn chờ và giới hạn

- T09 của Quân có code nhưng PR #17 CLOSED/unmerged tại lần kiểm tra; pa3 chưa có
  MyBookings/BookingGallery/TestPayment. Chưa chạy G7/G9 và full G1–G11 liên hoàn.
- Quân sửa QA-04, Việt sửa QA-06 rồi QA chạy lại.
- Có HTML render mới và ảnh G10/G11 trong `checks/t14-routes/`; **chưa chạy Nu cho HTML mới**.
  Không gửi HTML ra ngoài theo chỉ dẫn người dùng. Sáu kết quả Nu G8 cũ giữ nguyên làm
  bằng chứng lịch sử, không gán thành kết quả kiểm tra mới của G10/G11.
- Các mode mới chạy trên viewport hiện tại của phiên; chưa bao phủ tích Descartes
  mọi route × mọi mode × mọi width × mọi role hoặc audit accessibility đầy đủ.
- T15 do Quân phụ trách. PR #5 chỉ push/cập nhật để người khác review/merge.

## Chạy lại

Từ repo đã cài dependency theo lock và Chrome có sẵn:

```sh
npm --prefix client test
node --test client/src/utils/authRouting.test.js
QA_ARTIFACT_DIR="$PWD/checks/t14-routes" npm --prefix client run test:browser
```

Tests tự tạo mock/preview riêng; cần các cổng 3001–3004, 3010, 4175–4178, 4180 trống.
`CHROME_BIN` có thể chỉ đến trình duyệt Chromium khác. Không cần gửi HTML ra ngoài.
