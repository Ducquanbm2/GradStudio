# T14 — QA tích hợp

Nhánh bắt buộc: `fix/qa-integration`, khởi tạo từ `origin/pa3`.
Ngày lập: 2026-11-28. Trạng thái: **đã lập kế hoạch, chưa QA app PA#3 đầy đủ**.

## Điều kiện bắt đầu

T04/T06 đủ contract/mock và full checker exit 0; T07–T13 được tích hợp vào pa3;
FRONTEND.md có bảng routes thực tế cùng tài khoản demo; không đoán path/import/interface.
T04 và T06 đã merge pa3; Gate 2 API đã đạt. T07–T13 còn thiếu nên không viết lại màn/lõi của thành viên khác để vượt gate.

## Quy trình

1. Sync pa3 vào nhánh QA bằng merge; không rebase/squash. Commit mốc sạch và ghi git log.
2. Build client, chạy vite preview với proxy /api và mock mới khởi động. Chặn mạng ngoài
   trong phiên browser test riêng; không thay cấu hình mạng/hạ bảo mật máy người dùng.
3. Mở từng route FRONTEND.md trực tiếp và F5 ở 360/768/1280px cho đúng role; kiểm tra
   signed-out redirect và quay lại route, sai role, NotFound, sign-out context.
4. Chạy luồng G1–G11 theo checks/qa-matrix.md với dữ kiện GS-1024, payment success/fail.
5. Restart mock cho normal/slow/error/empty; giữ token cũ để Retry. Không reload trang khi Retry;
   kiểm tra không request lặp và không submit hai lần.
6. Đo overflow thực từ DOM, tap target >=44px ở 360px, text >=16px, contrast >=4.5:1,
   landmarks/heading/label/focus. Dùng a/Link để điều hướng, button để hành động.
7. Lấy outerHTML sau React render cùng doctype; chạy Nu HTML Checker, giữ output thật 0 lỗi.
8. Chạy full contract-check trên seed sạch, lưu JSON/log gốc; tuyệt đối không bỏ endpoint/ví dụ để xanh.
9. Ghi issue theo màn/người phụ trách, tái kiểm tra sau khi họ sửa. Chỉ sửa lỗi trong phạm vi được giao;
   mọi thay đổi contract phải Changes trước mock rồi FE.
10. Commit bằng chứng và AI-LOG; báo rõ phần chưa kiểm thử. Không tự merge main/nộp zip (T15 của Quân).

## Lệnh dự kiến khi gate đạt

Từ root chạy `node mock/server.mjs`; trong client/ chạy `npm ci`, `npm run build`,
`npx vite preview`; root chạy `node tools/contract-check.mjs --base http://localhost:3001`.
Không chạy npm install cho mock. Giữ file dist theo quy định bài; loại node_modules khi T15 đóng gói.

## Acceptance criteria

- G1–G11 liên hoàn qua link/button thật, dữ liệu/API/status đúng, payment đủ cả hai kết quả.
- Các route direct/F5 qua ba widths, không console error/W3C error/tràn ngang, tap >=44px.
- Bốn modes cho UI có loading/error+Retry/empty, dữ liệu cập nhật từ response và không reload.
- contract-check đầy đủ PASS; bằng chứng có route/role/mode/viewport/build commit để tái kiểm tra.

## Bằng chứng phải lưu

Ảnh full-page theo screen-width-mode; console/network/request log không có token/password;
HTML đã render và kết quả Nu; JSON/log contract-check; bảng vấn đề với owner và trạng thái tái kiểm tra.
T06/PR #3 đã merge, bằng chứng API đủ Gate 2 nhưng không chứng minh QA UI đã đạt.

## Hiện trạng

Nhánh này chỉ chuẩn bị kế hoạch và ma trận. Các file checks/production-qa.txt,
validator-* và screenshots/ đang có từ PA#2 không chứng minh T14 đã đạt.
Chưa chạy G1–G11/viewport/browser/Nu cho PA#3 vì app chưa tích hợp; không ghi số lỗi bằng 0.


## Tiến độ 2026-11-29

- [x] Merge pa3 vào fix/qa-integration bằng da1715c, giữ log và plan/todo đầy đủ.
- [x] Kiểm tra source mock/docs/api/checker không đổi từ bản T06 đã nghiệm thu.
- [x] Build baseline sau npm ci đúng lock, ignore-scripts; không thêm dependency.
- [x] Preview HTTP smoke cho proxy catalogue/asset normal, server đã tắt sau test.
- [x] Audit hiện hữu, ghi issue/reachability và bàn giao owner, không chạy fix --force.
- [ ] T07 và toàn bộ màn PA#3 có thật; FRONTEND.md có routes thực tế.
- [ ] G1–G11 qua browser, bốn modes, ba viewport, direct/F5/auth/Retry.
- [ ] Console/geometry/accessibility/Nu rendered HTML có bằng chứng PASS.

Build baseline PASS không thay thế acceptance toàn app. PR #5 vẫn draft.
Các blocker cụ thể và lịch kiểm tra lại tại checks/t14-blockers.md.


