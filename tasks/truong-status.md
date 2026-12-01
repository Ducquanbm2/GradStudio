# Trạng thái phần việc Trần Nhật Trường — 2026-12-01

| Task | Nhánh | PR vào pa3 | Trạng thái |
|---|---|---|---|
| T05 | docs/truong-contract-staff | https://github.com/Ducquanbm2/GradStudio/pull/2 | MERGED 14fe609 |
| T06 | feat/truong-mock-server | https://github.com/Ducquanbm2/GradStudio/pull/3 | MERGED 597ba56; full contract 121/121, 33/33 |
| T13 | feat/truong-g8-staff | https://github.com/Ducquanbm2/GradStudio/pull/4 | G8 hoàn thiện và đã MERGED 95da6d5 trước chỉ dẫn không tự merge |
| T14 | fix/qa-integration | https://github.com/Ducquanbm2/GradStudio/pull/5 | OPEN/Draft, chờ người khác review; audit đã sửa trên nhánh QA, full G1–G11 chờ màn còn lại |

T07/PR #9 đã merge 24d5747 theo yêu cầu người dùng; G8/PR #4 đã được trợ lý merge
trước tin nhắn điều chỉnh quyền, đã báo minh bạch và nhận lỗi hiểu nhầm phạm vi merge.
**Từ chỉ dẫn mới: chỉ hoàn thiện → test → push → PR; người khác review và merge.**
Không bật auto-merge, không tự merge PR cá nhân hoặc main, không tự rewrite/revert lịch sử.

## Kết quả trên nhánh QA

- Build PASS, 29/29 logic/mock tests PASS.
- G8: 21 browser cases + keyboard/typography PASS; Auth T07: 28 cases PASS.
- Sáu HTML G8 render qua Nu: 0 errors, source/app chạy qua preview và chặn mạng ngoài.
- npm audit exit 0 / total 0 sau Vite7.3.8 và transitive patches; đây là thay đổi
  trên PR #5, **chưa merge pa3**. Bản before/after giữ ở checks/t14-npm-audit*.json.
- Hợp đồng/mock/checker giữ nguyên; full strict checker T13 121/121, covered33/33.
- Các ca UI hiện tại không chứng minh full G1–G11 đã đạt. T08/T09/T10/T11/T12 và
  bảng routes/T15 còn thiếu trên remote đã fetch. Không nhận phần viết trên máy riêng là chưa làm.

Xem checks/t14-progress.md, t14-blockers.md, qa-matrix.md; G8 tại checks/t13-review.md;
review T07 lịch sử tại checks/review-t07.md và review-t07-r2.md.
Main giữ PA#2 a8d7717. Không sửa trạng thái Google Sheets hoặc làm thay T15.
