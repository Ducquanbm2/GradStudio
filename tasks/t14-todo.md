# Checklist T14

- [x] Tạo đúng nhánh QA từ pa3.
- [x] Chuẩn bị kế hoạch và checks/qa-matrix.md với tiêu chí đo được.
- [x] T04/T06 đã merge; full checker T06 exit 0, 121/121 ví dụ, 33/33 endpoint.
- [ ] T07–T13 được tích hợp; FRONTEND.md có bảng route thật.
- [x] Build baseline và preview HTTP proxy catalogue/ảnh với mock sạch, source client/dist không đổi.
- [ ] Phiên browser chặn mạng ngoài và UI đầy đủ G1–G11.
- [ ] Direct URL/F5/login-return/role guard/NotFound cho mọi route thật.
- [ ] G1–G11 liên hoàn, payment success/fail, booking GS-1024.
- [ ] Bốn modes, token cũ sau restart, Retry không reload, không double submit.
- [ ] 360/768/1280px: không overflow, tap 44px, label/focus/semantic/contrast.
- [ ] Rendered HTML Nu 0 lỗi và console 0 lỗi, có output thật.
- [x] Đối chiếu bằng chứng full checker PASS trên seed sạch từ T06; source mock/contract sau merge giữ nguyên.
- [x] Sửa audit trên PR #5: exit0/total0, build/tests/Auth/G8/Nu hồi quy PASS.
- [ ] Người khác review/merge patch; không tự merge hoặc bật auto-merge.
- [ ] Chủ màn sửa lỗi, QA tái kiểm tra, commit bằng chứng/AI-LOG.

Các mục PASS có bằng chứng T06/build/proxy cụ thể; không suy diễn UI, browser hoặc T14 hoàn thiện từ kết quả nền.


Cập nhật 2026-12-01: T07/G8 đã merge. G8 đã qua 21 browser + keyboard, Auth28,
29 tests và Nu6; các ô kiểm thử **toàn app** vẫn chưa tick vì thiếu màn.
Chỉ push/cập nhật PR #5 để đồng đội review; main giữ PA#2.


## Lượt tiếp tục sau T12

- [x] Đọc tiến độ GitHub: pa3 187c9b5; T12 MERGED, T09 PR17 CLOSED/unmerged.
- [x] Đồng bộ T12 vào nhánh QA cá nhân và giữ log/prompt hai phía.
- [x] Bổ sung chống gửi đôi G3, đủ bốn filter G4 và từ chối G6.
- [x] Kiểm tra G10/G11 và route/F5/role/mode/viewport trên source tích hợp.
- [x] Lưu lỗi sản phẩm và sửa lỗi bộ test nếu có, không hạ assertion.
- [x] Build/unit/browser/contract mới và cập nhật ma trận; PR #5 tiếp tục Draft khi bàn giao.
- [ ] Chờ T09 và G2; không đánh dấu full T14 hoàn tất.

Lượt browser cuối 58/62 nodes PASS; G2 và G10 còn lỗi. Hai test cha cũng FAIL.
Build/unit/contract mới PASS; HTML mới chưa Nu. Xem checks/t14-followup.md.


## Ba phần sau PR #18 — checklist triển khai

### A — Quân, PR #18
- [ ] Sửa riêng script test:browser để chạy file tuần tự, giữ phiên bản dependency.
- [ ] Nếu tái hiện cleanup lỗi, dùng helper đã có trong QA cho suite liên quan.
- [ ] Chạy chính lệnh npm browser exit0 và unit/auth; giữ log và kiểm tra tự thoát.
- [ ] Cập nhật tài liệu/log/prompt/PR18; đồng đội review và tích hợp.

### B — Việt, sửa G10
- [ ] Lưu RED: hủy GS-1021 trong Đã đặt lịch, danh sách còn sai.
- [ ] Merge đúng booking, áp lại filter hiện hành, cập nhật count; giữ chi tiết hủy.
- [ ] Kiểm tra Tất cả, Đã hủy, last-item empty, lỗi 400/409/500/mạng và đổi filter khi pending.
- [ ] GREEN + hồi quy đổi lịch/finalLink, build/dist và log/prompt.
- [ ] Push nhánh T12 và mở PR sửa mới vào pa3 cho đồng đội review.

### C — Trường, T14
- [ ] Chuẩn bị QA pre-merge trên nguồn riêng và kiểm tra G2/G10; ghi hash thật.
- [ ] Chuẩn bị Nu Linux cục bộ từ release chính thức, không gửi HTML ra ngoài.
- [ ] Sau hai PR được review/tích hợp: đồng bộ pa3 vào fix/qa-integration, giữ runner + tooling patch.
- [ ] Luồng G1–G11 trên mock mới, GS-1024/cọc/thanh toán/Staff/gallery/receive/settings.
- [ ] Routes/direct/F5/query/hash/role/401/403/404 và mọi mode cho các màn.
- [ ] Responsive, bàn phím, label/heading/contrast và Nu mới 0 errors.
- [ ] Lệnh browser gốc + unit + fresh contract checker PASS, không skip/treo.
- [ ] Lưu manifest/bằng chứng, cập nhật QA matrix/blocker/status/log/prompt và dist.
- [ ] Push/cập nhật PR5; đồng đội review/merge, bàn giao Quân T15.
