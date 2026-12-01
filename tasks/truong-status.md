# Trạng thái phần việc Trần Nhật Trường

Đối chiếu 2026-11-29: đọc lại bốn tab Google Sheets và fetch origin.
T04 đã MERGED PR #6 vào pa3 (320b0b9); đã tích hợp vào nhánh T06 bằng merge commit.

| Task | Nhánh đúng bảng | PR vào pa3 | Trạng thái thật |
|---|---|---|---|
| T05 | docs/truong-contract-staff | https://github.com/Ducquanbm2/GradStudio/pull/2 | MERGED 14fe609 |
| T06 | feat/truong-mock-server | https://github.com/Ducquanbm2/GradStudio/pull/3 | MERGED 597ba56; Gate 2: 24/24 test, 121/121 strict examples, 33/33 endpoint |
| T13 | feat/truong-g8-staff | https://github.com/Ducquanbm2/GradStudio/pull/4 | G8 hoàn thiện; 29 tests, 21+1 browser/keyboard, Nu 0 lỗi; xem trạng thái PR #4 |
| T14 | fix/qa-integration | https://github.com/Ducquanbm2/GradStudio/pull/5 | Draft; chờ G1–G11, chưa có QA toàn app |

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


Cập nhật 2026-12-01: T07/PR #9 MERGED 24d5747. T13 đã triển khai đầy đủ /staff;
bằng chứng mới ở checks/t13-review.md. Các ghi chú chờ T07 trước đây là lịch sử.
T14 vẫn cần các màn của Quân/Việt, audit và full G1–G11.
