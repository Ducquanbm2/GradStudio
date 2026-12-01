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
