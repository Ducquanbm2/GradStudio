# Checklist T14 — hoàn thiện kỹ thuật, chờ peer review (02/12/2026)

Nguồn nghiệm thu: pa3 7143fcc, merge vào QA bằng a887878; chi tiết checks/t14-final/report.md.

- [x] Đọc lại bảng phân công/rubric và giữ đúng nhánh fix/qa-integration.
- [x] T07–T13 tích hợp; giữ source ứng dụng/contract/mock/checker khớp pa3.
- [x] Merge pa3 vào QA; giữ AI-LOG/brief cả hai phía, PA2 nguyên vẹn, prompt liên tục.
- [x] Cài đúng lock QA, audit0 và build/dist đúng nguồn.
- [x] G1–G11 liên hoàn trên mock sạch, GS1024/cọc fail-success/staff/gallery/receive/G11.
- [x] Tái kiểm tra G2logout và G10filter/count/late-response sau PR18/19.
- [x] Bốn MOCK_MODE, Retry không reload, token qua restart, chống gửi đôi và giữ input.
- [x] Mọi route khai báo gồm2alias:16URL/48lượt direct và F5 ở360/768/1280.
- [x] Query/hash, role guards,401/403/404 và unknown path.
- [x] 111phép đo:0overflow, tap44px, font16px, label/alt/heading/landmarks/contrast.
- [x] Bàn phím G10/G11 và8targets G7/payment/gallery.
- [x] 0runtime/console error; Nu125renderedHTML +dist/index0errors,11warnings có output.
- [x] Browser86/86, unit5file/Auth1file, mock24/24, contract121/121/33/33PASS.
- [x] Sửa race của chính bộQA, lưu cả log RED và GREEN; không skip/hạ assertion.
- [x] Manifest/hash, ảnh/HTML/log, matrix/blockers/status/FRONTEND/AI-LOG/brief đầy đủ.
- [ ] Đồng đội review/merge [PR #20](https://github.com/Ducquanbm2/GradStudio/pull/20); không tự merge hoặc bật auto-merge.

Phần kỹ thuật T14 đã xong; nhóm chấp nhận sau review. T15 thuộc Quân.
Các mốc FAIL/pre-merge cũ được giữ ở checks/t14-followup.md, t14-premerge và Git history.
