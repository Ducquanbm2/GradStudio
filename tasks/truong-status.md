# Trạng thái phần việc Trần Nhật Trường — 2026-12-01

| Task | Nhánh | PR vào pa3 | Trạng thái |
|---|---|---|---|
| T05 | docs/truong-contract-staff | #2 | MERGED 14fe609 |
| T06 | feat/truong-mock-server | #3 | MERGED 597ba56; full contract 121/121, 33/33 |
| T13 | feat/truong-g8-staff | PR thay thế sắp mở | Code và kiểm chứng hoàn tất; chờ push rồi bàn giao peer review |
| T14 | fix/qa-integration | #5 | OPEN/Draft, chờ G8 được duyệt và các màn còn thiếu |

PR hoàn tác #10 đã MERGED bd71c0541260bc5d81ba57f1bf41ffcef1428b3e theo
chỉ dẫn mới cho phép trợ lý merge riêng PR này. pa3 client/FRONTEND/dist khớp
T07 24d5747 trước G8; T07 được giữ nguyên. Main vẫn a8d7717 (PA#2).

**Ngoại lệ chỉ cho PR #10. Phần Trường còn lại: kiểm tra → push → PR;
người khác review và merge, không bật auto-merge.**

PR #4 vẫn nằm trong lịch sử; code G8 được đưa lại trên feat/truong-g8-staff,
PR #11: https://github.com/Ducquanbm2/GradStudio/pull/11, base pa3.
Sau #10, merge-base là 05376b3 và full diff G8 đã hiện. Client/FRONTEND kể cả
dist khớp G8 f7b7c4c đã kiểm chứng; các commit tiếp theo chỉ cập nhật tài liệu.

PR #5 giữ Draft; đồng bộ với bản G8 đã được đồng đội duyệt trước khi QA tích hợp.
Bằng chứng lịch sử ở checks/t13-*, kết quả rollback ở checks/t13-revert-*, kết quả
reapply ở checks/t13-reapply-*. Không nhận full G1–G11 đã đạt.
Kế hoạch và các mốc: tasks/t13-review-recovery.md. Không sửa Google Sheets/T15.
