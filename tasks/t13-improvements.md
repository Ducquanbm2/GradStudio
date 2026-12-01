# T13 — Hoàn thiện G8 trước PR thay thế

Ngày: 2026-12-01. Nhánh feat/truong-g8-staff → pa3.
PR #11 đã CLOSED theo yêu cầu, giữ toàn bộ nhánh và lịch sử. Chưa tạo PR thay thế.

## Kế hoạch và điều kiện đạt

1. Đồng bộ pa3 đã hoàn tác G8 vào đúng nhánh task bằng merge commit. Chỉ push sau
   khi code/test hoàn tất, tạo PR mới base pa3 có full diff StaffJobs và các form.
2. Giữ phản hồi lỗi GET đầy đủ để map 400 fields.date về form ngày, aria-invalid,
   aria-describedby và focus. Giữ ngày khi lỗi, sửa ngày/xem tất cả/Retry được,
   lỗi mạng/500 vẫn thông báo chung + Retry không reload. Viết ca browser RED trước sửa.
3. Dùng Node built-in và Chrome profile riêng cho ca hồi quy có thể chạy lại,
   không thêm dependency. Phủ 400 date → sửa/Retry/500 và pending/dedup theo contract.
4. Rà soát status/upload: đúng role, từng bước, 400 fields, 403/404/409, 401,
   giữ input, chống double submit, JPEG/PNG/biên 5MiB, không tự retry POST.
   Chỉ sửa điểm sai có bằng chứng; không thêm tính năng/endpoint ngoài T13.
5. Build/dist cuối, toàn bộ tests, browser G8+Auth, 4 modes, direct/F5, ba widths,
   focus/labels/contrast/landmarks và full strict contract121/121,33/33. Giữ nguyên
   docs/api/mock/checker. Không gửi HTML ra ngoài; Nu dùng bằng chứng đã lưu theo
   chỉ dẫn người dùng, ghi rõ khác biệt giữa kết quả cũ và kiểm tra DOM mới.
6. Tự review diff 5 trục, cập nhật FRONTEND/status/AI-LOG/brief/bằng chứng, commit
   từng lát. Khi đạt các bước trên mới push và tạo PR thay thế để đồng đội review.
   Kiểm tra Files changed thực tế có code G8; không tự merge hoặc bật auto-merge.

## Phạm vi

Giữ API/Auth/Router T07, Tailwind4.3.5 đã được duyệt, react-hook-form và file limits
T05. Không lấy bản vá dependency QA từ PR5 vào feature, không làm thay các màn khác
hoặc nhận G1–G11/T14/T15 hoàn tất. Main giữ PA#2; pa3 không bị thay đổi bởi lượt này.

## Tiến độ

- [x] PR11 closed, branch/code giữ nguyên.
- [x] Merge origin/pa3 sau rollback vào nhánh G8, không rewrite lịch sử.
- [ ] Ca hồi quy RED được lưu và chạy trước sửa.
- [ ] Lỗi date400 được sửa và các ca hồi quy GREEN.
- [ ] Full kiểm tra T13 và review cuối, bằng chứng mới.
- [ ] Push khi hoàn thiện, PR thay thế base pa3 có full diff, chờ peer review/merge.
