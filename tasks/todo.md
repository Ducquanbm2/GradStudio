# Checklist T05

## 1. Đồng bộ nền — nhỏ, không có phụ thuộc
- [x] Fetch và xác minh pa3 chứa merge T03 dd57d34.
- [x] Fast-forward nhánh T05 từ PA#2 lên pa3.
- [x] Giữ nguyên hai mục AI-LOG cục bộ (backup ở /tmp).

## 2. Lập kế hoạch — nhỏ, sau bước 1
- [x] Đọc contract T03, checker và phần liên quan trong đề/rubric.
- [x] Ghi schema/quyền/trạng thái/giới hạn upload/reminder/tiền đề vào tasks/plan.md.
- [x] Commit kế hoạch và nhật ký làm mốc trước khi viết contract.

## 3. Staff — nhỏ, sau bước 2
- [x] Đặc tả GET jobs và PATCH job: schema, quyền, trạng thái, idempotency và lỗi.
- [x] Đặc tả upload: JPEG/PNG, đúng một file, 1–5 MiB, metadata và cập nhật gallery.
- [x] Thêm ví dụ http/sh có response và Changes; kiểm tra parser, biên upload và trình tự trạng thái.

## 4. Notifications — nhỏ, sau bước 3
- [x] Đặc tả dữ liệu reminder, email status, quyền Customer và danh sách trống.
- [x] Quy tắc mốc sớm nhất trừ thời gian cấu hình, mặc định 24 giờ; không phụ thuộc đồng hồ hiện tại.
- [x] Thêm ví dụ thành công/lỗi và Changes; kiểm tra parser, thời gian và schema.

## 5. Hoàn thiện — nhỏ, sau bước 3–4
- [x] Review bốn endpoint, lỗi, schema, ví dụ và các điểm giao nhau với T03.
- [x] Kiểm tra tĩnh bằng parser thật; git diff --check; xác minh không đổi T03/tool/client/mock.
- [x] Ghi kết quả, giới hạn và AI-LOG rồi commit hợp lý trên nhánh T05.

## Bàn giao cho T06 và tích hợp (ngoài phạm vi triển khai T05)
- [ ] T06 tạo seed/jobs/reminder, mock API và bảng Demo accounts trong FRONTEND.md được người phụ trách bổ sung.
- [ ] Khởi động mock sạch, chạy toàn bộ contract-check; không chỉ --only vì có tiền đề ở file 06.
- [ ] Chạy lại normal/slow/error/empty, token sau restart và upload/gallery ở luồng G8/G9.

## Kết quả xác minh T05

- Parser thật của `tool/contract-check.mjs` được nạp trong tiến trình Node tạm (chặn fetch, không sửa checker): PASS 25 cặp ví dụ Staff + 6 cặp notifications = **31 ví dụ / 4 endpoint**.
- Kiểm tra pairing fences, JSON request/response, endpoint table, token names, schema job/preview/notification, error shape, nullable email, trạng thái PATCH tích lũy và upload sau shoot Hoàn thành: PASS kiểm tra tĩnh.
- Checker tạo file 5.242.880 byte đúng biên (201) và 5.242.881 byte vượt một byte (400); so sánh metadata trong response: PASS kiểm tra tĩnh.
- Tính 2026-10-24 13:00 +07:00 trừ 24 giờ = 2026-10-23 13:00 +07:00: PASS.
- Mutation check trên bản sao /tmp: đổi size response từ 5.242.880 thành 5.242.879 bị validator từ chối như mong đợi; file repo không bị thay đổi.
- Review quyền Staff/Admin/Customer, input limits, chuyển trạng thái/no-op, tác dụng phụ upload và reminder theo cấu hình: hoàn tất. Không thêm dependency/pagination ngoài phạm vi fixture PA#3.
- `git diff --check` và `git diff --cached --check`: PASS. Contract T03, AGENTS.md, client/, tool/ và mock/ không thay đổi so với dd57d34; toàn bộ log gốc T03/PA#2 được giữ nguyên.
- Chưa chạy HTTP/API/full contract-check vì **mock/server.mjs và FRONTEND.md chưa có**. Chưa xác minh normal/slow/error/empty, token qua restart hoặc gallery runtime; đó là phần bàn giao T06 ở trên, không phải API PASS.
- Không chạy build/browser cho thay đổi Markdown; không sửa frontend hoặc package/dependency.
- Các commit cục bộ tách kế hoạch, Staff và notifications. Chưa push/merge T05 vào pa3.


## Cập nhật sau T06 (2026-11-28)

Mock và bảng Demo accounts đã có trên feat/truong-mock-server. 31 ví dụ T05 đã được kiểm chứng HTTP thật trong lượt 58/58 strict-values; kết quả static-only ở trên là ghi nhận lịch sử tại thời điểm T05. Full coverage vẫn 13/33, chờ T04. T13/T14 chỉ có kế hoạch trên đúng nhánh; xem tasks/truong-status.md.


## Cập nhật 2026-11-29 — T04 đã có và T06 hoàn thiện

T04/PR #6 đã merge pa3. T06 triển khai đủ 20 endpoint còn lại theo schema thật,
24/24 test HTTP PASS, 121/121 strict examples, coverage 33/33, checker exit 0.
Báo cáo partial trước đây là lịch sử; xem checks/t06-review.md và tasks/truong-status.md
cho trạng thái hiện tại. T13 cần T07 chưa có trên remote, T14 cần G1–G11 tích hợp.
