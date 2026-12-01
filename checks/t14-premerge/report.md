# T14 — kết quả triển khai ba phần, 01/12/2026

Phần Quân và Việt đã có bản sửa, test hồi quy và PR chờ đồng đội review.
Phần Trường đã kiểm tra bản ghép thử đầy đủ G1–G11; **chưa nghiệm thu `pa3`**.
Không merge PR, không bật auto-merge, không đẩy lên `pa3` hoặc `main`.

## Nguồn và nhánh

| Phần | Nhánh / PR | Commit đã push | Kết quả |
|---|---|---|---|
| A — Quân / T09 | `feat/quan-g7-g9-payment`, [PR #18](https://github.com/Ducquanbm2/GradStudio/pull/18) | `b852f93` | Runner tuần tự, cleanup Chrome/server, chờ đúng reminder; browser 38/38 PASS |
| B — Việt / G10 | `feat/viet-g10-g11`, [PR #19](https://github.com/Ducquanbm2/GradStudio/pull/19) | `3be2ab5` | Hủy cập nhật danh sách/count theo filter hiện tại; browser 46/46 PASS |
| C — Trường / T14 | `fix/qa-integration`, [PR #5](https://github.com/Ducquanbm2/GradStudio/pull/5) | Xem head PR và manifest | Test và bằng chứng pre-merge; PR giữ Draft |

`pa3` khi đối chiếu: `187c9b5c7e944daf42650c2cb0573b24e832271f`.
`main`: `a8d771711141e3bcf576624660f10758257f0773`.
Commit ghi danh tính Trường là người thực hiện, không đổi thành Quân hoặc Việt.

Bản ghép thử tại `/tmp/GradStudio-three-preview`: từ QA `84a2c0c`, ghép PR18
qua commit cục bộ `4010130`, rồi PR19 qua `27f7f2f`. Đây là hai merge **cục bộ
ở detached checkout**, không phải merge PR trên GitHub. Các test QA chưa commit
tại thời điểm chạy được nhận diện bằng SHA256 trong `manifest.json`.

## A — Runner T09

- `test:browser` chạy file tuần tự bằng `--test-concurrency=1`; giữ lock/Vite 7.3.1
  của nhánh T09, không chép package.json của QA vào.
- Khi chạy tuần tự, lộ thêm lỗi `ENOTEMPTY` và tiến trình chưa thoát. Dùng helper
  cleanup chung: Chrome có process group riêng; đóng cả nhóm, xóa profile có retry;
  luôn đóng preview/mock kể cả khi cleanup lỗi.
- Chờ reminder trong đúng card GS-1024 trước khi đọc kết quả, giữ assertion nội dung.
- Lệnh gốc sau sửa: 38/38 TAP nodes, không fail/skip/cancelled, tự thoát.
  Năm file unit và Auth routing PASS. RED/GREEN nằm trong `checks/t09-runner-*`
  trên PR18. Không sửa app/auth/contract/mock trong phần sửa runner.

## B — Filter G10

Trước sửa: hủy GS-1021 trong “Đã đặt lịch” vẫn còn card và số lượng 3 dù API chỉ
còn GS-1022/1023. Sau sửa: card biến mất ngay, count 2; chi tiết hủy vẫn hiển thị.

- Merge response booking và áp lại filter đang mở, kể cả filter đổi trong lúc PATCH
  chờ. Danh sách được sắp theo ID như trước.
- Chỉ cập nhật chi tiết nếu response thuộc booking đang chọn; response đến muộn
  không ghi đè booking khác. Final-link response gọn được ghép với booking đầy đủ.
- Test riêng: 9 ca con + test cha = 10/10 PASS; trước sửa 5/10 nodes FAIL.
  Bao gồm Tất cả/Đã hủy, last-item empty, 400/409/500/mạng giữ dữ liệu, đổi filter
  và đổi booking khi request pending. Hồi quy toàn nhánh: 46/46 PASS.
- Bằng chứng RED/GREEN: `checks/g10-filter-*` trên PR19. Production diff giới hạn
  trong `AdminBookings.jsx`, dist được build lại trên nguồn nhánh này.

## C — QA trên bản ghép thử

| Kiểm tra | Kết quả / bằng chứng trong thư mục này |
|---|---|
| Lệnh `npm --prefix client run test:browser` gồm build | 84/84 TAP nodes, 0 fail/skip/cancelled; `browser.log` |
| Chạy lại route suite sau thêm assertion bắt buộc font/contrast | 15/15; `routes-final.log` |
| Unit client + Auth routing | 5 file + 1 file PASS; `unit.log` |
| Mock regression | 24/24; `mock.log` |
| Fresh contract checker | 121/121 examples; 33/33 endpoint entries; `contract.log` |
| 14 route đại diện ở ba widths | 42 phép đo normal; `routes-states.json` |
| 7 màn × slow/error/empty × ba widths | 21 ca mode, 63 phép đo; Retry tại chỗ, giữ token qua restart |
| Bàn phím | G10/G11: 2 focus targets; G7/payment/gallery: 8 targets với Tab/Enter/Space/Arrow; `keyboard/results.json` |
| HTML sau React render | 119 snapshot + 49 PNG; `nu-summary.json` và `headings.json` |
| Nu Linux cục bộ 26.11.28 | **0 errors**, 11 warnings dạng info; exit 0; `nu-output.json` |
| Build riêng nhánh QA hiện tại | PASS, dist không đổi; `qa-base-build.log` |

Luồng mới `full-journey.test.mjs` dùng một mock normal sạch, thao tác UI qua cả
bốn role: catalogue → yêu cầu chụp mới → Thảo trả lời, clash Mai 08–12 → đề xuất
13–14/14–16 → Linh đồng ý → tạo GS-1024 Chờ cọc 30% → cọc thất bại rồi thành công
540.000đ → nhắc trước một ngày từ mốc make-up 13:00 → Mai/Tuấn hoàn thành việc,
Tuấn upload PNG → Linh chọn ảnh, trả 1.260.000đ → Thảo gắn link → nhận ảnh,
booking Hoàn thành → superadmin tạo Admin demo và sửa giờ/nhắc lịch.
Không tạo dữ liệu nghiệp vụ bằng API trong luồng này; chỉ dùng GET hậu kiểm.

Các suite hiện hữu tiếp tục kiểm tra 30/31 ảnh, upload sai loại/dung lượng, lỗi
API, chống gửi đôi, từ chối đề xuất, quyền truy cập và logout. Test G2 lấy home
khách từ cấu hình routing, vẫn bắt buộc home thuộc khu vực khách, không alert/403
và không vào `/staff`; không đổi kỳ vọng để che lỗi.

105 phép đo đều không tràn ngang, mỗi màn một h1/main, control có label, chữ trong
main >=16px, nút/link main ở360 >=44px; contrast chữ hiển thị đang hoạt động >=4.5:1,
không có mục bị bỏ đo. Heading không nhảy cấp trong 119 HTML. Route suite không
ghi runtime exception, console error hoặc request ngoài. Đã xem ảnh G7 mobile,
payment focus và gallery hoàn tất để đối chiếu bố cục.

Nu chạy hoàn toàn trên file cục bộ; không gửi HTML ra ngoài. Giữ nguyên 11 cảnh báo:
4 lần `aria-invalid` trên radio và 7 lần `role=list` dư thừa trên ul, lặp qua snapshot.
Không ghi “0 warnings” hoặc nhận đã đạt toàn bộ WCAG. Bản chụp chỉ chuẩn hóa thụt
dòng trống; Nu được chạy lại sau chuẩn hóa. Hash/checker/version nằm trong manifest.

## Giới hạn và bước còn lại

1. Đồng đội review PR18 và PR19, xử lý ý kiến nếu có, rồi người có quyền merge vào
   `pa3`. QA-04/G2 và QA-06/G10 đã GREEN trên nhánh sửa, còn mở ở `pa3`.
2. Sau tích hợp, đồng bộ `pa3` vào nhánh QA, giữ đầy đủ hai phía log/prompt;
   chạy lại build/unit/browser/contract/Nu trên commit `pa3` thực tế trước nghiệm thu.
3. Cập nhật nguồn/hash và dist đúng nguồn; PR5 chỉ chuyển Ready khi đủ bằng chứng
   tích hợp và đồng đội review. Không đưa binary của bản ghép thử vào QA source cũ.
4. T15/bàn giao cuối cần chủ task Quân hoàn thiện tài liệu/chạy demo/đóng gói.

Ma trận này có route đại diện, các trạng thái fetch chính và hai nhánh payment;
không phải mọi tổ hợp route × trạng thái × role hoặc audit screen reader đầy đủ.
Không đổi `docs/api/`, `mock/`, checker hoặc dependency app trong lượt triển khai này.

## Tái lập

Trong checkout tạm từ head PR5, ghép hai head PR18/19 ở bảng trên (giữ log/prompt
cả hai phía nếu conflict), cài đúng lock QA bằng `npm ci --ignore-scripts`, rồi chạy:

```sh
QA_ARTIFACT_DIR="$PWD/checks/t14-premerge" QA_SOURCE_COMMIT="$(git rev-parse HEAD)" npm --prefix client run test:browser
npm --prefix client test
node --test client/src/utils/authRouting.test.js
node --test mock/tests/*.test.mjs
node checks/keyboard-journey.mjs
```

Contract checker cần một mock sạch riêng; Nu lấy từ release chính thức trong
manifest và chạy `vnu --format json --stdout` với các file HTML đã chụp. Cần Chrome
cục bộ; browser suite chặn request ngoài và chỉ dùng dữ liệu demo.