## Tiếp tục QA sau T07/G8 — 2026-12-01

T07 MERGED 24d5747, T13/G8 MERGED 95da6d5; đồng bộ đúng nhánh QA bằng merge commit.
Các ghi chú chờ T07/T13 cũ là lịch sử. Full G1–G11 vẫn chờ các màn còn lại của Quân/Việt.

1. Giữ bằng chứng review T07 và T13 đã hoàn tất, ghi mốc merge/prompt vào log.
2. Xử lý QA-03: Vite 7.3.1 → 7.3.8 (bản vá cùng major, npm audit đề xuất),
   đã đọc changelog chính thức và metadata Node 20.19+/22.12+, Vite cho phép esbuild0.28.
   Cập nhật các transitive nanoid/postcss/source-map-js/esbuild trong khoảng semver hiện hữu,
   không audit fix --force, không thêm direct package/override hoặc sửa contract/mock.
3. Build + test29 + G8/browser, Auth hồi quy trên lock mới; npm audit exit0 mới đóng QA-03.
4. Update dependency/runs trong FRONTEND.md, checklist/blockers/PR #5 đúng tiến độ;
   giữ draft cho tới đủ G1–G11, main PA#2 nguyên trạng.


## Quyền merge cập nhật — 2026-12-01

Theo chỉ dẫn mới: phần Trường chỉ hoàn thiện → kiểm tra → push → PR,
**người khác review và merge**. Không tự merge PR cá nhân hoặc bật auto-merge.
T07/PR #9 và G8/PR #4 đã merge trước chỉ dẫn này; báo rõ trong status/log,
không tự rewrite/revert lịch sử chia sẻ. PR #5 giữ OPEN/Draft khi còn G1–G11 chưa đủ.


## Kết quả QA có thể thực hiện ngày 2026-12-01

QA-01 đã giải quyết, QA-03 được sửa trên nhánh QA (npm audit0), QA-02 còn mở.
Build +29 test, Auth28, G8(21+keyboard) PASS sau lock mới, 6 rendered HTML Nu0.
Bằng chứng t14-patched-*, t14-auth-regression.json, t14-g8-regression/; full G1–G11
chưa đủ màn nên PR #5 giữ draft và chờ người khác review/merge, không auto-merge.


## Lượt tiếp tục 01/12/2026 — QA các phần đã tích hợp

Nền: `origin/pa3` `187c9b5` (T12/PR #16 đã merge); nhánh `fix/qa-integration`.
Checkout làm việc: `/tmp/GradStudio-qa` vì workspace được cung cấp không tồn tại,
checkout gốc ở `Web/main_project/GradStudio` chỉ đọc trong phiên hiện tại.
PR T09 #17 CLOSED, chưa merge; không đưa code chưa duyệt của T09 vào nhánh QA.

| Bước | Công việc và tiêu chí | Bằng chứng / phụ thuộc |
|---|---|---|
| 1 | Đồng bộ T12 vào nhánh QA cá nhân, giữ toàn bộ log và prompt hai phía | Merge commit `6203ece`, không merge PR vào pa3 |
| 2 | G3: trì hoãn request tạo hội thoại, gửi hai lần qua UI, xác minh đúng một request và một hội thoại | Browser test; không thay mock/contract |
| 3 | G4: thử đủ bốn filter, đối chiếu danh sách API và URL, không tải lại trang | Browser test trên seed thật |
| 4 | G6: khách từ chối qua UI, trạng thái Đang tư vấn, Admin không thể tạo booking; giữ ca đồng ý cũ | Browser + API hậu kiểm |
| 5 | G10/G11: chạy test sẵn có; thêm route/F5/role/viewport/normal/slow/error/empty với mock thật; tái hiện lỗi bộ lọc nếu có | Kiểm tra code đã merge; lỗi màn giao chủ task |
| 6 | Khắc phục lỗi dọn tài nguyên của test nếu tái hiện; không che assertion lỗi sản phẩm | Giữ log thất bại và log sau sửa test |
| 7 | Build, unit, browser suite và contract trên mock mới; lưu giới hạn HTML/Nu | Không gửi HTML ra ngoài theo chỉ dẫn trước |
| 8 | Review diff, cập nhật ma trận/blocker/status/AI-LOG và PR #5; push nhánh cá nhân | PR tiếp tục Draft, reviewer khác merge |

Phần chờ: T09/G7/G9 và lỗi G2 của Quân; full G1–G11 và T15 chưa nghiệm thu.
Không báo đạt contrast, Nu hoặc toàn bộ accessibility nếu chưa đo được.

Kết quả lượt này: bước 1–7 đã thực hiện trong phạm vi code có sẵn; build/unit/contract
PASS, browser 58/62 TAP nodes PASS do lỗi G2/G10. 30 geometry, 15 mode, 2 keyboard
cases đã lưu. Nu mới chưa chạy theo giới hạn không gửi HTML ra ngoài. Bước bàn giao
và PR cập nhật theo checks/t14-followup.md; full T14 còn chờ T09 và hai bản sửa.
