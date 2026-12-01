# Review PR #11 — T13/G8 Staff

Ngày: 2026-12-01. Kết luận: **cần chỉnh sửa trước khi merge**.
Head được review: `77c665e3b3ff73ff535f76ee5bb4daa8d8dd5986`.
Base thật origin/pa3: `bd71c0541260bc5d81ba57f1bf41ffcef1428b3e`.
Không submit approval/review lên GitHub và không merge PR. Báo cáo này là AI review,
không thay thế việc đồng đội review phần Trường.

## Hai điểm cần xử lý

### [P1] Diff trên GitHub chưa thể hiện phần G8 cần review

GET pulls/11/files và gh pr diff 11 --name-only đều chỉ có 14 file tài liệu/bằng chứng,
không có client/. API PR vẫn báo base.sha 95da6d5 dù refs/heads/pa3 đã là bd71c05.
Trong khi đó Git local và compare API theo hai SHA bd71c05...77c665e trả đúng full
G8, gồm 19 file client/FRONTEND, merge-base 05376b3. Nghĩa là code G8 có trên nhánh,
nhưng danh sách Files changed của PR tại thời điểm kiểm tra chưa cho reviewer thấy nó.
Không khẳng định nguyên nhân cache/nền tảng khi chưa có bằng chứng.

Cần đồng bộ pa3 vào nhánh G8 bằng merge, kiểm tra lại Files changed trên GitHub phải
có StaffJobs.jsx, các form/hook/API và dependency/dist rồi mới bàn giao review đầy đủ.
Không force-push hoặc merge PR để chữa việc hiển thị diff. Thông báo trước rằng PR
đã có full diff mới được chứng minh bằng Git local/compare theo SHA; kết luận đó
chưa chính xác với diff PR do GitHub đang trả về. Tài liệu ở
`tasks/t13-review-recovery.md:98–100` trên head được review cũng cần đính chính.

### [P2] Lỗi 400 của bộ lọc ngày bị mất thông báo theo field

Vị trí: client/src/staff/useStaffJobs.js:19–22, StaffJobs.jsx:12–13.
Contract 07-staff cho GET jobs trả 400 với error.fields.date. Rubric yêu cầu map lỗi
400 về từng field. Hook chỉ giữ reason.message nên lỗi riêng cho date không tới
react-hook-form; màn chỉ hiện lỗi tải danh sách chung.

Đã tái hiện trên Chrome/preview bằng fixture phản hồi 400 đúng error shape, sau khi
nhập ngày 2026-10-24 và bấm Áp dụng ngày. Đây là phản hồi được mô phỏng, không phải
mock normal tự từ chối ngày hợp lệ. Kết quả: date được giữ, nhưng aria-invalid=false,
không có #staff-date-error, thông báo error.fields.date không xuất hiện. Ca kiểm tra
bổ sung thất bại đúng ở kỳ vọng map field. Baseline 21 ca không phủ tình huống này.

Cần giữ error.fields ở hook và map fields.date qua setError('date', ...). Giữ lỗi
chung/Retry cho lỗi mạng/500; không sửa contract/mock để che lỗi. Khi sửa cần thêm
ca hồi quy 400 date, kiểm tra thông báo liên kết với input và giữ ngày đã chọn.

## Đối chiếu yêu cầu và kết quả

| Hạng mục | Kết quả review |
|---|---|
| Nhánh/base | feat/truong-g8-staff → pa3 đúng; diff GitHub còn vấn đề P1 |
| Contract-first | T05 b969e15, mock 8188de8 trước FE 94a5c20; giữ nguyên API/mock/checker |
| G8 Mai/Tuấn khi nào/ở đâu/làm gì | PASS trên browser, dữ liệu từ API và đúng scope role |
| Status cập nhật từ response | PASS, giữ input/map 400 status và pending disable |
| Preview JPEG/PNG/giới hạn 5 MiB | PASS, sai loại/rỗng/quá cỡ bị chặn client, đúng biên được upload |
| Upload 400/preview/gallery | PASS, giữ file/map file error, response preview và gallery có ảnh mới |
| Loading/error+Retry/empty/slow | PASS, Retry không reload và không gọi lặp trong các ca đã chạy |
| Form ngày 400 field | FAIL, P2 |
| Auth/direct URL/F5/role | PASS các ca G8 đã chạy; không chứng minh toàn app |
| 360/768/1280, tap, chữ/focus | PASS các ca đã chạy; xem ảnh 360/1280 bằng mắt |
| Tailwind | Đã có consent, 4.3.5 khóa version, build nội bộ, không CDN |
| Lịch sử/prompt/log | Giữ lịch sử; PR10 merged chỉ theo ngoại lệ được người dùng yêu cầu |

Các lượt mới trên đúng head: npm ci từ lock/cache, build PASS và dist khớp byte;
29/29 logic/mock tests; 21/21 browser G8 + 1 keyboard/typography PASS, không runtime
exception; full strict contract 121/121 examples, 33/33 endpoint, fails0. Mutation
biên > thành >= trong bản sao bị unit test bắt, nguồn repo không bị thay đổi.
Ca 400 date là kiểm tra bổ sung FAIL và là lý do không kết luận tất cả yêu cầu form đạt.

Bằng chứng mới đầy đủ trong /tmp/pr11-review-* của phiên kiểm tra; tóm tắt và fixture
không chứa token ở checks/review-pr11-evidence.json. Lưu build/test logs kèm báo cáo.
Mọi số PASS ở đây thuộc lượt mới, riêng Nu được phân biệt rõ phía dưới.

## Giới hạn

- Theo lựa chọn người dùng, dùng bằng chứng Nu cũ: six rendered HTML, errors0 tại
  checks/t13-browser/nu-summary.json. Client/FRONTEND/dist của head được review khớp
  byte với f7b7c4c đã chạy Nu. Không tuyên bố có lượt Nu mới.
- Lượt định gửi HTML sang validator.w3.org bị automatic approval review chặn vì cần
  đưa nội dung trang ra ngoài. Chưa gửi payload; không thử đường khác. Người dùng
  chọn dùng bằng chứng cũ và không gửi HTML ra ngoài; tuân thủ lựa chọn này.
- Vite/esbuild/postcss/nanoid cũ có sẵn trên base; PR11 không tạo các version đó.
  Bản vá audit ở PR5 vẫn chưa merge, cần giữ trong checklist tích hợp; không gán
  lỗi nền này thành lỗi mới của G8 hoặc nhận PR11 đã có audit0.
- T14/full G1–G11, các màn còn thiếu và T15 chưa được nghiệm thu bởi review này.

Nguồn yêu cầu: đã đọc lại cả bốn tab Google Sheets, gồm T13/G8 (PA3 dòng15),
rubric field errors (dòng6), responsive (dòng8) và Git/contract-first. Không sửa Sheets.
https://docs.google.com/spreadsheets/d/1yDb5uvPRxbvovV8vPHEQdtYlg53WhhGhvAQGVrS2eJo/edit?gid=1323763214
