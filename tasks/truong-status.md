# Trạng thái phần việc Trần Nhật Trường — 2026-12-01

| Task | Nhánh | PR vào pa3 | Trạng thái |
|---|---|---|---|
| T05 | docs/truong-contract-staff | #2 | MERGED 14fe609 |
| T06 | feat/truong-mock-server | #3 | MERGED 597ba56; full contract 121/121, 33/33 |
| T13 | feat/truong-g8-staff | #4 (lịch sử) | Đã merge 95da6d5; đang đề nghị hoàn tác bằng PR riêng để review lại |
| T14 | fix/qa-integration | #5 | OPEN/Draft; chờ G8 được review lại và các màn còn thiếu |

T07/PR #9 merge 24d5747 được giữ nguyên. Người dùng yêu cầu hoàn tác riêng lần
merge G8/PR #4 vì chưa được đồng đội review. Nhánh fix/truong-revert-g8-merge chỉ
chuẩn bị PR; pa3 chưa mất G8 cho tới khi người khác review và merge PR hoàn tác.

**Phần Trường: hoàn thiện → kiểm tra → push → PR; người khác review và merge.**
Không tự merge hoặc bật auto-merge. Không rewrite lịch sử, squash/rebase/force-push.
Main giữ PA#2 a8d7717. Không sửa Google Sheets hoặc làm thay T15.

Kế hoạch và thứ tự PR: tasks/t13-review-recovery.md.
Bằng chứng checks/t13-* là các lượt chạy G8 trước hoàn tác, không chứng minh nhánh
hoàn tác hiện còn màn G8. Bản G8 được giữ trên nhánh feat/truong-g8-staff để đưa
lại qua PR mới sau khi PR hoàn tác được đồng đội merge vào pa3.

PR #5 đã có các bản vá dependency và bằng chứng riêng, chưa merge pa3. Giữ draft
và đồng bộ theo quy trình khôi phục, tránh coi QA là đường đưa G8 trở lại trước review.
