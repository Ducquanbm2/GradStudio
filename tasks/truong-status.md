# Trạng thái phần việc Trần Nhật Trường — 01/12/2026, sau T12

| Task | Nhánh | PR vào pa3 | Trạng thái |
|---|---|---|---|
| T05 | docs/truong-contract-staff | #2 | Đã merge; hoàn tất contract Staff/Notifications |
| T06 | feat/truong-mock-server | #3 | Đã merge; checker mới 121/121, 33/33 PASS |
| T13/G8 | feat/truong-g8-staff | #12 | Đã merge bởi đồng đội; giữ bằng chứng G8 |
| T14/QA | fix/qa-integration | #5 | Draft; đã bổ sung G3/G4/G6, routes/modes/G10/G11; còn hai lỗi sản phẩm và T09 |

## Nhóm và phụ thuộc

- Việt: T04/T10/T11/T12 đã merge; T12 PR #16 vào pa3 tại 187c9b5.
- Quân: T09 có nhánh feat/quan-g7-g9-payment nhưng PR #17 CLOSED/unmerged ở lần
  kiểm tra; pa3 chưa có MyBookings/BookingGallery/TestPayment. T15 thuộc Quân.
- Lỗi G2 QA-04 cần Quân sửa. Lỗi G10 QA-06 (filter sau hủy) cần Việt sửa.
- PR #5 chỉ do đồng đội review/merge; không bật auto-merge hoặc merge vào main.

## Kết quả QA mới

- Build và 4 file validation + Auth routing PASS. Contract 121/121, coverage 33/33 PASS.
- Browser 62 TAP nodes: 58 PASS, 4 FAIL (hai lỗi thật và hai test cha); không skip.
- G3 chống gửi đôi, G4 bốn filter, G6 từ chối/đồng ý đã có bằng chứng.
- 30 phép đo cho 10 route/3 widths; 15 ca real-mode; G10/G11 có ảnh/HTML và Tab/focus.
- HTML mới chưa Nu, full G7/G9/G1–G11 chưa nghiệm thu. Không dùng Nu cũ thành kết quả mới.
- Chi tiết duy nhất để bàn giao: checks/t14-followup.md; ma trận: checks/qa-matrix.md.

## Quy tắc bàn giao

PR #10 trước đây được merge theo chỉ dẫn riêng; #11 đóng; #12 đã được đồng đội merge.
Trong lượt tiếp tục này chỉ đồng bộ pa3 vào nhánh QA cá nhân, không merge bất kỳ PR nào.
Checkout viết được: /tmp/GradStudio-qa; checkout gốc được giữ nguyên do quyền chỉ đọc.
