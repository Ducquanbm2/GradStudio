# T06 — Mock server (phần contract đã có)

Nhánh: `feat/truong-mock-server`, tạo từ `origin/pa3`, merge dependency T05 bằng merge commit.
Người dùng chọn chờ T04 của Việt; không thiết kế API flow/admin thay Việt.

## Các lát và tiêu chí

1. Test trước: HTTP thật cho auth/catalogue/payments/staff/notifications, token restart, modes, upload và quyền. RED phải do server chưa tồn tại, không skip test.
2. Seed và server: Node built-in, không npm install; PORT 3001 mặc định, state reset khi restart; normal 150 ms, slow 2000 ms.
3. Auth/catalogue: whitelist token demo, không trả password; login/me/logout và catalogue/package đúng schema T03.
4. Payment/Staff: cọc thành công mới tạo assignment/jobs/reminder; payment fail giữ trạng thái; scope theo user, chuyển job/no-op, upload có validation server và không lưu tên file thành đường dẫn.
5. Modes/checker: error trừ login; empty xóa mọi mảng kể cả nested; thêm tools/contract-check.mjs gọi checker gốc và FRONTEND.md tối thiểu bảng Demo accounts.
6. Review và bàn giao: unit/integration tests, toàn bộ ví dụ thật, 0 sửa contract để khớp code, kết quả coverage T04 trung thực. Commit riêng, không squash.

## Lệnh xác minh

- `node --test mock/tests/*.test.mjs`
- `node mock/server.mjs` (mock mới khởi động)
- `node tools/contract-check.mjs --base http://localhost:3001 --json checks/t06-contract-check.json`
- `git diff -- docs/api mock`, `git diff --check`

## Gate

Hiện chỉ 13/33 endpoint có contract chi tiết. Full checker phải giữ nguyên bảng 33 endpoint;
không xóa endpoint, skip ví dụ hoặc viết handler T04 theo phỏng đoán để làm xanh.
T06 chưa hoàn tất/Gate 2 chưa đạt cho tới khi T04 được merge và toàn bộ checker PASS.
T13 API integration và QA G1–G11 không bắt đầu trước gate; chỉ lập kế hoạch trên đúng nhánh.

## Tiến độ

- [x] Đọc đủ bốn tab, contract và quyết định chờ T04.
- [x] Viết 13 test hành vi HTTP; RED do chưa có mock/server.mjs.
- [x] Seed và các handler đã có contract.
- [x] Các test hành vi PASS và review bảo mật.
- [x] Toàn bộ ví dụ hiện có trả đúng; báo riêng coverage T04 thiếu.
- [ ] Full T06 PASS 100% sau T04 (chờ).

Kết quả: 16 test PASS, 58/58 ví dụ strict-values PASS, coverage 13/33, checker exit 1. Chi tiết ở checks/t06-review.md.


## Tiếp tục sau T04 — 2026-11-29

T04 đã merge PR #6 vào pa3 (320b0b9), đồng bộ bằng merge commit 911cc52.
1. Test RED theo schema thật cho chat/proposal, lịch/overlap, booking/gallery, Admin/settings.
2. Triển khai chat + schedule; gợi ý tính theo giờ mở cửa và toàn bộ tài nguyên, không giữ lịch khi đồng ý.
3. Triển khai booking từ proposal accepted, gallery/selection/final-link/receive; cập nhật assignment/jobs/reminder khi đổi/hủy. Đồng bộ seed đúng T04: GS-1024 chưa tồn tại, GS-1023 ngày 18/10, GS-1021/1022 độc lập. Điều chỉnh helper test cũ tạo booking qua API thay seed sẵn.
4. Admin accounts không trả password; email unique case-insensitive, settings và reminder pending tính lại theo milestone sớm nhất.
5. Chạy toàn bộ test, mock mới + checker gốc và strict-values; kiểm tra 33 endpoint, không sửa checker/contract để xanh. Review diff, commit từng lát, push T06, cập nhật PR #3. Task hoàn thiện mới merge bằng merge commit.
6. Fetch kiểm tra T07 lần nữa. G8 trên feat/truong-g8-staff chỉ tích hợp khi có lõi Auth/API/Router; T14 trên fix/qa-integration chỉ nghiệm thu toàn app khi G1–G11 có thật. Giữ PR draft và ghi blocker cụ thể nếu phụ thuộc chưa có.
