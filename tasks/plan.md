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

## Kế hoạch phần việc Trường sau khi đọc lại bảng phân công

Ngày đối chiếu: 2026-11-28. Nguồn: Google Sheets GradStudio, đủ bốn tab
PA#3, tổng hợp theo người, rubric 100 điểm, Git Workflow & Quy tac.
Người dùng xác nhận: **làm phần đã có contract, chờ T04 của Việt**.

### Phạm vi và nhánh bắt buộc

| Task | Nhánh | Sản phẩm / điều kiện hoàn thành |
|---|---|---|
| T05 | docs/truong-contract-staff | 07-staff.md, 09-notifications.md; limits upload và curl parse được |
| T06 | feat/truong-mock-server | Node built-in, mock/data/, 4 modes, token qua restart, tools/contract-check.mjs PASS toàn bộ khi T04 có |
| T13 | feat/truong-g8-staff | G8 Staff, form/status/upload, API only, validation client, loading/error/Retry/empty; chờ gate T06 và lõi T07 |
| T14 | fix/qa-integration | build+preview, G1–G11, 4 modes, URL trực tiếp, 360/768/1280px, tap 44px, rendered Nu HTML 0 lỗi, console 0 lỗi |

### Quy tắc Git áp dụng xuyên suốt

1. main giữ mốc PA#2; không sửa/merge vào main trong công việc này.
2. Mỗi task đúng nhánh trên; không code task khác vào nhánh T05.
3. Contract commit trước mock, mock trước FE gọi endpoint. Không viết schema T04 thay Việt.
4. Nhánh mới khởi tạo từ pa3. Nếu pa3 chưa có T05, merge dependency T05 vào nhánh T06 bằng merge commit để làm cục bộ; ghi rõ PR phụ thuộc T05, không tự merge vào pa3.
5. Commit riêng cho kế hoạch, test, từng lát triển khai và bằng chứng. Không squash, rebase hoặc rewrite history.
6. Kiểm tra git diff -- docs/api mock sau mỗi lát; mọi contract change phải có Changes trước mock/FE.
7. AI-LOG dưới PA#3, Changed/Rejected trung thực. Giữ nguyên đóng góp trước đó.
8. Đẩy nhánh cá nhân và PR vào pa3 theo bảng khi xác thực GitHub cho phép; merge cuối là Create a merge commit, không squash. Không vượt qua lỗi xác thực hoặc tự công bố đã tạo PR.

### T06: các lát được phép triển khai ngay

