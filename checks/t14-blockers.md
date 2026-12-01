# T14 — Blocker cập nhật sau T12 (01/12/2026)

Nền `pa3` 187c9b5 đã có T07/T08/T10/T11/T12/T13. PR #5 vẫn Draft.
Kết quả, bước tái hiện và giới hạn đầy đủ: [t14-followup.md](t14-followup.md).
Các snapshot trước T12 trong log khác là lịch sử.

| ID | Trạng thái / bằng chứng | Người hoặc bước tiếp |
|---|---|---|
| QA-01 | Nền Auth/API/mock/G8 và T12 đã tích hợp | Không còn chờ bàn giao Việt |
| QA-02 | T09 PR #18 OPEN tại 059b0c7; chức năng đã thử đạt, pa3 vẫn thiếu G7/G9/TestPayment | Quân sửa runner gốc đang tranh chấp cổng, chạy lại rồi peer review/tích hợp |
| QA-03 | Tooling patch trên PR #5; audit 0 theo bằng chứng đã lưu, build/unit hiện tại PASS | Đồng đội review PR #5; chưa tự merge |
| QA-04 | pa3 vẫn có lỗi logout; PR18 đã kiểm chứng Tuấn → logout → Linh về /my-bookings, không 403 | Chờ PR18 qua review/tích hợp rồi kiểm tra lại trên pa3; không sửa G2 lần nữa nếu chưa có lỗi mới |
| QA-05 | 30 geometry + 15 real-mode cases và 2 keyboard cases đã có; HTML mới chưa Nu, full G1–G11 thiếu T09 | Trường tiếp tục sau tích hợp và sửa lỗi; không nhận T14 hoàn tất |
| QA-06 | Hủy GS-1021 nhưng vẫn thấy trong filter Đã đặt lịch; API chỉ còn GS-1022/1023 | Việt sửa cập nhật danh sách G10; ảnh/HTML/JSON và test FAIL đã lưu |

Lượt browser cuối: 62 nodes, 58 PASS, 4 FAIL do hai lỗi thật QA-04/QA-06 cùng hai test cha;
0 skip/cancelled. Build/unit PASS. Contract mới 121/121 ví dụ, 33/33 endpoint PASS.
Nguồn contract/mock/checker và mã client/src không đổi so với pa3 187c9b5.
Không gửi HTML mới ra ngoài, không auto-merge. Ghi chú quyền ghi: làm trong
`/tmp/GradStudio-qa` vì checkout gốc chỉ đọc ở phiên này; kết quả được push đúng nhánh QA.

Kế hoạch phối hợp ba phần hiện tại ở tasks/t14-plan.md; các con số 58/62 phía trên là lượt pa3 trước PR18. Lượt pre-merge PR18 đạt 63/65, chỉ G10 và test cha FAIL; không thay thế nghiệm thu pa3.
