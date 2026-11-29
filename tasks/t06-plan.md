# T06 — Kế hoạch và kết quả

Nhánh feat/truong-mock-server → pa3, PR #3.
Cập nhật 2026-11-29: T04 đã merge PR #6, **T06 đạt Gate 2**.

## Các lát đã thực hiện

- [x] Fetch T04 và merge pa3 bằng --no-ff, giữ đủ AI-LOG hai phía.
- [x] Kế hoạch checkpoint trước code; test HTTP RED do seed/endpoint chưa có.
- [x] Chat/messages/proposal/respond: roles/owner, accept/reject không giữ lịch.
- [x] Schedule: validation, giờ mở cửa, resource overlap, exclude booking, gợi ý đúng fixture.
- [x] Seed GS-1021/1022/1023; GS-1024 tạo qua accepted proposal theo T04.
- [x] Booking/gallery: tạo, lọc, chi tiết, đổi/hủy, selection, finalLink và receive.
- [x] Đồng bộ assignment/jobs/reminder; chỉ cọc thành công giữ tài nguyên.
- [x] Admin/accounts/settings; reminder tính theo mốc sớm nhất và settings, chỉ pending cập nhật.
- [x] 4 MOCK_MODE, token restart, multipart biên, quyền, payment stale sau hủy.
- [x] Full 24 test PASS; checker strict 121/121, coverage 33/33, exit 0.
- [x] Review 5 trục, mutation bắt lỗi, diff contract/checker/client không đổi.
- [x] Bằng chứng và AI-LOG cập nhật, commit riêng từng lát.
- [x] Push nhánh và cập nhật PR #3 ready for review; GitHub CLEAN/MERGEABLE, không check thất bại. Merge dùng merge commit có kiểm tra đúng head.

## Lệnh

```sh
node --test mock/tests/*.test.mjs
node mock/server.mjs
# terminal khác, mock mới trước mỗi checker run:
node tools/contract-check.mjs --base http://localhost:3001 --strict-values --json checks/t06-contract-check.json
```

## Tiếp theo

T13 trên feat/truong-g8-staff cần T07 AuthContext/useAuth/apiClient/Router thật;
remote hiện chưa có. Không viết lõi T07 thay Quân hoặc suy diễn signature.
T14 trên fix/qa-integration chờ G1–G11 và app tích hợp; có thể ghi Gate 2 API PASS,
chưa đánh dấu build/preview/viewport/Nu/console/flow UI đã được QA.

Lịch sử partial trước T04: 16 test và 58 ví dụ trả đúng, coverage 13/33, exit 1;
đã được thay bằng kết quả đầy đủ ở checks/t06-review.md, giữ lịch sử commit.