| Lát | Tiêu chí chấp nhận | Xác minh |
|---|---|---|
| 1. Test/seed | Accounts giả theo auth, catalogue, Linh/Thảo/Mai/Tuấn/Phòng B, GS-1023/1024, settings; test HTTP thất bại trước code | node --test mock/tests/*.test.mjs (RED) |
| 2. Server/auth/catalogue | PORT, normal 150 ms, lỗi chuẩn, role/owner checks, token tĩnh whitelist sau restart; không package install | Test HTTP và ví dụ auth/catalogue |
| 3. Payments/staff | State trong RAM, cọc rồi assignment/reminder, status, full response, scope quyền | Test trạng thái và contract examples |
| 4. Multipart | Một file JPEG/PNG 1–5242880 byte, sai type/size/name bị 400; không lưu file tên do client cấp | Test biên/biên+1, MIME mismatch, field errors, gallery nội bộ |
| 5. Mode và checker | normal/slow/error/empty, empty mọi array kể cả nested, error trừ login; wrapper tools chạy checker gốc | Test timing, token qua restart, full checker ghi rõ endpoints T04 thiếu |

Không thêm HTTP handler cho 20 endpoint chỉ có tên trong README mà chưa có schema T04.
Danh sách giao dịch/booking/assignment/gallery nội bộ là seed phục vụ API đã có, không phải contract T04 tự phát.
Tạo FRONTEND.md tối thiểu chỉ bảng Demo accounts phục vụ checker; không đánh dấu T15 hoàn tất.

### T13: kế hoạch khi gate cho phép

1. Đồng bộ T05/T06 được duyệt và lõi T07; xác định useAuth/apiClient/Layout có thật, không viết lõi của Quân thay.
2. Screen StaffJobs.jsx lấy GET jobs từ API; lọc ngày, hiển thị khi nào/ở đâu/làm gì, trạng thái.
3. Form PATCH và upload dùng react-hook-form của stack đã được cài/cho phép; label, lỗi từng field, giữ input, disable khi submit.
4. Kiểm tra JPEG/PNG và 5 MiB ở client trước request; FormData tự đặt boundary; cập nhật từ response không F5.
5. Build/preview, bốn modes, retry không reload, role scope Mai/Tuấn, responsive, keyboard và console.

### T14: kế hoạch QA khi đủ app

Ma trận: G1–G11 × bốn roles phù hợp × normal/slow/error/empty × ba viewport;
direct URL/F5, login-return, forbidden, NotFound; payment success/failure; booking agreement/clash;
Staff upload invalid/boundary; lựa chọn tối đa 30 ảnh, thanh toán 70%, final-link/receive;
Nu kiểm tra DOM sau React render, không dùng index.html rỗng. Ghi bằng chứng thật vào checks/.
Lỗi màn của thành viên khác được ghi giao lại, không tự nhận đã sửa/kiểm thử.

### Phụ thuộc hiện tại và cách báo tiến độ

- T04 chưa có 03-chat.md, 04-schedule.md, 05-bookings.md, 08-admin.md trên remote đã fetch.
- T06 chỉ có thể hoàn tất phần 13 endpoint có đặc tả. Full checker có thể PASS mọi ví dụ hiện có nhưng FAIL coverage T04; vẫn **chưa đạt Gate 2**.
- T07 chưa có AuthContext/apiClient/ProtectedRoute. T13 chỉ chuẩn bị kế hoạch, chưa gọi API trước Gate 2.
- T14 toàn hệ thống phải chờ các màn và mock đầy đủ; không dùng bằng chứng PA#2 để thay kết quả PA#3.
- GitHub CLI hiện xác thực không hợp lệ; hoàn thiện nhánh/commit và nội dung PR, báo chính xác bước publish chưa làm được.

### Mốc trên bảng

T05 trưa 27/11, T06 tối 28/11, T13 tối 30/11, T14 tối 01/12.
T15 của Quân là mốc nội bộ trước 20:00 ngày 02/12; tab tổng hợp và rubric ghi hạn chính thức 22:00 ngày 02/12/2026.


## Cập nhật công bố và bàn giao

Đã push đủ bốn nhánh cá nhân và tạo PR #2 (T05), #3 draft (T06), #4 draft (T13), #5 draft (T14), tất cả base pa3; chưa merge. Kiểm tra lại gh auth với quyền mạng đầy đủ xác nhận hợp lệ; kết luận không hợp lệ ở lượt sandbox trước là sai do giới hạn mạng. T06 đạt 16 test/58 ví dụ có sẵn, coverage 13/33 và checker exit 1; Gate 2 chưa đạt. Chi tiết và nơi lưu kế hoạch từng nhánh tại tasks/truong-status.md.


## T05 đã tích hợp

PR #2 đã merge vào pa3 theo yêu cầu người dùng, merge commit 14fe609 (không squash). T06 đã sync dependency bằng merge commit và giữ toàn bộ log. T06/Gate 2, T13 và T14 vẫn chưa hoàn tất, giữ draft.


## Cập nhật 2026-11-29 — T04 đã có và T06 hoàn thiện

T04/PR #6 đã merge pa3. T06 triển khai đủ 20 endpoint còn lại theo schema thật,
24/24 test HTTP PASS, 121/121 strict examples, coverage 33/33, checker exit 0.
Báo cáo partial trước đây là lịch sử; xem checks/t06-review.md và tasks/truong-status.md
cho trạng thái hiện tại. T13 cần T07 chưa có trên remote, T14 cần G1–G11 tích hợp.


## Kế hoạch tiếp tục ba phần sau khi có PR #18

Phạm vi hiện tại: runner T09 của Quân, filter sau hủy G10 của Việt, nghiệm thu T14
của Trường. Kế hoạch chi tiết và gate nằm tại tasks/t14-plan.md, mục Kế hoạch phối hợp
ba phần — 01/12/2026; checklist ở tasks/t14-todo.md. T15 vẫn thuộc Quân sau khi QA đạt.
