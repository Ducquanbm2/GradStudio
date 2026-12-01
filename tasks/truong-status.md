# Trạng thái phần việc Trần Nhật Trường — 2026-12-01

| Task | Nhánh | PR vào pa3 | Trạng thái |
|---|---|---|---|
| T05 | docs/truong-contract-staff | #2 | MERGED 14fe609 |
| T06 | feat/truong-mock-server | #3 | MERGED 597ba56; full contract 121/121, 33/33 |
| T13 | feat/truong-g8-staff | #12 | OPEN, ready review; base pa3; chờ đồng đội review/merge |
| T14 | fix/qa-integration | #5 | OPEN/Draft, chờ G8 được duyệt và các màn còn thiếu |

PR hoàn tác #10 đã MERGED bd71c0541260bc5d81ba57f1bf41ffcef1428b3e theo
chỉ dẫn mới cho phép trợ lý merge riêng PR này. pa3 client/FRONTEND/dist khớp
T07 24d5747 trước G8; T07 được giữ nguyên. Main vẫn a8d7717 (PA#2).

**Ngoại lệ chỉ cho PR #10. Phần Trường còn lại: kiểm tra → push → PR;
người khác review và merge, không bật auto-merge.**

PR #4 vẫn nằm trong lịch sử. PR #11 đã CLOSED theo yêu cầu, không merge. Bản thay
thế là PR #12: https://github.com/Ducquanbm2/GradStudio/pull/12, base `pa3`, nhánh
`feat/truong-g8-staff`, trạng thái OPEN/ready review. GitHub compare dùng base
bd71c0541260bc5d81ba57f1bf41ffcef1428b3e và Files changed có đầy đủ code G8, test,
dist và bằng chứng. Không tự merge hoặc bật auto-merge.

PR #5 giữ Draft; đồng bộ với bản G8 đã được đồng đội duyệt trước khi QA tích hợp.
Bằng chứng lịch sử ở checks/t13-*, kết quả rollback ở checks/t13-revert-*, kết quả
reapply ở checks/t13-reapply-*. Không nhận full G1–G11 đã đạt.
Kế hoạch và các mốc: tasks/t13-review-recovery.md. Không sửa Google Sheets/T15.
