# T14 — Blocker cập nhật sau T12 (01/12/2026)

Nền `pa3` 187c9b5 đã có T07/T08/T10/T11/T12/T13. PR #5 vẫn Draft.
Kết quả, bước tái hiện và giới hạn đầy đủ: [t14-followup.md](t14-followup.md).
Các snapshot trước T12 trong log khác là lịch sử.

| ID | Trạng thái / bằng chứng | Người hoặc bước tiếp |
|---|---|---|
| QA-01 | Nền Auth/API/mock/G8 và T12 đã tích hợp | Không còn chờ bàn giao Việt |
| QA-02 | T09 PR #17 CLOSED, chưa merge; pa3 thiếu G7/G9/TestPayment | Quân hoàn thiện và đưa qua review/tích hợp |
| QA-03 | Tooling patch trên PR #5; audit 0 theo bằng chứng đã lưu, build/unit hiện tại PASS | Đồng đội review PR #5; chưa tự merge |
| QA-04 | Tuấn login từ deep link Staff → logout → Linh vào /staff và 403 | Quân sửa T07/T08; giữ test FAIL và chạy lại |
| QA-05 | 30 geometry + 15 real-mode cases và 2 keyboard cases đã có; HTML mới chưa Nu, full G1–G11 thiếu T09 | Trường tiếp tục sau tích hợp và sửa lỗi; không nhận T14 hoàn tất |
| QA-06 | Hủy GS-1021 nhưng vẫn thấy trong filter Đã đặt lịch; API chỉ còn GS-1022/1023 | Việt sửa cập nhật danh sách G10; ảnh/HTML/JSON và test FAIL đã lưu |

Lượt browser cuối: 62 nodes, 58 PASS, 4 FAIL do hai lỗi thật QA-04/QA-06 cùng hai test cha;
0 skip/cancelled. Build/unit PASS. Contract mới 121/121 ví dụ, 33/33 endpoint PASS.
Nguồn contract/mock/checker và mã client/src không đổi so với pa3 187c9b5.
Không gửi HTML mới ra ngoài, không auto-merge. Ghi chú quyền ghi: làm trong
`/tmp/GradStudio-qa` vì checkout gốc chỉ đọc ở phiên này; kết quả được push đúng nhánh QA.
