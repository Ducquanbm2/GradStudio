# T14 — Blocker cập nhật 2026-12-01

`pa3` hiện có T07, G8/T13, T08/G1–G2, T10/G3/G6 và T11/G4/G5/G6 (PR #9, #12–#15 đã merge). PR #5 của Trường
vẫn OPEN/Draft; chưa có review hay CI status. Nhánh QA đã cập nhật với `pa3`, nhưng PR
vẫn giữ Draft để chờ xử lý blocker và đồng đội review/merge theo quy định nhóm.

| ID | Bằng chứng hiện tại | Trạng thái / bước tiếp |
|---|---|---|
| QA-01 | Auth/API/Router T07, G8/T13 và Home/Login T08 đã merge; Tailwind đã được duyệt và build | Đã có đủ nền để QA G1/G2/G8 một phần |
| QA-02 | T10/PR #14 và T11/PR #15 đã merge. Chưa thấy PR/nhánh T09 hoặc T12: còn thiếu G7, G9–G11 | Còn mở; chờ chủ task bàn giao để QA full G1–G11 |
| QA-03 | PR #5 có Vite 7.3.8 và lock cập nhật; audit sau vá 0 finding theo bằng chứng đã lưu | Patch còn ở PR Draft; chờ review, không tự merge |
| QA-04 | Browser xác nhận logout từ deep link `/staff?source=home#jobs` rồi đăng nhập khách tiếp theo vẫn đưa khách vào staff và nhận 403 | Lỗi G2/T07-T08; chuyển cho chủ sở hữu auth/router sửa rồi chạy lại |
| QA-05 | Browser suite: T10 7/7, T11 7/7, G8 14/14, G1/G2 9/10; ma trận full routes/F5/accessibility/Nu chưa chạy | T14 chưa hoàn tất; PR #5 tiếp tục Draft đến khi G2 sửa và T09/T12 bàn giao |

## Bằng chứng và giới hạn

- Baseline ngày 29/11: t14-npm-audit.json báo 4 high/1 low, giữ nguyên làm before.
- Sau vá: t14-npm-audit-after.json nguyên bản báo 0; không audit fix --force hoặc
  thêm direct dependency/override. Changelog Vite và peer Tailwind/Node engines đã đọc.
- t14-patched-build.log, t14-patched-tests.log: build PASS, 29 test PASS trên lock QA trước khi T08 merge.
- t14-g8-regression/: 21 browser + keyboard/typography, 6 rendered HTML/Nu0 và ảnh thật.
- t14-auth-regression.json: 28 Auth cases, gồm 500/network Retry, 401, logout failure,
  role/direct URL/F5, ba viewport, slow/empty; không đọc token/storage qua JS.
- Source docs/api/mock/checker không đổi từ T06; full checker T13 vẫn121/121/33endpoint.

Log `checks/t14-post-t10-t11-browser.log`: production build PASS; T10 7/7, T11 7/7,
G8 14/14, G1/G2 9/10. Lỗi logout nêu trên là nguyên nhân duy nhất của browser-suite failure.
`checks/t14-integrated-browser.log` giữ lượt G1/G2/G8 trước T10/T11. Unit suites sau merge PASS;
contract gate mới PASS 121/121 và 33/33 (`checks/t14-contract-post-t10-t11.log`).

Chưa nghiệm thu G1–G11 liên hoàn hoặc Nu/console/viewport các màn chưa có.
Không nhận UI baseline cũ của PA#2 là bằng chứng PA#3. Bảng qa-matrix.md giữ từng ô chờ.
Mọi server/profile test đã dừng. Main vẫn PA#2; PR #5 không auto-merge.
