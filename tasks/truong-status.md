# Trạng thái phần việc Trần Nhật Trường — 2026-12-01

| Task | Nhánh | PR vào pa3 | Trạng thái |
|---|---|---|---|
| T05 | docs/truong-contract-staff | #2 | MERGED 14fe609 |
| T06 | feat/truong-mock-server | #3 | MERGED 597ba56; full contract 121/121, 33/33 |
| T13 | feat/truong-g8-staff | #4 (lịch sử), #11 Draft | PR hoàn tác #10 OPEN; #11 chờ #10 được đồng đội merge rồi review G8 |
| T14 | fix/qa-integration | #5 | OPEN/Draft; chờ G8 được review lại và các màn còn thiếu |

T07/PR #9 merge 24d5747 được giữ nguyên. Người dùng yêu cầu hoàn tác riêng lần
merge G8/PR #4 vì chưa được đồng đội review. Nhánh fix/truong-revert-g8-merge chỉ
chuẩn bị PR; pa3 chưa mất G8 cho tới khi người khác review và merge PR hoàn tác.

**Phần Trường: hoàn thiện → kiểm tra → push → PR; người khác review và merge.**
Không tự merge hoặc bật auto-merge. Không rewrite lịch sử, squash/rebase/force-push.
Main giữ PA#2 a8d7717. Không sửa Google Sheets hoặc làm thay T15.

PR hoàn tác: https://github.com/Ducquanbm2/GradStudio/pull/10.
PR G8 thay thế: https://github.com/Ducquanbm2/GradStudio/pull/11 (Draft, base pa3).
Kế hoạch và thứ tự PR: tasks/t13-review-recovery.md.
Bằng chứng checks/t13-* là các lượt chạy G8 trước hoàn tác, không chứng minh nhánh
hoàn tác hiện còn màn G8. Bản G8 đã được chuẩn bị lại trên feat/truong-g8-staff bằng commit mới sau
05376b3; client/FRONTEND/dist khớp G8 gốc, build và 5 tests PASS. PR thay thế phải
Draft; chỉ review full diff G8 sau khi đồng đội merge PR hoàn tác #10 vào pa3.

PR #5 đã có các bản vá dependency và bằng chứng riêng, chưa merge pa3. Giữ draft
và đồng bộ theo quy trình khôi phục, tránh coi QA là đường đưa G8 trở lại trước review.
