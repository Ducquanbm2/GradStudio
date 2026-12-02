# T13 — Hoàn thiện G8 sau khi đóng PR11

Ngày: 2026-12-01. Nhánh `feat/truong-g8-staff` → `pa3`.
PR #11 đã CLOSED theo chỉ dẫn; nhánh và lịch sử được giữ. Phần code và kiểm chứng
đã hoàn tất và push. PR #12 đã mở ở trạng thái sẵn sàng review, chờ đồng đội review/merge.

## Kết quả triển khai

- Giữ lỗi API có cấu trúc để `400 fields.date` hiện cạnh ô ngày, được focus và
  xóa khi người dùng sửa ngày hoặc tải lại. Ngày không hợp lệ do native date input
  báo `badInput` không bị coi như “xem tất cả” và không gửi GET.
- Lỗi mạng khi tải việc/cập nhật trạng thái hiện thông báo tiếng Việt. Lỗi HTTP vẫn
  giữ thông báo API, lựa chọn trạng thái và file đã chọn; Retry không reload trang.
- Kiểm thử browser bao phủ 400/500/401, 403/404/409, Retry, mất kết nối GET/PATCH/
  upload, upload đang chờ, chặn gửi trùng và cập nhật từ phản hồi thành công.
- Không thêm dependency, endpoint, API contract hoặc thay đổi mock.

## Kiểm chứng

- Client unit: 6/6; browser hồi quy mới: 15/15 (14 ca con); client + mock tổng hợp:
  30/30; build production: PASS.
- Bộ G8/Auth browser đã lưu: 21/21 ca, gồm 360/768/1280px và bốn MOCK_MODE; kiểm
  tra bàn phím: 1/1. Đây là lượt hồi quy trước phần đổi câu chữ lỗi mạng cuối; các ca
  sửa mới được kiểm tra riêng bằng browser suite 15/15.
- Strict contract checker: 121/121 ví dụ, 33/33 endpoint, 0 lỗi. `docs/api/`,
  `mock/` và `tools/contract-check.mjs` không thay đổi.
- Nu đã lưu báo 0 lỗi cho 6 snapshot. Đây là kết quả của snapshot trước thay đổi
  cuối; theo chỉ dẫn người dùng, không gửi HTML mới ra ngoài và không gọi đây là
  lượt kiểm tra Nu mới.
- Bằng chứng nằm trong `checks/t13-improve-*.log`; RED cho lỗi mạng xác nhận hai
  thông báo tiếng Anh `Failed to fetch`, bản GREEN xác nhận 15/15.

## Quy trình và trạng thái

- [x] Đóng PR11, giữ branch; đồng bộ nhánh task với pa3 đã hoàn tác bằng merge commit.
- [x] Sửa lỗi ngày/API và lỗi mạng, giữ nguyên trải nghiệm Retry và dữ liệu nhập.
- [x] Bổ sung ca RED/GREEN cho form ngày, lỗi mạng, trạng thái và upload.
- [x] Build, unit/browser, client+mock và strict contract đều đạt.
- [x] Tự rà code/diff; kiểm tra `git diff --check`; xác nhận không sửa contract/mock.
- [x] Push nhánh và mở PR #12 base `pa3`; full diff đã xác nhận trên GitHub.
- [ ] Chờ người khác review/merge; không bật auto-merge và không tự merge.

## Giới hạn phạm vi

Đây là hoàn thiện G8/T13, không xác nhận toàn bộ G1–G11 hay T14/T15. PR #5 vẫn
riêng và Draft. `main` không đổi; pa3 chỉ có merge hoàn tác #10 đã được người dùng
cho phép ở lượt trước. Tailwind đã được người dùng chấp thuận từ trước; lượt này
không thêm dependency.
