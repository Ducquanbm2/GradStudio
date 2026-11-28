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
- [ ] Đặc tả dữ liệu reminder, email status, quyền Customer và danh sách trống.
- [ ] Quy tắc mốc sớm nhất trừ thời gian cấu hình, mặc định 24 giờ; không phụ thuộc đồng hồ hiện tại.
- [ ] Thêm ví dụ thành công/lỗi và Changes; kiểm tra parser, thời gian và schema.

## 5. Hoàn thiện — nhỏ, sau bước 3–4
- [ ] Review bốn endpoint, lỗi, schema, ví dụ và các điểm giao nhau với T03.
- [ ] Kiểm tra tĩnh bằng parser thật; git diff --check; xác minh không đổi T03/tool/client/mock.
- [ ] Ghi kết quả, giới hạn và AI-LOG rồi commit hợp lý trên nhánh T05.

## Bàn giao cho T06 và tích hợp (ngoài phạm vi triển khai T05)
- [ ] T06 tạo seed/jobs/reminder, mock API và bảng Demo accounts trong FRONTEND.md được người phụ trách bổ sung.
- [ ] Khởi động mock sạch, chạy toàn bộ contract-check; không chỉ --only vì có tiền đề ở file 06.
- [ ] Chạy lại normal/slow/error/empty, token sau restart và upload/gallery ở luồng G8/G9.

## Kết quả xác minh T05

Chưa chạy; cập nhật sau khi viết contract. Các mục runtime ở phần bàn giao không được tính là PASS của T05.
