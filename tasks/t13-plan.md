# T13 — G8 Staff

Nhánh bắt buộc: `feat/truong-g8-staff`, khởi tạo từ `origin/pa3`.
Ngày lập: 2026-11-28. Trạng thái: **Gate 2 đã đạt và merge pa3; chưa triển khai FE vì T07 chưa có**.
T04/PR #6 và T06/PR #3 đã merge pa3 ngày 2026-11-29; không viết lõi T07 thay Quân.

## Điều kiện bắt đầu

- T05 được review/merge vào pa3; contract 07-staff.md cố định trước FE.
- T04 được Việt hoàn thiện, T06 triển khai đủ và `node tools/contract-check.mjs` exit 0.
- T07 có AuthContext/useAuth, apiClient, ProtectedRoute, Layout, quy ước lỗi và route Staff.
- Stack Tailwind/react-hook-form được người phụ trách nền tảng cài và ghi FRONTEND.md; không tự thêm dependency.
- Nhánh sync pa3 bằng merge, không rebase/squash; xem git diff -- docs/api mock trước/sau mỗi prompt.

## Thiết kế màn hình

Giữ nhận diện trắng/xanh GradStudio, font hệ thống và spacing đang có. Màn hình một h1
“Công việc được giao”, bộ lọc ngày có label, danh sách việc cho biết khách/booking,
ngày/giờ/địa điểm/việc cần làm và trạng thái bằng chữ. Ở 360px xếp một cột, thao tác
ít nhất 44px; 768/1280px mở rộng theo nội dung, không che lỗi bằng overflow-x:hidden.
Không có link đổi vai; Staff đăng xuất rồi đăng nhập tài khoản khác qua T07.

## Các lát triển khai sau gate

| Lát | File/phạm vi | Tiêu chí hoàn thành | Xác minh |
|---|---|---|---|
| 1. Route/container | client/src/screens/StaffJobs.jsx và route được T07 công bố | Staff-only, lấy user/token từ AuthContext duy nhất; mở trực tiếp/F5 được | Mai/Tuấn truy cập, Customer/signed-out bị guard đúng |
| 2. Load/list | StaffJobs và component vừa đủ | GET /api/staff/jobs với date hợp lệ; dữ liệu khi nào/ở đâu/làm gì từ API; không request lặp | normal dữ liệu, slow loading, error+Retry không reload, empty rõ |
| 3. Status form | StaffJobs, react-hook-form | PATCH /api/staff/jobs/:id; đúng ba status, chỉ chuyển bước tiếp/no-op; render job response ngay | 400 map status, 403/409 có message, giữ input, disable in-flight |
| 4. Upload | StaffJobs và helper file nhỏ nếu cần | Một file JPEG/PNG 1–5242880 byte; FormData không tự set boundary; POST previews từ response | Sai type/0/5MiB+1 bị chặn trước network; 5MiB được gửi |
| 5. Accessibility | Screen/styles theo stack | label gắn input, errors aria-describedby/focus, pending aria-busy, status live region; một h1 | Bàn phím/Tab, tương phản 4.5:1, tap >=44px, không tràn ở ba width |
| 6. Verification/commit | tests, checks/, AI-LOG | build+preview; kiểm tra bốn mode và direct route; không sửa contract/mock để chữa FE | Chạy test phù hợp, xem DOM/console/network, ghi bằng chứng thật |

## API và dữ liệu

Chỉ ba endpoint đã có trong T05: GET jobs, PATCH job, POST booking previews.
GET gallery đã có contract T04; nếu cần cho màn phải tuân thủ quyền booking được phân công. Quyền sở hữu vẫn do mock
kiểm tra; FE chỉ hiển thị việc API trả, không hardcode Linh/Mai/Tuấn trong screen.
apiClient phải parse 400 theo field từ error.fields; caller giữ giá trị file/status sau lỗi.
Chọn file mới xóa lỗi cũ; không auto retry upload POST khi kết quả không rõ.
Không thêm login/auth adapter riêng chỉ để màn G8 chạy khi T07 chưa có.

## Test cases tối thiểu

- GET thất bại rồi Retry thành công không document reload; mỗi lần chỉ một request chờ.
- Mai chỉ thấy việc Mai; Tuấn chỉ thấy việc Tuấn; ID job của người khác bị từ chối.
- Đang thực hiện → Hoàn thành cập nhật đúng response; gửi trùng bị disable.
- PNG/JPEG, file rỗng, sai MIME/extension, đúng biên và vượt biên; message ngay field file.
- Browser refresh trên route Staff, sign-out xóa context; không có console error.
- Đọc rendered HTML để Nu kiểm tra, không kiểm định index.html rỗng của Vite.

