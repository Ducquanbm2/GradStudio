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


## Ba phần sau PR #18 — kết quả triển khai

### A — Quân, PR #18
- [x] Sửa script test:browser tuần tự, giữ dependency.
- [x] Sửa cleanup Chrome/profile/server; chờ đúng reminder, không giảm assertion.
- [x] Lệnh npm browser38/38, unit/Auth PASS và tự thoát.
- [x] Push b852f93 và cập nhật log/prompt/PR18.
- [ ] Đồng đội review/merge vào pa3.

### B — Việt, PR #19
- [x] Lưu RED hủy GS-1021 vẫn còn trong Đã đặt lịch.
- [x] Merge response +filter/count hiện hành; giữ detail khi phù hợp.
- [x] All/cancelled/last-item empty/400/409/500/network và pending filter/selection.
- [x] GREEN10/10, hồi quy46/46, build/dist/log/prompt.
- [x] Push3be2ab5 đúng nhánh T12 và mở PR19 vào pa3.
- [ ] Đồng đội review/merge vào pa3.

### C — Trường, T14
- [x] Bản ghép pre-merge riêng local27f7f2f; G2/G10 GREEN, manifest hash thật.
- [x] Nu Linux chính thức chạy cục bộ,119HTML0errors/11warnings.
- [x] Full journeyG1–G11 một mock sạch: GS1024/payment/staff/gallery/receive/settings.
- [x] 14routes/21modes/105geometry, role/401/403/404 và keyboard bổ sung.
- [x] Browser84/84, focused15/15, unit/Auth/mock/contract PASS, không skip/treo.
- [x] Bằng chứng, ma trận, blocker/status/log/prompt; build riêng nguồn QA.
- [ ] Sau PR18/19 tích hợp: đồng bộ pa3 mới, chạy lại acceptance và build/dist đúng nguồn.
- [ ] PR5 được đồng đội review/merge; bàn giao T15 cho Quân sau nghiệm thu.

Các mục chưa tick ở đầu tài liệu là gate nghiệm thu trên pa3 chính thức.
Không coi kết quả pre-merge là đã hoàn thành T14; PR5 giữ Draft.
