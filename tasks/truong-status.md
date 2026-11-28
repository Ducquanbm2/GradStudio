# Trạng thái phần việc Trần Nhật Trường

Đối chiếu ngày 2026-11-28 với đầy đủ bốn tab Google Sheets GradStudio.
Người dùng chọn **làm phần đã có contract và chờ T04 của Việt**.

| Task | Nhánh đúng bảng | PR vào pa3 | Trạng thái thật |
|---|---|---|---|
| T05 | docs/truong-contract-staff | https://github.com/Ducquanbm2/GradStudio/pull/2 | Hai contract đã viết và kiểm tra; PR thường, chờ review |
| T06 | feat/truong-mock-server | https://github.com/Ducquanbm2/GradStudio/pull/3 | Draft; 13 endpoint có đặc tả đã chạy, chưa đạt Gate 2 |
| T13 | feat/truong-g8-staff | https://github.com/Ducquanbm2/GradStudio/pull/4 | Draft kế hoạch; chưa code G8, chờ Gate 2 và T07 |
| T14 | fix/qa-integration | https://github.com/Ducquanbm2/GradStudio/pull/5 | Draft kế hoạch/ma trận; chưa QA toàn app PA#3 |

## Kế hoạch và bằng chứng

- Kế hoạch tổng hợp ở tasks/plan.md trên T05/T06; T06 chi tiết ở tasks/t06-plan.md.
- T13: tasks/t13-plan.md và tasks/t13-todo.md trên nhánh T13.
- T14: tasks/t14-plan.md, tasks/t14-todo.md, checks/qa-matrix.md trên nhánh QA.
- T06: checks/t06-review.md, JSON checker gốc và log thật. 16/16 test HTTP PASS.
- Strict checker: 58/58 ví dụ hiện có trả đúng; coverage 13/33; exit 1 duy nhất vì 20 endpoint T04 chưa có ví dụ. Không coi đây là full checker PASS.
- Mock built-in, normal/slow/error/empty, seed và token restart đã có test; không npm install cho mock.
- Không sửa contract để khớp code, không viết schema T04 hoặc lõi T07 thay thành viên khác.

## Git và publication

Các nhánh đều được push đúng tên, PR đều base pa3; chưa merge PR nào. Main giữ
PA#2 a8d7717, pa3 vẫn dd57d34 trong lần xác minh cuối. Không squash/rebase/rewrite.
T06 được tạo từ pa3, merge dependency T05 bằng merge commit; PR draft nêu rõ phụ thuộc.

Đính chính kết luận kiểm tra xác thực ban đầu: gh auth status trong sandbox hạn chế
mạng báo không hợp lệ, nhưng kiểm tra lại với quyền mạng đầy đủ xác nhận keyring hợp lệ.
Đã dùng xác thực sẵn có để push và tạo PR, không thay credential hoặc in token.

## Điểm tiếp tục sau khi nhóm hoàn thiện phụ thuộc

1. Review/merge T05 bằng Create a merge commit (không squash).
2. Việt hoàn thiện T04 trên docs/viet-contract-flow rồi merge pa3.
3. Sync pa3 vào T06 bằng merge, xử lý xung đột giữ cả log, triển khai 20 endpoint còn lại theo schema thật; chạy lại mock sạch tới checker exit 0.
4. Khi T06 đạt Gate 2 và T07 có lõi Auth/Router/API, thực hiện G8 theo kế hoạch T13.
5. Khi toàn app tích hợp, chạy T14 và lưu bằng chứng thật; không dùng kết quả PA#2 thay PA#3.

Không tự merge main, không đóng gói/nộp bài thay T15 của Quân, không sửa trạng thái Google Sheets trong tác vụ này.
