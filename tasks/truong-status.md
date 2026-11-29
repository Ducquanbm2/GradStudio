# Trạng thái phần việc Trần Nhật Trường

Đối chiếu 2026-11-29: đọc lại bốn tab Google Sheets và fetch origin.
T04 đã MERGED PR #6 vào pa3 (320b0b9); đã tích hợp vào nhánh T06 bằng merge commit.

| Task | Nhánh đúng bảng | PR vào pa3 | Trạng thái thật |
|---|---|---|---|
| T05 | docs/truong-contract-staff | https://github.com/Ducquanbm2/GradStudio/pull/2 | MERGED 14fe609 |
| T06 | feat/truong-mock-server | https://github.com/Ducquanbm2/GradStudio/pull/3 | MERGED 597ba56; Gate 2: 24/24 test, 121/121 strict examples, 33/33 endpoint |
| T13 | feat/truong-g8-staff | https://github.com/Ducquanbm2/GradStudio/pull/4 | Draft kế hoạch; thiếu T07 AuthContext/useAuth/apiClient/ProtectedRoute/Layout |
| T14 | fix/qa-integration | https://github.com/Ducquanbm2/GradStudio/pull/5 | Draft; build/proxy baseline PASS, chờ G1–G11/T07 và xử lý audit; chưa QA toàn app |

## Bằng chứng và nơi tiếp tục

- checks/t06-review.md và t06-contract-check.json/log: full checker thực tế, fails 0.
- Mock Node built-in, đủ 4 modes, token demo qua restart, không npm install.
- tasks/t06-plan.md: từng lát/test/commit T06. Kết quả partial trước T04 đã nằm trong Git.
- T13: tasks/t13-plan.md và tasks/t13-todo.md trên nhánh T13.
- T14: tasks/t14-plan.md, tasks/t14-todo.md và checks/qa-matrix.md trên nhánh QA.
- Trước G8, lấy T07 từ feat/quan-core-auth/pa3 khi có thật, xác định interface,
  dependencies Tailwind/react-hook-form theo cấu hình nhóm; không tự viết lõi thay Quân.
- T14 cần build + preview, 4 modes, trực tiếp URL, 360/768/1280, tap >=44px,
  console và rendered Nu HTML 0 lỗi. Không lấy bằng chứng PA#2 thay PA#3.

## Git

Mỗi task đúng nhánh, PR base pa3; Create a merge commit / --no-ff, không squash,
rebase, force-push hoặc rewrite. Không merge main; main giữ PA#2 a8d7717.
Không sửa trạng thái Google Sheets và không làm thay T15 của Quân.


T14 đã chạy baseline build/proxy; bằng chứng và blocker ở checks/t14-blockers.md.
npm ci chỉ cài đúng lock với ignore-scripts, không thêm dependency; npm audit báo
4 high + 1 low cần core owner xử lý trước nghiệm thu. Không có kết quả UI/Nu/console.
