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
