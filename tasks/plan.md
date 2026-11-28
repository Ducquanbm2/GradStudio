# Kế hoạch T05 — Contract Staff và notifications

Ngày: 2026-11-28. Nhánh: `docs/truong-contract-staff`.
Nền tích hợp: `origin/pa3`, merge T03 `dd57d344388451b70fe7185868dfb791b8f4e467`.
Thực hiện theo yêu cầu: lập kế hoạch chi tiết rồi thực hiện ngay trong cùng tác vụ.

## Mục tiêu và phạm vi

Hoàn thiện `docs/api/07-staff.md` và `docs/api/09-notifications.md` trước mock/FE.
Giữ nguyên README/auth/catalogue/payments của T03; không thêm endpoint, dependency,
mock server hoặc frontend trong T05. Kế hoạch, checklist và AI-LOG đi kèm để truy vết.

## Nguồn và phụ thuộc

- `docs/api/README.md`: bốn endpoint, roles, status, error shape và bốn MOCK_MODE.
- `docs/api/01-auth.md`: tên demo `linh`, `thao`, `mai`, `tuan`, `superadmin`.
- `docs/api/06-payments.md`: cọc GS-1024 thành công trước file 07; GS-1023 vẫn đã cọc sau ví dụ thanh toán phần còn lại thất bại.
- `docs/GradStudio-final-project-brief-1.pdf`, mục 3: tạo assignment sau cọc; mặc định nhắc 24 giờ trước mốc sớm nhất.
- `docs/PA#3/PA3-rubric-react-front-end.pdf`: G7/G8, contract-first, validation file và ví dụ có thể gửi được.
- `tool/contract-check.mjs` và README: parser http/sh, token/file placeholders, thứ tự alphabet và so sánh schema.

## Quyết định thiết kế của T05

1. Giữ nguyên bốn endpoint và roles đã được T03 công bố. Staff chỉ truy cập việc/booking được phân công; Admin truy cập trong studio; không suy diễn Superadmin có quyền Admin.
2. Job có dữ liệu khi nào/ở đâu/làm gì, bookingId và người phụ trách. GET trả `{jobs: [...]}`, PATCH trả `{job: ...}` đầy đủ; trạng thái theo README. Chuyển tiếp từng bước; cùng trạng thái là no-op, chuyển ngược/nhảy bước là 409.
3. Upload `multipart/form-data`, đúng một field file; JPEG (.jpg/.jpeg) hoặc PNG (.png), 1–5.242.880 byte (5 MiB). Đây là giới hạn bổ sung T05, không phải con số của đề. PA#3 có thể bỏ binary nhưng phải kiểm tra metadata/size, trả metadata ảnh và cập nhật gallery; không yêu cầu giải mã ảnh thật bằng dependency.
4. Upload chỉ khi booking đã cọc và job chụp đã Hoàn thành; bỏ qua điều kiện sở hữu cho Admin nhưng vẫn kiểm tra điều kiện nghiệp vụ. POST tạo mới, không tự động retry khi kết quả không rõ.
5. Notifications chỉ Customer, một reminder/booking dựa trên mốc sớm nhất; thời gian nhắc mặc định 24 giờ, lấy cấu hình khi mock/admin được triển khai. GET không đánh dấu đã đọc, gửi email hoặc tạo reminder mới.
6. Ví dụ dùng GS-1024 sau xác nhận cọc ở file 06; mô tả seed/jobs/reminder cần có để T06 triển khai. Không phụ thuộc đồng hồ thực vì ngày ví dụ là 24/10/2026.
7. Không thêm phân trang/query ngoài nhu cầu T05: GET jobs và notifications trả toàn bộ dữ liệu fixture nhìn thấy, thứ tự ổn định. Giới hạn, nullable, quyền và lỗi phải ghi tường minh.

## Các bước thực hiện

| Bước | Sản phẩm | Tiêu chí đạt | Phụ thuộc | Xác minh |
|---|---|---|---|---|
| 1. Đồng bộ nền | Nhánh từ pa3 + giữ log cũ | HEAD có merge T03, không mất thay đổi cục bộ | Không | git log/status, so sánh log backup |
| 2. Chuẩn bị | Kế hoạch và checklist, commit mốc trước contract | Quyết định và rủi ro có ghi nhận | 1 | đọc lại tasks/plan.md và tasks/todo.md |
| 3. Staff | 07-staff.md | Đủ 3 endpoint, schema/limit/roles/errors, curl upload, Changes | 2 | parser thật + review state sequence/biên file |
| 4. Notifications | 09-notifications.md | Đủ schema/email state/privacy/reminder/empty/errors/Changes | 3 | parser thật + kiểm tra min milestone trừ 24 giờ |
| 5. Review | Bằng chứng và commit T05 | Ví dụ parse được, phủ 4 endpoint, không đổi T03/FE/tool; log trung thực | 3, 4 | script kiểm tra ở /tmp, git diff --check, diff phạm vi |

## Kiểm chứng và giới hạn

- Dùng các hàm parser hiện có của `tool/contract-check.mjs` trong tiến trình kiểm tra riêng ở `/tmp`; không sửa checker hoặc dùng server giả để tuyên bố mock PASS.
- Kiểm tra pairing fences, JSON request/response, endpoint table, roles/token, error shape, field schema, upload MIME/size/boundary và trình tự PATCH.
- Full `node tool/contract-check.mjs --base http://localhost:3001` cần mock thật và bảng Demo accounts ở FRONTEND.md. Hai thành phần hiện chưa có; ghi rõ phần này chờ T06, không hạ yêu cầu PASS của tích hợp.
- Không chạy build/browser cho thay đổi chỉ gồm Markdown. Không coi báo cáo QA PA#2 là kết quả PA#3.
- Commit từng nhóm việc; không push hoặc merge T05 vào pa3 trong tác vụ này.

## Rủi ro và bàn giao

| Rủi ro | Cách xử lý |
|---|---|
| Contract 03/04/05/08 chưa có | Ghi rõ tiền đề GS-1024, assignment/reminder và phối hợp gallery/settings; không tạo thay tài liệu của Việt. |
| Full checker chưa chạy được | Tách kết quả kiểm tra tĩnh T05 khỏi xác minh runtime T06. |
| Khác giới hạn upload giữa FE/mock | Dùng một con số byte rõ ràng và ví dụ ngay biên/biên+1. |
| Reminder sai giờ | Dùng 13:00 makeup làm mốc sớm nhất, không dùng 14:00 giờ chụp. |
| File 08 làm thay đổi settings trước file 09 | Ví dụ 09 dùng wildcard cho giá trị cấu hình/thời gian dẫn xuất; schema và quy tắc vẫn bắt buộc. |

Theo dõi tiến độ và kết quả trong `tasks/todo.md`.


## Kết quả thực hiện

Đã hoàn tất các bước T05 theo checklist: hai contract đã viết, 31 cặp ví dụ qua kiểm tra tĩnh bằng parser gốc và review phạm vi. Kế hoạch và Staff được commit riêng trước notifications. Full HTTP contract-check cùng mock modes vẫn là điều kiện bàn giao T06 chưa chạy; không được diễn giải kết quả tĩnh thành mock PASS. Chi tiết tại tasks/todo.md.
