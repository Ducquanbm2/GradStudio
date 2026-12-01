# T14 — Blocker cập nhật 2026-12-01

T07 MERGED 24d5747, G8 MERGED 95da6d5. Nhánh fix/qa-integration, PR #5 OPEN/Draft;
phần Trường chờ người khác review/merge theo chỉ dẫn mới. Audit patch chưa vào pa3.

| ID | Bằng chứng hiện tại | Trạng thái / bước tiếp |
|---|---|---|
| QA-01 | Auth/API/Router T07 đã merge, G8 đã triển khai; Tailwind được người dùng duyệt và build cục bộ | Đã giải quyết |
| QA-02 | Remote đã fetch chưa có các màn T08/T09/T10/T11/T12: Home API, CustomerChat, AdminInbox/Clash, MyBookings/Gallery/TestPayment, AdminBookings/SuperadminPanel | Còn mở; chờ Quân/Việt tích hợp để QA G1–G11 |
| QA-03 | Vite7.3.8, esbuild0.28.2, postcss8.5.34, nanoid3.3.20, source-map-js1.3.0; npm audit exit0,total0, build/tests/browser hồi quy PASS | Đã sửa trên PR #5; chờ reviewer khác merge |

## Bằng chứng và giới hạn

- Baseline ngày 29/11: t14-npm-audit.json báo 4 high/1 low, giữ nguyên làm before.
- Sau vá: t14-npm-audit-after.json nguyên bản báo 0; không audit fix --force hoặc
  thêm direct dependency/override. Changelog Vite và peer Tailwind/Node engines đã đọc.
- t14-patched-build.log, t14-patched-tests.log: build PASS, 29 test PASS.
- t14-g8-regression/: 21 browser + keyboard/typography, 6 rendered HTML/Nu0 và ảnh thật.
- t14-auth-regression.json: 28 Auth cases, gồm 500/network Retry, 401, logout failure,
  role/direct URL/F5, ba viewport, slow/empty; không đọc token/storage qua JS.
- Source docs/api/mock/checker không đổi từ T06; full checker T13 vẫn121/121/33endpoint.

Chưa nghiệm thu G1–G11 liên hoàn hoặc Nu/console/viewport các màn chưa có.
Không nhận UI baseline cũ của PA#2 là bằng chứng PA#3. Bảng qa-matrix.md giữ từng ô chờ.
Mọi server/profile test đã dừng. Main vẫn PA#2; PR #5 không auto-merge.
