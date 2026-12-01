# T14 — Blocker cập nhật 2026-12-01

`pa3` hiện có T07, G8/T13 và T08/G1–G2 (PR #9, #12, #13 đã merge). PR #5 của Trường
vẫn OPEN/Draft; chưa có review hay CI status. Nhánh QA đã cập nhật với `pa3`, nhưng PR
vẫn giữ Draft để chờ xử lý blocker và đồng đội review/merge theo quy định nhóm.

| ID | Bằng chứng hiện tại | Trạng thái / bước tiếp |
|---|---|---|
| QA-01 | Auth/API/Router T07, G8/T13 và Home/Login T08 đã merge; Tailwind đã được duyệt và build | Đã có đủ nền để QA G1/G2/G8 một phần |
| QA-02 | Các màn T09–T12 chưa xuất hiện trong danh sách PR/nhánh từ xa mới nhất: G3–G7 và G9–G11 | Còn mở; chờ chủ task bàn giao để QA full G1–G11 |
| QA-03 | PR #5 có Vite 7.3.8 và lock cập nhật; audit sau vá 0 finding theo bằng chứng đã lưu | Patch còn ở PR Draft; chờ review, không tự merge |
| QA-04 | Browser xác nhận logout từ deep link `/staff?source=home#jobs` rồi đăng nhập khách tiếp theo vẫn đưa khách vào staff và nhận 403 | Lỗi G2/T07-T08; chuyển cho chủ sở hữu auth/router sửa rồi chạy lại |
| QA-05 | Browser suite hiện G8 14/14, G1/G2 9/10; toàn bộ ma trận G1–G11, routes/F5, accessibility/Nu cho các màn chưa có chưa chạy | T14 chưa hoàn tất; chỉ nâng Draft khi lỗi được sửa và T09–T12 đủ để chạy full |

## Bằng chứng và giới hạn

- Baseline ngày 29/11: t14-npm-audit.json báo 4 high/1 low, giữ nguyên làm before.
- Sau vá: t14-npm-audit-after.json nguyên bản báo 0; không audit fix --force hoặc
  thêm direct dependency/override. Changelog Vite và peer Tailwind/Node engines đã đọc.
- t14-patched-build.log, t14-patched-tests.log: build PASS, 29 test PASS trên lock QA trước khi T08 merge.
- t14-g8-regression/: 21 browser + keyboard/typography, 6 rendered HTML/Nu0 và ảnh thật.
- t14-auth-regression.json: 28 Auth cases, gồm 500/network Retry, 401, logout failure,
  role/direct URL/F5, ba viewport, slow/empty; không đọc token/storage qua JS.
- Source docs/api/mock/checker không đổi từ T06; full checker T13 vẫn121/121/33endpoint.

Log mới `checks/t14-integrated-browser.log`: production build PASS; browser G8 14/14;
G1/G2 9/10 và lộ lỗi logout nêu trên. Hai lệnh unit sau merge đều PASS.

Chưa nghiệm thu G1–G11 liên hoàn hoặc Nu/console/viewport các màn chưa có.
Không nhận UI baseline cũ của PA#2 là bằng chứng PA#3. Bảng qa-matrix.md giữ từng ô chờ.
Mọi server/profile test đã dừng. Main vẫn PA#2; PR #5 không auto-merge.
