# Trạng thái phần việc Trần Nhật Trường — 2026-12-01

| Task | Nhánh | PR vào pa3 | Trạng thái hiện tại |
|---|---|---|---|
| T05 | docs/truong-contract-staff | #2 | MERGED 14fe609 |
| T06 | feat/truong-mock-server | #3 | MERGED 597ba56; 121/121 ví dụ, 33/33 endpoint |
| T13/G8 | feat/truong-g8-staff | #12 | MERGED 86d25c8 bởi Ducquanbm2 |
| T14/QA | fix/qa-integration | #5 | OPEN/Draft; QA G1–G6/G8 một phần; logout G2 còn lỗi, G7/G9–G11 chờ T09/T12 |

## Tiến độ nhóm đã xác minh trên GitHub

- T04/PR #6 (Việt), T05/#2, T06/#3, T07/#9, G8/T13/#12 và G1/G2/T08/#13 đều MERGED vào `pa3`.
- PR #12 được Ducquanbm2 merge lúc 2026-12-01 12:33 UTC; merge commit `86d25c8`.
- PR #13 của Ducquanbm2 (Home/Catalogue G1 và Login G2) được merge kế tiếp; merge commit `71c715f`.
- PR #14 (T10/G3/G6, nhánh Việt) merge lúc 2026-12-01 14:23 UTC, merge commit `76844f0`; PR #15 (T11/G4/G5/G6) merge lúc 14:33 UTC, merge commit `ce8908b`.
- Không có PR hoặc nhánh remote T09/T12 trong lần fetch mới nhất. G7/G9 và G10/G11 vẫn chưa có màn để QA.
- PR #5 OPEN/Draft, chưa có review. Đồng bộ base mới `ce8908b` vào nhánh QA bằng merge commit `bbecce2`; không merge PR #5 vào `pa3`.
- QA mới trên T08: Home/Login responsive và các trạng thái/mode chính đã kiểm tra; 9/10 ca browser PASS. Logout sau khi vào route staff còn giữ đường dẫn `from`, khiến tài khoản khách vào nhầm trang và nhận 403; đã lưu bằng chứng và chuyển lỗi cho chủ T07/T08.
- Sau khi T10/T11 có mặt: browser T10 7/7, T11 7/7, G8 14/14; G1/G2 vẫn 9/10 do lỗi logout. Contract checker mới 121/121 ví dụ, 33/33 endpoint.

## Hướng dẫn review

Theo quy tắc nhóm, PR cá nhân chỉ do đồng đội review/merge; không bật auto-merge.
PR #10 đã được trợ lý merge riêng theo chỉ dẫn trước đó; #11 đóng; #12 đã được teammate merge.
PR #5 vẫn để Draft đến khi full QA G1–G11 có thể chạy. `main` giữ PA#2 `a8d7717`.
Chi tiết ở `checks/qa-matrix.md`, `checks/t14-blockers.md` và `checks/t14-progress.md`.
