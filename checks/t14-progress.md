# T14 — Bàn giao phần QA đã hoàn thiện một phần, 2026-12-01

> Cập nhật02/12/2026: đã nghiệm thu nguồn pa3 7143fcc, browser86/86 và Nu0errors; sẵn sàng peer review PR mới. Xem checks/t14-final/report.md (từ root). Các mốc cũ dưới đây là lịch sử.
> **Cập nhật sau T12:** pa3 187c9b5 đã có G10/G11. Browser cuối 58/62 nodes PASS;
> hai lỗi thật G2 và G10 (kèm hai test cha FAIL). G3/G4/G6 đã bổ sung. T09 chưa merge.
> Báo cáo hiện tại: [t14-followup.md](t14-followup.md). Các mốc phía dưới là lịch sử.


PR #5: https://github.com/Ducquanbm2/GradStudio/pull/5 (OPEN/Draft, không auto-merge).
Đồng bộ mới nhất với `origin/pa3` (`71c715f`, có T08/G1-G2); giữ log và lịch sử hai phía.

## Thay đổi reviewable

1. Vite7.3.1 →7.3.8, cùng major; changelog chính thức và engines đã kiểm tra.
2. Lock cập nhật nanoid3.3.20/postcss8.5.34/source-map-js1.3.0/esbuild0.28.2 trong
   khoảng semver dependency hiện hữu, cùng binary esbuild. Không thêm direct package/override.
3. Audit before4high+1low →after0, native npm audit exit0. Không chạy fix --force.
4. Bằng chứng/review T07 và G8, matrix/blockers/checklist theo đúng app hiện có.
5. AGENTS/brief/log ghi chỉ dẫn mới: người khác review và merge PR phần Trường.

## Validation

- Production build PASS (còn cảnh báo directive use client từ React Router như trước).
- 29/29 logic/mock tests PASS.
- G8 21 browser + keyboard/16px/focus PASS, three viewports/tap targets, modes/Retry/upload.
- T07 Auth28 PASS, 500/network/401/logout/roles, no Runtime.exceptionThrown.
- Nu6 rendered snapshots lỗi0; lần gọi Python bị reset TLS, curl retry xác minh TLS
  trả kết quả thật. Không sửa product để chữa lỗi validation service.
- docs/api/mock/checker/client/src không đổi do bản vá; dist rebuild không đổi bytes.
- Full contract check T13 121/121,33/33,exit0 trên mock mới; API source giữ nguyên.

### Kiểm tra tích hợp sau khi T08 merge

- `npm --prefix client run test:browser`: production build PASS; G8 browser 14/14.
- Browser G1/G2 có 10 ca: 9 PASS (catalogue API/ảnh; empty, error+Retry, slow/loading;
  login sai; deep link; bốn role mặc định; slow/double-submit; responsive) và 1 FAIL.
- Lỗi G2: sau khi login vào `/staff?source=home#jobs` rồi logout, đăng nhập tài khoản
  khách kế tiếp vẫn bị chuyển về `/staff` và nhận 403.
  TAP đầy đủ ở `checks/t14-integrated-browser.log`. Đây là lỗi sản phẩm cần chủ sở hữu
  T07/T08 sửa; test cố ý giữ assertion để tái hiện, không thay đổi code của đồng đội.
- `npm --prefix client test` và `node --test client/src/utils/authRouting.test.js` đều PASS.
- PR #12/T13 và PR #13/T08 đã MERGED. GitHub hiện không liệt kê PR T09–T12; G3–G7,
  G9–G11 vì thế vẫn chờ code và QA, nên PR #5 tiếp tục Draft.

### QA sau khi T10/T11 được merge vào `pa3`

- Đồng bộ `pa3` tại `ce8908b` vào nhánh cá nhân bằng merge commit `bbecce2`; không merge PR #5.
- `npm --prefix client run test:browser`: build PASS. T10 Customer Chat 7/7, T11 Admin Inbox/Clash/Booking 7/7, G8 Staff 14/14 đều PASS. G1/G2 9/10 PASS; ca logout/deep-link vẫn là lỗi duy nhất.
- TAP có 42 nodes: 40 PASS, 2 FAIL gồm một case G2 thực sự fail và test cha của nó. Chi tiết tại `checks/t14-post-t10-t11-browser.log`.
- `npm --prefix client test`: ba validation suites PASS; `node --test client/src/utils/authRouting.test.js` PASS.
- Contract checker chạy với mock mới: 121/121 examples và 33/33 endpoint entries PASS (`checks/t14-contract-post-t10-t11.log`). API/docs/mock/checker không bị sửa trong QA branch.
- G3/G4/G5/G6 được kiểm tra một phần; G3 double-submit, đủ bốn status filter G4 và nhánh reject G6 còn thiếu ca riêng. G7/G9 chờ T09; G10/G11 chờ T12.

## Còn chờ

Full G1–G11, QA các màn chưa có T09/T12, bảng route/T15 và tái kiểm tra sau đồng đội
fix/tích hợp. Không nhận T14 hoàn tất. Snapshot before audit cũ giữ làm lịch sử.

T07 PR#9 và G8 PR#4 đã merge trước chỉ dẫn mới; không tự hoàn tác lịch sử chia sẻ.
Từ chỉ dẫn mới không có merge PR cá nhân nào; PR#5 dành cho reviewer khác xử lý.
Main giữ PA#2 a8d7717. Không thay dữ liệu Google Sheets hoặc làm thay phần đồng đội.


## Tiến độ mới nhất — đã thực hiện ba phần, chờ review

Các ghi chú “chưa có T09/T12” ở trên là lịch sử. A: PR18 b852f93 runner38/38.
B: PR19 3be2ab5 G10 hồi quy46/46. C: bản ghép local27f7f2f đạt browser84/84,
route focused15/15,121/121 API,119HTML Nu0errors/11warnings và keyboard8targets.
Chi tiết nguồn/hash/ảnh/log ở t14-premerge/report.md. PR5 giữ Draft; không merge PR.
pa3 vẫn187c9b5, main a8d7717. Còn đồng đội review/merge PR18+19 rồi Trường chạy lại
nghiệm thu pa3 thực tế, cập nhật PR5 để đồng đội review. T15 thuộc Quân chưa đóng.


## Tiến độ02/12/2026 — nghiệm thu nguồn tích hợp hoàn tất

pa3 7143fcc đã có PR18/19; QA đồng bộ bằng a887878. G2/G10 và G1–G11 qua nguồn thật;
browser86/86, unit/Auth/mock24/24 và contract121/121/33/33PASS.16URL/48direct-F5,
111geometry/21mode, keyboard8targets,125renderedHTML Nu0errors/11warnings.
Xem t14-final/report.md; các ghi chú thiếuT09/T12 hoặc chờfix ở trên là lịch sử.
T14 đủ kỹ thuật để mở PR mới Ready; còn peer review/merge. T15 thuộc Quân.