## Hiện trạng

Chỉ có kế hoạch này trên nhánh T13. Chưa tạo StaffJobs.jsx, chưa đổi route, chưa chạy
build/browser cho G8 và chưa ghi T13 hoàn tất. T06 đã đạt 121/121 ví dụ strict-values,
33/33 endpoint và 24/24 HTTP tests; PR #3 MERGED 597ba56. Fetch mới nhất không có
feat/quan-core-auth; client hiện chỉ có PA#2, chưa có AuthContext/apiClient/ProtectedRoute.
client/package.json chưa có Tailwind hoặc react-hook-form. Cần T07 trước tích hợp G8.


## Bàn giao API sau T06 — 2026-11-29

- Mock đủ T03/T04/T05 trên pa3; GET /api/staff/jobs lọc ngày, response jobs đầy đủ;
  PATCH trả job để cập nhật tại chỗ. Token Mai/Tuấn dùng lại sau restart.
- apiClient T07 phải gửi Bearer, hỗ trợ FormData không ép Content-Type JSON,
  giữ error.fields để map status/file; không tự động retry POST upload.
- Upload client: đúng một JPEG .jpg/.jpeg hoặc PNG .png, MIME/extension khớp,
  1–5242880 byte. Server còn kiểm tra tên 1–100 ký tự và cấm path/control theo 07.
- UI không suy ra công việc chụp của người khác từ danh sách việc riêng của Mai;
  lỗi điều kiện upload 409 do server trả phải hiển thị rõ và giữ file/input.
- Chờ interface Auth/useAuth/apiClient và route cụ thể từ T07 rồi thực hiện từng lát
  trên nhánh này, build/browser thật trước chuyển PR #4 khỏi draft.


## Triển khai sau T07 — 2026-12-01

T07/PR #9 đã merge 24d5747 sau review head 18cb146, build và 28 browser cases PASS.
Người dùng cho phép thêm Tailwind vào build và ghi FRONTEND.md.

1. Ghi checkpoint kế hoạch/log/prompt; test RED cho validation file/date và bước trạng thái.
2. Cài Tailwind + Vite plugin được duyệt, lock version và tài liệu; giữ theme hiện hữu,
   không bật Preflight để reset các màn khác. Không sửa contract/mock.
3. Helper/API theo T05, apiClient T07 FormData/Bearer, hook load jobs/date có abort/Retry.
4. StaffJobs tại /staff: h1, list công việc từ API, form status/upload bằng react-hook-form.
   Tách JobCard/form thành phần, cập nhật từ response, giữ file khi lỗi, chặn submit đôi.
5. Test logic rồi browser production preview: Mai/Tuấn/role guard, status và file hợp lệ/
   sai MIME/extension/empty/5MiB/+1, loading/error Retry/empty, direct/F5, 360/768/1280,
   keyboard, DOM/Nu. Dùng seed/API thật để tạo GS-1024, không hardcode screen data.
6. Review diff docs/api/mock rỗng, build/dist, full contract checker trên mock mới, log
   bằng chứng; push/update PR #4, ready/merge commit khi đủ. QA tiếp tục đúng nhánh T14.

Thiết kế theo GradStudio hiện hữu: trắng/xanh, danh sách theo ngày và từng việc,
header rõ người dùng/role, ngày-giờ/khách/địa điểm dễ quét; trạng thái bằng chữ.
360px một cột, nhóm chi tiết gọn; >=768px các field công việc thành lưới; controls >=44px.
Màn không cần ảnh hero hoặc dữ liệu trang trí; preview chỉ từ response upload.


## Kết quả thực hiện — cập nhật mới nhất 2026-12-01

Đã triển khai đầy đủ G8 theo kế hoạch sau T07, Tailwind được người dùng duyệt.
Các mục chờ T07/Gate 2 ở kế hoạch ban đầu phía trên là lịch sử đã được giải quyết.
29 test logic/mock, 21 browser và 1 keyboard/typography PASS; 6 rendered HTML Nu 0 lỗi,
checker strict 121/121, 33/33, exit 0; build cuối đã tạo dist.
Xem tasks/t13-todo.md và checks/t13-review.md cho trạng thái nghiệm thu hiện tại.
