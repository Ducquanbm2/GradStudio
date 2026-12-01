# Trạng thái phần việc Trần Nhật Trường — 2026-12-01

| Task | Nhánh | PR vào pa3 | Trạng thái hiện tại |
|---|---|---|---|
| T05 | docs/truong-contract-staff | #2 | MERGED 14fe609 |
| T06 | feat/truong-mock-server | #3 | MERGED 597ba56; 121/121 ví dụ, 33/33 endpoint |
| T13/G8 | feat/truong-g8-staff | #12 | MERGED 86d25c8 bởi Ducquanbm2 |
| T14/QA | fix/qa-integration | #5 | OPEN/Draft; đồng bộ pa3; QA G1/G2/G8 một phần; logout G2 còn lỗi và T09–T12 chưa bàn giao |

## Tiến độ nhóm đã xác minh trên GitHub

- T04/PR #6 (Việt), T05/#2, T06/#3, T07/#9, G8/T13/#12 và G1/G2/T08/#13 đều MERGED vào `pa3`.
- PR #12 được Ducquanbm2 merge lúc 2026-12-01 12:33 UTC; merge commit `86d25c8`.
- PR #13 của Ducquanbm2 (Home/Catalogue G1 và Login G2) được merge kế tiếp; merge commit `71c715f`.
- Không có PR công khai khác cho T09–T12 trong danh sách GitHub mới nhất; cũng không có nhánh remote tương ứng. Các màn G3–G7 và G9–G11 vẫn chờ.
- PR #5 OPEN/Draft, trước khi đồng bộ có `mergeable=CONFLICTING`, chưa có review hoặc CI status. Đã đồng bộ `pa3` vào nhánh QA bằng commit `aa7acb2`; không merge PR #5 vào `pa3`.
- QA mới trên T08: Home/Login responsive và các trạng thái/mode chính đã kiểm tra; 9/10 ca browser PASS. Logout sau khi vào route staff còn giữ đường dẫn `from`, khiến tài khoản khách vào nhầm trang và nhận 403; đã lưu bằng chứng và chuyển lỗi cho chủ T07/T08.

## Hướng dẫn review

Theo quy tắc nhóm, PR cá nhân chỉ do đồng đội review/merge; không bật auto-merge.
PR #10 đã được trợ lý merge riêng theo chỉ dẫn trước đó; #11 đóng; #12 đã được teammate merge.
PR #5 vẫn để Draft đến khi full QA G1–G11 có thể chạy. `main` giữ PA#2 `a8d7717`.
Chi tiết ở `checks/qa-matrix.md`, `checks/t14-blockers.md` và `checks/t14-progress.md`.
