# Review T07 — 2026-12-01

PR: https://github.com/Ducquanbm2/GradStudio/pull/8
Head đã fetch/kiểm tra: 77efd41170d21293967d852ab44298e5235dd5bb. Base pa3 597ba56.
Kết luận: **cần sửa trước merge**. Chỉ review, không sửa source T07, merge hoặc gửi comment GitHub.

## Findings theo mức ưu tiên

### [P1] Lỗi xác minh phiên 500 bị xử lý thành đăng xuất, không có Retry

Vị trí: client/src/context/AuthContext.jsx:68–70; effect còn phụ thuộc clearSession tại dòng 76.
Mọi lỗi getMeApi đều clearSession(false), gồm 500 hoặc lỗi mạng, xóa user/token/storage.
Browser thật: login Mai ở normal, đổi mock sang error, F5 / → header mất tên Mai và
nút đăng xuất, không hiện lỗi/Retry. Đăng nhập khi mode error: POST login 200, sau đó
GET /api/auth/me 500 và bị đưa lại /login. Mode error cố ý miễn login để kiểm tra các
trạng thái lỗi/Retry; hành vi này chặn kiểm thử các màn đã đăng nhập và làm mất phiên
hợp lệ khi server lỗi tạm thời. Request log còn cho thấy /me gọi lại khi chuyển route.

Đề nghị: phân biệt 401 với lỗi mạng/5xx; chỉ vô hiệu hóa phiên khi xác thực thật sự
không hợp lệ hoặc user logout. Khi chưa xác minh được phiên, giữ token nhưng chặn nội
dung cần xác thực bằng state lỗi + Retry; không bỏ qua guard. Tách vòng đời khôi phục
phiên khỏi callback đổi theo điều hướng để tránh kiểm tra lại không cần thiết.

### [P2] Logout thất bại tạo Promise rejection chưa xử lý

Vị trí: client/src/components/Layout.jsx:31–34; AuthContext.jsx:90–96.
logoutApi reject khi server 500; finally xóa phiên nhưng vẫn truyền rejection lên
handleLogout. handleLogout cũng chỉ finally, không catch. Browser normal login Thảo,
đổi mock error rồi bấm Đăng xuất: về /login nhưng Runtime.exceptionThrown ghi ApiError
uncaught. Lỗi mạng cũng có cùng đường truyền rejection.

Đề nghị: bắt lỗi ở logout/context hoặc handler, luôn xóa phiên local trong finally;
hiển thị thông báo phù hợp nếu cần và không để event handler reject không được xử lý.

### [P2] Trang 404 lồng hai landmark main

Vị trí: client/src/components/StateViews.jsx:37, kết hợp Layout.jsx:67.
NotFound hiện nằm dưới Layout có thẻ main, nhưng lại đặt role="main" cho div bên trong.
Mở /not-found-review: DOM có 1 h1 nhưng 2 main landmarks lồng nhau. Đây là lỗi semantics
của shell dùng chung, cần sửa trước nghiệm thu accessibility; chưa chạy Nu checker nên
không tuyên bố số lỗi Nu ở lượt này.

Đề nghị: bỏ role="main" khỏi card NotFound, giữ landmark ở Layout.

### [P2] Thay cấu trúc các mục nhật ký cũ thay vì append dưới ## PA#3

Vị trí: AI-LOG.md:63 (và các heading lịch sử tiếp theo trong diff PR).
PR đổi ## PA#3 thành # PA#3 và đổi nhiều heading lịch sử ### thành ##, trong khi bảng
Git và AGENTS yêu cầu ghi thêm dưới đúng ## PA#3, giữ các mục cũ. Nội dung lịch sử vẫn
có nhưng cấu trúc không còn đúng yêu cầu, tăng xung đột khi merge các nhánh còn lại.

Đề nghị: giữ nguyên heading/mục cũ từ pa3 và chỉ append các entry T07 mới; không dùng
việc định dạng lại log để gộp vào PR tính năng.

## Đã kiểm chứng

- Bản sao source từ git archive trong /tmp, không checkout/mutate nhánh T07 thật.
- npm ci --ignore-scripts đúng lock trong bản sao; npm run build PASS. Build có hai
  cảnh báo directive use client từ react-router bị bundler bỏ qua, không lỗi biên dịch.
- Chrome headless với profile tạm riêng, production vite preview loopback + mock thật;
  chặn request ứng dụng ngoài origin localhost. Không đọc cookie/token/storage qua JS.
- Mai chưa login vào /staff?source=review#details → login → quay lại đủ path/query/hash;
  F5 normal giữ phiên, Staff vào /admin nhận 403 và có link quay về.
- Cả Linh/Thảo/Mai/Superadmin login normal về đúng route mặc định, header giữ session
  khi bấm logo về /. Landing của bốn role không tràn ngang ở 360/768/1280.
- Slow login: submit disabled trong lúc chờ; hoàn tất về /staff. Empty mode vẫn giữ
  user object để login. Đây là kiểm tra core T07, không phải nghiệm thu G1–G11.
- Đã tái hiện hai lỗi runtime trên bằng mock error và snapshot/exception/network log.
- Thử component protected tối thiểu trong bản sao khác: useEffect gọi GET /api/staff/jobs
  ngay sau login trả 200. Loại nghi ngờ getter token bị chậm khỏi findings vì không tái hiện.
- Mutation đảo điều kiện role trong bản sao: suite có sẵn vẫn 24/24 PASS vì chỉ test mock.
  Đây là khoảng trống kiểm thử frontend; không coi test backend PASS là chứng minh auth UI.
- So sánh T07 với pa3: docs/api/, mock/ và checker gốc giữ nguyên.

## Bằng chứng và giới hạn

Trong review-t07-2026-12-01/: build.log, browser-auth-errors.json,
browser-roles-modes.json, child-api-probe.json và existing-tests-mutation.log.
JSON chứa text UI fixture giả và method/path/status, không ghi auth headers/body/token.
Mọi Chrome/preview/mock phục vụ test đều đã dừng. Không kiểm thử full G1–G11, Nu,
contrast hoặc mọi lỗi mạng; không nhận T07 hoàn thiện chỉ dựa PR đang CLEAN/MERGEABLE.
Lượt browser đầu có bước test sai (gọi login khi vẫn ở trang chủ) gây timeout; sửa bước
điều hướng trong test harness rồi chạy lại, không coi đó là lỗi sản phẩm.
