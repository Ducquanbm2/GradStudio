# Checklist T13 — hoàn thiện 2026-12-01

- [x] Đúng nhánh feat/truong-g8-staff từ pa3, merge T04/T06/T07 bằng merge commit.
- [x] Gate 2 full checker exit 0; T07 reviewed head 18cb146 đã merge 24d5747.
- [x] Tailwind được người dùng cho phép, version khóa và ghi FRONTEND.md; react-hook-form T07.
- [x] StaffJobs /staff guarded, GET jobs + date, loading/error/Retry/empty, không hardcode data.
- [x] PATCH status/form map 400, giữ input, chống double submit và cập nhật response.
- [x] Upload JPEG/PNG 1–5 MiB client/server, giữ file khi lỗi, preview/gallery từ response.
- [x] 29 logic/mock tests, 21 browser + 1 keyboard/typography, 121 strict examples PASS.
- [x] Direct/F5/roles, ba viewport không overflow, controls >=44px, text >=16px, contrast tokens.
- [x] 6 rendered HTML Nu 0 errors, build/dist cuối, review diff docs/api/mock giữ nguyên.
- [x] AI-LOG và prompt/consent trong brief.md, bằng chứng checks/t13-*.

Publication cập nhật 2026-12-01: PR #4 đã merge khi chưa được đồng đội review.
Đang đề nghị hoàn tác bằng PR riêng; sau đó tạo PR G8 mới từ feat/truong-g8-staff
vào pa3 để người khác review và merge. Xem tasks/t13-review-recovery.md.
Các dấu kiểm trên là bằng chứng triển khai/lượt test trước hoàn tác, không phải phê duyệt của đồng đội.
