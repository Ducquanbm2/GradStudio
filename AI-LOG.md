# AI log — PA#2

## 2026-11-11 — Phân tích yêu cầu
Công cụ: Codex.
Yêu cầu: Đọc brief và rubric, xác định repository nhóm, lập ma trận truy vết và phương án triển khai.
Giữ: Repository nhóm, bộ dữ kiện Linh và danh sách Fix these.
Thay đổi: Kiến trúc đề xuất ban đầu là HTML tĩnh. Nhóm chốt React + Vite trong yêu cầu triển khai.
Loại: Dùng repository tham khảo làm nơi nộp. Git remote và README cho thấy đó là checkout riêng.

## 2026-11-11 — Nền tảng
Công cụ: Codex.
Yêu cầu: Tạo Vite/JSX, hash routing, design tokens và mock data dùng chung.
Giữ: CSS thuần, hash route dùng liên kết HTML và dữ liệu mẫu từ đề bài.
Thay đổi: Lần cài thử với `npm install --offline` báo ENOTCACHED dù cache có tarball. Cài các phiên bản đã ghim từ registry trong checkout tạm rồi chạy `npm run build` thành công. Build chạy độc lập sau khi có dependency.
Loại: Phụ thuộc router riêng vì ba route chỉ cần liên kết hash và sự kiện hashchange.

## 2026-11-11 — Màn 1, dịch vụ và chat
Công cụ: Codex.
Yêu cầu: Hiển thị ba dịch vụ, câu hỏi 09:00 và phản hồi studio, rồi chuyển vai Admin qua liên kết thật.
Giữ: Ba mức giá từ đề bài, minh họa SVG tự vẽ và chat trong luồng trang.
Thay đổi: Tách giá tham khảo của dịch vụ Tốt nghiệp khỏi giá gói Premium. Đổi copy giữ lịch để có bước kiểm tra lại tài nguyên.
Loại: Chat nổi và shortcut dạng hash rỗng. Chromium qua bản Vite Preview ở 360, 768, 1280px kiểm tra nội dung, link, label, focus và kích thước vùng bấm. Tương phản chữ thấp nhất đo được là 6,25:1.

## 2026-11-11 — Màn 2, tư vấn và xử lý trùng lịch
Công cụ: Codex.
Yêu cầu: Hiển thị cảnh Linh đã đồng ý, lịch tài nguyên và Booking mới với liên kết Tạo booking.
Giữ: Nội dung hỏi, đề xuất và đồng ý từ dữ liệu chung. Hiển thị rõ 09:00 trùng lịch và 14:00 đã chọn.
Thay đổi: Thay các label không gắn với input trong bản HTML cũ bằng danh sách mô tả cho phần đặt lịch điền sẵn. Dùng cuộn trang cho cả chat và Booking mới.
Loại: Các tab điều phối chưa có đích và khung cuộn riêng của chat. Chromium qua bản production đạt các kiểm tra ở 360, 768, 1280px. Nu HTML Checker kiểm tra HTML đã render của Màn 1 và Màn 2 với 0 lỗi.

## 2026-11-11 — Màn 3, xem lịch hẹn và đặt cọc
Công cụ: Codex.
Yêu cầu: Đánh dấu 24/10 trong lịch tuần, gạch giờ cũ và cho Linh xem lịch mới cùng số tiền cọc.
Giữ: Mã GS-1024, giờ make-up/chụp và số tiền tính từ cùng dữ liệu với hai màn trước.
Thay đổi: Đánh dấu ngày bằng cả chữ và trạng thái aria-current. Hiển thị 09:00 bằng thẻ del và giải thích đó là giờ yêu cầu ban đầu.
Loại: Nút xác nhận giờ lần hai và thanh toán giả lập. Chromium qua bản production đạt các kiểm tra ở 360, 768, 1280px. Nu HTML Checker kiểm tra HTML đã render với 0 lỗi.

## 2026-11-11 — QA responsive và accessibility
Công cụ: Codex và Chromium qua Playwright.
Yêu cầu: Rà lại ảnh và cây accessibility trên bản production rồi sửa vấn đề phát hiện được.
Giữ: Cả ba route đều mở độc lập. Hai liên kết chính và nút Back hoạt động trong kiểm thử.
Thay đổi: CSS ban đầu làm ba nhãn trạng thái một dòng cao 49, 33, 49px ở 768px. Phép đo trên ảnh/tablet xác nhận lỗi căn hàng. Đặt align-content ở đầu cho các thẻ và đo lại 33, 33, 33px. Cây accessibility trước đó chỉ có T7 và 24. Thêm tên ngày đầy đủ, kiểm tra lại cây đọc được “Thứ Bảy, 24 tháng 10, 2026”.
Loại: Dùng HTML rỗng của Vite làm đầu vào kiểm định. Cả ba kết quả Nu lấy từ outerHTML sau khi React render từng route, thêm doctype. 9 lượt Chromium cuối không gửi request ngoài loopback. Xem checks/production-qa.txt.

## 2026-11-11 — Hồ sơ nộp
Công cụ: Codex.
Yêu cầu: Lưu prompt thật, hồ sơ nhóm, ảnh, kiểm định, bản build và tự đánh giá.
Giữ: Ba kết quả Nu cục bộ, chín ảnh từ Chromium và phần chưa kiểm thử trong báo cáo tự đánh giá.
Thay đổi: Ghi rõ nguồn kết quả kiểm định vì endpoint trực tuyến trả 403. Chạy lại npm ci --offline và npm run build ở thư mục sạch, so sánh dist trùng từng byte.
Loại: Dùng ảnh hoặc kết quả từ build trước khi sửa QA.

## 2026-11-11 — Redesign trắng và xanh dương
Công cụ: Codex, ImageGen tích hợp, Chromium qua Playwright và Nu HTML Checker.
Yêu cầu: Tạo nhận diện riêng cho ba màn PA#2 theo hướng studio hiện đại, tối giản với nền trắng và xanh dương.
Giữ: Ba hash route và luồng chuyển vai bằng liên kết HTML. Đối chiếu dữ liệu, tên trạng thái và số tiền với fixture GS-1024. Mở trực tiếp từng màn để kiểm tra lại.
Thay đổi: Lượt đo đầu ở 360px phát hiện các hộp chữ của tiêu đề hero chồng theo chiều dọc. Tăng line-height và điều chỉnh cỡ chữ rồi đo lại. Ảnh chụp tiếp theo cho thấy nhãn khách hàng ở trang lịch hẹn xuống hàng tại 360px. Thu khoảng cách header và bổ sung phép đo kiểm tra hai mục cùng hàng.
Loại: Hero minh họa cũ, các hàng thẻ quy trình nằm riêng và bố cục Admin ba cột. Thay bằng ảnh WebP cục bộ, hướng dẫn cạnh chat, vùng tài nguyên cạnh khu xử lý booking và dải lịch tuần riêng. Ảnh và log trong thư mục kiểm thử lấy từ bản build sau khi sửa.

### Prompt ảnh hero

> Use case: photorealistic-natural. Asset type: editorial hero photograph for a premium Vietnamese graduation photography studio website with a white and fresh blue visual identity. Create a landscape 3:2 photograph of a minimalist daylight photography set. A rich cobalt-blue graduation cap with a fine blue tassel rests on a clean ivory plinth next to a simple tied white diploma, set against a pale powder-blue cyclorama. A sliver of a silver light stand at the edge quietly suggests the studio. Bright white side light with one softly defined diagonal architectural shadow, real fabric and matte materials, gallery-like art direction and generous breathing room. Place the main objects in the central area so a tighter crop still shows both. No people, faces, logos, lettering, watermarks, UI or frames.

## PA#3

### 2026-11-26 — Update AGENTS.md for PA#3
Tool: Antigravity.
Request: Rewrite `AGENTS.md` for PA#3 adhering to the `BrowserRouter` + Tailwind CSS + `react-hook-form` stack, enforce API contract and mock rules, and incorporate the automated `AI-LOG.md` protocol.
Kept: Responsive requirements (`360px`, `768px`, `1280px`), semantic/accessibility standards, GradStudio business fixtures (`GS-1024`), and Git history preservation principles from PA#2.
Changed: Updated stack to React + Vite inside `client/`, `BrowserRouter`, Tailwind CSS, and `react-hook-form`; added mandatory contract (`docs/api/`) and mock (`mock/server.mjs`, 4 `MOCK_MODE` modes) rules, Auth Context, data state handling (`loading`/`error`/`empty`), and automated logging requirement under `## PA#3`. Cross-checked against `docs/PA#3/PA3-rubric-react-front-end.pdf` (criteria 5, 6, 7, 8, 9).
Rejected: Obsolete PA#2 constraints (prohibiting router libraries and CSS frameworks, restricting to 3 static hash routes, and hard-coding fixture data into components).

### 2026-11-26 — Translate AGENTS.md and PA#3 logs to English
Tool: Antigravity.
Request: Translate `AGENTS.md` and the PA#3 logging entries in `AI-LOG.md` into English.
Kept: All technical specifications, stack definitions, rubric criteria references, and existing PA#2 log entries above.
Changed: Translated all sections of `AGENTS.md` into English (technology stack, contract/mock compliance, UI/accessibility rules, never list, logging protocol, and verification workflow); updated the template labels in `AI-LOG.md` under `## PA#3` to standard English fields (`Tool`, `Request`, `Kept`, `Changed`, `Rejected`).
Rejected: None. Verified via `git status` that only `AGENTS.md` and `AI-LOG.md` were modified.

### 2026-11-27 — Task T02: Install react-router-dom and configure Vite proxy
Tool: Antigravity.
Request: Execute task T02: install `react-router-dom` in `client/package.json` and configure `client/vite.config.js` to forward relative `/api` calls to `http://localhost:3001` in both `server.proxy` and `preview.proxy`.
Kept: Existing JSX configuration (`esbuild: { jsx: 'automatic' }`), React 19 dependencies, build scripts, and production build compatibility in `client/`.
Changed: Added `react-router-dom` (^7.18.7) to `client/package.json` via `npm install`; updated `client/vite.config.js` to configure `server.proxy` and `preview.proxy` mapping `/api` to `http://localhost:3001` with `changeOrigin: true`; removed legacy `base: './'` for full `BrowserRouter` root-path compatibility. Rebuilt production bundle via `npm run build` in `client/dist/`. Verified proxy functionality on both dev (`npm run dev`) and preview (`npx vite preview`) servers with an active mock endpoint on port 3001 returning HTTP 200; checked `git diff -- docs/api mock` (clean, 0 changes).
Rejected: Hardcoding backend URLs inside frontend code or relying solely on dev proxy without preview proxy.

### 2026-11-27 — Task T03: Author core API contract (`README.md`, `01-auth.md`, `02-catalogue.md`, `06-payments.md`)
Tool: Antigravity.
Request: Execute task T03 on branch `docs/quan-contract-core`: write `docs/api/README.md` (base `/api`, `Authorization: Bearer <token>`, unified error shape, HTTP status codes, status enums, `MOCK_MODE` behavior, and complete endpoint table) along with `01-auth.md`, `02-catalogue.md`, and `06-payments.md`.
Kept: All PA#2 fixtures (`GS-1024`, `Linh`, `Admin Thảo`, `Mai`, `Tuấn`, `Phòng B`, `Gói Tốt nghiệp Premium`, `1.800.000đ`, deposit `540.000đ`, remainder `1.260.000đ`), brief status enums, and non-people sample photo constraint.
Changed: Created `docs/api/README.md` (with 33-endpoint index covering T03/T04/T05), `docs/api/01-auth.md`, `docs/api/02-catalogue.md`, and `docs/api/06-payments.md` with field types/limits, `400`/`401`/`403`/`404`/`409` error cases, runnable fenced `http` examples using `{{token:<name>}}`, and `## Changes` sections. During authoring, fixed array placeholder `"includes": ["…"]` in `02-catalogue.md` to `"includes": […]` after reviewing `tool/contract-check.mjs` array-open parsing rules (`OPEN` vs `ANY`), and verified all 27 request/answer pairs and 33 table entries via Node syntax/JSON/table-coverage check against `tool/contract-check.mjs` rules (all passed).
Rejected: Splitting `02-catalogue.md` into separate per-section requests for G1 (`services`, `extras`, `reviews`) in favor of a unified `GET /api/catalogue` + `GET /api/packages/:id` contract so G1 handles a single loading/retry state cleanly and stays aligned with `MOCK_MODE=empty`.





### 2026-11-28 — T14: kế hoạch trên đúng nhánh và giữ gate
Tool: Codex.
Request: Lập kế hoạch từng task của Trường và thực hiện theo nhánh/quy tắc Git trong bảng phân công.
Kept: Nhánh fix/qa-integration từ pa3, thứ tự Contract → Mock → FE → QA và lựa chọn chờ T04 của người dùng.
Changed: Tạo kế hoạch/checklist T14 với điều kiện bắt đầu, acceptance criteria và test cases. Chuẩn bị thêm checks/qa-matrix.md cho G1–G11/roles/modes/widths. Chưa triển khai FE/chưa chạy QA app PA#3 vì T04/Gate 2 và lõi T07 chưa có.
Rejected: Không viết schema/lõi của thành viên khác, không gọi API trước gate, không ghi PA#3 PASS từ bằng chứng PA#2; không sửa main hoặc merge task vào pa3.



### 2026-11-28 — T14: chuẩn bị draft PR và tách kế hoạch task
Tool: Codex.
Request: Giữ đúng nhánh/task và quy tắc Git khi chuẩn bị PR vào pa3.
Kept: Nội dung kế hoạch chi tiết và các trạng thái chờ gate của T14.
Changed: Đặt kế hoạch/checklist riêng ở tasks/t14-plan.md và tasks/t14-todo.md; giữ tasks/plan.md, tasks/todo.md giống bản tổng hợp trên nhánh T05 để tránh các PR cùng thêm file root với nội dung khác nhau. Chưa có code FE/QA runtime.

### 2026-11-28 — T13: kế hoạch trên đúng nhánh và giữ gate
Tool: Codex.
Request: Lập kế hoạch từng task của Trường và thực hiện theo nhánh/quy tắc Git trong bảng phân công.
Kept: Nhánh feat/truong-g8-staff từ pa3, thứ tự Contract → Mock → FE → QA và lựa chọn chờ T04 của người dùng.
Changed: Tạo kế hoạch/checklist T13 với điều kiện bắt đầu, acceptance criteria và test cases. Ghi rõ API Staff, form/upload, các trạng thái UI và yêu cầu accessibility. Chưa triển khai FE/chưa chạy QA app PA#3 vì T04/Gate 2 và lõi T07 chưa có.
Rejected: Không viết schema/lõi của thành viên khác, không gọi API trước gate, không ghi PA#3 PASS từ bằng chứng PA#2; không sửa main hoặc merge task vào pa3.



### 2026-11-28 — T13: chuẩn bị draft PR và tách kế hoạch task
Tool: Codex.
Request: Giữ đúng nhánh/task và quy tắc Git khi chuẩn bị PR vào pa3.
Kept: Nội dung kế hoạch chi tiết và các trạng thái chờ gate của T13.
Changed: Đặt kế hoạch/checklist riêng ở tasks/t13-plan.md và tasks/t13-todo.md; giữ tasks/plan.md, tasks/todo.md giống bản tổng hợp trên nhánh T05 để tránh các PR cùng thêm file root với nội dung khác nhau. Chưa có code FE/QA runtime.
Rejected: Không dùng squash/rewrite để dọn lịch sử; không đánh dấu task hoàn tất từ kế hoạch.

### 2026-11-28 — Đọc hiểu repository và đối chiếu tiến độ PA#3
Tool: Codex.
Asked for: Đọc hiểu repository GradStudio vừa clone và đối chiếu với phần việc của Trần Nhật Trường.
Kept: Bản đồ mã nguồn PA#2, nghiệp vụ GS-1024, tình trạng main/origin/pa3/origin/docs/quan-contract-core và các điều kiện contract-check được xác minh bằng việc đọc file và Git refs cục bộ.
Changed: Chỉ bổ sung mục nhật ký này theo AGENTS.md của thư mục Web; chưa sửa mã nguồn, đổi nhánh, cài dependency, chạy build hay kiểm thử ứng dụng.
Rejected: None. Không coi tài liệu kiến trúc toàn đồ án hoặc báo cáo QA PA#2 có sẵn là bằng chứng các chức năng PA#3 đã được triển khai/kiểm thử.
By hand: Không quan sát thấy thay đổi thủ công của người dùng trong tác vụ này.


### 2026-11-28 — Hướng dẫn T05 contract Staff và notifications
Tool: Codex.
Asked for: Hướng dẫn Trần Nhật Trường thực hiện T05 gồm 07-staff.md và 09-notifications.md.
Kept: Phạm vi bốn endpoint và error shape từ origin/docs/quan-contract-core; cú pháp http/sh, token, file placeholder và thứ tự thực thi từ contract-check của origin/pa3.
Changed: Chỉ bổ sung nhật ký theo Web/AGENTS.md; chưa tạo contract hay sửa code. Kiểm tra Git xác nhận nhánh docs/truong-contract-staff đang trỏ tới mốc PA#2 và cần tích hợp nền pa3 trước khi làm T05. Các schema chi tiết và giới hạn upload trong hướng dẫn là đề xuất cần thống nhất với nhóm.
Rejected: None. Chưa chạy mock hoặc contract-check nên không ghi nhận PASS; không coi placeholder của checker là cú pháp curl chạy trực tiếp trong terminal.
By hand: Không quan sát thấy thay đổi thủ công của người dùng đối với contract trong tác vụ này.


### 2026-11-28 — T05: đồng bộ T03 và lập kế hoạch
Tool: Codex.
Request: Lập kế hoạch chi tiết rồi thực hiện T05 sau khi PR #1 được merge vào pa3.
Kept: Merge T03 dd57d34; endpoint, role, status, error shape và công cụ contract-check của nhóm. Giữ nội dung các mục nhật ký cục bộ trước đó và toàn bộ PA#2.
Changed: Fetch origin, fast-forward docs/truong-contract-staff lên pa3; ghi tasks/plan.md và tasks/todo.md. Chuyển hai heading log cục bộ từ cấp 2 sang cấp 3 để nằm dưới PA#3. Đối chiếu đề gốc xác nhận nhắc trước mốc sớm nhất (makeup 13:00), mặc định 24 giờ. Chưa tạo contract tại mốc này.
Rejected: Không thêm mock/FE/dependency trong T05; không lấy giờ chụp 14:00 làm mốc nhắc sớm nhất; không ghi full checker PASS khi mock và FRONTEND.md chưa có.
By hand: Không quan sát thấy chỉnh sửa thủ công của người dùng trong tác vụ này.


### 2026-11-28 — T05: Staff jobs và upload preview
Tool: Codex.
Request: Thực hiện phần 07-staff.md theo kế hoạch T05.
Kept: Ba endpoint/roles và enum Staff đã có trong README T03; dữ kiện GS-1024, Linh, Mai, Tuấn và Phòng B.
Changed: Đặc tả schema job/preview, lọc ngày và phạm vi assignment, chuyển status/no-op, lỗi 400/401/403/404/409, JPEG/PNG 1–5242880 byte và cập nhật gallery. Kiểm tra parser thật của contract-check, 25 cặp ví dụ/3 endpoint, trạng thái tích lũy và biên file đúng 5 MiB/vượt 1 byte. Lượt kiểm tra đầu bắt dấu + thừa trong các dòng curl do builder tạo; đã sửa builder, tạo lại tài liệu và chạy lại PASS kiểm tra tĩnh.
Rejected: Bản curl có dấu + thừa; không dùng object/list wildcard để che schema; không sửa T03, checker hoặc dựng mock ngoài phạm vi T05 để tuyên bố runtime PASS.
By hand: Không quan sát thấy sửa contract thủ công của người dùng.


### 2026-11-28 — T05: notifications và review bốn endpoint
Tool: Codex.
Request: Hoàn thiện 09-notifications.md, kiểm tra và hoàn tất kế hoạch T05.
Kept: Quyền Customer theo T03, error shape chung và yêu cầu reminder trước mốc sớm nhất của đề; giữ nguyên toàn bộ contract T03, frontend, mock và checker.
Changed: Đặc tả schema reminder/emailStatus/nullable, lọc booking trong phạm vi tài khoản, mặc định nhắc trước 24 giờ, cập nhật reminder chưa gửi khi đổi cấu hình/lịch và các mock modes. 6 ví dụ notifications cùng 25 Staff (31/4 endpoint) qua parser/schema/state/boundary checks tĩnh. Mutation test cố ý đổi size response ở bản sao /tmp bị từ chối; phép trừ mốc makeup 24 giờ đúng. Helper kiểm tra tạm ban đầu gặp SyntaxError do import.meta trong VM; đã xử lý URL chỉ trong helper, không sửa checker gốc. Review và git diff xác nhận chỉ T05/kế hoạch/log thay đổi, chưa có mock/server.mjs hoặc FRONTEND.md để kiểm chứng HTTP.
Rejected: Không thêm endpoint gửi email/đánh dấu đã đọc; không giả định cấu hình ở file 08 bất biến; không ghi runtime/full checker PASS từ kết quả kiểm tra tĩnh; không chạy build/UI cho thay đổi Markdown.
By hand: Không quan sát thấy sửa contract thủ công của người dùng.


### 2026-11-28 — Đối chiếu lại bốn tab và kế hoạch phần việc Trường
Tool: Codex.
Request: Đọc lại toàn bộ yêu cầu/quy tắc, làm đúng nhánh và lập kế hoạch rồi thực hiện từng task.
Kept: Phân công T05/T06/T13/T14 và thứ tự Contract → Mock → FE → QA, merge commit không squash.
Changed: Đọc lại bốn tab Google Sheets, fetch remote, xác minh T04/T07 chưa có; người dùng xác nhận chỉ làm phần đã có contract và chờ T04. Bổ sung kế hoạch chi tiết vào tasks/plan.md; chưa sửa contract T05 hoặc mock tại mốc này.
Rejected: Không suy diễn schema T04, không viết FE vượt Gate 2, không nhận full QA PASS từ code PA#2; không báo đã push/PR khi gh auth hiện không hợp lệ.


### 2026-11-28 — T06: kế hoạch và test RED
Tool: Codex.
Request: Triển khai phần T06 đã có contract trên đúng nhánh, chờ T04 của Việt.
Kept: T03/T05, bốn mock modes, seed GS-1023/1024 và gate Contract → Mock → FE.
Changed: Tạo feat/truong-mock-server từ pa3, merge dependency T05 bằng merge commit; viết kế hoạch T06 và 13 test hành vi HTTP. node --test báo RED vì server.mjs chưa có, đúng tiền đề trước triển khai.
Rejected: Không skip test hoặc tạo handler T04 theo phỏng đoán; không coi nhánh phụ thuộc đã merge vào pa3.


### 2026-11-28 — T06: triển khai mock cho contract hiện có
Tool: Codex.
Request: Thực hiện mock phần T03/T05 đã có đặc tả, chờ T04 của Việt.
Kept: 13 endpoint đã đặc tả, checker gốc, status/error schema và dữ kiện GS-1024; không đổi docs/api/.
Changed: Thêm seed, Node built-in HTTP server, auth/catalogue/payments/staff/notifications, multipart bounded body, bốn modes và token tĩnh whitelist. 16/16 test HTTP đạt, gồm timing normal/slow, ownership, deposit/resources/reminder, upload biên và restart. Lần chạy strict checker bắt sai error.code khi sai mật khẩu (UNAUTHORIZED thay INVALID_CREDENTIALS); thêm test RED rồi sửa mock theo contract. Test biên bắt query __proto__ bị bỏ qua và body vượt giới hạn làm đóng kết nối; sửa map query/own lookup và tiếp tục drain body với bộ nhớ có giới hạn. Mutation experiment vô hiệu hóa ownership ở bản sao /tmp bị test bắt (200 thay 403).
Rejected: Không sửa contract để khớp code, không viết handler 20 endpoint T04 thiếu schema, không ghi Gate 2 PASS từ 58 ví dụ hiện có; không ghi token/password vào request log.


### 2026-11-28 — T06: ghi bằng chứng checker và bàn giao gate
Tool: Codex.
Request: Kiểm tra và ghi kết quả phần mock đã có contract, không vượt gate khi T04 thiếu.
Kept: Checker gốc và toàn bộ bảng 33 endpoint.
Changed: Chạy lại mock sạch từ code cuối; lưu JSON/log nguyên bản: 58/58 ví dụ strict-values trả đúng, coverage 13/33, exit 1 duy nhất vì 20 endpoint T04 thiếu. Lưu review 16 test HTTP PASS, mutation ownership và cập nhật tiến độ T06.
Rejected: Không đổi exit code checker, không xóa endpoint hoặc viết contract T04 để ép PASS; không nhận T06/Gate 2 hoàn tất.


### 2026-11-28 — Công bố bốn nhánh và PR theo quy trình nhóm
Tool: Codex.
Request: Mỗi task đúng nhánh và tuân thủ quy tắc push/PR vào pa3, không squash.
Kept: T05/T06 code và bằng chứng kiểm thử, T13/T14 chỉ kế hoạch do các gate chưa đạt.
Changed: Push bốn nhánh, mở PR #2 T05 thường, #3 T06 draft, #4 T13 draft, #5 T14 draft, tất cả base pa3. Xác minh trạng thái PR và remote main=a8d7717, pa3=dd57d34 không đổi; lưu tasks/truong-status.md. Đính chính: gh auth kiểm tra trong sandbox ban đầu báo không hợp lệ do giới hạn mạng; khi kiểm tra với quyền mạng đầy đủ, keyring hợp lệ. Không đổi credential/in token.
Rejected: Không tự merge, không ghi Gate 2/T13/T14 hoàn tất, không sửa trạng thái Google Sheets hoặc nhận QA PA#3 từ kết quả PA#2.


### 2026-11-28 — Xác minh và push phần đã hoàn thành đúng nhánh
Tool: Codex.
Request: Push phần đã hoàn thành lên Git đúng nhánh và đúng kỹ thuật theo quy tắc nhóm.
Kept: T05 trên docs/truong-contract-staff, mock hiện có trên feat/truong-mock-server; T13/T14 chỉ kế hoạch trên nhánh riêng. PR #2 thường, #3/#4/#5 draft, tất cả base pa3.
Changed: Fetch origin, đối chiếu ls-remote xác nhận cả bốn nhánh đã đồng bộ commit; kiểm tra working tree sạch và PR metadata. Chỉ bổ sung mục nhật ký này trước lượt push xác minh, không sửa code hoặc chạy lại kiểm thử không đổi.
Rejected: Không force-push, squash, rebase/rewrite; không tự merge pa3/main hoặc chuyển task chưa hoàn tất sang ready.


### 2026-11-28 — Review T05 trước merge vào pa3
Tool: Codex.
Request: Push và merge các task đã hoàn thiện theo quy tắc Git trong bảng phân công.
Kept: Hai contract T05, PR #2 base pa3, lịch sử commit riêng từng bước và merge commit (không squash).
Changed: Review file/schema/role/limit/error/Changes và đối chiếu bằng chứng 31/31 ví dụ T05 đã PASS HTTP strict-values; hash nội dung contract khớp bản đã kiểm chứng. git diff --check đạt; PR CLEAN/MERGEABLE, không có status check thất bại, repository cho phép merge commit. Ghi mốc review trước thao tác merge; không đổi contract hoặc chạy lại test trên code không đổi.
Rejected: Không merge T06/T13/T14 draft khi chưa hoàn thiện; không force-push, squash/rebase, bypass checks hoặc merge vào main.


### 2026-11-28 — Merge T05 hoàn thiện và đồng bộ dependency
Tool: Codex.
Request: Push và merge các task đã hoàn thiện theo quy tắc Git trong bảng.
Kept: Review T05, 31/31 ví dụ strict HTTP đã kiểm chứng, các commit contract trước mock và phương thức Create a merge commit.
Changed: Push mốc review 93bf6bb rồi merge PR #2 vào pa3, GitHub xác nhận MERGED với merge commit 14fe609 có hai parent. Fast-forward pa3 local và merge dependency vào T06. Xung đột chỉ AI-LOG do hai nhánh cùng append; giữ đủ cả hai phía, không bỏ mục nào. Kiểm tra diff xác nhận không đổi contract/mock/client/tool sau đồng bộ; cập nhật trạng thái bàn giao.
Rejected: Không merge draft #3/#4/#5, không squash/rebase/force-push hoặc sửa main. Không chạy lại test trên source không đổi, không nhận T06 Gate 2 đạt.

### 2026-11-29 — Task T04: Author API contracts for chat, schedule, bookings, and admin (`03`, `04`, `05`, `08`)
Tool: Antigravity.
Request: Execute task T04 on branch `docs/viet-contract-flow`: write `docs/api/03-chat.md`, `docs/api/04-schedule.md`, `docs/api/05-bookings.md`, and `docs/api/08-admin.md` aligned with `README.md`, `01-auth.md`, `02-catalogue.md`, `06-payments.md`, `07-staff.md`, and `09-notifications.md`.
Kept: All 20 endpoint signatures, roles, status enums, unified error shape, and GradStudio fixtures (`GS-1024`, `GS-1023`, `Linh`, `Admin Thảo`, `Mai`, `Tuấn`, `Phòng B`, `Gói Tốt nghiệp Premium`, `1.800.000đ` / `540.000đ` / `1.260.000đ`) defined in `docs/api/README.md`, plus the `Preview` schema from `07-staff.md` and `remindAt` recalculation rule from `09-notifications.md`.
Changed: Created `03-chat.md` (18 examples), `04-schedule.md` (8 examples), `05-bookings.md` (25 examples), and `08-admin.md` (12 examples) with full field types/limits, `400`/`401`/`403`/`404`/`409` cases, and `## Changes` sections. Isolated reschedule/cancel examples onto `GS-1021` and final-link/receive examples onto `GS-1022` so `GS-1024` (`Chờ cọc 30%`) and `GS-1023` (`Đã đặt lịch` / `Đã cọc 30%`) remain intact for `06-payments.md`, `07-staff.md`, and `09-notifications.md` during sequential `contract-check.mjs` runs. Verified all 121 examples across `docs/api/*.md` with a Node static parser matching `tool/contract-check.mjs` rules: 33/33 `README.md` endpoints covered, 0 syntax/JSON/pairing errors. Did not claim runtime HTTP `contract-check.mjs` PASS yet because `mock/server.mjs` (T06) is pending.
Rejected: Reusing `GS-1023` for `PATCH /api/bookings/:id` (cancel) or `POST /api/bookings/:id/receive` because that would break the `remaining` payment preconditions in `06-payments.md`; did not modify any T03/T05 contract files or `mock/`.


### 2026-11-29 — Tiếp tục T06 sau khi T04 được merge
Tool: Codex.
Asked for: Lấy T04 mới, hoàn thiện các phần tiếp theo, push và PR theo bảng phân công.
Kept: 20 endpoint/schema T04 đã merge PR #6, nhánh T06 hiện hữu, quy tắc Git đọc lại trực tiếp từ tab Git Workflow & Quy tac (CSV).
Changed: Fetch origin; merge pa3 vào T06 bằng 911cc52, xung đột chỉ AI-LOG được giữ cả hai phần. Lập kế hoạch RED→triển khai từng lát→full checker→review/push. Kiểm tra remote hiện chưa có T07 và client chỉ có frontend PA#2; chưa bắt đầu G8/QA toàn app.
Rejected: Không viết schema thay T04, không sửa contract/checker để làm xanh; không triển khai lõi T07 thay Quân hoặc đánh dấu QA hoàn thiện khi màn chưa có.
By hand: Không quan sát thấy thay đổi thủ công của người dùng trong tác vụ này.

### 2026-11-29 — T06 test RED cho T04
Tool: Codex.
Asked for: Tiếp tục mock sau khi contract T04 hoàn thiện.
Kept: Test HTTP thật cho chat/đề xuất, lịch/giờ/tài nguyên, booking/gallery/nhận ảnh, Admin/settings và modes.
Changed: Thêm helper tạo GS-1024 qua proposal accepted và POST booking; điều chỉnh test cũ theo seed T04 (GS-1024 chưa tồn tại khi restart). Chạy flow.test.mjs: 6/6 RED đúng nguyên nhân seed cũ và 404 endpoint chưa có, không phải lỗi hạ tầng.
Rejected: Không seed sẵn GS-1024 để né flow G3–G6, không skip test cũ hoặc dùng mock response thay HTTP.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.

### 2026-11-29 — T06 chat, schedule và seed T04
Tool: Codex.
Asked for: Triển khai tiếp các endpoint có contract T04.
Kept: Chat/messages/proposal/respond với role và owner checks; schedule theo giờ mở cửa, overlap và excludeBookingId; seed GS-1021/1022/1023, GS-1024 chỉ tạo qua API.
Changed: Test lịch bắt lỗi so sánh bookingId undefined khiến gợi ý đầu thành 12:00 thay vì 13:00 theo fixture; sửa điều kiện loại trừ interval không có bookingId. Strict checker bắt khác câu error.fields.message; sửa thông báo mock đúng contract. Kết quả lát: test schedule PASS, 18/18 chat và 8/8 schedule strict-values PASS trên mock mới riêng từng lượt. Booking/Admin vẫn RED chờ lát sau; không coi full suite đạt.
Rejected: Không sửa contract để khớp thông báo mock, không giữ tài nguyên lúc gửi/đồng ý proposal.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.

### 2026-11-29 — T06 booking và gallery
Tool: Codex.
Asked for: Hoàn thiện các flow sau T04 theo contract-first.
Kept: Booking từ proposal accepted, scope customer/staff/admin, đổi/hủy lịch, gallery/selection/final-link/receive; giữ dữ liệu vận hành trong mock.
Changed: Chỉ cọc mới tạo assignment/jobs; đổi lịch cập nhật assignment/jobs và reminder pending, hủy giải phóng tài nguyên và bỏ reminder pending; nhận ảnh cập nhật conversation. Chạy 3 test flow chat/booking/gallery PASS và 16 regression HTTP cũ PASS, không skip. Contract và checker giữ nguyên.
Rejected: Không trả booking full schema ở endpoint chỉ đặc tả response compact, không chấp nhận ảnh ngoài gallery hoặc link javascript, không cho nhận ảnh khi chưa đủ tiền/link.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.

### 2026-11-29 — T06 Admin/settings và full checker lần đầu
Tool: Codex.
Asked for: Hoàn tất mock theo bốn contract T04 mới.
Kept: Admin accounts chỉ Superadmin, password không xuất trong response; email unique case-insensitive; settings có giờ mở cửa và reminderHoursBefore, chỉ tính lại reminder pending.
Changed: 22/22 test HTTP PASS. Full strict checker trên mock mới đạt coverage 33/33 và 120/121 ví dụ; bắt lỗi thông báo 404 gallery dùng câu của booking. Sửa thông báo tại lookup gallery, giữ nguyên contract/checker. Kết quả full cuối cùng được chạy lại sau review.
Rejected: Không coi 120/121 là PASS, không trả createdAt vào schema auth/user hoặc password vào response Admin.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-11-29 — T06 review hồi quy trạng thái thanh toán
Tool: Codex.
Asked for: Kiểm chứng mock hoàn thiện trước push/PR/merge.
Kept: Test hủy booking sau khi tạo phiên thanh toán và test reminder theo settings mới/mốc chụp thực tế sau đổi lịch không make-up.
Changed: Test RED bắt confirm payment trả 200 và hồi sinh booking đã hủy thay vì 409; bổ sung kiểm tra trạng thái booking hiện tại trước confirm. Review proxy phát hiện ảnh /mock-assets không đi qua proxy /api sẵn có; chuyển URL ảnh và static handler sang /api/mock-assets. Full 24/24 test HTTP PASS sau sửa, có fetch ảnh preview trả 200, không skip.
Rejected: Không dùng payment pending để bỏ qua trạng thái booking, không thêm proxy/frontend dependency hoặc sửa contract để chữa lỗi mock.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-11-29 — T06 nghiệm thu Gate 2 và chuẩn bị PR
Tool: Codex.
Asked for: Lấy T04, làm tiếp, push và PR theo quy tắc trong bảng.
Kept: 33 endpoint đúng contract, 4 modes, built-in Node, token restart, 24 test HTTP; phân công T13/T14 và main giữ PA#2.
Changed: Full checker strict trên mock normal mới trả 121/121, covered 33/33, fails 0 và exit 0; lưu JSON/output/request log thật. Mutation đảo payable ở bản sao /tmp bị test cancellation bắt 200 thay 409; repo không bị mutation. Review 5 trục và diff xác nhận không sửa docs/api, checker gốc hoặc client. Cập nhật README/plan/status/review theo kết quả mới; fetch lại vẫn chưa có T07 hoặc các màn PA#3.
Rejected: Không tuyên bố UI/build/Nu/console/viewport đã PASS khi chưa chạy, không coi T13/T14 hoàn thiện hoặc merge main.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.

### 2026-11-29 — Sửa kiểm tra metadata khi lưu bằng chứng T06
Tool: Codex.
Asked for: Lưu bằng chứng và push T06 hoàn thiện.
Kept: JSON/output checker gốc với fails 0; toàn bộ source đã kiểm chứng.
Changed: Helper tài liệu ở /tmp ban đầu so sánh examples/endpoints/covered như số, trong khi JSON chứa array; assertion chặn trước mọi sửa file. Kiểm tra kiểu dữ liệu, đổi sang len(array), chạy lại lưu bằng chứng. Push trước đó chỉ đưa các commit code đã kiểm chứng lên đúng nhánh; commit bằng chứng được push tiếp sau.
Rejected: Không sửa JSON/checker gốc hoặc bỏ assertion để tiếp tục.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-11-29 — T06 push và review PR #3 trước merge
Tool: Codex.
Asked for: Push và PR các phần hoàn thiện theo workflow đã yêu cầu, tiếp tục merge task hoàn thiện bằng merge commit.
Kept: T06 Gate 2, 24/24 HTTP tests và 121/121 strict examples với 33/33 endpoint; commit từng lát, main giữ nguyên.
Changed: Push feat/truong-mock-server, cập nhật PR #3 base pa3 và ready for review. gh pr edit bị lỗi Projects classic deprecated của CLI; dùng REST PATCH cập nhật title/body thành công, không đổi auth. GitHub CLEAN/MERGEABLE, không status check thất bại. Diff docs/api, client và checker gốc không đổi; working tree sạch trước ghi mốc review này.
Rejected: Không bypass branch protection, không squash/rebase/force-push; không chuyển T13/T14 thành ready khi chưa đủ phụ thuộc.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-11-29 — Kiểm tra diff cuối và trạng thái GitHub
Tool: Codex.
Asked for: Merge T06 hoàn thiện theo đúng Git workflow.
Kept: Head guard, PR base pa3, merge commit và toàn bộ kết quả kiểm chứng source không đổi.
Changed: Guard dừng khi GraphQL tạm báo UNKNOWN sau push; REST sau đó xác nhận mergeable true/clean. Diff toàn PR phát hiện khoảng trắng cuối dòng trong log lỗi mutation gốc; chỉ bỏ trailing whitespace ở log đó, giữ nguyên nội dung lỗi và JSON checker. Không đổi code/test/contract.
Rejected: Không bỏ kiểm tra head hoặc merge trong lúc chưa biết trạng thái; không sửa bằng chứng kết quả để làm xanh.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.




### 2026-11-29 — T14 đồng bộ và kiểm tra nền build/proxy
Tool: Codex.
Asked for: Tiếp tục các phần sau T04, push và PR đúng nhánh/quy tắc.
Kept: T04 và T06 đã merge pa3, nhánh fix/qa-integration/PR #5, Gate 2 API PASS và ma trận chưa nghiệm thu UI.
Changed: Merge pa3 bằng da1715c; xử lý AI-LOG giữ hai phía, plan/todo add/add được so sánh xác nhận pa3 chứa nguyên bản cũ rồi giữ bản đầy đủ. Build đầu lỗi vite not found do thiếu node_modules; npm ci --ignore-scripts đúng lock rồi build PASS, manifest/lock/dist không đổi. Preview thật + mock normal: catalogue và ảnh /api/mock-assets qua proxy trả 200; đã tắt server. Audit exit 1 có 4 high/1 low, lưu JSON gốc, đối chiếu advisory và ghi reachability/owner/mốc kiểm tra lại trong blocker. Chưa nâng version.
Rejected: Không coi build/proxy hoặc API PASS là nghiệm thu UI G1–G11/role/viewport/console/Nu; không chạy audit fix --force, thêm dependency, sửa contract/mock để chữa FE hoặc chuyển PR #5 khỏi draft.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.



### 2026-11-29 — Công bố T13/T14 sau đồng bộ Gate 2
Tool: Codex.
Asked for: Push và cập nhật PR đúng nhánh cho các phần tiếp theo sau T04.
Kept: PR #3 MERGED vào pa3 bằng 597ba56 có hai parent, lịch sử từng bước và main giữ PA#2.
Changed: Push nhánh T13/PR #4 và QA/PR #5, cập nhật mô tả thật: Gate 2 đã đạt, T13 thiếu T07; T14 có baseline build/proxy và audit đang mở, checklist tách phần đã kiểm chứng khỏi UI chờ. Giữ draft cho hai task chưa hoàn tất. npm ci cài đúng lock với ignore-scripts, không đổi manifest/lock/dist; không có dependency mới.
Rejected: Không merge PR #4/#5 chưa đủ điều kiện, không force-push/squash/rebase, không công bố UI/Nu/console/viewport hoặc toàn bộ PA#3 hoàn thiện.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.



### 2026-11-29 — Đồng bộ T13 sau merge T06
Tool: Codex.
Asked for: Lấy T04 mới và tiếp tục các phần tiếp theo trên đúng nhánh, push/PR.
Kept: T04/PR #6 và T06/PR #3 MERGED 597ba56 trên pa3; Gate 2 thực tế 24 test, 121 ví dụ, 33 endpoint PASS.
Changed: Fast-forward pa3 local, merge pa3 vào feat/truong-g8-staff bằng merge commit 6998740. Merge dừng ở AI-LOG và add/add plan/todo: so sánh stage xác nhận bản pa3 mở rộng nguyên vẹn bản cũ, giữ bản đầy đủ và cả hai phía log với backup. Cập nhật checklist/bàn giao FormData và validation; kiểm tra client/remote thiếu T07 và dependency Tailwind/react-hook-form. Head guard GitHub đã dừng lúc metadata chưa cập nhật sau push; đọc lại REST đúng head/clean rồi merge PR #3, không bỏ guard. Chưa tạo StaffJobs hoặc tuyên bố build/browser G8 PASS.
Rejected: Không viết auth/router riêng để né T07, không cài dependency thay người phụ trách hoặc chuyển PR #4 khỏi draft khi G8 chưa triển khai.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-11-30 — Chuẩn hóa hướng dẫn phát triển trong AGENTS.md
Tool: Antigravity.
Request: Cập nhật `AGENTS.md` để chuẩn hóa cách xử lý cấu trúc lỗi API, bảng tham chiếu nhanh tài khoản demo & các ràng buộc nghiệp vụ cứng, cấu trúc thư mục frontend & quy ước ngôn ngữ, và quy tắc tránh xung đột Git cho `AI-LOG.md`, đồng thời giữ nguyên các quy tắc hiện có và không chỉnh sửa Mục 6.
Kept: Toàn bộ hướng dẫn, quy tắc, dữ liệu mẫu (fixtures), danh sách cấm hiện có trong `AGENTS.md`, và giữ nguyên nội dung Mục 6 (`Commit and Verification Workflow`). 0 chỉnh sửa đối với `docs/api/` và `mock/`.
Changed: Cập nhật Mục 1 với cấu trúc module chuẩn cho `client/src/` (`pages/` hoặc `screens/`, `components/`, `contexts/`, `hooks/`, `api/`, `assets/`) và quy ước ngôn ngữ (tiếng Anh cho code/tài liệu kỹ thuật/commit, tiếng Việt cho nhãn giao diện UI); cập nhật Mục 2 với cấu trúc lỗi API chuẩn (`code`, `message`, `fields`) và cách xử lý các mã HTTP trọng yếu (`400`, `401`, `403`, `409`); cập nhật Mục 3 với bảng tham chiếu nhanh tài khoản Demo đã xác minh và các ràng buộc nghiệp vụ cứng (điều kiện tạo booking, chính sách cọc/giữ lịch, kiểm tra trùng lịch, giới hạn chọn ảnh, điều kiện bàn giao ảnh, quyền chỉ dành cho superadmin, và phạm vi dữ liệu); cập nhật Mục 5 với quy tắc chỉ ghi nối tiếp (append-only) và hướng dẫn xử lý xung đột gộp nhánh cho `AI-LOG.md`. Đã kiểm chứng qua `git diff -- docs/api mock` (0 thay đổi) và `git diff AGENTS.md`.
Rejected: Chỉnh sửa Mục 6 hoặc thay đổi các file trong `docs/api/` và `mock/`; hardcode các ràng buộc nghiệp vụ tùy ý không được ghi trong API contract.


### 2026-12-01 — Kiểm tra tiến độ Git của đồng đội
Tool: Codex.
Asked for: Kiểm tra tiến độ của các đồng đội trên Git.
Kept: Bảng phân công Google Sheets và trạng thái Git thực tế; phân biệt có code được push, PR đóng và PR đã merge.
Changed: Fetch origin --prune, đối chiếu toàn bộ remote heads/PR/commit và bảng phân công mới đọc. Quân đã push T07 b4c8182 trên feat/quan-core-auth với Auth/API/Router/Layout/LoginPage/StateViews và react-hook-form; PR #7 được Ducquanbm2 đóng lúc 2026-12-01T07:12:21Z, mergedAt null, chưa vào pa3. T01/T02/T03 và T04 của Việt đã tích hợp; chưa thấy remote branch hoặc màn T08/T09/T10/T11/T12/T15 được push đầy đủ. Các landing admin/staff/superadmin của T07 là placeholder, không nhận là màn nghiệp vụ hoàn thiện. pa3 vẫn 597ba56; main vẫn a8d7717. Chỉ ghi log kiểm tra cục bộ trên nhánh QA, không sửa source, merge/reopen PR, push hoặc chạy lại nghiệm thu T07 trong tác vụ đọc tiến độ.
Rejected: Không coi PR CLOSED là MERGED, không suy ra đồng đội chưa làm ở máy riêng từ việc chưa thấy push; không dùng checkbox nghiệm thu trong body PR làm bằng chứng test đã chạy ở lượt này.
By hand: Không quan sát thấy thay đổi thủ công của người dùng trong tác vụ này.



### 2026-12-01 — Review T07 mới nhất trên PR #8
Tool: Codex.
Asked for: Review bản T07 mới nhất.
Kept: Review đúng head 77efd41 sau fetch, bản sao git archive ở /tmp; API contract/mock/checker và source đồng đội giữ nguyên.
Changed: Build T07 PASS sau npm ci đúng lock với ignore-scripts trong bản sao. Chrome profile riêng + preview thật, chặn request ngoài localhost: bốn role login/route/header, ba viewport, Staff return URL/F5/403, slow submit disabled và empty user object được kiểm chứng. Tái hiện 500 auth/me xóa phiên và error-mode login quay lại login, logout 500 gây uncaught Promise rejection; DOM 404 lồng hai main landmarks. Review diff phát hiện đổi heading lịch sử AI-LOG trái append-only/## PA#3. Lưu báo cáo và bằng chứng cục bộ trên nhánh QA. Lượt browser đầu sai bước login từ trang chủ gây timeout, sửa test harness rồi chạy lại; gh cũ không hỗ trợ baseRefOid, dùng trường hỗ trợ để xác minh head.
Rejected: Không sửa/merge/push hoặc post review/comment T07. Nghi ngờ request đầu sau login thiếu token đã thử bằng child component gọi API và trả 200 nên loại khỏi findings. Mutation role guard trong bản sao vẫn qua 24 mock tests cho thấy chưa có coverage auth frontend; không coi đó là T07 PASS. Không nhận toàn bộ G1–G11, Nu hoặc mọi console check đã đạt.
By hand: Không quan sát thấy thay đổi thủ công của người dùng trong tác vụ này.



### 2026-12-01 — Review lại T07 cập nhật PR #9
Tool: Codex.
Asked for: Review lại bản T07 đã cập nhật.
Kept: Head 18cb146f460e7c8535c6d2b942c8bfc24c549a40 / PR #9, report trước theo 77efd41 và phạm vi chỉ review; source đồng đội/contract/mock không sửa.
Changed: Git archive head mới vào /tmp, package/lock không đổi nên dùng đúng dependency đã cài để build PASS. Chrome profile riêng + preview/mock thật chạy 28/28 ca PASS: 500/network Retry giữ khả năng khôi phục phiên không login/reload, protected guard, 401 xóa phiên, logout 500 không unhandled error, 404 một main, bốn role/ba viewport, slow/empty. 401/network được fixture qua CDP, không đọc token/storage. Kiểm tra AI-LOG bắt đầu bằng nguyên bản pa3, chỉ append; cả bốn finding cũ đã sửa. Mutation đảo điều kiện 401 trong copy khác khiến case 500 thất bại như kỳ vọng; giữ nguyên source review. Lưu report lần 2 và bằng chứng cục bộ trên nhánh QA.
Rejected: Không tạo lỗi mới từ suy đoán hoặc coi CLEAN/MERGEABLE là bằng chứng test; không nhận G1–G11/Nu/contrast/T15/audit toàn app PASS; không sửa, merge, push hoặc post comment T07. Hai Markdown trailing spaces cũ được ghi nit, không chặn auth.
By hand: Không quan sát thấy thay đổi thủ công của người dùng trong tác vụ này.

### 2026-12-01 — T07: Core auth, API client và protected routes
Tool: Codex.
Request: Triển khai `Implement_plan_T07` cho API client, AuthContext, login, ProtectedRoute, Layout và state views; kiểm tra build và ba tiêu chí nghiệm thu với mock server.
Kept: Toàn bộ màn PA#2 và dữ liệu hiển thị hiện có; proxy `/api`, contract `docs/api/` và mock `mock/` không thay đổi; liên kết hash cũ được giữ cầu nối để chuyển sang BrowserRouter không làm dead link.
Changed: Tạo `client/src/api/client.js`, `client/src/api/auth.js`, `client/src/context/AuthContext.jsx` và các component `Layout`, `LoginPage`, `ProtectedRoute`, `StateViews`; chuyển `client/src/main.jsx` sang BrowserRouter với route public, protected theo `customer`, `staff`, `admin`, `superadmin` và NotFound. API client tự gắn Bearer token, chuẩn hóa `ApiError`/`error.fields`, gọi xử lý 401; AuthContext khôi phục phiên qua `/api/auth/me`, lưu/xóa token và user trong localStorage, logout best-effort; login lưu `from` để quay lại route ban đầu. `npm run build` PASS. Runtime với mock `normal` PASS cho redirect chưa login, login quay lại `/review`, F5 giữ route, sai role 403, sign out chặn lại route và xóa phiên, lỗi validation 400 theo field và sai mật khẩu 401. Lượt kiểm tra trình duyệt đầu phát hiện LoginPage redirect về `/` trước khi dùng `from`; đã bỏ nhánh redirect cạnh tranh và chạy lại thành công. `git diff -- docs/api mock` không có thay đổi.
Rejected: Không cài dependency mới khi `react-hook-form` chưa có trong package hiện tại và T07 không phê duyệt mở rộng dependency; không sửa contract/mock; không tuyên bố đã kiểm thử toàn bộ G1–G11 hoặc mọi `MOCK_MODE` vì ngoài phạm vi kiểm tra T07 lần này.


### 2026-12-01 — T07 fix: Đồng bộ Layout, routing và form auth
Tool: Codex.
Request: Triển khai `implement_plan_T07_fix` để sửa header theo session, redirect khi đã đăng nhập, Layout dùng chung, trạng thái 403/404 và các liên kết nội bộ; chạy lại build và hồi quy với mock server.
Kept: API contract, mock server, proxy và toàn bộ dữ liệu/màn PA#2; không sửa `docs/api/` hoặc `mock/`. Giữ `AuthContext`, `ProtectedRoute`, API error shape và luồng `from` hiện có.
Changed: `Layout` đọc `isLoading`/`isAuthenticated` từ `useAuth()`, hiển thị trạng thái xác minh, menu đúng role hoặc nút đăng nhập; `main.jsx` gom route public, protected và `NotFound` dưới một Layout duy nhất. `/login` tự điều hướng theo `state.from` hoặc route mặc định khi đã có session; 403 có nút về khu vực role. `NotFound`, Services và Advice dùng `Link` thay cho reload/hash route. `LoginPage` chuyển sang `react-hook-form` (dependency đã có sẵn), map lỗi field từ `ApiError` và disable khi submit.
Changed verification: `npm run build` PASS. Trình duyệt với mock `slow` xác nhận Customer/Admin/Superadmin có header và menu đúng khi về `/`, `/login` tự quay lại, 404 có layout và link SPA, 403 có layout/nút quay về, sign out từ `/` xóa phiên, validation field và lỗi 401 hiển thị đúng. Lần khởi động mock mới đầu gặp `EADDRINUSE` do tiến trình mock cũ đang giữ port; đã xác minh tiến trình/port và tiếp tục kiểm tra trên mock đang chạy, không sửa server.
Rejected: Không tạo shell/header riêng cho public route, không giữ hash links cũ làm luồng chính, không dùng `window.location` cho navigation nội bộ, không sửa `docs/api/`/`mock/`, không tuyên bố đã kiểm thử toàn bộ G1–G11 hoặc mọi `MOCK_MODE`.


### 2026-12-01 — T07 review fix: Xử lý lỗi xác minh phiên, logout an toàn, landmark 404 và khôi phục AI-LOG
Tool: Antigravity.
Request: Sửa 4 điểm từ review PR T07 trước khi merge: phân biệt `401` với lỗi `5xx`/mạng ở `/api/auth/me` kèm Retry và tránh gọi lại khi chuyển route; bắt lỗi Promise khi `logoutApi` thất bại; bỏ `role="main"` lồng ở `NotFound`; khôi phục cấu trúc `AI-LOG.md` từ `pa3` chỉ append mới.
Kept: Toàn bộ hợp đồng `docs/api/`, `mock/`, dữ kiện PA#2, routing `BrowserRouter`, form `react-hook-form` ở `LoginPage` và toàn bộ lịch sử `AI-LOG.md` của nhánh `pa3`.
Changed:
- `client/src/api/client.js` & `client/src/api/auth.js`: Thêm tùy chọn `skipUnauthorizedHandler` cho `getMeApi` để khôi phục phiên khi F5 ở trang public không tự ép chuyển sang `/login` khi gặp `401`.
- `client/src/context/AuthContext.jsx`: Ổn định `navigateRef`/`tokenRef` và tách `verifySession` khỏi phụ thuộc điều hướng để chuyển route không gọi lại `/api/auth/me`; phân biệt `401` (gọi `clearSession(false)`) với lỗi `5xx`/mạng (giữ nguyên `token` trong state và `localStorage`, đặt `sessionError`, cung cấp `retrySession`); thêm `catch` trong `logout` để luôn xóa phiên local trong `finally` và không phát sinh uncaught `ApiError`.
- `client/src/components/ProtectedRoute.jsx`, `client/src/components/Layout.jsx`, `client/src/components/LoginPage.jsx`: Hiển thị trạng thái `Lỗi xác minh phiên` kèm nút `Thử lại` và `Đăng xuất` trên header `Layout`; chặn truy cập trong `ProtectedRoute` và `LoginPage` bằng `ErrorState` + `Thử lại` khi có `sessionError`; bổ sung `catch` phòng thủ cho `handleLogout` trong `Layout.jsx`.
- `client/src/components/StateViews.jsx`: Bỏ `role="main"` khỏi card `NotFound` để không lồng landmark `main` bên trong `Layout`.
- `AI-LOG.md`: Khôi phục nguyên bản từ `pa3` (giữ `## PA#3` và các `###` cũ), chỉ nối tiếp các mục mới ở cuối file.
Verification: `npm --prefix client run build` PASS. Kiểm thử Playwright (Chrome headless) qua `vite preview` kết hợp `mock/server.mjs` ở `MOCK_MODE=normal` và `MOCK_MODE=error` xác nhận: chuyển route SPA không gọi lại `/api/auth/me` (0 request phát sinh); trang 404 có đúng 1 landmark `main`; F5 ở `/` và `/review` trong `MOCK_MODE=error` giữ nguyên token, `ProtectedRoute` chặn nội dung và hiện `ErrorState` + `Thử lại`, bấm `Thử lại` khi về `normal` khôi phục phiên bình thường; đăng xuất trong `MOCK_MODE=error` xóa phiên, chuyển về `/login` với 0 `pageerror`; `401` ở `/api/auth/me` xóa phiên và chuyển route bảo vệ về `/login`. `git diff pa3 -- AI-LOG.md` xác nhận chỉ có phần append mới; `git diff -- docs/api mock` sạch (0 thay đổi).
Rejected: Không bỏ qua guard `ProtectedRoute` hoặc tự động xóa token khi `/api/auth/me` lỗi `500`/mạng; không chỉnh sửa `docs/api/` hay `mock/`.



### 2026-12-01 — Merge T07 và bắt đầu triển khai T13
Tool: Codex.
Asked for: Merge T07 đã review và làm phần việc Trường.
Kept: Review head 18cb146 và 28 ca browser PASS, Gate 2 mock, nhánh feat/truong-g8-staff, API/stack/quy tắc Git đã đọc.
Changed: Merge PR #9 vào pa3 bằng merge commit 24d5747 khóa đúng head, ff pa3 local và merge vào nhánh G8; giữ cả hai phía AI-LOG có backup. Helper merge ở /tmp từ lượt cũ không còn, dùng git merge trực tiếp rồi chỉ giải quyết AI-LOG. Người dùng hỏi Tailwind là gì; giải thích class CSS và nhận đồng ý thêm Tailwind vào build/tài liệu. Kế hoạch G8 chia lát RED/logic/forms/browser/review.
Rejected: Không tự thêm dependency trước đồng ý; không viết Auth/Router khác T07, không sửa mock/contract để khớp FE; chưa nhận G8 hay toàn QA hoàn thiện.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — T13 test RED validation trước code
Tool: Codex.
Asked for: Triển khai phần Staff G8 sau merge T07.
Kept: Giới hạn JPEG/PNG 1–5242880 byte, tên 1–100 ký tự, ngày thật và ba trạng thái từ contract T05.
Changed: Viết 5 test logic bằng node:test; chạy RED đúng nguyên nhân validation.js chưa tồn tại (ERR_MODULE_NOT_FOUND), không skip test. Kiểm tra npm registry Tailwind/Vite plugin 4.3.5 tương thích Vite 7; dependency mới đã được người dùng cho phép.
Rejected: Không viết validation mock thay đổi hoặc xóa test biên để làm xanh; không cài thư viện UI/test ngoài phạm vi đã duyệt.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — T13 validation và lớp API/hook
Tool: Codex.
Asked for: Thực hiện Staff G8 theo T07/T05 đã merge.
Kept: Contract limits/enums, apiClient T07 và useAuth duy nhất; date filter mặc định toàn bộ để không mất fixture do ngày máy.
Changed: validation.js, api/staff.js và useStaffJobs có AbortController/active guard, loading/error/Retry/empty; 5/5 test logic PASS sau RED. FormData để browser tự đặt boundary, không gửi staffId hay dữ liệu nghiệp vụ cứng. Đã kiểm tra diff docs/api/mock không đổi.
Rejected: Không gọi endpoint ngoài contract, không auto retry POST upload, không làm riêng Auth/Router hoặc thêm dependency test.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — T13 màn Staff và Tailwind được duyệt
Tool: Codex.
Asked for: Làm phần Trường sau merge T07, đồng ý thêm Tailwind vào build và ghi tài liệu.
Kept: Theme GradStudio trắng/xanh, apiClient/useAuth T07, react-hook-form, contracts/mock giữ nguyên.
Changed: StaffJobs tại /staff, tách card/status/upload form; list API/date/abort/Retry/empty, status cập nhật từ response, upload giữ file khi lỗi và hiển thị preview response. Thêm Tailwind + Vite plugin 4.3.5 khóa version, ignore-scripts, layer components cho CSS hiện hữu và không Preflight. FRONTEND.md ghi consent/build/route/limits. 5/5 test logic PASS; build chạy để kiểm tra compiler trước browser. npm install báo audit 4 high/1 low hiện hữu, chưa nhận đã xử lý QA dependency.
Rejected: Không tạo dữ liệu khách/job cứng, không sửa contract/mock để chữa FE, không auto retry upload hoặc thêm CDN; chưa tuyên bố browser/Nu/G8 hoàn tất.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — T13 kiểm chứng browser và sửa chi tiết hiển thị
Tool: Codex.
Asked for: Hoàn thiện và kiểm tra G8 trước push/PR.
Kept: 21 ca browser API thật, 29 test logic/mock, 121/121 strict examples và 33/33 endpoint; six rendered HTML Nu 0 lỗi tại lượt đã chạy.
Changed: Kiểm tra ảnh phát hiện border-solid với border-t/b không Preflight tạo viền các cạnh ngoài ý muốn; thêm border-0 trước cạnh mong muốn. Test browser ban đầu click nút ngoài viewport nên chưa gửi PATCH; sửa harness dùng CDP scrollIntoViewIfNeeded rồi 21/21 PASS. Tab test phát hiện bước focus nút lịch native không giữ outline trên input; bổ sung focus-within cho bộ lọc ngày và kiểm chứng lại. Cỡ chữ tối thiểu 16px; các cặp màu text/button được tính tương phản >=4.5:1. Mutation > thành >= ở giới hạn file bị test bắt đúng tại 5 MiB, source repo không bị mutation.
Rejected: Không coi lỗi thao tác test là lỗi API; không sửa mock/contract, không bỏ test focus/biên hoặc che overflow để làm xanh.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.



### 2026-12-01 — T13 nghiệm thu G8 trước push/merge
Tool: Codex.
Asked for: Hoàn thiện phần Trường, push/PR theo Git workflow đã yêu cầu.
Kept: Staff G8, Tailwind được duyệt, role/contract-first và các commit riêng theo lát.
Changed: Source cuối qua 29/29 logic/mock tests; 21 browser và 1 keyboard/typography PASS, ba viewport không tràn, controls >=44px, text >=16px, contrast tokens >=4.5. Sáu HTML React rendered qua Nu API đều 0 errors. Full strict checker trên seed mới 121/121 và 33/33, exit 0. Build/dist cuối, review 5 trục và diff contract/mock/checker giữ nguyên; diff phát hiện whitespace cuối dòng trong HTML snapshot từ template, chỉ chuẩn hóa whitespace rồi Nu lại 6/6 vẫn 0 errors; lưu bằng chứng thật và cập nhật checklist/status.
Rejected: Không nhận T14/G1–G11 hoặc dependency audit đã hoàn thiện, không squash/rebase/force-push; không bỏ kiểm tra focus/biên hoặc sửa API để khớp FE.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — T14 đồng bộ T07/G8 và kế hoạch sửa audit
Tool: Codex.
Asked for: Merge T07 và làm phần việc Trường theo đúng workflow.
Kept: T07/PR #9 MERGED 24d5747; G8/PR #4 MERGED 95da6d5 sau review/test/Nu đầy đủ, tất cả merge commit.
Changed: Sync pa3 local và merge vào QA, giữ ba commit review cục bộ và toàn bộ hai phía AI-LOG, có backup, sắp entry xung đột theo ngày. tasks/truong-status lấy bản mới chứa T13 rồi cập nhật tiếp QA. Lập kế hoạch QA-03 dựa metadata/npm audit/changelog chính thức Vite 7.3.8; chỉ vá tool/dependency hiện hữu theo semver, chưa sửa màn của đồng đội.
Rejected: Không dùng squash/rebase/force-push hoặc merge main; không tuyên bố G1–G11/QA toàn app đã đạt khi thiếu các màn. Không audit fix --force hoặc đổi framework.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — Điều chỉnh quyền merge theo chỉ dẫn người dùng
Tool: Codex.
Asked for: Không tự merge phần việc Trường; hoàn thiện, kiểm tra, push và tạo/cập nhật PR để người khác review/merge.
Kept: T07 được merge theo yêu cầu ban đầu, nhánh QA/PR #5 vẫn OPEN/Draft và autoMergeRequest null.
Changed: Dừng mọi thao tác merge PR cá nhân từ chỉ dẫn này. G8/PR #4 đã merge 95da6d5 trước tin nhắn, trợ lý xác nhận đã hiểu nhầm quyền merge phần G8 và báo minh bạch; không tự hoàn tác lịch sử chia sẻ. Các cập nhật QA còn lại chỉ push/cập nhật PR chờ reviewer khác.
Rejected: Không dùng quyền merge cũ để tiếp tục merge sau chỉ dẫn mới, không bật auto-merge hoặc giấu trạng thái PR #4 đã merge.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — T14 vá Vite cùng major
Tool: Codex.
Asked for: Hoàn thiện QA trên nhánh riêng, push PR để người khác review/merge.
Kept: Vite 7, Tailwind được duyệt, lockfile, source ứng dụng và contract/mock giữ nguyên.
Changed: Vite 7.3.1 → 7.3.8 đúng bản vá audit đề xuất, đọc changelog/Node engines/peer deps trước sửa. Chỉ một package thay đổi trong lượt install; build PASS và 29/29 tests PASS sau vá. Audit giảm từ 4 high/1 low xuống 3 high/1 low; chưa nhận đã sạch, tiếp tục transitive trong phạm vi semver hiện hữu. FRONTEND.md ghi cách cài/Node/version.
Rejected: Không force remediation, nâng major hoặc thêm direct dependency/override; không tự merge PR.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — T14 xử lý xong audit và kiểm chứng lock mới
Tool: Codex.
Asked for: Hoàn thiện QA, chỉ push/cập nhật PR để người khác review/merge.
Kept: Vite 7.3.8, Tailwind được duyệt, các direct dependency còn lại và API source giữ nguyên.
Changed: npm update --ignore-scripts cập nhật esbuild0.28.2/postcss8.5.34/nanoid3.3.20/source-map-js1.3.0 cùng binary esbuild trong semver cho phép. npm audit --json exit0, total0 so với baseline4 high/1low; giữ before và thêm after. Lock review không thêm direct dependency/override. Build/29 tests/21 G8 browser+keyboard/28 Auth browser PASS. Nu HTTPS lần đầu reset kết nối; thử lại curl có xác minh TLS và retry, sáu rendered HTML sau lock mới Nu0. Lưu bằng chứng và ghi dependency trong FRONTEND.md; không sửa code vì lỗi test service.
Rejected: Không audit fix --force, nâng major Vite, sửa contract/mock hoặc tự merge PR; không nhận full G1–G11 đã đạt do các màn còn thiếu.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — Bàn giao QA qua PR cho reviewer khác
Tool: Codex.
Asked for: Phần Trường phải hoàn thiện, push/PR để người khác review và merge, không tự merge.
Kept: PR #5 OPEN/Draft, autoMergeRequest null, main PA#2; T07/G8 đã merge trước chỉ dẫn mới được ghi minh bạch.
Changed: Cập nhật quy tắc vào AGENTS.md, matrix/checklist/status/blockers theo kết quả thật. QA-01 đã giải quyết; audit QA-03 vá sạch trên nhánh QA và chờ review; QA-02 thiếu các màn còn lại. Lưu t14-progress.md với giới hạn nghiệm thu, chuẩn bị push/cập nhật PR #5. Không tuyên bố PR đã merge hoặc T14 hoàn tất.
Rejected: Không tiếp tục merge theo quyền cũ hoặc bật auto-merge; không nhận mock/API/G8 PASS là full G1–G11 PASS.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — Review PR11 theo yêu cầu T13 và rubric
Tool: Codex.
Asked for: Review PR11 đủ chất lượng và đúng yêu cầu hay chưa.
Kept: Head77c665e, base thật bd71c05, source G8 không đổi; không merge/submit peer approval, giữ QA Draft. Đọc lại đủ bốn tab phân công/rubric/Git, API07 và source; contract-first đã đạt.
Changed: Build/dist khớp, 29 tests và21 G8 browser+keyboard PASS, full strict121/121 và33/33; mutation biên5MiB trên bản sao bị test bắt. Tìm P1: API PR vẫn trả base95da6d5/14 files không có client, trong khi compare SHA/git có full G8; đính chính thông báo trước về diff PR. Tìm P2 useStaffJobs bỏ error.fields.date; browser fixture400 date chỉ hiện lỗi chung, aria-invalid=false/không inline error, ca bổ sung FAIL. Viết checks/review-pr11.md/evidence/build/tests trên nhánh QA, không sửa app/contract/mock hoặc làm xanh ca fail. Hai lượt đọc shell mặc định lỗi khởi chạy, đọc lại bằng quyền truy cập repo hiện có; không phải lỗi sản phẩm.
Rejected: Không rubber-stamp dựa baseline PASS hoặc nhận Git local là diff GitHub đã đúng; không sửa code khi mới được yêu cầu review, không dùng QA để đưa G8 vào trước peer review.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — Tuân thủ lựa chọn không gửi HTML ra ngoài
Tool: Codex.
Asked for: Dùng bằng chứng Nu đã lưu, không gửi HTML ra ngoài.
Kept: Sáu kết quả Nu0 cũ và chứng minh client/FRONTEND/dist khớp f7b7c4c; giữ nguyên bằng chứng trước đây.
Changed: Automatic approval review chặn dự kiến gửi sáu HTML demo tới validator.w3.org do dữ liệu trang sẽ ra ngoài; chưa gửi. Đã hỏi lựa chọn và người dùng chọn dùng bằng chứng cũ. Ghi rõ giới hạn trong báo cáo; không nhận lượt Nu mới hoặc retry gửi bằng cách khác.
Rejected: Không coi im lặng là cho phép gửi, không né chặn qua công cụ khác hoặc cài dependency mới để thay validator.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.

### 2026-12-01 — Chuẩn bị PR hoàn tác lần merge G8 chưa được đồng đội duyệt
Tool: Codex.
Asked for: Hoàn lại lần merge G8/PR #4 để phần Trường chỉ qua PR, người khác review rồi merge.
Kept: Toàn bộ lịch sử Git, T07 merge 24d5747, contract/mock/checker, AI-LOG và prompt trước đây; giữ bằng chứng T13 như lịch sử, không xóa việc đã làm. Chỉ dẫn không tự merge tiếp tục áp dụng.
Changed: Xác nhận pa3 95da6d5 có parent đầu 24d5747; trên nhánh fix/truong-revert-g8-merge dùng git revert --no-commit -m 1 95da6d5 để hoàn tác source/config/dependency/dist của G8 về T07. Giữ bằng chứng/plan T13 và append-only logs, bổ sung kế hoạch khôi phục quy trình review cùng quy tắc peer merge. brief giữ cả Prompt 8–9 đã ghi trên nhánh QA rồi append Prompt 10. Chưa nhận đã đổi pa3 hay đã test xong.
Rejected: Không reset/force-push/rebase, không mở lại PR #4 đã merged, không tự merge cả PR hoàn tác. Không coi PR G8 là sẵn sàng review khi pa3 vẫn chứa G8; PR thay thế phải giữ Draft và chờ đồng đội merge PR hoàn tác trước để diff G8 hiện đầy đủ.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — Kiểm chứng PR hoàn tác G8
Tool: Codex.
Asked for: Rút G8 khỏi tích hợp bằng quy trình PR để đồng đội duyệt/merge.
Kept: Client/FRONTEND khớp T07 24d5747, dist build lại khớp byte; docs/api/mock/checker và prefix nhật ký/prompt không đổi.
Changed: Build PASS, 24/24 mock tests PASS; Chrome headless với profile riêng và tài khoản demo qua 29 Auth/rollback cases, gồm Staff placeholder không gọi API G8, direct URL/role, Retry, ba widths và bốn modes; không runtime exception. Lưu kết quả thật tại checks/t13-revert-*. Lượt npm ci chờ audit mạng đã dừng riêng process của tác vụ, cài lại cùng lock từ cache với offline/no-audit/ignore-scripts; không nhận audit baseline sạch, bản vá audit vẫn riêng ở PR #5. Tắt các process browser/preview/mock của lượt test.
Rejected: Không bỏ test để xanh hoặc sửa T07/API/mock; không nhận kiểm tra rollback là full G1–G11 hoặc peer approval. Không tự merge PR.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.

### 2026-12-01 — Gửi PR hoàn tác và chuẩn bị G8 để review lại
Tool: Codex.
Asked for: Hoàn lại G8 đã merge để chỉ gửi PR cho đồng đội review/merge.
Kept: PR hoàn tác #10 base pa3 OPEN, 05376b3; pa3 vẫn 95da6d5 và main PA#2, chưa merge. Lịch sử/log/prompt/bằng chứng và quy tắc peer merge được giữ.
Changed: Trên đúng feat/truong-g8-staff, fast-forward qua commit hoàn tác rồi tạo thay đổi reapply G8; giữ mọi metadata recovery thay vì xóa nhật ký khi đảo revert. client/FRONTEND kể cả dist build lại khớp G8 f7b7c4c; cài đúng lock từ cache, 5/5 validation tests và build PASS. Chuẩn bị PR thay thế base pa3 ở Draft, ghi phụ thuộc #10 và yêu cầu chỉ review sau khi #10 merge làm full diff hiện ra. Contract/mock/checker giữ nguyên.
Rejected: Không tự merge #10 để làm diff G8 xuất hiện; không tạo PR trỏ nhánh tạm, không coi diff hiện tại là full G8 review, không gán bằng chứng browser/Nu cũ thành lần chạy mới hoặc peer approval. Không force-push/rebase/squash.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — Bàn giao hai PR khôi phục quy trình review
Tool: Codex.
Asked for: Hoàn tác G8 đã merge chưa được đồng đội duyệt, chỉ push và tạo PR chờ người khác.
Kept: #10 OPEN từ fix/truong-revert-g8-merge, #11 OPEN/Draft từ feat/truong-g8-staff; cả hai base pa3, không auto-merge. PR #4 vẫn là mốc merged trong lịch sử, không bị che giấu.
Changed: Push 05376b3 và c630158, tạo PR #10/#11; #10 nêu rõ /staff trở về T07 sau khi đồng đội merge. #11 cảnh báo diff client hiện chưa đầy đủ vì pa3 còn G8, phải chờ #10 merge rồi kiểm tra diff trước ready/review. Cập nhật mô tả PR #5 giữ Draft và phụ thuộc #10 → #11, tránh dùng QA đưa G8 vào trước review. Ghi link/trình tự vào status và recovery plan; không sửa source sau build/test.
Rejected: Không dùng nút merge, auto-merge hoặc push trực tiếp pa3/main; không nói đã hoàn tác pa3 khi mới mở PR, không nhận Draft PR #11 là đã được peer duyệt.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — Merge riêng PR hoàn tác theo chỉ dẫn mới
Tool: Codex.
Asked for: Người dùng yêu cầu tự merge riêng PR #10 để pa3 về trạng thái trước G8.
Kept: Ngoại lệ chỉ áp dụng PR #10; quy tắc đồng đội review/merge PR #11 và PR #5 vẫn giữ. Main PA#2 a8d7717 và lịch sử merge/revert được bảo toàn.
Changed: Đọc lại Git/review skill, kiểm tra PR #10 OPEN/clean và đúng head 05376b3, đối chiếu client/FRONTEND với T07 24d5747, API/mock/checker giữ nguyên và bằng chứng build/24 mock tests/29 Auth cases đã có. Không có CI checks trên PR này. Gọi merge API với sha cố định và merge_method=merge; #10 MERGED bd71c0541260bc5d81ba57f1bf41ffcef1428b3e theo ủy quyền mới, không dùng admin override. Fetch xác nhận pa3 client/FRONTEND/dist khớp T07, T07 vẫn là ancestor, main không đổi. PR #11 đã có full diff G8 với merge-base 05376b3, source/FRONTEND khớp G8 f7b7c4c; cập nhật trạng thái/mô tả để bàn giao review. Không đổi source hoặc lặp lại số test cũ thành lượt chạy mới. git diff --cached --check bắt khoảng trắng cuối dòng khi chép prompt; chỉ chuẩn hóa khoảng trắng đó rồi kiểm tra lại, không sửa nội dung câu người dùng.
Rejected: Không dùng ngoại lệ #10 để merge G8/QA, không bật auto-merge, không force-push/rebase/squash hoặc nhận đã có peer approval. Không báo PR #10 do đồng đội merge khi chính trợ lý thực hiện theo yêu cầu mới.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — Tiếp nhận cải tiến PR11 sau review
Tool: Codex.
Asked for: Tiến hành cải tiến code toàn diện và đúng đầy đủ sau review PR11.
Kept: Hai phát hiện review: GitHub diff dùng base cũ và mất fields.date; quy tắc chỉ đồng đội merge G8/QA, không gửi HTML ra ngoài.
Changed: Đọc trạng thái/rules/TDD/incremental trước sửa; lượt này bị người dùng ngắt để đổi yêu cầu thành đóng PR11 rồi mới làm và tạo PR mới. Chưa có chỉnh sửa app ở lượt bị ngắt.
Rejected: Không tiếp tục push lên PR11 theo ý định trước khi người dùng đã yêu cầu đóng nó.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — Đóng PR11 và lập kế hoạch hoàn thiện T13
Tool: Codex.
Asked for: Đóng PR11, cải tiến tối ưu để hoàn thành task rồi mới push tạo PR lại.
Kept: Code/nhánh feat/truong-g8-staff, toàn bộ lịch sử/prompt/log, T05/T06/T07 và pa3/main; QA vẫn riêng PR5 Draft.
Changed: gh pr close11 thành công, không xóa branch. Chuyển đúng nhánh G8 và merge origin/pa3 bd71c05 bằng merge commit, giữ source G8. Đồng bộ prompt đã ghi trên QA theo prefix, append Prompt13/14. Lập tasks/t13-improvements.md với RED→GREEN date400, ca biên status/upload, full checker/browser và giới hạn Nu; chưa push hoặc tạo PR thay thế.
Rejected: Không merge feature, force-push/rebase/squash hoặc lấy QA dependency patches vào G8; không thêm framework/dependency hoặc đổi API/mock để vượt kiểm tra.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — T13 ca hồi quy date400 RED trước sửa
Tool: Codex.
Asked for: Cải tiến G8 sau khi đóng PR11, chỉ push khi hoàn thiện.
Kept: API/mock và source app chưa sửa; Node built-in/Chrome hiện có, không thêm dependency.
Changed: Lưu DevTools helper và browser regression trong client/tests/browser, thêm script test/test:browser. Chrome profile riêng, request ngoài localhost bị chặn, login bằng tài khoản demo qua UI; không đọc cookie/storage/token. npm ci offline đúng lock, build baseline; ca400 fields.date FAIL đúng kỳ vọng null thay thông báo field, không phải lỗi harness. Lưu checks/t13-improve-date-red.log; mọi process test đã đóng. git diff --cached --check phát hiện khoảng trắng ở dòng trống do TAP assertion formatter; chỉ chuẩn hóa whitespace trong bản log lưu, giữ nguyên kết quả FAIL.
Rejected: Không viết code trước ca RED hoặc skip test để xanh; không gửi HTML ra ngoài.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — T13 sửa date400 và kiểm chứng GREEN
Tool: Codex.
Asked for: Hoàn thiện G8 sau đóng PR11 theo kết quả review.
Kept: Auth/apiClient/contract/mock, date input và giá trị đã chọn, lỗi chung + Retry; không thêm dependency.
Changed: useStaffJobs giữ nguyên Error/ApiError thay vì bỏ fields; StaffJobs map HTTP400 fields.date qua setError với shouldFocus và aria-describedby sẵn có, xóa lỗi server khi tải lại. Filter form có aria-busy. Cùng ca browser đã RED nay GREEN, build PASS và dist mới; lưu checks/t13-improve-date-green.log. Không sửa test expectation để bỏ lỗi.
Rejected: Không sửa mock để không trả400, không biến lỗi400 ngày thành lỗi chung/empty hoặc reload trang để Retry.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — T13 phát hiện lỗi ngày native và RED bổ sung
Tool: Codex.
Asked for: Cải tiến G8 toàn diện để hoàn thành T13 trước push/PR mới.
Kept: Date400 và Retry đã GREEN, không đổi API/mock hoặc fixture nghiệp vụ.
Changed: Chrome thực tế khi nhập 2026-02-30 trả value rỗng nhưng validity.badInput=true; validateJobDate coi rỗng là xem tất cả nên bỏ qua lỗi nhập. Lưu ca browser RED sau hai ca date400/Retry PASS và unit RED cho giá trị rỗng kèm trạng thái native invalid. Bổ sung đếm request để ca hồi quy yêu cầu không gửi GET khi ngày sai; chưa sửa validation tại mốc test này.
Rejected: Không coi value rỗng do nhập sai giống thao tác xóa toàn bộ ngày có chủ đích; không bỏ ca native để giữ baseline xanh.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.


### 2026-12-01 — T13 chặn ngày native sai và GREEN
Tool: Codex.
Asked for: Hoàn thiện validate/filter G8 đúng yêu cầu trước PR thay thế.
Kept: Ngày rỗng thật vẫn xem tất cả, validate lịch YYYY-MM-DD và ref của react-hook-form; map400, Retry, focus và API không đổi.
Changed: validateJobDate nhận cờ native badInput trước khi xử lý rỗng; StaffJobs dùng ref input kết hợp ref RHF để đọc validity thật. Ca nhập 30/02 nay có inline error/aria-invalid và không gửi GET. Sáu unit tests PASS; browser gồm400 focus/retain, Retry không F5 và native invalid đều GREEN (ba subtests + parent). Build/dist mới, log Red/Green lưu riêng.
Rejected: Không ép invalid date thành chuỗi ngày giả, không chặn tất cả ngày rỗng hoặc bỏ qua ref RHF khiến mất focus/validation.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.

### 2026-12-01 — T08: Lập kế hoạch G1 catalogue và G2 đăng nhập
Tool: Codex.
Request: Đọc codebase, contract auth/catalogue, mock/seed và lõi T07; ghi kế hoạch triển khai chi tiết T08 trên feat/quan-g1-g2 vào implement_plan_T08.md, chưa triển khai hay cài đặt.
Kept: Giữ nguyên toàn bộ source frontend, contract/mock, dependencies, dist, lịch sử PA#2 và các heading/entry PA#3; tận dụng apiClient, useAuth, Layout, guards và state views T07 trong phương án đề xuất.
Changed: Tạo implement_plan_T08.md với hiện trạng tại bd71c05, file dự kiến, mapping response catalogue/auth, loading/error/Retry/empty, demo chỉ điền form khi anonymous, role homes/from/query/hash, logout không giữ from cũ, semantics một main/h1 và ma trận browser 4 modes × 3 widths. Ghi rõ error miễn login, empty đệ quy, thiếu Tailwind ở source đã rollback và phân biệt test HTTP 400 thật với kiểm tra UI bằng response override. Append nguyên văn prompt vào brief.md dưới Prompt 11. Kiểm tra tĩnh source/contract/seed, git diff --check, git diff -- docs/api mock và bảo toàn prefix của hai nhật ký; chưa chạy build, contract checker hoặc browser vì đây chỉ là tác vụ kế hoạch.
Rejected: Không hardcode catalogue/reviews, không tạo endpoint demo accounts hoặc import seed vào bundle, không thêm nút đổi role/session giả, không sửa contract/mock, không cài Tailwind/dependency, không báo kết quả test T08 chưa chạy và không push/merge.

### 2026-12-01 — Hoàn thiện G8 và kiểm chứng trước PR thay thế
Tool: Codex.
Request: Đóng PR11, cải tiến G8 đến khi hoàn tất rồi push và tạo PR mới; người dùng đổi tài khoản và yêu cầu tiếp tục.
Kept: Nhánh `feat/truong-g8-staff`, merge commit đồng bộ pa3 sau PR hoàn tác #10, quy tắc đồng đội review/merge, API/Auth/Tailwind và giới hạn T05. PR11 đã CLOSED; không merge thêm PR.
Changed: Bổ sung giữ lỗi API có cấu trúc, focus lỗi 400 ngày; từ chối native date `badInput` dù `value` rỗng; đổi TypeError mạng GET/PATCH thành thông báo tiếng Việt. Browser kiểm tra mới 15/15, unit 6/6, tổng client+mock 30/30, build PASS, strict checker 121/121 ví dụ và 33/33 endpoint. G8/Auth browser baseline 21/21 qua 360/768/1280 và bốn mode; bàn phím 1/1. Lưu RED/GREEN và các log ở `checks/t13-improve-*.log`. Nu đã lưu 6 snapshot, 0 lỗi; không gửi HTML mới ra ngoài và không gán kết quả cũ thành lượt kiểm tra mới. `docs/api/`, `mock/`, checker không đổi. Lượt chạy quyền mặc định báo hai test mock con thất bại nhưng TAP không in nguyên nhân; chạy lại trong quyền phù hợp đạt 30/30. Cập nhật recovery note với PR11 CLOSED; push nhánh đến `0d760fb` và mở PR #12 (https://github.com/Ducquanbm2/GradStudio/pull/12), OPEN/ready review, base `pa3`, compare CLEAN với full diff G8. Không merge PR.
Rejected: Không mở lại PR11, không sửa API/mock, không thêm dependency, không gửi HTML ra ngoài, không force-push/rebase/squash, không tự merge hoặc bật auto-merge. Không tuyên bố toàn bộ G1–G11 hoàn tất.
By hand: Không quan sát thấy thay đổi thủ công của người dùng.

### 2026-12-01 — T08: Triển khai G1 (Home/Catalogue) và G2 (Login/Auth routing)
Tool: Antigravity (Gemini 4 Hydrogen).
Request: Triển khai cốt lõi T08 (G1 Home.jsx, G2 Login.jsx, authRouting, StateViews headingLevel, ProtectedRoute, AuthContext tách logout khỏi from) trên feat/quan-g1-g2 theo implement_plan_T08.md, không cài Tailwind hay sửa package/lock/vite.config.js/docs/api/mock, bỏ qua phần đề xuất bổ sung.
Kept: Giữ nguyên docs/api/, mock/, client/package.json, client/package-lock.json, client/vite.config.js, Layout.jsx, api/client.js, api/auth.js, Services.jsx, data.js, toàn bộ lịch sử PA#2 và các heading/entry PA#3 trước đó.
Changed: Tạo api/catalogue.js, hooks/useCatalogue.js (single-flight lock, AbortController, request-id guard, in-place retry), utils/authRouting.js + utils/authRouting.test.js, utils/formatters.js, constants/demoAccounts.js, screens/Home.jsx (G1 công khai từ GET /api/catalogue, xử lý loading/error/empty/fallback ảnh, CTA theo auth), screens/Login.jsx (react-hook-form trim email trước validate, password giữ nguyên khoảng trắng, khóa in-flight, map lỗi 400/401/mạng, một điểm redirect qua Navigate, gợi ý điền demo 5 tài khoản khi chưa đăng nhập). Sửa StateViews.jsx (headingLevel mặc định h1), ProtectedRoute.jsx (dùng getDefaultRouteForRole), AuthContext.jsx (tách preserveFrom: false khi logout chủ động và preserveFrom: true khi 401), main.jsx (đổi / sang Home và /login sang Login), styles.css (thêm class cục bộ cho G1/G2, responsive 360/768/1280px), FRONTEND.md và rebuild client/dist/. Xóa client/src/components/LoginPage.jsx sau khi đã chuyển sang screens/Login.jsx. Kiểm tra: `node --test client/src/utils/authRouting.test.js` PASS (6/6), `npm run build` trong `client/` PASS (59 modules, 0 lỗi), `git diff -- docs/api mock client/package.json client/package-lock.json client/vite.config.js` trống và `git diff --check` sạch. Chưa chạy kiểm thử trình duyệt trực tiếp qua 4 MOCK_MODE trong lượt này.
Rejected: Không cài Tailwind CSS, không thêm nút hiện/ẩn mật khẩu hay bộ lọc dịch vụ (ngoài phạm vi cốt lõi), không hardcode catalogue/reviews, không import mock/data/seed.mjs vào bundle, không lưu token demo trong client/src/constants/demoAccounts.js.

### 2026-12-01 — Review và merge PR #12 (T13) và PR #13 (T08) vào nhánh pa3
Tool: Antigravity (Gemini 4 Hydrogen).
Request: Review rồi merge hai PR mở (`#12 feat/truong-g8-staff` và `#13 feat/quan-g1-g2`) vào nhánh `pa3`, đặc biệt kiểm tra phần cài đặt Tailwind CSS.
Kept: Giữ nguyên `docs/api/`, `mock/`, `main` PA#2 `a8d7717`, toàn bộ lịch sử PA#2 và tất cả các mục nhật ký/prompt của cả hai nhánh theo thứ tự thời gian (không bỏ mục nào khi xử lý conflict `AI-LOG.md` và `brief.md`).
Changed: Review PR #12 xác nhận Tailwind v4 (`tailwindcss` `4.3.5`, `@tailwindcss/vite` `4.3.5`) cài đặt qua `npm --prefix client ci --ignore-scripts` với `client/vite.config.js` plugin và `client/src/tailwind.css` (tách `theme` + `utilities`, không bật Preflight, đưa `styles.css` vào `layer(components)`). Merge PR #12 (`904ea12`) vào `pa3` và cài lockfile; tiếp tục merge PR #13 (`06d140a`) vào `pa3` và xử lý xung đột tại `client/src/main.jsx` (giữ `Home`, `Login`, `StaffJobs` và `import './tailwind.css'`, bỏ import `Services` dư), `FRONTEND.md`, `AI-LOG.md`, `brief.md` (đánh số lại tuần tự Prompt 16–17 cho T08 sau Prompt 11–15 của T13, append Prompt 18), và rebuild lại `client/dist/`. Kiểm chứng sau hợp nhất: `npm --prefix client run build` PASS (`index-jRuG8dxS.css` 22.77 kB gồm đủ `layer(components)` cho `.home-*`/`.login-*` và `layer(utilities)` cho G8, không Preflight), `node --test client/src/utils/authRouting.test.js` PASS (6/6), `npm --prefix client test` PASS (6/6), `npm --prefix client run test:browser` PASS (15/15 ca G8 kèm đăng nhập qua `Login.jsx`), smoke test headless Chrome cho `/` và `/login` qua `normal`/`error`/`empty` ở 360/768/1280px PASS (0 overflow, 1 `h1`, 1 `main`, 0 console exception), `git diff -- docs/api mock` trống và `git diff --check` sạch. Push `pa3` lên `origin/pa3`.
Rejected: Không bỏ qua `import './tailwind.css'` hoặc bật Preflight làm vỡ style G1/G2/T07; không giữ `Services.jsx` trong router chính; không sửa `docs/api/` hay `mock/`.

### 2026-12-01 — T14: đối chiếu tiến độ nhóm và kiểm tra G1/G2 sau T08
Tool: Codex.
Request: Kiểm tra các thành viên đã bàn giao đến đâu và hoàn thành phần QA của Trường trong phạm vi có thể.
Kept: Nhánh `fix/qa-integration`, PR #5 Draft, quy tắc đồng đội review/merge; không sửa sản phẩm T07/T08 của Quân, không merge PR vào `pa3`.
Changed: Fetch GitHub xác nhận PR #12 (T13/G8) và #13 (T08/G1-G2) đã MERGED; không thấy PR/nhánh T09-T12. Đồng bộ `pa3` mới nhất `71c715f` vào nhánh QA. Thêm browser QA G1/G2: 9/10 ca PASS; lỗi logout từ `/staff?source=home#jobs` giữ `history.state.usr.from`, khiến login khách kế tiếp quay về `/staff` và nhận 403. G8 browser 14/14, build, `npm --prefix client test` và Auth routing test PASS. Lưu TAP tại `checks/t14-integrated-browser.log`; cập nhật qa-matrix, blocker/progress, FRONTEND và trạng thái Trường. T14 full còn chờ lỗi logout được xử lý và màn G3-G7/G9-G11 từ T09-T12.
Rejected: Không sửa auth/router của đồng đội trong nhánh QA, không đánh dấu G2/full T14 PASS, không nâng PR #5 khỏi Draft và không tự merge vào `pa3`.
By hand: Không quan sát thấy thay đổi thủ công của người dùng trong lượt này.

### 2026-12-01 — T09: Lập kế hoạch G7, G9 và Test Payment
Tool: Codex.
Request: Đọc codebase trên feat/quan-g7-g9-payment tách từ pa3, lập implement_plan_T09 chi tiết cho MyBookings, TestPayment và BookingGallery; chưa triển khai hoặc cài package.
Kept: Giữ nguyên frontend, contract/mock, dependency/config Tailwind v4, dist và toàn bộ lịch sử/heading nhật ký PA#2/PA#3; dùng lại apiClient, useAuth, ProtectedRoute, Layout, StateViews trong phương án đề xuất.
Changed: Tạo implement_plan_T09.md đối chiếu tại 71c715f (HEAD và pa3 trùng nhau), mô tả file/routes/customer home/alias, response bookings/gallery/payment/notification và HTTP 400/401/403/404/409/500; guard gateway thiếu phiên, GET khôi phục paymentId khi F5, chống double submit và đối soát sau lỗi mạng; selection 1..editedPhotosLimit, receive merge response compact, email failed tách lỗi HTTP, empty đệ quy và error chặn /me. Bổ sung cách chuẩn bị GS-1024, 31 preview và finalLink qua API đã có; tách ca email/cross-user giả lập khỏi bằng chứng seed thật. Append nguyên văn prompt dưới Prompt 19 vào brief.md. Kiểm tra tĩnh source/contract/seed, git diff --check, git diff -- docs/api mock và diff phạm vi/prefix lịch sử hai nhật ký; chưa chạy build, contract checker, browser hoặc Nu vì các màn T09 chưa được triển khai trong tác vụ này.
Rejected: Không sửa contract/mock hoặc seed để khớp FE; không cài dependency, không dựa vào query/state hay cờ đã qua G7 làm nguồn payment, không đoán paymentId/số tiền/giờ reminder, không tự retry POST, không báo PASS kiểm thử chưa chạy; không commit/push/merge trong lượt lập kế hoạch.

### 2026-12-01 — T09: Triển khai G7 (MyBookings), TestPayment Gateway và G9 (BookingGallery)
Tool: Antigravity (Gemini 4 Hydrogen).
Request: Triển khai đầy đủ T09 theo implement_plan_T09.md trên nhánh feat/quan-g7-g9-payment và xử lý lỗi treo/fail của bộ test trình duyệt customer-payment.test.mjs.
Kept: Giữ nguyên docs/api/, mock/, client/package.json, client/package-lock.json, client/vite.config.js, client/src/tailwind.css, api/client.js, api/auth.js, StateViews.jsx, toàn bộ lịch sử PA#2 và các heading/entry PA#3 trước đó.
Changed: Tạo api/bookings.js, api/payments.js, api/notifications.js, utils/bookingRules.js, hooks/usePaymentCheckout.js, components/PaymentAction.jsx, hooks/useMyBookings.js, screens/MyBookings.jsx (G7 tải bookings/notifications độc lập với Promise.allSettled, Retry riêng từng vùng, highlight ?bookingId=..., hiển thị reminders + 3 trạng thái email, holdPolicy, cancelReason), hooks/useTestPayment.js, screens/TestPayment.jsx (khôi phục GET /api/payments/:id, xử lý thiếu/sai ID và giao dịch kết thúc không trắng trang, form RHF outcome/failureReason, chống gửi trùng và kiểm tra lại sau lỗi mạng), hooks/useBookingGallery.js, screens/BookingGallery.jsx (tải detail/gallery độc lập, chọn 1..editedPhotosLimit ảnh có bộ đếm X/30 và chặn chọn ảnh thứ 31, thanh toán 70% còn lại, finalLink và nút Nhận ảnh -> Hoàn thành), cùng test unit client/tests/customer-payment.test.mjs và test trình duyệt client/tests/browser/customer-payment.test.mjs. Sửa formatters.js (thêm formatDateTimeVi theo Asia/Ho_Chi_Minh), authRouting.js + authRouting.test.js + Layout.jsx (chuyển route mặc định customer sang /my-bookings), main.jsx (khai báo /my-bookings, /bookings/:id/gallery, /test-payment, /test-payment/:id và alias /bookings/:id, /review), và FRONTEND.md. Lỗi phát hiện khi chạy browser test: (1) customer-payment.test.mjs ban đầu chưa closeAllConnections/await httpServer.close đúng chuẩn nên treo tiến trình sau khi test kết thúc, đã tách hàm closeHttpServer + retry rm profile tạm; (2) test 1 phát hiện lỗi race condition thật khi logout từ route bảo vệ khiến ProtectedRoute ghi đè state.from cũ trước khi chuyển sang /login, đã sửa bằng suppressReturnFrom trong AuthContext.jsx và ProtectedRoute.jsx; (3) cập nhật assertion PAY-1023-DEP và bước chờ form TestPayment tải xong. Kiểm tra sau sửa cuối: npm --prefix client run build PASS (77 modules, CSS 23.26 kB, dist đã cập nhật), mock/tests/*.test.mjs PASS (24/24), authRouting.test.js PASS (6/6), npm --prefix client test PASS (15/15), node --test --test-concurrency=1 client/tests/browser/*.test.mjs PASS (17/17 gồm cả T09 và G8, thoát sạch không treo).
Rejected: Không sửa docs/api/ hay mock/, không cài thêm dependency, không bật Preflight hay sửa cấu hình Tailwind, không bỏ test để xanh và không tự động retry POST tạo/xác nhận thanh toán khi mất kết nối.
### 2026-12-01 — Task T10: Implement Customer Chat, Booking Request (G3), and Proposal Response (G6)
Tool: Antigravity (Gemini 4 Carbon).
Request: Verify current `pa3` progress, then implement task T10 on branch `feat/viet-g3-g6-chat` (`CustomerChat.jsx`, `ChatThread.jsx`, chat API client, validation, route/nav wiring), self-review, and report results.
Kept: Unmodified `docs/api/`, `mock/`, `client/package.json`, `client/package-lock.json`, `client/vite.config.js`, `AuthContext.jsx`, `ProtectedRoute.jsx`, `authRouting.js`, and all existing PA#2/PA#3 logs and tests.
Changed: Created `client/src/api/chat.js`, `client/src/utils/chatValidation.js`, reusable `client/src/components/ChatThread.jsx` (message history, `react-hook-form` message composer, G6 `ProposalCard` with `accepted`/`rejected` radio + optional note, hold-policy reminder, and booking banner), and `client/src/screens/CustomerChat.jsx` (conversation list, direct `/chat/:conversationId` & `?packageId=...` support, `BookingRequest` form backed by `useCatalogue()`, single-flight/AbortController guards, 4 `MOCK_MODE` handling with in-place Retry, and in-place state updates from API responses without page reload). Wired `/chat` and `/chat/:conversationId` in `client/src/main.jsx`, added customer nav link in `Layout.jsx`, added package booking CTA in `Home.jsx`, extended `styles.css` (`select, textarea` font/focus + mobile-first `.chat-*` rules), added unit tests in `client/tests/chat-validation.test.mjs` and browser tests in `client/tests/browser/customer-chat.test.mjs`, updated `FRONTEND.md` and `brief.md`, and rebuilt `client/dist/`. During verification, the initial parallel run of `CHROME_BIN=/usr/bin/brave npm --prefix client run test:browser` failed in teardown because `customer-chat.test.mjs` bound port `3001` concurrently with `staff-jobs.test.mjs` and called `app.close()` instead of `app.server.close(resolve)`; fixed by isolating the test mock on `127.0.0.1:3002` with preview proxy override and closing `app.server.close(resolve)`. Re-ran `tools/contract-check.mjs` (121/121 PASS), `npm --prefix client test` (10/10 PASS), `authRouting.test.js` (6/6 PASS), and `CHROME_BIN=/usr/bin/brave npm --prefix client run test:browser` (23/23 PASS across `360px`/`768px`/`1280px` with 0 overflow, 1 `h1`, 1 `main`, all controls labeled and `>=16px`, tap targets `>=44px`, and 0 runtime exceptions); verified `git diff -- docs/api mock` empty.
Rejected: Hardcoding package/extra options in `CustomerChat.jsx`, using floating chat widgets that obscure `360px` viewports, using `!important` or `overflow-x: hidden`, or reloading the page after creating a conversation, sending a message, or responding to a proposal.

### 2026-12-01 — Task T11: Implement Admin Inbox (G4), Clash Checker (G5), and Admin Booking Creation (G6)
Tool: Antigravity (Gemini 4 Carbon).
Request: Pull merged T10 from `pa3` and implement task T11 on branch `feat/viet-g4-g5-g6-admin` (`AdminInbox.jsx`, `ClashChecker.jsx`, schedule & bookings API modules, validation, route wiring, and QA tests).
Kept: Unmodified `docs/api/`, `mock/`, `client/package.json`, `client/package-lock.json`, `client/vite.config.js`, `AuthContext.jsx`, `ProtectedRoute.jsx`, `authRouting.js` (`/advice` default route for `admin`), `ChatThread.jsx`, and all prior PA#2/PA#3 logs and tests.
Changed: Created `client/src/api/schedule.js`, `client/src/api/bookings.js`, `client/src/utils/scheduleValidation.js`, reusable `client/src/components/ClashChecker.jsx` (loads `GET /api/schedule/resources?date=...` with single-flight/AbortController, renders staff & room schedules in plain Vietnamese words, runs `POST /api/schedule/clash-check`, explains conflicts and suggested available slots in words with one-click apply, and supports both proposal and reschedule modes), and `client/src/screens/AdminInbox.jsx` (G4 4-status inbox filter via URL query + reply transitioning `Chưa trả lời` -> `Đang tư vấn` in place, G5 proposal submission, and G6 `AdminBookingActionCard` disabling `Tạo booking` with explicit business explanations prior to customer acceptance and creating `GS-1024` at `Chờ cọc 30%` / `540.000đ` in place). Wired `/advice` and `/advice/:conversationId` in `client/src/main.jsx`, added `.clash-*` and `.admin-*` styles in `client/src/styles.css`, added `client/tests/schedule-validation.test.mjs` and `client/tests/browser/admin-inbox.test.mjs`, updated `FRONTEND.md` and `brief.md`, and rebuilt `client/dist/`. Verified via `npm --prefix client test` (13/13 PASS), `authRouting.test.js` (6/6 PASS), `CHROME_BIN=/usr/bin/brave npm --prefix client run test:browser` (31/31 PASS across `360px`/`768px`/`1280px` with 0 horizontal overflow, 1 `h1`, 1 `main`, all controls labeled & `>=16px`, tap targets `>=44px`, and 0 runtime exceptions), `git diff -- docs/api mock` empty, and `git diff --check` clean.
Rejected: Relying on color badges alone without plain-word conflict explanations in `ClashChecker.jsx`, enabling `Tạo booking` before `proposal.status === 'accepted'`, promising to hold a slot before the 30% deposit is paid, or keeping the static PA#2 `Advice.jsx` fixture on `/advice`.

### 2026-12-01 — Review T14 QA và giữ PR ở Draft
Tool: Codex.
Request: Review lại thay đổi QA vừa làm, cải thiện nếu cần, tiếp tục công việc và không tự merge.
Kept: Không merge PR #5 vào `pa3`, không sửa source T07/T08 của đồng đội; giữ commit đồng bộ `pa3` `aa7acb2` chỉ trên nhánh cá nhân `fix/qa-integration`.
Changed: Review regression test phát hiện assertion ban đầu đọc state nội bộ và chỉ đo nút có class `.button`; đổi sang kiểm tra đường đi thực tế sau logout rồi login tài khoản khách, và đo toàn bộ button/link trong `main`. Suite phát hiện thêm lỗi dọn Chrome profile (`ENOTEMPTY`); khởi chạy Chrome trong process group riêng, dừng cả nhóm và retry khi xóa profile. Chạy lại: build PASS, G8 14/14, G1/G2 9/10; lỗi còn lại khách bị đưa vào `/staff` rồi nhận 403. Log hiện tại ở `checks/t14-integrated-browser.log`.
Rejected: Không đổi kỳ vọng test để che lỗi logout, không đánh dấu T14 đạt, không merge vào `pa3`.
By hand: Không quan sát thấy chỉnh sửa thủ công của người dùng.

### 2026-12-01 — Task T12: Implement Admin Bookings Management (G10) and Superadmin Panel (G11)
Tool: Antigravity (Gemini 4 Carbon).
Request: Pull merged T11 from `pa3` and implement task T12 on branch `feat/viet-g10-g11` (`AdminBookings.jsx` for G10 and `SuperadminPanel.jsx` for G11, admin API module, validation, route/nav wiring, and QA tests).
Kept: Unmodified `docs/api/`, `mock/`, `client/package.json`, `client/package-lock.json`, `client/vite.config.js`, `AuthContext.jsx`, `ProtectedRoute.jsx`, `authRouting.js`, `ClashChecker.jsx`, and all prior PA#2/PA#3 logs and tests.
Changed: Created `client/src/api/admin.js`, added `listBookingPaymentsApi` in `client/src/api/bookings.js`, created `client/src/utils/adminValidation.js`, built `client/src/screens/AdminBookings.jsx` (G10: booking list + 4-status URL filter, direct `/admin/:bookingId` support, payment transaction reconciliation via `GET /api/payments?bookingId=...`, clash-checked rescheduling via `ClashChecker` with `excludeBookingId`, final delivery URL form via `PATCH /api/bookings/:id/final-link`, and cancellation form via `PATCH /api/bookings/:id` with 5–300 char reason), and built `client/src/screens/SuperadminPanel.jsx` (G11: Admin accounts list + creation form handling `400` field errors and `409` duplicate email while retaining inputs, plus system settings form updating `openingHours` and `reminderHoursBefore` in place). Replaced `RoleLanding` placeholders in `client/src/main.jsx` with `/admin`, `/admin/:bookingId`, and `/superadmin`, updated `Layout.jsx` nav label to `Quản lý Booking`, added `.button-danger` and `.superadmin-grid` rules in `client/src/styles.css`, added `client/tests/admin-validation.test.mjs` and `client/tests/browser/admin-superadmin.test.mjs`, updated `FRONTEND.md` and `brief.md`, and rebuilt `client/dist/`. Verified via `npm --prefix client test` (17/17 PASS), `authRouting.test.js` (6/6 PASS), `CHROME_BIN=/usr/bin/brave npm --prefix client run test:browser` (36/36 PASS across all 4 browser suites at `360px`/`768px`/`1280px` with 0 overflow, 1 `h1`, 1 `main`, all controls labeled & `>=16px`, tap targets `>=44px`, role guard `403` check on `/superadmin`, and 0 runtime exceptions), `git diff -- docs/api mock` empty, and `git diff --check` clean.
Rejected: Creating a separate `client/src/api/payments.js` file that could conflict with T09 (`feat/quan-g7-g9-payment`), trimming the Admin password field before submission, or allowing rescheduling/cancellation on locked (`Hoàn thành` / `Đã hủy`) bookings.

### 2026-12-01 — T14: QA thêm các màn T10/T11 sau khi nhóm merge
Tool: Codex.
Request: Tiếp tục review phần Trường sau khi có thêm cập nhật từ đồng đội, cải thiện nếu cần và không tự merge PR.
Kept: PR #5 ở Draft; không sửa source của T10/T11 và không merge PR vào `pa3`.
Changed: GitHub xác nhận PR #14/T10 và #15/T11 đã được đồng đội merge. Đồng bộ `pa3` tại `ce8908b` vào nhánh QA bằng `bbecce2`, giữ đủ AI-LOG và prompt theo thứ tự, đánh lại Prompt 19–22 liên tục trong `brief.md`. Chạy browser suite: T10 7/7, T11 7/7, G8 14/14, G1/G2 9/10; TAP có 42 nodes (40 pass, hai fail tính cả test cha cho một lỗi logout G2). Ba validation suites và Auth routing PASS. Contract gate trên mock mới PASS 121/121 examples, 33/33 endpoint (`checks/t14-contract-post-t10-t11.log`). Ghi nhận ca còn thiếu riêng: anti-double-submit G3, đủ bốn filter G4 và proposal reject G6. T09/T12 chưa có PR/nhánh; QA G7/G9/G10/G11 chưa thể chạy.
Rejected: Không sửa luồng auth T07/T08 của đồng đội để né lỗi; không đánh dấu T14 đầy đủ, không đổi PR #5 khỏi Draft và không merge PR vào `pa3`.
By hand: Không quan sát thấy chỉnh sửa thủ công của người dùng.


### 2026-12-01 — T14: kế hoạch QA sau T12
Tool: Codex.
Request: tiến hành lên kế hoạch sau đó làm các phần có thể làm đi
Kept: Nhánh fix/qa-integration, PR #5 Draft; không merge PR hoặc sửa contract/mock.
Changed: Đọc GitHub xác nhận T12/PR #16 MERGED (pa3 187c9b5), T09/PR #17 CLOSED/unmerged. Đồng bộ pa3 vào nhánh QA bằng 6203ece; giữ log/prompt hai phía, đánh số prompt liên tục. Viết kế hoạch và checklist các lát G3/G4/G6/G10/G11. Checkout làm việc ở /tmp/GradStudio-qa vì workspace được cấp không tồn tại và checkout gốc chỉ đọc. Chưa có kết quả test mới trong bước kế hoạch.
Rejected: Không tích hợp code T09 chưa duyệt, không sửa source đồng đội để che lỗi G2, không coi đồng bộ nhánh cá nhân là merge PR vào pa3.


### 2026-12-01 — T14: bổ sung G3/G4/G6 và sửa cleanup của browser tests
Tool: Codex.
Request: Làm các phần QA có thể thực hiện theo kế hoạch.
Kept: Assertion G2, sản phẩm T07–T13, API/mock/checker và dependency không đổi.
Changed: Thêm ca G3 giữ POST đang chờ để thử click hai lần (đúng một POST/một hội thoại mới), G4 đối chiếu đủ bốn filter với API và dữ liệu tạo qua API, G6 từ chối qua UI rồi hậu kiểm 409 khi Admin tạo booking. Giữ ca đồng ý với đề xuất mới. Chạy test bắt ENOTEMPTY khi Chrome còn ghi profile, giữ log before; thêm lifecycle dùng process group riêng, retry xóa profile và luôn đóng server dù cleanup lỗi. Đồng bộ cleanup trong năm browser suites. Lượt chạy sau còn vướng cổng do test cũ chưa hết timeout và request bị hủy khi điều hướng; chờ lượt cũ kết thúc, đợi tài nguyên cuối G4 tải xong trước chuyển document. Lượt focused cuối PASS 23/23, không skip (checks/t14-extended-focused.log).
Rejected: Không sửa kỳ vọng sản phẩm hoặc bỏ qua eventErrors; không sửa auth của Quân; không nhận full T14 PASS từ 23 test này.


### 2026-12-01 — T14: routes, mode thật và phát hiện lỗi G10 sau hủy
Tool: Codex.
Request: Tiếp tục phần QA có thể thực hiện theo kế hoạch, không tự merge.
Kept: Source client/src, docs/api, mock, tool/tools giữ nguyên so với pa3 187c9b5; không thay kỳ vọng G2 hoặc G10 để suite xanh.
Changed: Thêm routes-states.test.mjs cho direct/F5/3 widths, bốn role/403/404; 15 ca mode thật qua restart mock và Retry không reload/token cũ; 30 phép đo layout/text/contrast và hai Tab/focus targets G10/G11. Lưu 12 HTML, 5 ảnh và JSON không có token/header. Ca hủy GS-1021 bắt lỗi danh sách vẫn giữ booking Đã hủy dưới filter Đã đặt lịch trong khi API loại đúng. Browser cuối có 62 nodes: 58 PASS, 4 FAIL (hai lỗi sản phẩm G2/G10 và hai test cha), không skip/cancelled, log t14-current-browser.log. Build cuối PASS; bốn validation files và Auth routing PASS; checker mock mới 121/121 examples, 33/33 endpoints, exit0. Review phát hiện prefix HTML có literal backslash-n; sửa serializer dùng String.fromCharCode(10), chuẩn hóa đúng newline cho snapshot đã lưu (DOM không đổi), kiểm tra byte prefix của đủ 12 file; không nhận Nu0 cho snapshot mới. Rebuild dist thay hash do Tailwind tự quét tên field outline trong test sinh thêm utility không dùng; mã ứng dụng không đổi.
Rejected: Không gửi HTML ra ngoài hoặc tải dependency validator mới; không tích hợp T09 chưa duyệt. Không sửa source đồng đội; không báo full G1–G11, full accessibility hay Nu đã đạt. Giữ toàn bộ kết quả FAIL thật để reviewer xử lý.


### 2026-12-01 — T14: bàn giao bằng chứng và blocker hiện tại
Tool: Codex.
Request: Hoàn thiện phần có thể làm rồi cập nhật PR để người khác review.
Kept: Các log/snapshot lịch sử, test G2/G10 đang FAIL và PR #5 Draft; không sửa source của Quân/Việt.
Changed: Tổng hợp steps/actual/expected/owner của QA-04 và QA-06 vào checks/t14-followup.md; cập nhật ma trận, blocker, tiến độ Trường, checklist/kế hoạch và FRONTEND theo pa3 đã có T12. GitHub kiểm tra trước push vẫn có T09 PR17 CLOSED/unmerged và PR5 Draft/no reviews. git diff --check bắt whitespace dòng trống của stdout Node và HTML browser; chỉ chuẩn hóa dòng trống, giữ nguyên mọi dòng có nội dung và lỗi thực. HTML mới vẫn chưa Nu, không gửi ra ngoài. Mã ứng dụng/contract/mock/checker không đổi so với pa3 187c9b5. Chuẩn bị push nhánh cá nhân và cập nhật PR #5, không merge.
Rejected: Không xóa lỗi đang mở khỏi báo cáo, không dùng Nu G8 cũ để nhận G10/G11 đạt; không nộp T15 thay Quân.


### 2026-12-01 — Kế hoạch phối hợp runner T09, filter G10 và nghiệm thu T14
Tool: Codex.
Request: Lập kế hoạch chi tiết cho phần Quân sửa runner PR18, Việt sửa G10 và Trường nghiệm thu T14.
Kept: Demo ở PR18 059b0c7, pa3 187c9b5, PR5 Draft; không sửa mã sản phẩm hoặc merge PR.
Changed: Fetch xác nhận chưa có bản sửa mới; ghi kế hoạch A/B/C theo đúng nhánh, file, acceptance, test RED/GREEN, commit và peer review. Giữ riêng fix runner với patch Vite để tránh chép nhầm phiên bản. Bổ sung ca filter hiện hành khi request pending và gate QA nguồn tích hợp. Đọc release Nu chính thức xác nhận có vnu.linux.zip để lập phương án chạy cục bộ khi PATH chưa có Java/vnu; chưa tải hoặc chạy checker. Cập nhật task plan/checklist và blocker để phản ánh G2 đã đạt trên PR18 nhưng chưa tích hợp. Lưu nguyên prompt ở brief; kiểm tra diff chỉ tài liệu và không có source/mock/contract thay đổi.
Rejected: Không dùng kết quả pre-merge để nhận pa3 đạt; không gửi HTML ra ngoài, không thêm dependency app, không đổi danh tính commit hoặc tự merge. Không chạy test lại cho lượt chỉ lập kế hoạch.


### 2026-12-01 — T14: kiểm thử luồng liên hoàn và bổ sung T09 vào ma trận QA
Tool: Codex.
Request: tiến hành thực hiện cho cả 3 người theo kế hoạch đi
Kept: Test hồi quy G2 vẫn cấm về khu vực Staff/403 khi đăng nhập khách; giữ toàn bộ assertion nghiệp vụ, không skip. Không đưa source T09/G10 chưa review vào nhánh QA công bố; PR5 giữ Draft.
Changed: Thêm full-journey.test.mjs: một mock normal sạch, tạo yêu cầu qua UI, clash/proposal/accept/GS-1024, cọc thất bại rồi 540000 thành công, reminder mốc13:00, Mai/Tuấn hoàn thành việc và upload PNG, chọn ảnh/trả1260000/finalLink/receive/G11. Mở rộng route suite lên 14 route, 21 ca mode thật, 105 phép đo; bắt buộc font và contrast thay vì chỉ ghi JSON. Test home khách đọc route cấu hình nhưng chỉ cho phép /review hoặc /my-bookings, vẫn kiểm tra không alert. Thêm checks/keyboard-journey.mjs: 8 Tab/focus targets G7/payment/gallery, Enter/Arrow/Space hoạt động; sửa harness thiếu text carriage-return của Enter sau khi timeout, không sửa app để né lỗi. Bản ghép tạm detached 27f7f2f gồm QA84a2c0c + PR18b852f93 + PR19 3be2ab5 chạy browser84/84, unit5files/Auth1file, mock24/24, contract121/121 và33/33 PASS. Sau thêm assertion font/contrast chạy riêng route suite15/15 PASS. SHA256 source/test và giới hạn pre-merge được lưu trong bằng chứng kèm theo; build riêng source QA PASS, dist không đổi.
Rejected: Không merge PR hoặc bật auto-merge; không force-push, không đổi tác giả sang Quân/Việt. Không nhận pa3 đã đạt vì hai PR còn OPEN; các test mới yêu cầu T09/G10 và chưa PASS trên source QA chưa tích hợp. Không đổi docs/api/mock/checker hoặc thêm dependency app. Không gửi HTML ra ngoài.


### 2026-12-01 — T14: lưu bằng chứng pre-merge và cập nhật gate review
Tool: Codex.
Request: Hoàn tất ba phần theo kế hoạch và công bố đúng nhánh để đồng đội review.
Kept: Lưu kết quả FAIL lịch sử; PR18/19 OPEN và PR5 Draft, pa3/main giữ nguyên. Không nhận pre-merge là nghiệm thu pa3 hoặc fullWCAG.
Changed: Lưu browser84/84, route focused15/15, unit/Auth PASS, mock24/24 và contract121/121/33/33 trên mock mới;105geometry/21modes/14routes,8keyboardtargets,119HTML/49PNG, manifest và SHA256. Tải Nu Linux từ release validator chính thức (archiveSHA256 a65fef69200d702466499055f7b73a284646ebeaa5b5b8db06c235067a2649f4), chạy cục bộ26.11.28:0errors/11warnings; giữ output cảnh báo aria-invalid radio và role=list ul, không sửa app vượt phạm vi. Chuẩn hóa dòng trống trong log/HTML để git diff --check sạch rồi chạy lại Nu; kiểm tra119heading không nhảy cấp. Đã xem ảnh mobile G7, payment focus và gallery hoàn tất. Cập nhật plan/todo/matrix/blocker/progress/FRONTEND và báo cáo tái lập, chỉ rõ source branch QA chưa có dependency T09/G10 nên còn gate chạy lại sau peer merge. Fetch trước công bố xác nhận PR18b852f93, PR19 3be2ab5, pa3 187c9b5 và main a8d7717.
Rejected: Không gửi HTML ra ngoài, không commit Nu runtime/node_modules hoặc thông tin thật; ảnh upload là PNG demo1px. Không đổi docs/api/mock/checker, không merge PR, không thay dist QA bằng binary của bản ghép thử. Không nhận0warnings hoặc T15 hoàn tất.

### 2026-12-01 — T09: chạy browser suites tuần tự
Tool: Codex.
Request: tiến hành thực hiện cho cả 3 người theo kế hoạch đi
Kept: PR18 trên feat/quan-g7-g9-payment, dependency và lock Vite 7.3.1, mã T09/Auth và contract/mock không đổi; commit dùng danh tính Trường là người thực hiện.
Changed: Đổi riêng test:browser thêm --test-concurrency=1 để các file dùng chung cổng không chạy đồng thời. Lượt trước đã lưu RED: 15/17 nodes PASS, hai fail EADDRINUSE/Port already in use. Chuẩn bị chạy chính npm command trên nhánh này; chưa công bố PASS mới trong commit script.
Rejected: Không chép package QA có patch Vite 7.3.8 sang T09; không skip test, không thay assertion hoặc tự merge PR.


### 2026-12-01 — T09: dọn Chrome và server sau test
Tool: Codex.
Request: Thực hiện A2 của kế hoạch ba phần.
Kept: Runner tuần tự, source nghiệp vụ và các assertion nguyên trạng; chỉ dùng dependency hiện có.
Changed: Lệnh gốc sau sửa runner vẫn tái hiện ENOTEMPTY ở Admin/Superadmin sau bốn ca chức năng PASS, rồi không tự thoát; watchdog dừng sau 75 giây. Tái sử dụng lifecycle helper đã được kiểm chứng trên nhánh QA cho các suite, gồm T09; Chrome có process group riêng, xóa profile có retry và server luôn được đóng kể cả lỗi cleanup. Không nuốt lỗi dọn profile trong test T09 nữa.
Rejected: Không skip test hoặc chỉ kéo dài timeout để che treo; không sửa contract/mock hoặc code sản phẩm.


### 2026-12-01 — T09: đợi nhắc lịch tải xong trong test
Tool: Codex.
Request: Hoàn thiện runner tới khi lệnh npm thật đạt.
Kept: Tất cả assertion nghiệp vụ G7/G9 và source ứng dụng không đổi.
Changed: Lượt chạy sạch sau cleanup đạt 37/38 nhưng bắt race trong test: số lượng booking tải xong trước GET notifications, trong khi test đọc ngay câu nhắc lịch rỗng. Thêm chờ đúng trạng thái nhắc lịch của GS-1024 trước khi chụp text; không thêm sleep cố định hoặc bỏ assertion. Tiếp tục chạy lại toàn lệnh để xác nhận.
Rejected: Không sửa UI để đáp ứng thứ tự giả định của test và không xóa kiểm tra nhắc lịch.


### 2026-12-01 — T09: nghiệm thu runner và bàn giao PR18
Tool: Codex.
Request: Hoàn thiện phần Quân theo kế hoạch ba phần.
Kept: Lock/dependency Vite 7.3.1 và mã ứng dụng không đổi; không merge PR.
Changed: Nguyên lệnh npm browser sau sửa cleanup/chờ notifications PASS 38/38, 0 skip/cancelled, tự thoát. Năm unit files và Auth routing PASS. Lưu log port RED, cleanup RED và GREEN thật; FRONTEND ghi cách chạy. Review diff xác nhận không thay API/mock, không nuốt lỗi cleanup và không thay kỳ vọng hành vi G2/T09. Đẩy nhánh feat/quan-g7-g9-payment để PR18 được peer review.
Rejected: Không nhận T14/full pa3 PASS từ runner nhánh riêng; không chép patch Vite QA sang PR18.


### 2026-12-01 — G10: test RED cho danh sách lọc và response hủy chậm
Tool: Codex.
Request: tiến hành thực hiện cho cả 3 người theo kế hoạch đi
Kept: Nhánh feat/viet-g10-g11 được fast-forward tới pa3 187c9b5; contract/mock và dữ kiện seed không đổi. Danh tính commit Trường đúng người thực hiện.
Changed: Thêm browser test chín ca cho filter Đã đặt lịch/Tất cả/Đã hủy, empty sau hủy cuối, lỗi 400/409/500/network, đổi filter và đổi booking khi PATCH bị giữ. Helper cleanup dùng lại từ QA. RED xác nhận bốn lỗi sản phẩm: không loại booking, không empty, không thêm vào filter vừa đổi và response cũ thay chi tiết booking mới; năm ca còn lại PASS. Sửa lỗi quoting selector trong test trước lượt RED chính thức; log cuối không tính lỗi harness này là lỗi ứng dụng.
Rejected: Không sửa seed, không thay API hoặc kỳ vọng để xanh; chưa sửa source trong commit RED.


### 2026-12-01 — G10: cập nhật đúng filter và giữ chi tiết booking đang chọn
Tool: Codex.
Request: Thực hiện bản sửa G10 sau khi đã lưu test RED.
Kept: API/schema/mock, UI form và các quy tắc khóa booking nguyên trạng.
Changed: applyInPlaceBookingUpdate chỉ đổi chi tiết/announcement khi id đang chọn khớp response; cập nhật danh sách bằng id, áp filter hiện hành và giữ thứ tự API. Trường hợp người dùng đổi sang filter Đã hủy trong lúc PATCH pending có thể nhận booking vừa khớp mà không F5. FinalLink compact response được merge với booking đầy đủ tại card trước khi cập nhật danh sách. Chạy test browser G10 đạt 10/10 TAP nodes (chín ca con và test cha), giữ input/danh sách khi 400/409/500/network; production build PASS. Lưu GREEN và giữ RED bốn lỗi trước sửa.
Rejected: Không thêm count state độc lập, không reload trang hoặc thay dữ liệu API; không áp response booking cũ lên chi tiết booking mới.


### 2026-12-01 — G10: kiểm tra hồi quy và công bố PR sửa
Tool: Codex.
Request: Hoàn thiện phần Việt theo kế hoạch ba phần.
Kept: Mã ngoài AdminBookings, contract/mock/checker và dependency nguyên trạng.
Changed: Chạy nguyên npm browser của nhánh T12 có test mới đạt 46/46, không skip/cancelled và tự kết thúc; bốn validation files PASS. Lưu GREEN toàn lệnh cùng RED/GREEN focused, cập nhật FRONTEND. Review xác nhận finalLink compact vẫn giữ dữ liệu card đầy đủ và đổi lịch vẫn qua ca cũ. Đẩy feat/viet-g10-g11, mở PR sửa mới vào pa3 thay vì mở lại PR16 đã merge.
Rejected: Không thay số liệu seed, không đưa T09 vào nhánh sửa G10; không merge PR hoặc nhận T14 tích hợp đã đạt.


### 2026-12-02 — Merge PR #18 và PR #19 vào nhánh `pa3`
Tool: Antigravity (Gemini 4 Hydrogen).
Request: Hãy merge 2 pr #18 #19 vào pa3
Kept: Toàn bộ `docs/api/`, `mock/`, `client/package-lock.json`, và các log/prompt lịch sử PA#2/PA#3 từ cả hai nhánh; không thêm dependency ngoài.
Changed: Fast-forward `pa3` tới `origin/pa3` (`187c9b5`), merge PR #18 (`origin/feat/quan-g7-g9-payment`, `b852f93`) và PR #19 (`origin/feat/viet-g10-g11`, `3be2ab5`) vào `pa3`; xử lý xung đột tại `AI-LOG.md`, `FRONTEND.md`, `brief.md` theo đúng thứ tự thời gian và rebuild lại `client/dist/` từ mã nguồn hợp nhất. Đã kiểm tra `git diff --cached -- docs/api mock` trống, `git diff --check` sạch, `node --test client/src/utils/authRouting.test.js` (6/6 PASS), `npm --prefix client test` (26/26 PASS), `node --test mock/tests/*.test.mjs` (24/24 PASS), `CHROME_BIN=/usr/bin/google-chrome npm --prefix client run test:browser` (48/48 PASS, 0 skip/cancelled), và `node tools/contract-check.mjs` trên mock mới (121/121 PASS, 33/33 endpoints).
Rejected: Không giữ bản build `client/dist/` cũ từ từng PR riêng lẻ, không bỏ sót log của một trong hai nhánh khi gộp `AI-LOG.md`/`brief.md`.


### 2026-12-02 — T14: đồng bộ nguồn đã tích hợp trước nghiệm thu cuối
Tool: Codex.
Request: Kiểm tra T14 và hoàn thành phần còn thiếu, mở PR cho đồng đội review.
Kept: Nhánh fix/qa-integration, lịch sử QA, Vite7.3.8 và toàn bộ source pa3 7143fcc; không merge PR.
Changed: Đọc lại dòng T14 của bảng phân công gốc; PR18/19 đã MERGED, PR5 CLOSED/unmerged. Clone checkout riêng vì checkout gốc ở main_project chỉ đọc và workspace PA3 không tồn tại. Merge pa3 vào QA; giữ hai phía AI-LOG/brief/FRONTEND và đánh lại số prompt liên tục. Git restore không xử lý được conflict asset rename/delete, dùng git rm đúng thư mục dist rồi lấy dist pa3 để chờ build đúng lock QA. Bổ sung kế hoạch nghiệm thu nguồn thật, alias routes còn thiếu và Nu mới. Chưa ghi kết quả chạy mới khi chưa thực hiện.
Rejected: Không nhận T14 đạt từ pre-merge84/84; không gửi HTML ra ngoài, không thay contract/mock/checker hoặc sửa chức năng để che test.
By hand: Không quan sát thấy chỉnh sửa thủ công trong checkout tạm của lượt này.


### 2026-12-02 — T14: hoàn tất route/alias, bàn phím và cách ly mạng của bộ QA
Tool: Codex.
Request: Hoàn thành phần nghiệm thu T14 còn thiếu rồi mở PR mới.
Kept: Source ứng dụng/API/mock/checker khớp pa3 7143fcc; mọi assertion lỗi và nghiệp vụ, không skip. Giữ dữ kiện GS1024, số tiền, vai trò và các log FAIL thật.
Changed: Thêm hai alias và kiểm tra16URL/48lượt direct-F5 ở3widths, query/hash, heading/alt/landmarks; bổ sung console error cho journey/keyboard. Công cụ keyboard xác định root theo file và ghi sang t14-final. Lượt đầu84/85 lộ Invalid InterceptionId khi request bị hủy lúc điều hướng; thử đợi networkidle vẫn83/85 nên không giữ cách chữa chưa đủ. Dùng schema chính thức CDP Network.setBlockedURLs cho subresources và Fetch guard chỉ Document; legacy wildcard để fail-closed khi Chrome cũ không hỗ trợ urlPatterns. Gate hai server loopback bắt được native block không chặn top-level navigation, bổ sung Document guard rồi1/1PASS, server bị cấm nhận0request. Một lượt mới71PASS/14FAIL/1cancelled do bộ ghi request đọc url trước khai báo; sửa thứ tự và chỉ tính HTTP(S) ngoài origin, giữ log. Lượt cuối lệnh npm browser đầy đủ86/86PASS,0fail/skip/cancelled,tự thoát; keyboard8targetsPASS,0exception/console. Chụp125HTML/51PNG, chưa nhận Nu0 trước bước validator tiếp theo. Đã xem ảnh payment360 và bàn giaoAdmin1280. Unit5file/Auth1file,mock24/24,contract121/121/33/33 và audit0 được kiểm tra mới trên cùng source/lock.
Rejected: Không bỏ qua Invalid InterceptionId hoặc assertion eventErrors; không tăng timeout để che lỗi, không sửa app cho test xanh. Không gọi probe ngoài mạng hoặc gửi HTML ra ngoài; gate chỉ dùng loopback. Không merge PR hoặc thay đổi danh tính commit.
By hand: Không quan sát thấy chỉnh sửa thủ công của người dùng trong checkout tạm.


### 2026-12-02 — T14: lưu nghiệm thu nguồn thật và chuẩn bị PR Ready
Tool: Codex.
Request: Hoàn tất T14 rồi mở PR cho đồng đội review.
Kept: Báo cáo/log lỗi lịch sử và pre-merge, source ứng dụng/API/mock/checker khớp pa3 7143fcc; không merge PR.
Changed: Sau code ff8ebd9, lưu browser86/86, unit5file/Auth1file, mock24/24, fresh contract121/121/33/33, audit0 và keyboard8targets;111geometry/48direct-F5/21mode/2alias queryhash. Nu26.11.28 chạy cục bộ125renderedHTML +dist/index.html:0errors/11warnings và3ghi chú void element, giữ14info trongJSON. Không gửi HTML ra ngoài. Chuẩn hóa dòng trống tronglog/HTML rồi validator;125heading không nhảy cấp,51PNG, SHA256 source/test/dist và version trongmanifest. Giữ RED84/85,83/85, callback71/86 và gate native ban đầu; ghi rõ nguyên nhân/sửa harness, không che lỗi. Cập nhật matrix/blockers/plan/todo/FRONTEND/truong-status để đóng G2/G10 sau nghiệm thu nguồn đã merge; PR5 cũ CLOSED, chuẩn bị PR Ready mới. Build cuối được kiểm tra đúng source/lock trướcpush; T15 thuộcQuân.
Rejected: Không báo0warnings/fullWCAG hoặc T15 đã xong; không xóa FAIL thật, không skip/cancelled lượt cuối. Không commit node_modules/Nu runtime hoặc dữ liệu thật, không tự merge PR.
By hand: Không quan sát thấy chỉnh sửa thủ công của người dùng trong checkout tạm.


### 2026-12-02 — T14: công bố PR20 để đồng đội review
Tool: Codex.
Request: Mở PR sau khi hoàn tất nghiệm thu T14.
Kept: pa3 7143fcc/main a8d7717 và quyền merge dành cho đồng đội; các hash source/test/dist nghiệm thu không đổi.
Changed: Push đúng fix/qa-integration, mở https://github.com/Ducquanbm2/GradStudio/pull/20 vào pa3, xác nhận OPEN/Ready (draft=false), mergeable=true, merged_at=null và auto_merge=null. PR20 thay PR5 đã đóng. Đính kèm PR vào chat, liên kết PR thật trong báo cáo/checklist/trạng thái; cập nhật checksum và gói bằng chứng. Đây là thay đổi tài liệu sau khi86/86browser vàNu0errors đã đạt, không cần chạy lại bộ test ứng dụng.
Rejected: Không tự review-approve hoặc merge PR20, không bật auto-merge, không push vào pa3/main.
By hand: Không quan sát thấy chỉnh sửa thủ công của người dùng trong checkout tạm.


### 2026-12-02 — T15: Hoàn thiện tài liệu nộp bài, kiểm tra cuối và đóng gói PA#3
Tool: Antigravity (Gemini 4 Hydrogen).
Request: Kiểm tra tiến độ PA#3 sau khi merge PR #20 (`8daeb16`), hoàn thiện tài liệu nộp bài (`FRONTEND.md`, `SELF_ASSESSMENT_REPORT.md`, `AI-LOG.md`, `brief.md`), kiểm tra/build lại, commit lên `pa3`, merge `pa3` vào `main` và đóng gói file `.zip` nộp bài.
Kept: Toàn bộ mã nguồn ứng dụng `client/src/`, `docs/api/`, `mock/`, `client/package.json`, `client/package-lock.json`, `checks/t14-final/`, và toàn bộ lịch sử nhật ký/prompt PA#2 và PA#3 trước đó.
Changed: Chạy `npm --prefix client ci --ignore-scripts` để đồng bộ `vite` `7.3.8` trên máy cục bộ theo lockfile sau PR #20. Cập nhật `FRONTEND.md` đủ 7 mục theo rubric PA#3 (Team 3 thành viên, How to run it gồm cả `npm run dev` và `npx vite preview`, Demo accounts, bảng Routes dùng ID seed có sẵn `CONV-1024`/`GS-1023`/`GS-1022`/`PAY-1023-DEP` kèm ghi chú `(after G7)` và danh sách endpoint gọi, mục Product owner decisions xác nhận bám brief/rubric và không dùng post PO ngoài, mục Libraries nêu lý do từng thư viện, và mục Not done). Thay thế `SELF_ASSESSMENT_REPORT.md` từ bản PA#2 sang báo cáo PA#3 đủ 9 tiêu chí (98/100 điểm) kèm bằng chứng file/route/test/commit và mục phần chưa làm được. Ghi nhận và hoàn nguyên chỉnh sửa ngoài ý muốn ở `checks/t14-final/keyboard/` phát sinh khi chạy lại `checks/keyboard-journey.mjs`. Chạy đầy đủ kiểm tra sau cập nhật: `npm --prefix client run build` PASS (`index-CH1yqRwg.js`, `index-obMMEiCy.css`), `node --test client/src/utils/authRouting.test.js` (6/6 PASS), `npm --prefix client test` (26/26 PASS), `node --test mock/tests/*.test.mjs` (24/24 PASS), `node tools/contract-check.mjs` trên mock sạch (121/121 ví dụ, 33/33 endpoints, 0 FAIL), `CHROME_BIN=/usr/bin/google-chrome npm --prefix client run test:browser` (86/86 PASS, 0 fail/skip/cancelled), `node checks/keyboard-journey.mjs` PASS (8 targets), và kiểm tra `git diff -- docs/api mock` trống, `git diff --check` sạch. Commit T15 lên `pa3`, merge `--no-ff` `pa3` vào `main` và đóng gói file `24120218-24120245-24120486_98.zip` (gồm `.git/` và `client/dist/`, loại bỏ hoàn toàn `node_modules/`).
Rejected: Không bịa link Product Owner ngoài, không sửa `docs/api/` hay `mock/`, không squash lịch sử khi merge `pa3` vào `main`, và không giữ `node_modules/` trong file `.zip` nộp.

## PA#4

### 2026-12-13 — Dọn dẹp `.gitignore` trước task P01
Tool: Antigravity (Gemini 4 Neon).
Request: Bỏ bớt các file không cần thiết của PA#3 (file plan, file zip nộp bài, v.v.) vào `.gitignore` để làm gọn kho trước khi thực hiện PA#4 task P01.
Kept: Giữ nguyên toàn bộ mã nguồn PA#3, `docs/api/`, `mock/`, `client/`, `design/`, `checks/`, `AGENTS.md` đang chỉnh sửa của người dùng, và toàn bộ lịch sử `## PA#2`, `## PA#3` trong `AI-LOG.md`.
Changed: Cấu trúc lại `.gitignore` thành các nhóm rõ ràng: (1) `node_modules/`, `.vite/`; (2) biến môi trường/bí mật và thư mục upload cho PA#4 S2/S5 (`.env`, `.env.*`, `!.env.example`, `marking.env`, `server/uploads/`, `uploads/`); (3) gói nén và thư mục giải nén nộp bài (`*.zip`, `24120218-24120245-24120486_*/`); (4) file ghi chú plan/review cục bộ (`implement_plan_*.md`, `review-*.md`, `tasks/`), đồng thời sửa lỗi chính tả cũ `impimplement_plan_T07_fix.md`. Cập nhật nối tiếp `brief.md` (Prompt 38 nguyên văn) và `AI-LOG.md` (mở mục `## PA#4`). Đã kiểm chứng bằng `git status --short --ignored`, `git check-ignore -v` (xác nhận `server/.env`, `marking.env`, `server/uploads/*`, `24120218-24120245-24120486_98.zip`, `24120218-24120245-24120486_98/`, `implement_plan_*.md` bị bỏ qua; trong khi `server/.env.example`, `design/07-build-plan.md`, `docs/api/README.md` không bị bỏ qua) và `git diff -- docs/api mock`.
Rejected: Không dùng pattern quá rộng như `*plan*.md` để tránh vô tình chặn `design/07-build-plan.md`; chưa tự ý chạy `git rm --cached -r tasks/` cho 12 file đã được track từ PA#3 trong `tasks/` khi chưa có xác nhận từ người dùng.

### 2026-12-13 — P01: Khởi tạo khung `server/`, cấu hình env, Express app & Error Handler
Tool: Antigravity (Gemini 4 Neon).
Request: Khởi tạo nền tảng `server/` cho PA#4 task P01 gồm `package.json` + `package-lock.json` chỉ dùng gói pure-JS (`express`, `pg`, `jsonwebtoken`, `bcryptjs`, `dotenv`, `multer`, `nodemailer`, `supertest`), 4 scripts chuẩn (`start`, `seed`, `test`, `reminders`), `server/.env.example`, module đọc env duy nhất `server/src/config/env.js` chặn thiếu `JWT_SECRET`/`DATABASE_URL` (S2), cấu trúc thư mục modular (`config/`, `db/`, `middleware/`, `routes/`, `services/`, `utils/`), `server/src/app.js` + `server/src/index.js`, CORS chặt theo `CORS_ORIGIN` (S3), middleware Error Handler chuẩn One Error Shape không lộ `stack`, và `GET /api/health`.
Kept: Toàn bộ hợp đồng `docs/api/`, `mock/`, `client/`, `AGENTS.md`, `brief.md` (đã có sẵn Prompt 2) và toàn bộ lịch sử `## PA#2`, `## PA#3` trong `AI-LOG.md`.
Changed: Khởi tạo `server/package.json` (`"type": "module"`, 4 scripts theo yêu cầu), sinh `server/package-lock.json` và tạo `server/.env.example` đủ các biến môi trường với placeholder an toàn. Trong lần cài đầu, `npm audit` báo cảnh báo cũ ở `multer@1.x` và lỗ hổng high ở `nodemailer@6.x`, nên đã nâng cấp lên `multer@2.x` và `nodemailer@10.x` để đạt `0 vulnerabilities` và `hasInstallScript: []`. Tạo cấu trúc modular trong `server/src/`: `config/env.js` (module duy nhất đọc `process.env`, thoát `process.exit(1)` khi thiếu/rỗng `JWT_SECRET` hoặc `DATABASE_URL`), `utils/appError.js`, `middleware/cors.js` (chỉ cấp `Access-Control-Allow-Origin` khi khớp chính xác `CORS_ORIGIN`, loại bỏ `*`), `middleware/errorHandler.js` (xử lý `SyntaxError` JSON hỏng -> `400`, payload quá lớn -> `413`, `AppError`, 404 và lỗi nội bộ -> `500` theo chuẩn `{ error: { code, message, fields } }`, không bao giờ trả `stack`), `routes/index.js` (`GET /api/health` -> `{ ok: true }`), `app.js`, `index.js`, cùng `db/.gitkeep` và `services/.gitkeep`. Đã kiểm chứng: `rm -rf node_modules && npm ci --ignore-scripts` PASS (`0 vulnerabilities`, `hasInstallScript: []`), `grep -rn "process\.env" server/src/` chỉ khớp `config/env.js`, 4 kịch bản S2 thiếu/rỗng `JWT_SECRET`/`DATABASE_URL` đều thoát `exit=1` kèm thông báo ra `stderr`, kiểm thử HTTP qua `supertest` và server thật (`GET /api/health` `200`, `404` & JSON hỏng `400` & lỗi nội bộ `500` đúng One Error Shape không có `stack`, S3 chặn origin lạ và chặn `CORS_ORIGIN=*`), và `git diff -- docs/api mock` trống.
Rejected: Loại bỏ `multer@1.4.5-lts.2` (deprecated) và `nodemailer@6.10.0` (có cảnh báo bảo mật `npm audit`); không cài bất kỳ gói native/install-script nào (`bcrypt`, `sharp`, `better-sqlite3`, ORM tải binary), không đặt giá trị fallback mặc định cho `JWT_SECRET`/`DATABASE_URL`, không dùng `cors()` mở rộng, và không thêm file `schema.sql`/`seed.js` ngoài phạm vi prompt hiện tại.

### 2026-12-13 — P01: Xây dựng PostgreSQL Pool, Schema và Idempotent Seed (đủ 7 Demo Accounts)
Tool: Antigravity (Gemini 4 Neon).
Request: Đọc toàn bộ `docs/api/*.md`, `mock/data/` và `AGENTS.md` để tạo `server/src/db/pool.js` (chỉ đọc `DATABASE_URL` từ `config/env.js`), `server/src/db/schema.sql` (đủ bảng/khóa ngoại/ràng buộc cho toàn bộ API GradStudio) và `server/src/db/seed.js` (idempotent qua `npm run seed`, tạo bảng nếu chưa có, nạp dữ liệu mẫu tháng 10/2026 và đủ 7 tài khoản demo băm mật khẩu bằng `bcryptjs`).
Kept: Toàn bộ hợp đồng `docs/api/`, `mock/`, `client/`, `AGENTS.md`, `brief.md`, cấu hình `server/src/config/env.js` + `app.js` + `errorHandler.js` trước đó, và toàn bộ lịch sử `## PA#2`, `## PA#3` trong `AI-LOG.md`.
Changed: Tạo `server/src/db/pool.js` khởi tạo `pg.Pool` chỉ dùng `env.DATABASE_URL`, cấu hình `types.setTypeParser(1082, ...)` để cột `DATE` luôn trả chuỗi `YYYY-MM-DD` không lệch múi giờ, kèm helper `query` và `withTransaction`. Tạo `server/src/db/schema.sql` gồm 19 bảng (`users`, `studio_info`, `services`, `packages`, `extras`, `sample_photos`, `reviews`, `rooms`, `system_settings`, `conversations`, `messages`, `proposals`, `bookings`, `schedule_blocks`, `payments`, `staff_jobs`, `booking_previews`, `booking_photo_selections`, `notifications`), các ràng buộc `CHECK`/khóa ngoại/chỉ mục duy nhất email không phân biệt hoa thường (`LOWER(email)`), và 6 sequence sinh mã tuần tự (`seq_booking_num` bắt đầu từ `1024`, `seq_conversation_num` từ `1025`). Tạo `server/src/db/seed.js` (xóa `.gitkeep` thừa trong `server/src/db/`) thực thi `schema.sql`, `TRUNCATE ... RESTART IDENTITY CASCADE` trong một transaction, đặt lại toàn bộ sequence, băm mật khẩu 7 tài khoản demo (`u-linh`, `u-customer2`, `u-thao`, `u-mai`, `u-tuan`, `u-staff3`, `u-superadmin`) bằng `bcryptjs` (`cost=10`), và nạp đầy đủ dữ kiện tháng 10/2026 (bảng giá `Gói Tốt nghiệp Premium` `1.800.000₫` / cọc `540.000₫` / còn lại `1.260.000₫` / 30 ảnh, Mai bận `08:00–12:00` ngày `2026-10-24`, `CONV-1024` chưa tạo `GS-1024` để giữ luồng G3–G7 và R1 chiều `13:00–16:00` trống, `GS-1023`/`GS-1022`/`GS-1021` của Linh, cùng `CONV-2001`/`GS-2001` của `customer2` giao cho `staff3` phục vụ kiểm thử S4). Đã kiểm chứng trực tiếp trên container PostgreSQL sạch: chạy `npm run seed` trên DB trống -> kiểm tra đủ 7 hash `bcryptjs` hợp lệ qua `bcrypt.compare`, kiểm tra giá trị gói & lịch Mai `2026-10-24` -> cố tình thêm dữ liệu rác, sửa trạng thái booking và tăng sequence -> chạy lại `seedDatabase()` và `npm run seed` lần nữa, xác nhận toàn bộ số dòng 19 bảng, dữ liệu và sequence giống hệt nhau; kiểm tra `grep -rn "process\.env" server/src/` chỉ còn ở `config/env.js` và `git diff -- docs/api mock` trống.
Rejected: Không lưu mật khẩu plain-text hay seed cứng `GS-1024` ở trạng thái `Đã đặt lịch` (vì sẽ làm trùng khung `13:00–16:00` ngày `2026-10-24` của quy tắc R1 và phá luồng tạo `GS-1024` từ `CONV-1024` trong `03-chat.md`/`05-bookings.md`); không nối chuỗi SQL trong `seed.js` (toàn bộ dùng tham số `$1, $2, ...` theo S1).

### 2026-12-14 — P02: Cập nhật API Contract và Demo Accounts cho PA#4 (`docs/viet-pa4-contract`)
Tool: Antigravity.
Request: Kiểm tra git/log, pull nhánh `pa4` mới nhất về và thực hiện task P02 (cập nhật `FRONTEND.md` và `docs/api/*.md` cho PA#4) theo kỷ luật ponytail và TDD.
Kept: Toàn bộ mã nguồn `server/`, `mock/`, `client/`, cấu trúc chuẩn One Error Shape và 33 endpoint hiện hữu trong `docs/api/`.
Changed: Đồng bộ `pa4` với `origin/pa4` (`bee53ee`) và tạo nhánh `docs/viet-pa4-contract`. Cập nhật `FRONTEND.md`, `docs/api/README.md`, `01-auth.md` bổ sung 2 tài khoản demo `customer2` (`Khánh`) và `staff3` (`Hùng`), đặc tả JWT `HS256` (`exp <= 24h`) + `bcryptjs`, cùng endpoint bảo vệ `GET /api/bookings/:id/previews/:previewId/file` (tổng 34 endpoint). Chỉnh sửa `03-chat.md`, `04-schedule.md`, `05-bookings.md`, `06-payments.md`, `07-staff.md`, `08-admin.md`, `09-notifications.md` để mỗi file chạy độc lập sau `npm run seed` (tự chạy bước tiên quyết tại `05-bookings.md`, `06-payments.md`, và dùng fixture seed `GS-1021`/`GS-1023`/`PAY-1023-DEP` tại `07-staff.md`/`09-notifications.md`), bổ sung các quy tắc PA#4 (`R1–R9`, gồm `R8` VNPay Sandbox HMAC-SHA512 + thứ tự kiểm tra `gatewayParams`/`INVALID_SIGNATURE` tại `06-payments.md`, `R9` `npm run reminders`/`APP_NOW`/SMTP), kiểm thử ranh giới sở hữu S4 (`customer2`, `staff3`), và kiểm tra magic bytes S5 (`spoof.jpg`). Trong quá trình tự rà soát trước khi commit, đã phát hiện và sửa: (1) xóa một ví dụ `403` bị chèn dư ở mục 5 của `05-bookings.md`, (2) đổi `customerNote` thành `note` và thêm dấu mở `, …` ở các response rút gọn tại `05-bookings.md`/`06-payments.md`, (3) sửa lại nhãn đánh số `R6` (`Nhận ảnh`), bổ sung `R2`/`R7` trong `05-bookings.md`, và xóa dòng trống thừa cuối file `AI-LOG.md`. Đã chạy script Node kiểm tra tĩnh toàn bộ block `http`/`sh` theo quy tắc `tool/contract-check.mjs` (7/7 tài khoản trong `FRONTEND.md`, 34/34 endpoint trong README được phủ, 143 cặp request/answer hợp lệ, không có `…` trong request body, mọi file sửa đều có mục `## Changes` ngày `2026-12-14`), `git diff --check` sạch, và xác nhận `server/`, `client/src/`, `mock/` không bị chỉnh sửa.
Rejected: Không giữ ví dụ phụ thuộc trạng thái tạo từ file trước (`CONV-1025`, `GS-1024` chưa tạo sẵn ở `07-staff.md`/`09-notifications.md`); không dùng `outcome: success` giả lập cho `confirm` PA#4; không sửa `server/` hay `mock/` trong task contract P02.

### 2026-12-18 — P03 (TDD RED): Viết bộ test tích hợp `server/test/auth-security.test.js` cho Auth/JWT, S1–S3, Validation & Catalogue
Tool: Antigravity.
Request: Đọc `AGENTS.md`, `docs/api/README.md`, `01-auth.md`, `02-catalogue.md`, `server/package.json`, `server/src/config/env.js`, `server/src/db/schema.sql`, `server/src/db/seed.js`, `server/src/app.js` và chỉ viết file `server/test/auth-security.test.js` (TDD bước RED), không sửa `server/src/`, `docs/api/`, `seed.js` hay cài thêm gói.
Kept: Toàn bộ `server/src/`, `docs/api/`, `server/src/db/seed.js`, `server/package.json`, `client/`, `mock/` và lịch sử trước đó trong `AI-LOG.md` và `brief.md`.
Changed: Đối chiếu toàn bộ hợp đồng `01-auth.md`, `02-catalogue.md`, `README.md` với `schema.sql`, `seed.js`, `env.js`, `app.js` (không phát hiện mâu thuẫn). Tạo `server/test/auth-security.test.js` gồm 10 test tích hợp HTTP chạy offline trên PostgreSQL trắng qua `npm test` (`seedDatabase()` trong `before`, đóng `pool` trong `after`), bao phủ: `S1 login and catalogue resist SQL and NoSQL injection` (kiểm tra login/catalogue hợp lệ trả 200 kèm các payload `' OR '1'='1`, `'; DROP TABLE users; --`, `{"$ne": null}` vào login, `serviceId`, `search`/`filter`/`sort` và `/api/packages/:id`), `S2 server refuses to start without JWT_SECRET` (spawn `node src/index.js` với `JWT_SECRET` rỗng/khoảng trắng và kiểm tra thoát mã khác 0 kèm thông báo `JWT_SECRET`), `S3 rejects untrusted Origin header` (gửi `Origin: http://attacker.example` tới `GET`/`OPTIONS /api/catalogue`, assert 200 và không phát `Access-Control-Allow-Origin: *` hay echo origin), đăng nhập `linh`/`thao` kiểm tra JWT `HS256` (`exp <= 24h`), ẩn `password_hash`, xác minh hash `bcryptjs` trong bảng `users`, sai mật khẩu và sai email trả cùng 401 `INVALID_CREDENTIALS`, `GET /api/auth/me` chặn thiếu token/sai secret/`alg: none`/hết hạn/sửa payload, `POST /api/auth/logout`, chống leo thang `role: "Superadmin"` trong body và kiểm tra middleware phân quyền trả 403 đúng error shape, validation & JSON lỗi cú pháp trả 400 đúng One Error Shape không lộ `stack`, cùng hợp đồng `GET /api/catalogue` và `GET /api/packages/:id` (200/404). Cập nhật `brief.md` và `AI-LOG.md`. Đã kiểm chứng chạy `npm test` trên container PostgreSQL sạch (`postgres:15-alpine`): 10 test chạy trong ~1.8s (0 skipped), 1 pass (`S2` do `env.js` đã làm từ P01) và 9 fail đúng trạng thái RED (404 do chưa có route Auth/Catalogue); kiểm tra `git diff -- server/src docs/api server/package.json` hoàn toàn trống.
Rejected: Không triển khai bất kỳ code nào trong `server/src/`, không sửa `docs/api/` hay `seed.js`, không gọi endpoint thuộc task P07 (`/api/admin/accounts`) để tránh phụ thuộc chéo giữa các nhánh; thay vào đó dùng dynamic import `../src/middleware/auth.js` gắn lên Express probe app để kiểm thử middleware phân quyền `403` độc lập trong P03.

### 2026-12-18 — P03: Triển khai tầng middleware lõi (`auth.js`, `validate.js`, `errorHandler.js`, `cors.js`)
Tool: Antigravity.
Request: Triển khai tầng middleware lõi trong `server/src/middleware/` (`auth.js` với `requireAuth` + `requireRole`, `validate.js`, `errorHandler.js`, `cors.js`) theo `docs/api/README.md`, `AGENTS.md`, `server/src/config/env.js` và `server/test/auth-security.test.js`; chưa viết route `auth.js`/`catalogue.js`, không sửa `server/test/`, `docs/api/`, `seed.js` và không cài thêm gói.
Kept: Toàn bộ `server/test/auth-security.test.js`, `docs/api/`, `server/src/db/seed.js`, `server/package.json`, `server/src/config/env.js`, `server/src/app.js` (đã gắn sẵn `corsMiddleware`, `express.json`, `notFoundHandler`, `errorHandler`), và toàn bộ lịch sử trong `AI-LOG.md` & `brief.md`.
Changed: Tạo `server/src/middleware/auth.js` với `requireAuth` (trích xuất Bearer token, xác thực bắt buộc qua `jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] })`, không dùng `jwt.decode` hay fallback secret, xác thực `role` hợp lệ và gán `Object.freeze` vào `req.user`, lỗi trả `401 UNAUTHORIZED`) và `requireRole(...allowedRoles)` (chỉ đọc `req.user.role` từ JWT đã verify, sai quyền trả `403 FORBIDDEN` đúng error shape). Tạo `server/src/middleware/validate.js` hỗ trợ validate `params`/`query`/`body` với kiểm tra kiểu chặt (`string`, `email`, `date`, `time`, `url`, `number`, `integer`, `boolean`, `array`, `object`, chặn object NoSQL như `{"$ne": null}` trả `400 VALIDATION_ERROR` thay vì `500`), strip (mặc định) hoặc reject field lạ không có trong contract, chống prototype pollution, và trả chi tiết theo từng field trong `error.fields`. Gia cố `server/src/middleware/errorHandler.js` chuẩn hóa `fields`/`code`, xử lý `SyntaxError` JSON vỡ -> `400`, lỗi nghiệp vụ có `status` 4xx -> trả đúng status + One Error Shape, và lỗi không xác định -> `500 INTERNAL_ERROR` không bao giờ lộ `stack` hay chi tiết DB. Gia cố `server/src/middleware/cors.js` chặn rõ `origin === '*'`, thêm `Vary: Origin`, chỉ set `Access-Control-Allow-Origin` khi khớp chính xác `CORS_ORIGIN`. Đã kiểm chứng trực tiếp bằng probe script trên Express + `supertest` (toàn bộ case CORS S3, strip `role: "Superadmin"`, payload `{"$ne": null}` ở body & query, JSON vỡ, lỗi 500 ẩn `stack`, thiếu token/sai secret/`alg: none`/hết hạn/sửa payload -> `401`, sai role -> `403`, đúng role -> `200` đều PASS), chạy `npm test` trên PostgreSQL trắng (10 tests: 1 pass `S2`, 9 fail `404` vì chưa tạo route `auth.js`/`catalogue.js` đúng phạm vi), kiểm tra `grep -rn "process\.env" server/src/` chỉ có ở `config/env.js`, và `git diff -- server/test docs/api server/src/db/seed.js server/package.json` hoàn toàn trống.
Rejected: Không cài thêm thư viện ngoài (như `zod`/`joi`/`cors`), không viết trước `routes/auth.js` hay `routes/catalogue.js`, không sửa bất kỳ file nào trong `server/test/`, `docs/api/` hay `server/src/db/seed.js`.

### 2026-12-18 — P03: Triển khai Auth API (`authService.js`, `routes/auth.js`)
Tool: Antigravity.
Request: Đọc `docs/api/01-auth.md` và bảng `users` trong `server/src/db/schema.sql`, triển khai `server/src/routes/auth.js` (tách tầng truy vấn/nghiệp vụ sang `server/src/services/authService.js`) và gắn vào app theo đúng đường dẫn contract (`/api/auth/login`, `/api/auth/me`, `/api/auth/logout`), không sửa `server/test/`, `docs/api/` hay `seed.js`.
Kept: Toàn bộ `server/test/auth-security.test.js`, `docs/api/`, `server/src/db/seed.js`, `server/src/middleware/*`, `server/package.json`, và lịch sử trong `AI-LOG.md` & `brief.md`.
Changed: Tạo `server/src/services/authService.js` với các hàm truy vấn PostgreSQL hoàn toàn bằng parameterized query (`$1`, tra cứu không phân biệt hoa/thường theo `LOWER(email)` khớp chỉ mục `idx_users_email_lower`), so sánh mật khẩu qua `bcryptjs` (có so sánh dummy hash khi email không tồn tại để đảm bảo thời gian và phản hồi `401 INVALID_CREDENTIALS` giống hệt nhau giữa sai email và sai mật khẩu), ký JWT bằng `env.JWT_SECRET` với `algorithm: 'HS256'` và `expiresIn: '12h'` (`<= 24h`), và chỉ trả public user fields (`id`, `name`, `email`, `role`, `specialty`, không bao giờ trả `password_hash`). Tạo `server/src/routes/auth.js` triển khai `POST /api/auth/login` (validate bằng `validate.js` với `unknownFields: 'strip'` loại bỏ field lạ như `role`), `GET /api/auth/me` (bảo vệ bởi `requireAuth`, truy vấn theo `req.user.id`), và `POST /api/auth/logout` (stateless JWT theo đúng `01-auth.md`, bảo vệ bởi `requireAuth`, trả `{ ok: true, message }`). Gắn `authRouter` vào `/auth` trong `server/src/routes/index.js` (được mount dưới `/api` ở `app.js`). Cập nhật `brief.md` và `AI-LOG.md`. Đã kiểm chứng `npm test` trên PostgreSQL trắng: 6/10 test PASS (toàn bộ 5 test Auth/JWT/Role/Logout + `S2` PASS, toàn bộ phần Auth trong `S1` và `Validation` PASS; 4 test còn lại chỉ fail `404` tại `/api/catalogue` chưa triển khai); kiểm tra `git diff -- server/test docs/api server/src/db/seed.js` hoàn toàn trống.
Rejected: Không lưu trạng thái thu hồi token trái với đặc tả stateless JWT trong `01-auth.md`, không nối chuỗi SQL, không trả `password_hash`, không viết sớm route `catalogue.js` ngoài phạm vi yêu cầu, và không chỉnh sửa test hay contract.

### 2026-12-18 — P03 (TDD GREEN): Triển khai Catalogue API (`catalogueService.js`, `routes/catalogue.js`) và xác nhận 10/10 test PASS
Tool: Antigravity.
Request: Đọc `docs/api/02-catalogue.md` và các bảng liên quan trong `server/src/db/schema.sql`, triển khai `server/src/routes/catalogue.js` cùng tầng truy vấn dữ liệu (`server/src/services/catalogueService.js`), gắn vào app và chạy `npm test` xác nhận toàn bộ `server/test/auth-security.test.js` PASS mà không sửa `server/test/`, `docs/api/` hay `seed.js`.
Kept: Toàn bộ `server/test/auth-security.test.js`, `docs/api/`, `server/src/db/seed.js`, `server/src/middleware/*`, `server/src/routes/auth.js`, `server/src/services/authService.js`, `server/package.json` và lịch sử trong `AI-LOG.md` & `brief.md`.
Changed: Tạo `server/src/services/catalogueService.js` với `getCatalogue({ serviceId })` và `getPackageById(packageId)` truy vấn toàn bộ 6 bảng catalogue (`studio_info`, `services`, `packages`, `extras`, `sample_photos`, `reviews`) bằng parameterized query (`$1`, hoàn toàn không nối chuỗi SQL, thứ tự sắp xếp cố định `ORDER BY sort_order ASC, id ASC` và `review_date DESC, id ASC` theo S1), ánh xạ chính xác sang cấu trúc camelCase của `02-catalogue.md`, và ném `notFound` (`404 NOT_FOUND`) khi gói chụp không tồn tại. Tạo `server/src/routes/catalogue.js` triển khai `GET /api/catalogue` (validate `serviceId` qua `validate.js` khớp `^[a-z0-9-]+$`, tối đa 40 ký tự, strip tham số lạ như `search`/`filter`/`sort`) và `GET /api/packages/:id` (validate `:id` khớp `^[a-z0-9-]+$`, tối đa 50 ký tự). Gắn `catalogueRouter` trong `server/src/routes/index.js` (mount dưới `/api` ở `app.js`). Cập nhật `brief.md` và `AI-LOG.md`. Đã kiểm chứng chạy `npm test` trên PostgreSQL trắng (`postgres:15-alpine`): **10/10 tests PASS (0 fail, 0 skipped, ~3.05s)**, bao phủ đủ `S1`, `S2`, `S3`, Auth/JWT, Role 403, Validation 400 và Catalogue 200/404; kiểm tra `git diff -- server/test docs/api server/src/db/seed.js server/package.json` hoàn toàn trống.
Rejected: Không nối chuỗi SQL hay cho phép tham số `sort`/`filter` động ngoài whitelist/contract, không sửa hay làm yếu bất kỳ test nào trong `server/test/`, không sửa `docs/api/` hay `seed.js`.

### 2026-12-18 — P09 (TDD RED → GREEN & Review bảo mật): Triển khai Notifications API (`GET /api/notifications`) và SMTP Reminder Worker (`R9`, `S4`)
Tool: Antigravity (Orchestrator + subagent `pa4-coder` & `code-reviewer`).
Request: Viết bộ test RED `server/test/reminders-r9.test.js` (dùng mini SMTP server thuần `node:net` chạy 100% offline, commit trước khi code), sau đó triển khai `reminderService.js`, `routes/notifications.js`, `jobs/reminders.js` (`npm run reminders`), review độc lập bảo mật/concurrency và sửa dứt điểm mọi lỗi phát hiện trước khi commit GREEN.
Kept: Toàn bộ `server/test/reminders-r9.test.js` sau commit RED `426b349`, toàn bộ `docs/api/`, `server/src/db/seed.js`, `server/package.json`, `server/src/middleware/*` và các test P03.
Changed: (1) Viết và commit RED test `server/test/reminders-r9.test.js` (`426b349`) gồm 3 test mang prefix `R9`/`S4` kèm mini SMTP server `node:net` trên `127.0.0.1:0` (hỗ trợ giải mã RFC 2047/quoted-printable/base64 và chế độ giả lập lỗi `550`); chạy `npm test` xác nhận 10/10 test P03 PASS và 3/3 test mới FAIL đúng lý do RED (thiếu `src/jobs/reminders.js` và `404 /api/notifications`). (2) Triển khai `reminderService.js`, `routes/notifications.js`, `jobs/reminders.js`, gắn vào `routes/index.js` đạt 13/13 test PASS và 7/7 `contract-check.mjs --only 09-notifications.md` PASS. (3) Cho subagent `code-reviewer` review độc lập đã bắt được 3 lỗi quan trọng do AI viết ở bản đầu: (a) **`ignoreTLS: !isImplicitTls` trong `createSmtpTransport()`**: tắt STARTTLS trên cổng `587` làm hỏng SMTP có xác thực hoặc lộ thông tin đăng nhập plain text — đã gỡ `ignoreTLS` để Nodemailer giữ implicit TLS cổng `465`, tự bật STARTTLS cổng `587` và vẫn chạy mượt plain text với Mailpit (`1025`); (b) **Concurrency race khi chạy trùng `npm run reminders`**: `SELECT` không khóa rồi mới `sendMail` khiến 2 worker chạy song song có thể gửi trùng email — đã sửa sang xử lý từng bản ghi trong `withTransaction` với `SELECT ... FOR UPDATE OF n SKIP LOCKED` và kiểm chứng bằng probe chạy song song 2 tiến trình `node src/jobs/reminders.js` với độ trễ SMTP 250ms chỉ gửi đúng **1 email**; (c) **`try/catch` bọc chung `sendMail()` và `UPDATE` DB**: lỗi DB sau khi đã gửi mail có thể bị ghi nhầm thành `email_status = 'failed'` — đã thu hẹp `try/catch` chỉ bọc `mailer.sendMail()`, đẩy lệnh `UPDATE` ra ngoài, đồng thời ưu tiên nhánh `EAUTH` trước `responseCode` trong `sanitizeEmailError()` và bọc `pool.end().catch(() => {})` ở `jobs/reminders.js`. Đã xác minh lại `node --test --test-concurrency=1 test/**/*.test.js` và `TZ=UTC node --test --test-concurrency=1 test/**/*.test.js` đều đạt **13/13 PASS (0 fail, 0 skipped)**, `contract-check.mjs --only 09-notifications.md` đạt **7/7 PASS (0 FAIL)**, `grep -rn "process\.env" server/src/` chỉ có ở `config/env.js`, và `git diff 426b349..e6b8a5a -- server/test docs/api server/src/db/seed.js server/package.json` hoàn toàn trống. Ghi nhận thêm rủi ro hạ tầng chung: script `"test"` trong `server/package.json` chưa có `--test-concurrency=1` khiến nhiều file test cùng gọi `seedDatabase()` (`TRUNCATE CASCADE`) song song dễ gây race trên cùng DB; để riêng báo nhóm chốt tập trung ở `pa4`/P11 thay vì tự sửa `package.json` trong nhánh P09.
Rejected: Từ chối giữ `ignoreTLS: true` cho cổng non-465, từ chối truy vấn `SELECT` không khóa trước khi gọi SMTP, và tuyệt đối không chỉnh sửa `server/test/reminders-r9.test.js`, `docs/api/`, `seed.js` hay `package.json`.
### 2026-12-18 — Review P01/P02/PR #22 (P03) & P08-A: Đồng bộ hợp đồng `07-staff.md` với Rubric S5 (`../../index.js`)
Tool: Antigravity (Orchestrator + subagent `code-reviewer` & `pa4-coder`).
Request: Review toàn bộ code/lịch sử `P01`, `P02`, `PR #22 (P03)` trên PostgreSQL 17 local và cập nhật hợp đồng `docs/api/07-staff.md` (contract-first) trước khi viết test/code P08.
Kept: Toàn bộ mã nguồn `server/`, `docs/api/README.md`, `01-auth.md`–`06-payments.md`, `08-admin.md`, `09-notifications.md`, 32 cặp ví dụ hiện có trong `07-staff.md`, và toàn bộ lịch sử trước đó trong `AI-LOG.md` & `brief.md`.
Changed: Dựng PostgreSQL 17.12 cục bộ và kiểm định động `P01` (`npm ci --ignore-scripts` sạch, `npm run seed` 2 lần idempotent, thiếu `JWT_SECRET` thoát mã 1) và `PR #22 (P03)` (checkout commit RED `b903a2b` xác nhận FAIL thật, `git diff b903a2b..HEAD -- server/test` 0 byte, `npm test` 10/10 PASS, `contract-check.mjs` PASS `01-auth.md` 7/7 & `02-catalogue.md` 4/4, subagent `code-reviewer` kết luận APPROVE). Trên nhánh `feat/truong-staff-uploads-s5`, đối chiếu Rubric S5 phát hiện `07-staff.md` cũ yêu cầu từ chối tên chứa `/` và đuôi ngoài `.jpg/.png`, mâu thuẫn với yêu cầu Rubric S5 rằng tệp JPEG thật mang tên `../../index.js` phải được lưu dưới tên server tự sinh trong `UPLOAD_DIR` và phục vụ bằng `Content-Type: image/jpeg`. Đã cập nhật mục 0/3/5 và thêm dòng ngày `2026-12-18` vào `## Changes` của `docs/api/07-staff.md`, kiểm chứng `git diff --check` và đủ 32/32 cặp block markdown rồi commit `246ce9d` trước khi viết test/code.
Rejected: Không giữ quy tắc từ chối cứng theo tên file ở `07-staff.md` vì sẽ làm fail kiểm thử S5 thứ ba của Rubric; không sửa bất kỳ file nào ngoài `docs/api/07-staff.md` ở bước contract-first này.

### 2026-12-18 — P08 (TDD RED → GREEN & Review bảo mật): Triển khai Staff Jobs và Secure Preview Upload (`S4`, `S5`)
Tool: Antigravity (Orchestrator + subagent `pa4-coder` & `code-reviewer`).
Request: Viết bộ test RED `server/test/staff-uploads-s4-s5.test.js` (commit trước khi code), sau đó triển khai 4 endpoint của `docs/api/07-staff.md` (`staffService.js`, `uploadService.js`, `routes/staff.js`, mount `routes/index.js`), review độc lập bảo mật S1/S2/S4/S5 và sửa dứt điểm mọi lỗi phát hiện trước khi commit GREEN.
Kept: Toàn bộ `server/test/staff-uploads-s4-s5.test.js` sau commit RED `573720b`, toàn bộ `docs/api/`, `server/src/db/seed.js`, `server/package.json`, `server/src/middleware/*` và các test P03.
Changed: (1) Viết và commit RED test `server/test/staff-uploads-s4-s5.test.js` (`573720b`) gồm 3 test mang prefix `S4`/`S5` kèm đầy đủ positive assertions và raw multipart `filename="../../index.js"` (vì `superagent`/`form-data` tự cắt `../` trước khi gửi); chạy `npm test` xác nhận 10/10 test P03 PASS và 3/3 test mới FAIL với `404`. (2) Triển khai `staffService.js`, `uploadService.js`, `routes/staff.js`, gắn vào `routes/index.js` đạt 13/13 `npm test` PASS và 32/32 `contract-check.mjs --only 07-staff.md` PASS. (3) Cho subagent `code-reviewer` review độc lập đã bắt được 2 lỗi nghiêm trọng do AI viết ở bản đầu: (a) **Critical PK collision (`uploadService.js`)**: `seed.js` đặt `seq_preview_num` từ `1` nhưng đã seed `PREV-1023-01`/`02`, nên upload vào `GS-1023` sinh trùng `PREV-1023-01` gây `500 INTERNAL_ERROR` (`23505`) — đã yêu cầu sửa sang `PREV-${shortSuffix}-${seqStr}-${randHex}` và kiểm chứng probe `POST /api/bookings/GS-1023/previews` trả `201`; (b) **Required Multer DoS & `__proto__` bypass (`uploadService.js`)**: thiếu giới hạn `fields`/`fieldSize`/`parts`/`fieldNestingDepth`/`fieldArrayIndexLimit` và gửi `-F "__proto__=1"` bị lọt qua `fieldErrors` trên plain object `{}` — đã yêu cầu siết chặt giới hạn Multer, chặn khóa prototype `__proto__`/`constructor`/`prototype` (probe trả `400 VALIDATION_ERROR`), cho phép JPEG thật tên `../../index.js` với MIME tự suy ra `application/javascript` (probe trả `201` và tải về `image/jpeg`), chặn `/[\\/\0]/` trong `resolveSafeUploadPath`, và bọc `updateStaffJobStatus` trong `withTransaction` + `SELECT ... FOR UPDATE OF sj`. Đã xác minh lại `cd server && npm test` đạt **13/13 PASS (0 fail, 0 skipped, ~3.5s)**, `contract-check.mjs --only 07-staff.md` đạt **32/32 PASS (0 FAIL)**, `grep -rn "process\.env" server/src/` chỉ có ở `config/env.js`, `git diff 573720b..e1c8f39 -- server/test docs/api server/src/db/seed.js server/package.json` hoàn toàn trống, và `server/uploads/` sạch không còn tệp rác.
Rejected: Từ chối cơ chế sinh ID `PREV-${bookingSuffix}-${seqStr}` dễ trùng khóa chính với fixture seed và từ chối cấu hình Multer không giới hạn text fields/parts; tuyệt đối không chỉnh sửa `server/test/staff-uploads-s4-s5.test.js`, `seed.js` hay `package.json` sau commit RED.

### 2026-12-19 — P04 (Contract-First & Schema): Cập nhật `06-payments.md` và `schema.sql` theo quyết định PO
Tool: Antigravity.
Request: Đọc `docs/api/06-payments.md`, `server/src/db/schema.sql`, `server/src/db/seed.js` và `contract-check.mjs`; chỉ cập nhật Contract-First (`docs/api/06-payments.md`) và Schema (`server/src/db/schema.sql`) theo các quyết định của Product Owner cho P04 (không sửa `seed.js`, không viết test, không viết code route/service), sau đó chạy `cd server && npm run seed && npm run seed` xác nhận tính idempotent.
Kept: Toàn bộ `server/src/db/seed.js`, `server/test/`, `server/src/routes/`, `server/src/services/`, các cột hiện có của bảng `payments` và `bookings`, cùng toàn bộ 25 cặp ví dụ hiện có trong `docs/api/06-payments.md` và lịch sử `AI-LOG.md`/`brief.md`.
Changed: (1) Cập nhật `server/src/db/schema.sql`: bổ sung `deposit_reserved BOOLEAN NOT NULL DEFAULT FALSE` vào bảng `bookings`, bổ sung `expires_at TIMESTAMPTZ` (cho phép `NULL`) và `received_after_expiry BOOLEAN NOT NULL DEFAULT FALSE` vào bảng `payments`, đồng thời thêm các câu lệnh `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` để đảm bảo tương thích idempotent trên cả DB trắng lẫn DB đã khởi tạo trước đó. (2) Cập nhật `docs/api/06-payments.md` kèm dòng ngày `2026-12-19` dưới `## Changes`: bổ sung `expiresAt` (hạn phiên 15 phút khớp `vnp_ExpireDate`) và `receivedAfterExpiry` trong response `payment` (`GET /api/payments`, `POST /api/payments`, `GET /api/payments/:id`, `POST /api/payments/:id/confirm`), `depositReserved` trong thông tin `booking`; bổ sung quy tắc `409` chống tạo phiên trùng khi cùng booking & đợt còn phiên `pending` còn hạn (`expires_at > now`, message nêu rõ giờ hết hạn `HH:MM`), chặn tạo lại `deposit` khi `depositReserved = true`, và yêu cầu đợt `remaining` (70%) phải có công việc `Chụp ảnh` đã `Hoàn thành` kèm số ảnh chọn từ `1..editedPhotosLimit`; đặc tả đầy đủ 4 nhánh `POST /api/payments/:id/confirm` (trùng lịch R4 trả `409` với `payment.status = 'succeeded'` & `booking.status = 'Chờ cọc 30%'` & `booking.paymentStatus = 'Đã cọc 30%'` & `booking.depositReserved = true`; nhận sau hạn R8 trả `409` với `payment.status = 'failed'` & `payment.receivedAfterExpiry = true` và không đổi booking; idempotent gửi lại kết quả VNPay hợp lệ lần 2 trả `200`/trạng thái đã lưu, không `500`, không nhân đôi job/reminder; hủy/thất bại từ cổng chuyển `payment.status = 'failed'`, không đổi booking và cho tạo phiên mới ngay) cùng các block JSON tham chiếu và 2 ví dụ `409` không làm biến đổi trạng thái DB (`GS-1021` `remaining`, `GS-1024` `deposit` trùng phiên `pending`). (3) Cập nhật `brief.md` và `AI-LOG.md`. Đã kiểm chứng: `cd server && npm run seed && npm run seed` PASS cả 2 lần, kiểm tra trực tiếp `information_schema.columns` và dữ liệu seed trên PostgreSQL xác nhận đủ 3 cột mới (`deposit_reserved = false`, `expires_at = null`, `received_after_expiry = false`), `cd server && npm test` đạt `13/13 PASS (0 skipped)`, kiểm tra tĩnh theo quy tắc parser `tool/contract-check.mjs` PASS (`27` cặp `http`, `4` block JSON tham chiếu), và `git diff -- server/src/db/seed.js server/test server/src/routes server/src/services` hoàn toàn trống.
Rejected: Không sửa `server/src/db/seed.js`, không viết trước file test hay code route/service ngoài phạm vi bước Contract-First & Schema; không dùng block `http` cho các nhánh `confirm` cần chữ ký VNPay thật (giữ dạng block `json` tham chiếu để không làm lỗi `contract-check.mjs`).

### 2026-12-19 — P04 (TDD RED): Viết bộ test tích hợp `server/test/payments-r3-r4-r6-r8.test.js` cho Payments (`R3`, `R4`, `R6`, `R8`, `S4`)
Tool: Antigravity.
Request: Đọc `AGENTS.md`, `docs/api/README.md`, `docs/api/06-payments.md`, `server/package.json`, `server/.env.example`, `server/src/config/env.js`, `server/src/db/schema.sql`, `server/src/db/seed.js`, `server/src/app.js` và chỉ viết file `server/test/payments-r3-r4-r6-r8.test.js` (TDD bước RED) chạy offline 100%, không sửa `server/src/`, `docs/api/`, `seed.js` hay cài thêm gói.
Kept: Toàn bộ `server/src/`, `docs/api/`, `server/src/db/seed.js`, `server/package.json`, các file test P03/P08 hiện có (`auth-security.test.js`, `staff-uploads-s4-s5.test.js`), và toàn bộ lịch sử `AI-LOG.md`/`brief.md`.
Changed: Đối chiếu toàn bộ `06-payments.md` với `schema.sql` (không có mâu thuẫn). Tạo `server/test/payments-r3-r4-r6-r8.test.js` chạy offline 100% trên PostgreSQL (`seedDatabase()` trong `beforeEach`, tự chèn fixture `GS-1024`/`GS-9001`/`GS-1025` & lựa chọn ảnh trực tiếp vào DB, tự ký HMAC-SHA512 bằng `env.VNP.hashSecret`/`process.env.VNP_HASH_SECRET` với fallback test-only) gồm 5 test mang đúng tiền tố rubric kèm positive assertions: (1) `R3 deposit and remainder amounts come from the package` (từ chối `amount: 1000`/`price: 1000` bằng `400 VALIDATION_ERROR`, xác minh `540000`/`vnp_Amount=54000000` + `expiresAt` 15 phút + chống trùng phiên `pending` trả `409` kèm `HH:MM`, và `1260000`/`vnp_Amount=126000000`); (2) `R4 successful deposit re-checks resources, books slot, assigns staff and creates reminder` (đủ 3 nhánh: tài nguyên trống tạo 3 `schedule_blocks` + 2 `staff_jobs` Mai/Tuấn + 1 reminder `pending` tại `2026-10-23T13:00+07:00`; tài nguyên bị chiếm trước confirm trả `409` kèm lý do trùng, `payment.status = 'succeeded'`, `booking.status = 'Chờ cọc 30%'`, `booking.payment_status = 'Đã cọc 30%'`, `booking.deposit_reserved = true`, không tạo job/block/reminder và chặn tạo lại cọc `409`; hủy `vnp_ResponseCode = '24'` giữ nguyên booking và cho phép tạo phiên mới ngay); (3) `R6 remainder 70% can only be paid after shoot and photo choice` (từ chối `409` khi `Chờ cọc 30%`, `JOB-1021-SHOOT` chưa `Hoàn thành` kể cả khi có ảnh chọn, hoặc `GS-1023` chưa chọn ảnh; cho phép tạo & xác nhận `1260000` khi đã chụp xong + đã chọn ảnh); (4) `R8 gateway confirmation rejects tampered results and is idempotent` (chặn thiếu/sai chữ ký, shortcut không ký, sửa `vnp_Amount`/`vnp_TxnRef`; xác nhận chữ ký hợp lệ `200`; gửi lại lần 2 không trả `500` và không nhân đôi `staff_jobs`/`schedule_blocks`/`notifications`; nhận sau `expires_at` trả `409` với `payments.status = 'failed'` & `received_after_expiry = true` không đổi booking; hủy cổng không đổi booking); (5) `S4 customer2 cannot initiate or confirm payment for GS-1024` (positive `linh` tạo/xem `GS-1024`, `customer2` bị `403`/`404` và không thấy giao dịch của `linh` trong danh sách, thiếu token `401`, sai role `thao`/`mai` `403`). Cập nhật `brief.md` và `AI-LOG.md`. Đã kiểm chứng: (a) chạy `npm test` phát hiện deadlock `40P01` khi 3 file test chạy song song cùng `TRUNCATE`/`ALTER TABLE` trên 1 DB chung (do `package.json` chạy `node --test test/**/*.test.js` chưa có `--test-concurrency=1` — giữ nguyên `package.json` theo đúng ràng buộc bước RED và báo cáo rõ cho người dùng); (b) chạy `node --test --test-concurrency=1 test/**/*.test.js` xác nhận **13/13 test P03+P08 PASS** và **5/5 test mới trong `payments-r3-r4-r6-r8.test.js` FAIL đúng trạng thái RED với `404`** (chưa có route `/api/payments`); kiểm tra `git diff -- server/src docs/api server/package.json` hoàn toàn trống.
Rejected: Không viết code triển khai trong `server/src/`, không sửa `server/package.json`, `docs/api/` hay `server/src/db/seed.js`, không gọi mạng ra VNPay Sandbox thật và không gọi các endpoint chưa triển khai thuộc task khác (`/api/bookings`, `/api/conversations`).

### 2026-12-19 — P04: Triển khai `server/src/services/paymentGateway.js` tích hợp VNPay Sandbox (HMAC-SHA512)
Tool: Antigravity.
Request: Triển khai duy nhất module `server/src/services/paymentGateway.js` (và chỉ bổ sung đọc biến `VNP_*` vào `server/src/config/env.js` nếu chưa có) bằng pure-JS (`node:crypto` HMAC-SHA512, ESM) gồm chuẩn hóa/sort/encode dùng chung, `buildVnpayPaymentUrl` (format GMT+7 `YYYYMMDDHHmmss`, hạn 15 phút, `vnp_Amount * 100`) và `verifyVnpayReturn` (`crypto.timingSafeEqual` có kiểm tra độ dài buffer); không sửa `server/test/`, `docs/api/`, `seed.js`, chưa viết `paymentService.js`/`routes/payments.js`.
Kept: Toàn bộ `server/src/config/env.js` (đã đọc đủ `env.VNP.{tmnCode,hashSecret,url,returnUrl}` từ P01 nên không cần sửa), `server/test/`, `docs/api/`, `server/src/db/seed.js`, `server/package.json`, và lịch sử `AI-LOG.md`/`brief.md`.
Changed: Tạo `server/src/services/paymentGateway.js` dùng thuần `node:crypto` + `env.VNP` (tuyệt đối không hardcode/fallback secret theo S2): (1) `encodeVnpayValue`, `buildVnpaySignData`, `signVnpayData` chuẩn hóa lọc key `vnp_*` (loại `vnp_SecureHash`, `vnp_SecureHashType`, giá trị rỗng/object), sắp xếp ASCII chặt và encode khoảng trắng thành `+`, dùng chung cho cả tạo URL và xác thực chữ ký; (2) `formatVnpayDate` định dạng `YYYYMMDDHHmmss` theo múi giờ cố định GMT+7 (`Asia/Ho_Chi_Minh`) độc lập múi giờ máy chủ; (3) `buildVnpayPaymentUrl({ txnRef, amountVnd, orderInfo, ipAddr, createDate, expireDate })` tính `vnp_Amount = Math.round(amountVnd) * 100`, chuẩn hóa IPv6 loopback (`::1`, `::ffff:127.0.0.1` -> `127.0.0.1`), mặc định `expireDate = createDate + 15 phút`, ký HMAC-SHA512 và gắn `vnp_SecureHash`; (4) `verifyVnpayReturn(queryParams)` kiểm tra bắt buộc `vnp_SecureHash`, `vnp_TxnRef`, `vnp_Amount`, `vnp_ResponseCode`, so sánh `crypto.timingSafeEqual` sau khi kiểm tra `receivedBuf.length === expectedBuf.length` (không bao giờ throw 500 với chữ ký sai độ dài/UTF-8/rỗng/null), trả về `{ validSignature, isSuccess, txnRef, amountVnd, responseCode, transactionStatus, transactionNo }`. Cập nhật `brief.md` và `AI-LOG.md`. Đã kiểm chứng: probe script kiểm tra `formatVnpayDate` GMT+7, URL encoding `+` cho khoảng trắng, round-trip HMAC-SHA512, mã hủy `24`, sửa `vnp_Amount`, chữ ký ngắn/dài/UTF-8/rỗng/thiếu trường đều PASS; `grep -rn "process\.env" server/src/` chỉ khớp `config/env.js`; `cd server && npm test` chạy tuần tự 13/13 test cũ PASS và 5/5 test RED P04 fail `404` đúng dự kiến; `git diff -- server/test docs/api server/src/db/seed.js server/package.json` hoàn toàn trống.
Rejected: Không hardcode hay tạo giá trị fallback cho `VNP_HASH_SECRET`, không sửa `server/src/config/env.js` (vì đã đọc đủ 4 biến `VNP_*`), không cài thêm gói ngoài và chưa viết `paymentService.js` hay `routes/payments.js` ở bước này.

### 2026-12-19 — P04 (TDD GREEN): Triển khai `paymentService.js`, `routes/payments.js` và xác nhận 18/18 test PASS
Tool: Antigravity.
Request: Triển khai `server/src/services/paymentService.js`, `server/src/routes/payments.js` và mount vào `server/src/routes/index.js` bám sát `docs/api/06-payments.md` và `server/src/db/schema.sql` (S1 parameterized queries + PostgreSQL transaction `FOR UPDATE`, S4 ownership, R3 giá từ `packages`, R4 re-check tài nguyên/giữ cọc `deposit_reserved`/tạo `schedule_blocks` + `staff_jobs` + reminder, R6 điều kiện 70%, R8 xác thực HMAC-SHA512 + idempotency + nhận sau hạn), chạy `cd server && npm test` xác nhận 100% PASS mà không sửa `server/test/`, `docs/api/` hay `seed.js`.
Kept: Toàn bộ `server/test/` (gồm `auth-security.test.js`, `payments-r3-r4-r6-r8.test.js`, `staff-uploads-s4-s5.test.js`), `docs/api/`, `server/src/db/seed.js`, `server/src/services/paymentGateway.js`, `server/package.json`, và lịch sử `AI-LOG.md`/`brief.md`.
Changed: (1) Tạo `server/src/services/paymentService.js` với 100% truy vấn tham số hóa `$1, $2...` (S1) và transaction khóa thứ tự nhất quán `bookings FOR UPDATE` → `payments FOR UPDATE`: `listPayments` (lọc phạm vi `customer_id` cho `customer`, toàn bộ cho `admin`), `getPaymentDetail` (kiểm tra quyền sở hữu S4), `createPaymentSession` (tự hết hạn các phiên `pending` cũ `expires_at <= now`, chặn `409` khi đã thanh toán/đã `deposit_reserved`/còn phiên `pending` còn hạn kèm giờ `HH:MM` GMT+7, kiểm tra R6 cho `remaining` gồm `Đã đặt lịch` + `Chụp ảnh` `Hoàn thành` + `1..edited_photos_limit` ảnh chọn, tính tiền 100% từ bảng `packages` theo R3, sinh mã duy nhất qua `seq_payment_num` + hex ngẫu nhiên và tạo URL VNPay hạn 15 phút), và `confirmPayment` (kiểm tra tồn tại `404` & sở hữu `403` trước xác thực HMAC-SHA512 `400 INVALID_SIGNATURE`, đối chiếu `vnp_TxnRef`/`vnp_Amount`, xử lý idempotent lần 2 không nhân đôi job/block/reminder, xử lý hủy cổng `failed`, xử lý nhận sau `expires_at` kể cả sau auto-expiry bằng `status = 'failed'` + `received_after_expiry = TRUE` + commit trước khi trả `409`, xử lý booking `Đã hủy` ghi nhận `succeeded` giữ nguyên `Đã hủy`, re-check trùng lịch nửa mở `[start, end)` trên `schedule_blocks` và booking `Đã đặt lịch` khác để commit `deposit_reserved = TRUE` + `409` khi trùng R4 hoặc chuyển `Đã đặt lịch` + tạo `schedule_blocks` + `staff_jobs` (`makeup`/`shoot` ở trạng thái `Chưa thực hiện` khớp `CHECK` constraint trong `schema.sql` và `seed.js`) + 1 reminder `pending` theo `system_settings.reminder_hours_before` khi trống, và chốt `Đã thanh toán đủ` cho đợt `remaining`). (2) Tạo `server/src/routes/payments.js` triển khai đủ 4 endpoint (`GET /api/payments`, `POST /api/payments`, `GET /api/payments/:id`, `POST /api/payments/:id/confirm`), từ chối `amount`/`price` bằng `400 VALIDATION_ERROR` và kiểm tra cấu trúc `gatewayParams` giữ nguyên mọi tham số `vnp_*` (tránh `validate.js` xóa nội dung object không khai báo `properties`). (3) Mount `paymentsRouter` vào `server/src/routes/index.js`. Cập nhật `brief.md` và `AI-LOG.md`. Đã kiểm chứng: `cd server && npm test` đạt **18/18 PASS (0 fail, 0 skipped, ~12.8s)** gồm đủ `R3`, `R4`, `R6`, `R8`, `S1–S5`; `grep -rn "process\.env" server/src/` chỉ khớp `config/env.js`; `git diff -- server/test docs/api server/src/db/seed.js server/package.json` hoàn toàn trống.
Rejected: Không dùng trạng thái `'Chưa bắt đầu'` hay tạo thêm job `edit` thứ 3 vì `schema.sql` ràng buộc `CHECK (status IN ('Chưa thực hiện', 'Đang thực hiện', 'Hoàn thành'))` và cả `seed.js`, `07-staff.md` lẫn bộ test RED `R4`/`R8` đều kiểm tra đúng 2 job `makeup`/`shoot` ở trạng thái `'Chưa thực hiện'`; không dùng `throw` trực tiếp trong `withTransaction` ở nhánh R4 clash/late expiry (tránh rollback trạng thái cần lưu); không sửa bất kỳ file test, contract hay `seed.js` nào.

### 2026-12-19 — Fix P02: Đồng bộ API Contract với quyết định PO và code đã merge trên `pa4`
Tool: Antigravity (ponytail + superpowers writing-plans).
Request: Đọc toàn bộ dự án, lịch sử git `pa4`, folder `PA#4/` và file `CÂU HỎI NGHIỆP VỤ.txt` để rà soát và chia nhỏ các commit sửa task cũ của Việt (`P02`) trước khi qua task mới (`P05`, `P06`, `P07`).
Kept: Toàn bộ mã nguồn `server/`, `client/`, `mock/`, `server/test/`, `docs/api/01-auth.md`, `02-catalogue.md`, `06-payments.md` (đã được P04 cập nhật), `07-staff.md` (đã được P08 cập nhật), và các ví dụ HTTP chạy độc lập hiện hữu của `09-notifications.md`.
Changed: Tạo nhánh `fix/viet-p02-po-contract` từ `pa4` (`d999474`) và tách thành 5 commit nhỏ độc lập: (1) `f96c90e` (`03-chat.md`) — nối hội thoại mở chưa gắn booking (`200 OK`) / đổi ví dụ `201 Created` `CONV-1025` sang `customer2`, hủy hiệu lực đề xuất cũ khi đổi yêu cầu hoặc gửi đề xuất mới, khóa đề xuất khi đã có booking, kiểm tra giờ mở cửa `system_settings` khi đề xuất, và vòng đời tự động sang `Hoàn thành` (`PO #3 câu 3, #7 câu 2/4/5, #8 câu 4`); (2) `49c99c2` (`04-schedule.md`) — khoảng nửa mở `[start, end)`, kiểm tra giờ mở cửa từ `system_settings`, không chặn ngày quá khứ, không kiểm trùng trang phục và loại bỏ booking `Đã hủy` khỏi lịch bận (`PO #4 câu 2, #7 câu 4, #8 câu 3/10`); (3) `c8e4e41` (`05-bookings.md`) — bổ sung `depositReserved` và `lateReceivedAmount` đồng bộ với P04 (`schema.sql`/`06-payments.md`), đặc tả khôi phục booking giữ cọc khi đổi lịch, khóa đổi/hủy khi còn phiên thanh toán còn hạn, phạm vi đổi lịch theo trạng thái việc chụp và giờ mở cửa, khóa chọn ảnh sau khi trả 70%, gắn `finalLink` sau trả đủ và tự chuyển hội thoại sang `Hoàn thành` khi `Nhận ảnh` (`PO #2 câu 3, #7 câu 1/2/3/4/7/10/11/12, #8 câu 3/4/6/9`); (4) `ce3d003` (`08-admin.md`, `09-notifications.md`) — sửa mâu thuẫn `PO #7 câu 13` (đổi `reminderHoursBefore` chỉ áp dụng cho nhắc mới tạo hoặc tính lại khi đổi lịch, không sửa nhắc đã tạo), bổ sung `PO #7 câu 4` (đổi `openingHours` giữ nguyên booking cũ), `PO #7 câu 12` và `PO #8 câu 1`; (5) commit cập nhật `brief.md` (Prompt 18 nguyên văn) và `AI-LOG.md`. Đã kiểm chứng toàn diện bằng script Node tĩnh theo quy tắc `tool/contract-check.mjs`, `git diff --check`, và xác nhận `git diff --stat pa4..HEAD -- server/ client/ mock/` trống hoàn toàn.
Rejected: Không chỉnh sửa `server/`, `client/` hay `mock/` trong nhánh sửa contract P02; không thay đổi ví dụ HTTP của `09-notifications.md` để giữ tương thích 7/7 với kiểm thử P09 đã merge; không gộp nhiều tài nguyên vào một commit lớn.

### 2026-12-19 — P05 (TDD RED → GREEN): Triển khai Chat & Schedule/Clash Check API (`R1`, `R2`, `S1`, `S4`)
Tool: Antigravity (TDD + ponytail).
Request: Sau khi PR #27 (`fix/viet-p02-po-contract`) được merge vào `pa4` (`c6a1bd2`) và bật PostgreSQL 17 local, triển khai task P05 trên nhánh `feat/viet-chat-schedule` theo đúng TDD và chia thành các commit nhỏ.
Kept: Toàn bộ `server/test/` (gồm cả `chat-schedule-r1-r2.test.js` sau commit RED `7f47c98`), `docs/api/`, `server/src/db/seed.js`, `server/package.json`, `server/src/middleware/*` và các test/code P03, P04, P08, P09 đã merge.
Changed: (1) Commit RED `7f47c98` — viết `server/test/chat-schedule-r1-r2.test.js` (4 test `R1`, `R2`, `S1`, `S4` kèm assertion thành công + từ chối); chạy `node --test test/chat-schedule-r1-r2.test.js` xác nhận **0/4 PASS (4 fail `404` đúng dự kiến)** trong khi baseline trước đó là **21/21 PASS**. (2) Commit `ea82a09` — tạo `server/src/services/scheduleService.js` và `server/src/routes/schedule.js` (`GET /api/schedule/resources`, `POST /api/schedule/clash-check`), mount vào `routes/index.js`; test `R1` bắt được lỗi `validate.js` bỏ qua `refine()` khi trường khác có lỗi schema (`shootEnd` thiếu trong `fields`), đã sửa ngay trong `validateScheduleBody()` bằng `validateSchemaObject` mà không sửa `validate.js` hay `server/test/`; xác nhận `R1` chuyển GREEN (1/4 PASS, 3 chat test vẫn `404`). (3) Commit `4331250` — tạo `server/src/services/chatService.js` và `server/src/routes/chat.js` (6 endpoint `/api/conversations*`, nối hội thoại mở chưa gắn booking `200 OK` / tạo mới `201 Created`, thay thế đề xuất cũ, kiểm tra giờ mở cửa `system_settings`, chặn SQLi `S1` và sở hữu `S4`), mount vào `routes/index.js`; trong lúc chạy `npm test` đã bắt được `DeprecationWarning` của `pg` do dùng `Promise.all` trên transaction client, đã đổi sang `await` tuần tự trong `scheduleService.js` và xác nhận hết cảnh báo. Kiểm chứng cuối: `cd server && npm test` đạt **25/25 PASS (0 fail, 0 skipped)**; `node tool/contract-check.mjs --only 03-chat.md` trên DB mới seed đạt **19/19 PASS (0 FAIL)**; `node tool/contract-check.mjs --only 04-schedule.md` đạt **8/8 PASS (0 FAIL)**; `git diff -- server/test docs/api server/src/db/seed.js server/package.json` trống hoàn toàn; `grep -rn 'process\.env' server/src/` chỉ khớp `server/src/config/env.js`.
Rejected: Không sửa `server/test/chat-schedule-r1-r2.test.js`, `docs/api/`, `seed.js` hay `middleware/validate.js`; không dùng trạng thái `'superseded'` ngoài `CHECK` constraint của bảng `proposals` trong `schema.sql` (đổi sang `rejected` kèm `responded_at`); không commit `server/.env` hay `server/node_modules/`.

### 2026-12-19 — P06 (TDD RED → GREEN): Triển khai Bookings & Gallery API (`R2`, `R5`, `R6`, `R7`, `S4`)
Tool: Antigravity (TDD + ponytail).
Request: Sau khi PR #28 (P05) được merge vào `pa4` (`1ef2c99`), triển khai task P06 gồm 8 endpoint `/api/bookings*` trên nhánh `feat/viet-bookings-r2-r5-r6-r7` theo đúng TDD và tách commit nhỏ.
Kept: Toàn bộ `server/test/` (gồm cả `bookings-r2-r5-r6-r7.test.js` sau commit RED `cc97321`), `docs/api/`, `server/src/db/seed.js`, `server/package.json`, `server/src/middleware/*` và code P03/P04/P05/P08/P09 đã merge.
Changed: (1) Commit RED `cc97321` — viết `server/test/bookings-r2-r5-r6-r7.test.js` (5 test `R2`, `R5`, `R6`, `R7`, `S4` bao phủ cả đường thành công lẫn từ chối và các quy tắc PO); chạy xác nhận **0/5 PASS (`404` đúng dự kiến)**. (2) Commit `49b8361` — tạo `server/src/services/bookingService.js` và `server/src/routes/bookings.js` (4 endpoint cốt lõi `POST /`, `GET /`, `GET /:id`, `PATCH /:id`), mount vào `routes/index.js`, tái sử dụng `checkScheduleClash` của `scheduleService.js`, hỗ trợ `depositReserved`/`lateReceivedAmount`, khóa đổi/hủy khi còn phiên thanh toán còn hạn (`HH:MM`), khóa đổi lịch theo trạng thái việc chụp, khôi phục booking giữ cọc sang `Đã đặt lịch` (`PO #7 Q1`), tính lại reminder (reset `sent` → `pending` theo `PO #7 Q12`) và nhả slot/reminder khi hủy; xác nhận `R2` và `R7` chuyển GREEN (2/5 PASS, 3 test còn lại `404`). (3) Commit `f9136fd` — bổ sung 4 endpoint `GET /:id/gallery`, `PUT /:id/gallery/selection` (`R5`, khóa sau khi trả đủ 70% theo `PO #8 Q9`), `PATCH /:id/final-link` (yêu cầu `Đã đặt lịch` + `Đã thanh toán đủ` theo `PO #7 Q11`), và `POST /:id/receive` (`R6`, tự chuyển hội thoại liên kết sang `Hoàn thành` theo `PO #8 Q4`). Kiểm chứng cuối: `cd server && npm test` đạt **30/30 PASS (0 fail, 0 skipped, ~28.3s, không có cảnh báo `pg`)**; `node tool/contract-check.mjs --only 05-bookings.md` (DB mới seed) đạt **29/29 PASS (0 FAIL)**; `node tool/contract-check.mjs --only 06-payments.md` (DB mới seed) đạt **27/27 PASS (0 FAIL)**; `git diff -- server/test docs/api server/src/db/seed.js server/package.json` trống hoàn toàn; `grep -rn 'process\.env' server/src/` chỉ khớp `server/src/config/env.js`.
Rejected: Không sửa hay làm yếu bất kỳ test, contract, `seed.js` hay middleware nào; không cho phép đổi gói/giá khi reschedule (`R3`); không dùng `Promise.all` trên transaction client của `pg`.

### 2026-12-20 — P07 (TDD RED → GREEN) & Kiểm định toàn bộ 9/9 contract file (`S4`, `R9`, `PO #7 Q4/Q13`)
Tool: Antigravity (TDD + ponytail).
Request: Sau khi PR #29 (P06) được merge vào `pa4` (`5a3f3ec`), triển khai task P07 gồm 4 endpoint `/api/admin/*` trên nhánh `feat/viet-admin-settings` theo đúng TDD và tách commit nhỏ.
Kept: Toàn bộ `server/test/` (gồm cả `admin-s4.test.js` sau commit RED `1357e4c`), `docs/api/`, `server/src/db/seed.js`, `server/package.json`, `server/src/middleware/*` và toàn bộ code P03–P09 đã merge.
Changed: (1) Commit RED `1357e4c` — viết `server/test/admin-s4.test.js` (3 test `S4`/`R9`/`PO #7 Q4/Q13` bao phủ cả đường thành công và từ chối); chạy `node --test test/admin-s4.test.js` xác nhận **0/3 PASS (`404` đúng dự kiến)**. (2) Commit `6558404` — tạo `server/src/services/adminService.js` và `server/src/routes/admin.js` (`GET/POST /api/admin/accounts` chỉ `superadmin`, băm mật khẩu `bcryptjs`, gán cứng `role = 'admin'`, chặn trùng email không phân biệt hoa/thường `409`, không lộ `password_hash`; `GET/PUT /api/admin/settings` bảo toàn các booking và reminder đã tạo theo `PO #7 Q4/Q13`, chỉ áp dụng cho thao tác/nhắc lịch mới sau đó, trả đồng thời lỗi `openingHours` và `reminderHoursBefore` khi cả hai sai), mount vào `routes/index.js`. Kiểm chứng cuối: `cd server && npm test` đạt **33/33 PASS (0 fail, 0 skipped, ~30.9s)**; chạy độc lập `node tool/contract-check.mjs --base http://localhost:3001 --only <file>` (fresh `npm run seed` trước **mỗi file**) cho **cả 9/9 file `docs/api/01..09*.md`** đạt **145/145 ví dụ PASS, 0 FAIL** (`01`: 7/7, `02`: 4/4, `03`: 19/19, `04`: 8/8, `05`: 29/29, `06`: 27/27, `07`: 32/32, `08`: 12/12, `09`: 7/7); `git diff -- server/test docs/api server/src/db/seed.js server/package.json` trống hoàn toàn; `grep -rn 'process\.env' server/src/` chỉ khớp `server/src/config/env.js`.
Rejected: Không sửa `notifications` hay `bookings` hiện có khi `PUT /api/admin/settings` (bám đúng `PO #7 Q4/Q13`); không nhận `role` từ client trong `POST /api/admin/accounts`; không sửa hay làm yếu bất kỳ test/contract/`seed.js` nào.

### 2026-12-21 — P11 (Security Audit, Contract QA 9/9 & TDD Hardening `R1`, `R4`, `R8`, `S1–S5`)
Tool: Antigravity (Orchestrator + subagent `security-auditor`, `pa4-coder` & `code-reviewer`).
Request: Thực hiện task P11 trên nhánh `fix/truong-pa4-security-qa` (tách từ `pa4` `6d17558`): chạy clean-room `npm ci --ignore-scripts`, `npm test` DB trắng offline, chạy độc lập từng file `docs/api/*.md` sau fresh seed, review bảo mật tĩnh P04–P07 và bắn trọn ma trận S1–S5 theo Rubric, kiểm định lịch sử TDD RED → GREEN cho toàn bộ test, viết test RED trước cho mọi lỗi phát hiện rồi mới vá và mở PR vào `pa4` cho đồng đội duyệt.
Kept: Toàn bộ 7 file test P03–P09 trước đó (0 byte thay đổi), `docs/api/`, `server/src/db/seed.js`, `server/package.json`, `server/src/middleware/*`, và toàn bộ lịch sử `AI-LOG.md` & `brief.md`.
Changed: (1) Chạy kiểm định sạch trên PostgreSQL 17.12 (`npm ci --ignore-scripts` 126 gói pure-JS 0 lỗ hổng, `npm run seed` x2 idempotent, `JWT_SECRET=""` thoát mã 1, `TZ=UTC npm test` DB trắng 33/33 PASS, 9/9 file `contract-check.mjs` độc lập sau fresh seed đạt 145/145 ví dụ / 34/34 endpoints, audit lịch sử TDD 7/7 file test đều FAIL thật ở commit đầu tiên và 0 byte diff sau RED). (2) Rà soát tĩnh bằng subagent `security-auditor` trên toàn bộ `server/src/` (P04–P09) kết hợp kịch bản tấn công động `checks/p11-security-qa.mjs` (108 phép kiểm tra S1–S5 & Auth trên `GS-1024` tạo thật qua API) đã bắt được **5 lỗi thật**: (a) **HIGH-1 (`R1`/`R4`/`R7`) TOCTOU double-booking**: 3 request xác nhận cọc song song cùng khung giờ `2026-10-25 14:00–16:00` đều thắng `200` gây trùng lịch; (b) **HIGH-2 (`R1`/`S4`) `scheduleService.js:273`**: thiếu `AND role = 'staff'` cho phép gán `u-linh`/`u-superadmin` làm thợ chụp/make-up; (c) **HIGH-3 (`R8`) `routes/payments.js` + `paymentGateway.js`**: đọc thô `X-Forwarded-For` dài gây tràn `VARCHAR(2048)` trả `500 INTERNAL_ERROR` (PG `22001`); (d) **HIGH-4 (`R8`) `paymentService.js`**: replay kết quả `failed` khác mã giao dịch/phản hồi hoặc trên phiên auto-expired (`gateway_response_code IS NULL`) trả `200` thay vì `409 CONFLICT`; (e) **S2 & S4**: thiếu `NODE_ENV` trong `server/.env.example` (bị `checks/p11-security-qa.mjs` bắt fail 107/108) và `PUT /api/admin/settings` bỏ qua im lặng field lạ. (3) Tuân thủ TDD nghiêm ngặt: viết và commit trước bộ test RED `server/test/p11-security-hardening.test.js` (`bac98a5`, xác nhận **5/5 FAIL đúng 5 lỗi thật**). (4) Triển khai bản vá tối thiểu ở 8 file (`scheduleService.js`, `paymentService.js`, `bookingService.js`, `routes/payments.js`, `paymentGateway.js`, `routes/admin.js`, `adminService.js`, `server/.env.example`). (5) Cho subagent `code-reviewer` review độc lập bản vá đã bắt thêm 1 race condition tinh tế (`stale booking_date` đọc trước `pg_advisory_xact_lock` khi đồng thời có `reschedule` và mốc `now` chụp trước khóa) cùng 2 điểm gia cố (`(gateway_transaction_no ?? null) !== (verified.transactionNo ?? null)` và chuẩn hóa `::ffff:` không phân biệt hoa thường không tách mảng lớn) — đã sửa dứt điểm bằng vòng retry có chặn (`MAX_LOCK_RETRIES = 3`) + chuyển `const now = new Date()` vào sau `FOR UPDATE` rồi commit GREEN (`59b7ab8`). (6) Kiểm chứng cuối toàn diện: `dropdb && createdb` DB trắng + `TZ=UTC npm test` đạt **38/38 PASS (0 fail, 0 skipped, ~30s)**; `checks/p11-security-qa.mjs` đạt **108/108 PASS (0 fail)**; chạy lại độc lập 9/9 file `contract-check.mjs` sau fresh seed đạt **145/145 PASS (34/34 endpoints, 0 FAIL)**; audit 8/8 file `server/test/*.test.js` đều **0 byte diff** từ commit RED đầu tiên và `0` `.skip/.only/.todo`; `grep -rn "process\.env" server/src/` chỉ khớp `config/env.js:13`; `server/uploads/` trống sạch; lưu toàn bộ bằng chứng vào `checks/p11/` và `checks/pa4-security-contract-qa.md`.
Rejected: Không sửa hay làm yếu bất kỳ file test nào trong `server/test/` (kể cả sau commit RED `bac98a5`), không sửa `docs/api/`, `seed.js` hay `package.json`; từ chối phương án lấy advisory lock thứ hai khi đang giữ `bookings FOR UPDATE` (tránh deadlock) mà đổi sang rollback/retry có chặn giữ thứ tự khóa nhất quán.

### 2026-12-21 — Contract-First: Cập nhật `07-staff.md`, `05-bookings.md`, `06-payments.md` theo quyết định PO (#1 Q1, #3 Q1, #5 Q1, #7 Q8 & Q11)
Tool: Antigravity.
Request: Đọc `docs/api/07-staff.md`, `docs/api/05-bookings.md`, `docs/api/06-payments.md` và `AI-LOG.md`; chỉ cập nhật API Contract theo quyết định nghiệp vụ chính thức của Product Owner (`PO #1 Q1`, `PO #3 Q1`, `PO #5 Q1`, `PO #7 Q8 & Q11`) và ghi nhận rõ lý do đổi luật vào `AI-LOG.md`; tuyệt đối không sửa `server/test/` hay `server/src/` ở bước này.
Kept: Toàn bộ `server/test/`, `server/src/`, `server/package.json`, `client/`, các file contract không liên quan (`README.md`, `01`–`04`, `08`–`09`), các giá trị enum trạng thái hiện tại (`Chưa thực hiện`, `Đang thực hiện`, `Hoàn thành`), cấu trúc lỗi thống nhất (One Error Shape), và toàn bộ lịch sử `AI-LOG.md` & `brief.md`.
Changed: (1) Cập nhật `docs/api/07-staff.md` (và thêm mục ngày `2026-12-21` trong `## Changes`): sửa quy định `PATCH /api/staff/jobs/:id` cho phép nhân viên chuyển giữa 3 trạng thái (`Chưa thực hiện` / `Đang thực hiện` / `Hoàn thành`) theo thứ tự bất kỳ (bao gồm nhảy bước và chuyển ngược), ngoại trừ 2 khóa nghiệp vụ trả `409 CONFLICT`: (a) việc `Trang điểm` (`makeup`) và `Chụp ảnh` (`shoot`) bị khóa (trả `409` kèm giờ hết hạn `HH:MM`) khi booking đang có phiên thanh toán 70% `pending` còn hạn và khóa vĩnh viễn sau khi booking đã trả đủ 70% (`Đã thanh toán đủ`); (b) việc `Chỉnh ảnh` (`edit`) chỉ được bắt đầu sau khi khách đã chọn ảnh và trả đủ 70% (trước đó trả `409`) và bị khóa vĩnh viễn sau khi Admin đã gắn `finalLink` (`409`); cập nhật ví dụ `PATCH /api/staff/jobs/JOB-1021-SHOOT` chuyển ngược về `Chưa thực hiện` (`200 OK`) trước khi nhảy thẳng sang `Hoàn thành` (`200 OK`) và bổ sung ví dụ khóa `409` trên `JOB-1022-SHOOT` (`GS-1022` đã trả đủ 70%). (2) Cập nhật `docs/api/05-bookings.md` và `docs/api/06-payments.md` (kèm mục ngày `2026-12-21` trong `## Changes` của cả hai file): quy định rõ khi booking chuyển sang `Đã đặt lịch` (cọc 30% thành công hoặc Admin đổi lịch khôi phục từ cọc bảo lưu `depositReserved = true`), hệ thống tạo đủ 3 việc `Trang điểm` (`makeup`, chỉ tạo khi booking có make-up; bỏ qua nếu không có make-up), `Chụp ảnh` (`shoot`) và `Chỉnh ảnh` (`edit`); đồng thời `PATCH /api/bookings/:id/final-link` chỉ thành công khi booking đang `Đã đặt lịch`, đã trả đủ 70% (`Đã thanh toán đủ`) **và** công việc `Chỉnh ảnh` (`edit`) đã `Hoàn thành` (trước đó trả `409 CONFLICT`, bổ sung ví dụ `409` trên `GS-1023`). (3) **Ghi nhận bắt buộc về việc cập nhật test ở bước triển khai tiếp theo (tuân thủ mục 6 `AGENTS.md` — không phải làm yếu test):** Do hợp đồng nghiệp vụ đã chính thức đổi luật theo quyết định của Product Owner (`PO #1 Q1`, `PO #3 Q1`, `PO #5 Q1`, `PO #7 Q8 & Q11`), ở bước tiếp theo bắt buộc phải cập nhật đồng bộ các assertion cũ trong hai file test hiện có (trước khi sửa code triển khai):
- `server/test/staff-uploads-s4-s5.test.js`: các assertion cũ ở `S4` đang kỳ vọng `409 CONFLICT` khi nhảy bước (`Chưa thực hiện → Hoàn thành`) hoặc chuyển ngược (`Đang thực hiện → Chưa thực hiện`) trên `JOB-1021-SHOOT` theo luật tuần tự 1 chiều cũ; cần đổi sang kiểm chứng cho phép nhảy bước/chuyển ngược (`200 OK`) khi chưa bị khóa và bổ sung assertion chặt chẽ hơn cho đủ 2 khóa PO mới (`409` kèm giờ `HH:MM` khi có phiên 70% `pending` còn hạn, `409` sau khi `Đã thanh toán đủ`, `409` khi bắt đầu `edit` trước khi chọn ảnh + trả đủ 70%, và `409` khi sửa `edit` sau khi đã gắn `finalLink`).
- `server/test/payments-r3-r4-r6-r8.test.js`: các assertion cũ ở `R4` (và `R8` idempotency) đang kiểm tra sau khi cọc 30% thành công chỉ sinh đúng 2 `staff_jobs` (`makeup` + `shoot`); cần cập nhật đồng bộ sang kiểm tra tạo đủ 3 `staff_jobs` (`makeup` nếu có + `shoot` + `edit` cho booking có make-up, hoặc 2 việc `shoot` + `edit` cho booking không có make-up) theo `PO #5 Q1` & `PO #7 Q11`.
Việc cập nhật hai file test trên ở bước kế tiếp là hành động đồng bộ bắt buộc theo thay đổi hợp đồng chính thức từ PO (đã được cập nhật contract-first trong `docs/api/` và ghi nhật ký trước trong `AI-LOG.md`), giúp kiểm thử chặt và đúng nghiệp vụ hơn, tuyệt đối không làm yếu hay bỏ qua test. (4) Cập nhật `brief.md` (Prompt 24 nguyên văn). Đã kiểm chứng: `git diff -- server/test server/src` trống hoàn toàn (0 thay đổi), `git diff --check` đạt (0 lỗi định dạng), và script kiểm tra tĩnh cấu trúc cặp `http`/`sh` + JSON theo quy tắc `tool/contract-check.mjs` trên `docs/api/05-bookings.md`, `06-payments.md`, `07-staff.md` đạt 0 lỗi cú pháp.
Rejected: Không sửa bất kỳ file nào trong `server/test/` hay `server/src/` ở bước Contract-First này; không giữ lại ví dụ cũ `Không cho chuyển ngược — 409` trên `JOB-1021-SHOOT` vì mâu thuẫn trực tiếp với quyết định `PO #7 Q8`; không dùng giá trị enum trạng thái ngoài contract hiện tại (`Chưa bắt đầu` thay cho `Chưa thực hiện`).

### 2026-12-21 — TDD RED: Cập nhật bộ test tích hợp theo luật PO mới (`staff`, `payments`, `bookings`)
Tool: Antigravity.
Request: Dựa trên `docs/api/07-staff.md`, `docs/api/05-bookings.md`, `docs/api/06-payments.md` vừa cập nhật ở bước Contract-First, cập nhật `server/test/staff-uploads-s4-s5.test.js`, `server/test/payments-r3-r4-r6-r8.test.js` và `server/test/bookings-r2-r5-r6-r7.test.js` sang trạng thái TDD RED; tuyệt đối không sửa bất kỳ file nào trong `server/src/`.
Kept: Toàn bộ `server/src/` (0 thay đổi), toàn bộ `docs/api/` sau bước Contract-First, `server/package.json`, các test không liên quan (`auth-security.test.js`, `chat-schedule-r1-r2.test.js`, `reminders-r9.test.js`, `admin-s4.test.js`, `p11-security-hardening.test.js`), và toàn bộ lịch sử `AI-LOG.md` & `brief.md`.
Changed: (1) `server/test/staff-uploads-s4-s5.test.js`: cập nhật test `S4` cho phép nhảy bước (`Chưa thực hiện → Hoàn thành`) và chuyển ngược (`Hoàn thành → Đang thực hiện → Chưa thực hiện`, `Hoàn thành → Chưa thực hiện`) trả `200 OK` bằng đúng enum contract (`Chưa thực hiện` / `Đang thực hiện` / `Hoàn thành`); bổ sung 2 test mới có tiền tố `R6`: (a) `R6 makeup and shoot jobs lock during pending 70% payment and permanently after full payment` (chuyển ngược được khi chưa có phiên 70%, bị khóa `409` kèm giờ `HH:MM` trên cả `makeup` lẫn `shoot` khi đang có phiên `remaining` `pending` còn hạn, mở khóa lại khi hết hạn, và khóa vĩnh viễn `409` trên `GS-1022` sau khi `Đã thanh toán đủ`); (b) `R6 edit job requires photo selection and full 70% payment to start, and locks after finalLink` (từ chối `409` khi chưa chọn ảnh / chưa trả đủ 70% / trả đủ nhưng chưa chọn ảnh, cho phép chuyển tự do khi đủ cả 2 điều kiện, và khóa vĩnh viễn `409` sau khi Admin gắn `finalLink`). (2) `server/test/payments-r3-r4-r6-r8.test.js`: cập nhật assertion ở `R4` và `R8` kiểm tra cọc thành công tạo đủ 3 `staff_jobs` (`makeup`, `shoot`, `edit`) với booking có make-up (`GS-1024`), đồng thời bổ sung sub-case booking không có make-up (`GS-1026`, **PO #5 Q1**) chỉ tạo 2 việc `shoot` và `edit`. (3) `server/test/bookings-r2-r5-r6-r7.test.js`: cập nhật `R6` kiểm tra `PATCH /api/bookings/GS-1022/final-link` trả `409` khi đã trả đủ 70% nhưng việc `edit` đang `Chưa thực hiện` hoặc `Đang thực hiện`, và chỉ trả `200` khi đã trả đủ 70% **và** `edit` đã `Hoàn thành`; đồng thời cập nhật `R7` (`GS-RESERVED`) kiểm tra khôi phục cọc bảo lưu tạo đủ 2 việc `shoot` và `edit`. (4) Cập nhật `brief.md` (Prompt 25 nguyên văn). Đã kiểm chứng TDD RED bằng `node --test --test-concurrency=1 test/staff-uploads-s4-s5.test.js test/payments-r3-r4-r6-r8.test.js test/bookings-r2-r5-r6-r7.test.js`: **8 PASS, 7 FAIL (0 skipped)** — cả 7 ca thất bại đều FAIL đúng lý do nghiệp vụ PO mới chưa được triển khai trong `server/src/` (`R6 final-link` 200 vs 409, `R7 GS-RESERVED` thiếu `edit`, `R4`/`R8` chỉ sinh 2 thay vì 3 jobs, `S4` nhảy bước 409 vs 200, `R6 makeup/shoot` chuyển ngược 409 vs 200, `R6 edit` cho sửa sớm 200 vs 409); kiểm tra `git diff -- server/src` trống hoàn toàn.
Rejected: Không chỉnh sửa bất kỳ file nào trong `server/src/` ở bước TDD RED; không dùng chuỗi trạng thái ngoài schema (`Chưa bắt đầu`/`Đang làm`) mà dùng chuẩn enum contract (`Chưa thực hiện`/`Đang thực hiện`/`Hoàn thành`).

### 2026-12-21 — TDD GREEN: Triển khai quy tắc chuyển trạng thái công việc, tạo việc `edit` và khóa `finalLink` theo PO (#1 Q1, #3 Q1, #5 Q1, #7 Q8 & Q11)
Tool: Antigravity.
Request: Triển khai code trong `server/src/services/staffService.js`, `server/src/services/paymentService.js` và `server/src/services/bookingService.js` để toàn bộ bộ test chuyển GREEN theo contract vừa cập nhật; tuyệt đối không chỉnh sửa `server/test/`, `docs/api/` hay `server/src/db/seed.js`, chạy `npm test` trong `server/` đảm bảo 100% PASS.
Kept: Toàn bộ `server/test/` (0 thay đổi sau commit TDD RED), `docs/api/`, `server/src/db/seed.js`, `server/package.json`, `server/src/middleware/*`, và toàn bộ lịch sử `AI-LOG.md` & `brief.md`.
Changed: (1) `server/src/services/staffService.js`: bỏ khóa tuần tự 1 chiều `ALLOWED_NEXT_STATUS` để nhân viên chuyển tự do giữa 3 trạng thái (`Chưa thực hiện`, `Đang thực hiện`, `Hoàn thành`) theo thứ tự bất kỳ (nhảy bước và chuyển ngược, giữ idempotent `200` khi gửi lại cùng trạng thái); chuẩn hóa thứ tự khóa giao dịch `bookings FOR UPDATE` → `staff_jobs FOR UPDATE` để tránh deadlock/race với luồng thanh toán và `finalLink`; triển khai đủ 2 khóa nghiệp vụ PO trả `409 CONFLICT`: (a) với `makeup`/`shoot`: khóa vĩnh viễn khi `payment_status = 'Đã thanh toán đủ'` và khóa kèm giờ hết hạn GMT+7 (`HH:MM`) khi đang có phiên `remaining` trạng thái `pending` còn hạn (`expires_at > now`); (b) với `edit`: khóa vĩnh viễn khi `final_link` đã tồn tại, và chỉ cho phép thay đổi trạng thái sau khi `payment_status = 'Đã thanh toán đủ'` **và** booking có ít nhất 1 ảnh trong `booking_photo_selections`. (2) `server/src/services/paymentService.js` (`createBookingOperationalRecords`) & `server/src/services/bookingService.js` (`syncScheduleBlocksAndJobsForConfirmedBooking`): khi booking chuyển sang `Đã đặt lịch` (xác nhận cọc 30% thành công hoặc Admin đổi lịch khôi phục từ `deposit_reserved = TRUE`), tự động tạo đủ 3 việc `makeup` (chỉ khi booking có make-up), `shoot`, và `edit` (`JOB-<suffix>-EDIT`, giao cho `photographer_id` ở trạng thái `Chưa thực hiện`, chống trùng idempotent). (3) `server/src/services/bookingService.js` (`setBookingFinalLink`): ngoài kiểm tra `status = 'Đã đặt lịch'` và `payment_status = 'Đã thanh toán đủ'`, khóa và kiểm tra bắt buộc công việc `edit` của booking đã tồn tại và ở trạng thái `Hoàn thành` (ngược lại ném `409 CONFLICT`). (4) Cập nhật `brief.md` (Prompt 26 nguyên văn). Đã kiểm chứng: `cd server && npm test` đạt **40/40 PASS (8/8 suites, 0 fail, 0 skipped, ~40.6s)**; `git diff -- server/test docs/api server/src/db/seed.js` trống hoàn toàn (0 byte); `grep -rn "process\.env" server/src/` chỉ khớp `server/src/config/env.js`; `git diff --check` đạt 0 lỗi. Ghi chú bàn giao: vì giữ nguyên `server/src/db/seed.js` theo ràng buộc, bản ghi seed `GS-1022` hiện chưa có sẵn dòng `JOB-1022-EDIT` (`Hoàn thành`) — cần thống nhất cập nhật `seed.js` ở bước riêng nếu chạy `contract-check.mjs --only 05-bookings.md` trực tiếp trên fresh seed.
Rejected: Không chỉnh sửa bất kỳ file nào trong `server/test/`, `docs/api/` hay `server/src/db/seed.js`; không nới lỏng điều kiện `editJobs.length === 0` trong `setBookingFinalLink` (giữ kiểm tra chặt bắt buộc có việc `edit` ở trạng thái `Hoàn thành`); không khóa `staff_jobs` trước `bookings` để tránh nguy cơ deadlock khi chạy song song.

### 2026-12-22 — Review & Fix PR #33 (`seed.js`): Bổ sung `JOB-1022-EDIT` (`Hoàn thành`) cho `GS-1022` để pass 9/9 `contract-check.mjs`
Tool: Antigravity.
Request: Review PR #33 (`fix/quan-po-staff-edit-workflow`), khắc phục lỗi `05-bookings.md` FAIL 2/30 ví dụ trên fresh seed (`PATCH /api/bookings/GS-1022/final-link` và `POST /api/bookings/GS-1022/receive` trả `409` do thiếu `JOB-1022-EDIT`) rồi merge PR #33 vào `pa4` bằng Merge Commit.
Kept: Toàn bộ `server/test/` (0 byte thay đổi sau commit RED `674a258`), `docs/api/`, `server/src/services/*`, `server/package.json`, các fixture `GS-1021`/`GS-1023`/`GS-2001` (không thêm `JOB-1021-EDIT` để bảo toàn assertion ngày `2026-10-28` trong `staff-uploads-s4-s5.test.js`), và toàn bộ lịch sử `AI-LOG.md` & `brief.md`.
Changed: Trong `server/src/db/seed.js`, bổ sung `editJobStatus: 'Hoàn thành'` cho riêng booking `GS-1022` (`2026-10-10`, đã thanh toán đủ 100%, đã chọn ảnh) và chèn bản ghi `JOB-1022-EDIT` (`task_type = 'edit'`, `'Chỉnh ảnh tốt nghiệp'`, giao `u-tuan`, trạng thái `'Hoàn thành'`) bằng parameterized query `$1..$10` khi `b.editJobStatus` tồn tại (tương thích 100% với `ON CONFLICT (id) DO UPDATE` trong `bookings-r2-r5-r6-r7.test.js` và `staff-uploads-s4-s5.test.js`). Đã kiểm chứng toàn diện trên PostgreSQL 17.12: `npm run seed && npm run seed` idempotent PASS; `dropdb && createdb` DB trắng + `TZ=UTC npm test` đạt **40/40 PASS (8/8 suites, 0 fail, 0 skipped, ~35.4s)**; chạy độc lập `contract-check.mjs --only <file>` sau mỗi lần fresh seed cho **cả 9/9 file `01..09*.md`** đạt **147/147 PASS (0 FAIL, độ phủ 34/34 endpoints)**, trong đó `05-bookings.md` chuyển từ 28/30 (2 FAIL) sang **30/30 PASS** và `07-staff.md` đạt **33/33 PASS**; `node checks/p11-security-qa.mjs` đạt **108/108 PASS (0 fail)**; `git diff 674a258..HEAD -- server/test docs/api server/package.json` = 0 byte; `grep -rn "process\.env" server/src/` chỉ khớp `config/env.js:13`.
Rejected: Không seed `JOB-1021-EDIT` cho `GS-1021` (sẽ làm vỡ assertion ngày `2026-10-28` trong `staff-uploads-s4-s5.test.js`); không sửa bất kỳ file test nào trong `server/test/` hay contract `docs/api/`; không dùng Squash Merge khi merge PR #33 vào `pa4`.

### 2026-12-22 — Nối tầng API & Auth của `client/` vào Express `server/` thật (Bearer token, 401/JWT_SECRET, error shape)
Tool: Antigravity.
Request: Đọc trực tiếp codebase thực tế trong `client/`, `server/` và `docs/api/README.md`, nối tầng gọi API & Auth của `client/` vào `server/` thật (không dùng `mock/server.mjs`): (1) đảm bảo mọi request tới endpoint bảo vệ đều gửi `Authorization: Bearer <token>`; (2) xử lý `401` (kể cả khi server restart với `JWT_SECRET` khác) tự xóa token, chuyển `/login` kèm thông báo tiếng Việt rõ ràng và xóa sạch token khi `logout`; (3) đọc & hiển thị đúng message lỗi thật từ server theo error shape chuẩn (`400` theo field, `403`, `409` kèm lý do trùng lịch `09:00` hoặc chờ thanh toán đến `HH:MM`); không chỉnh sửa `server/test/`, `docs/api/`, `server/src/db/seed.js` và không sửa `server/` nếu không cần thiết.
Kept: Toàn bộ `server/` (0 byte thay đổi — kiểm chứng `client/vite.config.js` đã proxy `/api` sang `http://localhost:3001` cho cả `server` và `preview`, đồng thời `server/src/middleware/cors.js` + `server/.env.example` đã hỗ trợ sẵn `CORS_ORIGIN=http://localhost:4173`), `server/test/`, `docs/api/`, `server/src/db/seed.js`, `client/vite.config.js`, danh sách 5 tài khoản demo đầu trong `demoAccounts.js`, và toàn bộ lịch sử `AI-LOG.md` & `brief.md`.
Changed: (1) `client/src/api/client.js` & `client/src/api/auth.js`: chuẩn hóa parse `{ error: { code, message, fields } }` bằng `buildApiError` & `normalizeErrorFields`; bổ sung `skipAuth` cho `loginApi` (tránh gửi kèm token cũ khi đăng nhập) và `skipUnauthorizedHandler: true` cho `logoutApi` (tránh báo giả "hết phiên" nếu người dùng chủ động đăng xuất sau khi server đổi `JWT_SECRET`); bổ sung `apiBlobClient` + `isProtectedPreviewUrl` và component mới `client/src/components/ProtectedImage.jsx` để tải ảnh preview bảo vệ `GET /api/bookings/:id/previews/:previewId/file` kèm header `Authorization: Bearer <token>` (khắc phục lỗi 401 khi thẻ `<img src>` trên `BookingGallery.jsx` và `PreviewUploadForm.jsx` gọi trực tiếp endpoint bảo vệ của Express); xuất dùng chung `formatApiErrorMessage`, `applyApiErrorToForm`, `formatSessionExpiredMessage`. (2) `client/src/context/AuthContext.jsx` & `client/src/screens/Login.jsx`: chuyển `configureApiClient` sang `useLayoutEffect` để luôn đăng ký `getToken`/`onUnauthorized` trước mọi child `useEffect`; thêm trạng thái `authNotice` + `clearAuthNotice` và cờ `isLoggingOutRef`; xử lý `401` nhất quán ở cả `onUnauthorized` (khi thao tác trong app) và `verifySession` (`GET /api/auth/me` khi F5 sau khi server restart với `JWT_SECRET` khác) — tự xóa `gradstudio.auth.token` & `gradstudio.auth.user` trong `localStorage`, điều hướng về `/login` và hiển thị rõ `"Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại."` trong `Login.jsx` (có focus trợ năng và tự xóa khi submit đăng nhập hoặc rời `/login`; khi bấm `logout` xóa sạch token và không hiện cảnh báo hết phiên). (3) Đồng bộ hóa hiển thị lỗi thật từ server trên toàn bộ màn hình & hook (`ClashChecker.jsx`, `ChatThread.jsx`, `CustomerChat.jsx`, `AdminInbox.jsx`, `AdminBookings.jsx`, `SuperadminPanel.jsx`, `BookingGallery.jsx`, `TestPayment.jsx`, `JobStatusForm.jsx`, `PreviewUploadForm.jsx`, `useStaffJobs.js`, `useMyBookings.js`, `useBookingGallery.js`, `usePaymentCheckout.js`, `useCatalogue.js`, `useTestPayment.js`) để giữ nguyên mọi `error.fields` và `error.message` từ server. (4) **Lỗi thực tế bắt được khi chạy E2E với Express server thật:** khi `POST /api/payments` trả `409` (phiên thanh toán đang chờ đến `HH:MM`), `usePaymentCheckout` gọi `onRevalidate()` làm `useMyBookings` và `useBookingGallery` chuyển `phase` về `'loading'` và unmount ngay `BookingCard`/`PaymentAction`, xóa mất thông báo lỗi `409` vừa nhận từ server. Đã sửa bằng cờ `background: true` trong `revalidateAll()` của cả hai hook để làm mới dữ liệu nền mà vẫn giữ nguyên `phase: 'ready'` và giữ hiển thị lỗi `409` trên màn hình. (5) Bổ sung bộ test unit `client/tests/api-client.test.mjs` (6 ca), build lại `client/dist/` và cập nhật `brief.md` (Prompt 30 nguyên văn). Đã kiểm chứng: `cd client && npm test` đạt **32/32 PASS** + `authRouting.test.js` **6/6 PASS**; `cd client && npm run build` thành công; kịch bản E2E trên Chrome headless + `vite preview` (`http://localhost:4173`) nối trực tiếp Express `server/` thật + PostgreSQL đạt **8/8 PASS** (Bearer JWT trên toàn bộ endpoint bảo vệ kể cả ảnh preview `/file`, restart server đổi `JWT_SECRET` 4 lần kiểm chứng `401` cả in-app lẫn F5, `logout` xóa sạch token, lỗi thật `401`, `403` ownership, `409` trùng lịch Mai `08:00–12:00`, `409` chờ thanh toán `HH:MM`, `409` gắn `finalLink`); `cd server && npm test` đạt **40/40 PASS (0 fail, 0 skipped)**; `git diff -- server/ docs/api/` trống hoàn toàn (0 byte).
Rejected: Không chỉnh sửa bất kỳ file nào trong `server/` (vì Vite proxy cùng origin và `server/src/middleware/cors.js` đã sẵn sàng cho `http://localhost:4173`), không sửa `server/test/`, `docs/api/` hay `server/src/db/seed.js`, không dùng `mock/server.mjs` cho kiểm chứng nối API thật, và không thay đổi thứ tự 5 tài khoản demo đầu trong `demoAccounts.js` để giữ tương thích bộ test hiện có.

### 2026-12-22 — Nối luồng thanh toán cổng sandbox thật (VNPay Return URL, tiếp tục phiên chờ, R4 cọc bảo lưu, R8 nhận sau hạn, R6 khóa 70%)
Tool: Antigravity.
Request: Đọc trực tiếp codebase thanh toán và booking trong `client/`, `server/`, `docs/api/06-payments.md`, `server/.env.example`, sau đó nối luồng thanh toán của `client/` vào cổng sandbox thật và đồng bộ 5 quyết định Product Owner: (1) Checkout chuyển hướng sang URL cổng sandbox thật do server trả về và tạo trang nhận Return URL khớp `VNP_RETURN_URL` (`/thanh-toan/ket-qua`) gửi nguyên query params lên `POST /api/payments/:id/confirm` để hiển thị đủ kết quả thật; (2) cho phép tiếp tục phiên `"Chờ thanh toán"` còn hạn cùng booking + cùng đợt thay vì tạo mới, hiển thị rõ `409` kèm `HH:MM`, không tự fail khi đóng tab/mất kết nối; (3) R4 cọc thành công nhưng lịch vừa bị chiếm giữ `"Chờ cọc 30%"`, hiển thị rõ đã nhận cọc + số tiền + lý do trùng + "studio sẽ liên hệ đổi giờ" và ẩn nút thanh toán cọc; (4) R8 khoản nhận sau hạn ở chi tiết booking Admin hiển thị số tiền nhận sau hạn + ghi chú **"hoàn tiền ngoài hệ thống"**; (5) R6 khóa nút trả 70% kèm lý do nếu việc chụp ảnh chưa `Hoàn thành` hoặc khách chưa lưu danh sách ảnh chọn hợp lệ (`1..editedPhotosLimit`); tuyệt đối không sửa `server/test/`, `docs/api/`, `server/src/db/seed.js`.
Kept: Toàn bộ `server/` (0 byte thay đổi — bảo toàn tuyệt đối hợp đồng `tool/contract-check.mjs`, `server/test/`, `docs/api/` và `server/src/db/seed.js`), toàn bộ các helper & unit test hiện có trong `bookingRules.js`, cùng toàn bộ lịch sử `AI-LOG.md` và `brief.md`.
Changed: (1) `client/src/utils/formatters.js` & `client/src/utils/bookingRules.js`: bổ sung `formatTimeVi` (`HH:mm`, `Asia/Ho_Chi_Minh`); bổ sung `isValidGatewayCheckoutUrl` (kiểm tra URL `http(s)://` hợp lệ từ cổng sandbox), `extractGatewayReturnParams` (trích xuất nguyên vẹn toàn bộ query params cổng trả về, loại khóa nguy hiểm `__proto__`/`constructor`/`prototype`, validate `vnp_TxnRef` và tuyệt đối không tin tham số không ký như `status=success`), `isPendingPaymentUnexpired` & `findActivePendingPayment` (quét ngược mảng `GET /api/payments` vốn sắp `created_at ASC` để chọn đúng phiên `pending` còn hạn mới nhất), chặn `getAvailablePaymentType` trả `null` khi `booking.depositReserved === true`, bổ sung `getRemainingPaymentBlockReason` (khóa nút 70% theo R6 khi `shoot` chưa `Hoàn thành`, chưa có ảnh preview hoặc chưa lưu danh sách `1..editedPhotosLimit` — phân biệt cả trạng thái đang có checkbox chưa lưu), cùng helper `sessionStorage` an toàn để giữ nguyên lý do trùng lịch từ server cho booking `depositReserved`. (2) `client/src/hooks/usePaymentCheckout.js` & `client/src/components/PaymentAction.jsx`: chuyển hướng trình duyệt trực tiếp sang `checkoutUrl` sandbox bằng `window.location.assign(...)` (không giả lập ở FE); tự động phát hiện phiên `pending` còn hạn để hiển thị hộp thông báo `"Chờ thanh toán"` kèm giờ hết hạn `HH:MM` và nút **"Tiếp tục thanh toán ..."** đi thẳng tới `checkoutUrl` cũ không gọi `POST /api/payments`, đồng thời giữ nguyên thông báo `409` kèm `HH:MM` và gọi làm mới nền khi có xung đột từ tab khác; không tự đánh dấu giao dịch thất bại khi đóng tab hay mất kết nối; khi `booking.depositReserved && booking.status === 'Chờ cọc 30%'` (R4), ẩn hoàn toàn nút thanh toán cọc và hiển thị rõ số tiền cọc đã nhận + lý do trùng lịch + `"Studio sẽ liên hệ đổi giờ"`; khi chưa đủ điều kiện R6, khóa nút 70% kèm lý do cụ thể. (3) `client/src/screens/PaymentResult.jsx` & `client/src/main.jsx`: đăng ký route `/thanh-toan/ket-qua` khớp chính xác `VNP_RETURN_URL=http://localhost:4173/thanh-toan/ket-qua` trong `ProtectedRoute` khách hàng; gửi nguyên `{ gatewayParams }` lên `POST /api/payments/:id/confirm` (chống gửi trùng dưới React StrictMode) và khi nhận `409` truy vấn thêm `GET /api/payments/:id` để phân loại & hiển thị đầy đủ 5 kết quả thật (`succeeded`, `failed` kèm mã lỗi cổng, `deposit-reserved` R4 lưu lý do trùng + số tiền + `"Studio sẽ liên hệ đổi giờ"`, `received-after-expiry` R8 kèm số tiền & ghi chú `"hoàn tiền ngoài hệ thống"`, và `invalid`/`INVALID_SIGNATURE`/`conflict`/`error`). (4) `client/src/hooks/useMyBookings.js`, `client/src/screens/MyBookings.jsx`, `client/src/hooks/useBookingGallery.js`, `client/src/screens/BookingGallery.jsx`: tải đồng bộ `GET /api/payments` và `GET /api/bookings/:id/gallery` cho các booking đang ở `Đã đặt lịch` + `Đã cọc 30%`, truyền đủ `payments`, `gallery`, `galleryPhase`, `hasUnsavedSelection` và `depositClashReason` xuống `PaymentAction` ở cả hai màn hình (và ẩn nút dẫn đi trả cọc tại `BookingGallery` khi `depositReserved === true`). (5) `client/src/screens/AdminBookings.jsx`: hiển thị cảnh báo nổi bật, dòng đối soát `<dl className="facts">`, nhãn/ghi chú ở từng dòng lịch sử giao dịch (`receivedAfterExpiry`) và chỉ báo trong danh sách sidebar cho các booking có `lateReceivedAmount > 0` kèm số tiền nhận sau hạn và ghi chú **"hoàn tiền ngoài hệ thống"**, đồng thời hiển thị chỉ báo hỗ trợ cho booking `depositReserved`. (6) Bổ sung unit test trong `client/tests/customer-payment.test.mjs`, build lại `client/dist/`, cập nhật `brief.md` (Prompt 31 nguyên văn). Đã kiểm chứng: `cd client && npm test` đạt **35/35 PASS** + `authRouting.test.js` **6/6 PASS**; `cd client && npm run build` PASS; `cd server && npm test` đạt **40/40 PASS (0 fail, 0 skipped)**; kịch bản E2E Chrome headless + `vite preview` (`http://localhost:4173`) nối trực tiếp Express `server/` + PostgreSQL đạt **5/5 suite PASS** (R6 khóa 70% trên `GS-1021`/`GS-1023` và mở ngay sau khi lưu ảnh chọn; chuyển hướng URL VNPay Sandbox ký thật + tiếp tục phiên `pending` không gọi lại `POST /api/payments`; `/thanh-toan/ket-qua` cho `?status=success`, chữ ký giả `INVALID_SIGNATURE`, hủy mã `24`, thành công `00`; `409` phiên chờ `HH:MM` từ tab khác + R4 trùng lịch `depositReserved=true` ẩn nút cọc trên cả `MyBookings` lẫn `BookingGallery`; R8 nhận sau hạn và hiển thị `540.000đ` + **"hoàn tiền ngoài hệ thống"** trên màn `/admin/:id`); `git diff -- server/ docs/api/` trống hoàn toàn (0 byte).
Rejected: Không bổ sung trường lạ (như `shootStatus`) vào JSON phản hồi của `server/src/services/bookingService.js` vì `tool/contract-check.mjs` kiểm tra chặt danh sách khóa theo `docs/api/05-bookings.md` và ràng buộc cấm sửa `docs/api/`/`server/test/`/`seed.js`; không dùng giả lập FE cho luồng checkout thật và không tự gọi fail khi đóng tab/mất kết nối.

### 2026-12-22 — Rà soát & gia cố hiển thị ảnh preview bảo vệ bằng Bearer token + `blob:` URL (`URL.revokeObjectURL`) và rebuild `client/dist/`
Tool: Antigravity.
Request: Đọc trực tiếp component hiển thị ảnh preview/gallery (`BookingGallery.jsx`, `PreviewUploadForm.jsx`, `ProtectedImage.jsx`) và endpoint `GET /api/bookings/:id/previews/:previewId/file` trong `server/src/routes/staff.js` + `server/src/services/uploadService.js`; đảm bảo tuyệt đối không dùng `<img src="/api/...">` trực tiếp mà fetch kèm `Authorization: Bearer <token>`, tạo `URL.createObjectURL(...)` để hiển thị cho người có quyền và gọi `URL.revokeObjectURL(...)` khi unmount hoặc danh sách ảnh thay đổi, sau đó chạy `npm run build` trong `client/` để rebuild `client/dist/` mới nhất; không chỉnh sửa `server/test/`, `docs/api/`, `server/src/db/seed.js`.
Kept: Toàn bộ `server/` (0 byte thay đổi), `server/test/`, `docs/api/`, `server/src/db/seed.js`, `client/src/api/client.js` (`apiBlobClient` + `isProtectedPreviewUrl`), `client/src/screens/BookingGallery.jsx` và `client/src/staff/PreviewUploadForm.jsx` (cả hai đều đã sử dụng `ProtectedImage` thay cho `<img src="/api/...">`), cùng toàn bộ lịch sử `AI-LOG.md` & `brief.md`.
Changed: (1) Rà soát toàn bộ `client/src/` bằng `grep` xác nhận chỉ có 3 thẻ `<img>` (`ProtectedImage.jsx`, ảnh mẫu công khai trên `Home.jsx` và ảnh tĩnh `Services.jsx`), hoàn toàn không có `<img src="/api/...">` trực tiếp cho ảnh preview. (2) Gia cố `client/src/components/ProtectedImage.jsx`: mở rộng kiểm tra `requiresAuthenticatedBlobFetch` cho mọi đường dẫn bắt đầu bằng `/api/` (không chỉ regex preview), kiểm tra `blob.size > 0` và `blob.type.startsWith('image/')` trước khi gọi `URL.createObjectURL(blob)`, chuyển `fallbackMessage` sang `useRef` để `useEffect` chỉ phụ thuộc `[needsAuthFetch, src]` (tránh fetch/revoke dư thừa), luôn hủy request (`AbortController`) và gọi `URL.revokeObjectURL(createdObjectUrl)` khi unmount hoặc khi `src`/danh sách ảnh thay đổi (kể cả khi fetch hoàn tất ngay sau lúc unmount). (3) **Lỗi tinh tế phát hiện khi kiểm chứng E2E trên Chrome headless thật:** `ProtectedImage` trước đó mặc định `loading="lazy"` lên thẻ `<img src="blob:...">` nên ở `PreviewUploadForm` nằm ngoài viewport ban đầu (`/staff`), ảnh đã tải đủ byte vào RAM nhưng trình duyệt trì hoãn giải mã (`naturalWidth === 0` trước khi cuộn). Đã sửa dùng `loading={needsAuthFetch ? 'eager' : loading}` cho ảnh `blob:` đã tải sẵn vào bộ nhớ. (4) Chạy `cd client && npm run build` rebuild `client/dist/` mới nhất (`dist/assets/index-DQCJSds7.js` 480.51 kB, `dist/assets/index-obMMEiCy.css` 28.19 kB, 0 lỗi) và cập nhật `brief.md` (Prompt 32 nguyên văn). Đã kiểm chứng: `cd client && npm test` đạt **35/35 PASS** + `authRouting.test.js` **6/6 PASS**; kiểm thử E2E trên Chrome headless + `vite preview` (`http://localhost:4173`) nối trực tiếp Express `server/` + PostgreSQL (theo dõi trực tiếp `URL.createObjectURL`/`URL.revokeObjectURL`) xác nhận **3/3 PASS**: `BookingGallery` gửi `Authorization: Bearer` cho cả 2 preview `GS-1023`, hiển thị `blob:` URL (`naturalWidth > 0`, 0 `<img src="/api/...">`) và revoke đủ 2/2 blob URL khi điều hướng rời trang (**0 leaked**); `PreviewUploadForm` hiển thị ảnh upload mới qua `blob:` URL và tự revoke blob URL cũ khi upload ảnh tiếp theo; endpoint `GET /api/bookings/GS-1023/previews/PREV-1023-01/file` vẫn trả `401` khi thiếu token và `403` cho `customer2`; `git diff -- server/ docs/api/` = 0 byte, `git diff --check` sạch.
Rejected: Không dùng `<img src="/api/...">` kèm query token trên URL (vi phạm thực hành bảo mật vì lộ JWT qua URL/log/history); không chỉnh sửa `server/test/`, `docs/api/`, `server/src/db/seed.js` hay tắt S4 trên `GET /api/bookings/:id/previews/:previewId/file`.

### 2026-12-22 — Khắc phục các mục Required/High (R1–R3) và Medium (M4–M8) từ review PR #34 (Task P10)
Tool: Antigravity (orchestrator + `pa4-coder` + `code-reviewer`).
Request: Lên kế hoạch chi tiết và sửa trực tiếp các mục Required/High cùng các mục Medium quan trọng đã phát hiện khi review PR #34 (`feat/quan-fe-real-api`) trên nhánh riêng không tự merge.
Kept: Toàn bộ `server/`, `server/test/`, `docs/api/`, `server/src/db/seed.js`, `mock/`, `tool/`, `client/package*.json`, toàn bộ test hiện có (`client/tests/{admin-validation,api-client,chat-validation,customer-payment,schedule-validation,staff-validation}.test.mjs`, `client/src/utils/authRouting.test.js`, `client/tests/browser/*`), cùng toàn bộ lịch sử `AI-LOG.md` và `brief.md`.
Changed: Thực hiện trên nhánh `fix/truong-pr34-p10-review` tách từ `origin/feat/quan-fe-real-api` (`61fd11a`): (1) **R1** — `client/src/staff/validation.js` export `JOB_STATUSES`, `TASK_TYPE_LABELS`, `getTaskTypeLabel` (giữ nguyên `nextJobStatus`); `JobStatusForm.jsx` bỏ early-return ẩn form khi `Hoàn thành`, hiện đủ 3 trạng thái để đồng bộ chuyển tiến/lùi linh hoạt của PR #33 (PO #7 Q8), giữ `applyApiErrorToForm` hiển thị lỗi `409` từ server; `StaffJobCard.jsx` hiển thị nhãn tiếng Việt cho `job.taskType`. (2) **R2** — `client/src/screens/SuperadminPanel.jsx` sửa mô tả `reminderHoursBefore` đúng hành vi `server/src/services/adminService.js` (PO #7 Q4 & Q13: chỉ áp dụng cho bản ghi mới, không tính lại `remindAt` cũ). (3) **R3** — gỡ import và 2 route `/test-payment`, `/test-payment/:id` khỏi `client/src/main.jsx`, xóa `client/src/screens/TestPayment.jsx` và `client/src/hooks/useTestPayment.js`. (4) **M4 & M5** — `client/src/screens/AdminBookings.jsx` chặn `<a href={booking.finalLink}>` bằng `isSafeHttpUrl` + `rel="noopener noreferrer"` (fallback text thuần + cảnh báo nếu không hợp lệ) và cập nhật hướng dẫn đủ cả 2 điều kiện `Đã thanh toán đủ` + công việc `Chỉnh ảnh` (`edit`) `Hoàn thành`. (5) **M6** — `client/src/api/client.js` & `client/src/context/AuthContext.jsx` thêm `extractBearerToken` + `shouldHandleUnauthorized` truyền `{ requestToken }` trên `401` để request cũ không xóa nhầm phiên mới. (6) **Lỗi biên phát hiện bởi `code-reviewer` độc lập:** `shouldHandleUnauthorized('tok-active', null)` ban đầu vẫn trả `true` và thiếu `!skipAuth` trên guard `401` trong `apiClient`/`apiBlobClient`, nên request `skipAuth: true` hoặc header không phải Bearer trả `401` sau đăng nhập vẫn có thể xóa nhầm phiên mới; đã siết `shouldHandleUnauthorized` bắt buộc cả 2 token đều là chuỗi khác rỗng trùng nhau, bổ sung `!skipAuth`, dùng `hasOwnProperty` trong `getTaskTypeLabel` chống prototype key, thêm `job.id` vào deps `useEffect` của `JobStatusForm.jsx`, và siết `isValidImageBlob` theo allowlist `image/jpeg|image/png|image/webp` (chặn `image/svg+xml`). (7) **M7** — `client/src/components/ProtectedImage.jsx` thu hẹp `requiresAuthenticatedBlobFetch` về `isProtectedPreviewUrl(url)` và dùng `isValidImageBlob(blob)`. (8) **M8** — `client/src/screens/BookingGallery.jsx` đổi `hasUnsavedSelection={isDirty}`. (9) Thêm `client/tests/pr34-fixes.test.mjs`, rebuild `client/dist/` (`index-B2L2I0QO.js` 468.34 kB, `index-BrznYIVP.css` 28.20 kB). Đã kiểm chứng: `cd client && npm test` **40/40 PASS** (0 fail, 0 skipped), `node --test src/utils/authRouting.test.js` **6/6 PASS**, `npm run build` 0 lỗi, smoke test live `vite preview` (:4173) ↔ Express (:3001) + PG17 (`/` `200`, `/thanh-toan/ket-qua` `200`, preview thiếu token `401` / Bearer `200 image/jpeg`), `dist` sạch `localhost:3001`/`test-payment`, `git diff -- server/ docs/api/ mock/ tool/ client/package*.json` trống.
Rejected: Không xóa `isValidCheckoutUrl` trong `bookingRules.js` và không sửa `client/tests/browser/{customer-payment,routes-states}.test.mjs` để giữ nguyên 100% các test hiện có; các tham chiếu `/test-payment` trong browser test PA#3 cũ được ghi nhận để dọn ở P12. Không push trực tiếp lên nhánh của Quân và không tự merge PR #34.

### 2026-12-22 — Khắc phục toàn bộ sai lệch nghiệp vụ Product Owner (Wave 1–4 + Opt-A) trên cả Backend và Frontend
Tool: Antigravity (orchestrator + `pa4-coder` + `code-reviewer`).
Request: Đọc lại tài liệu Q&A Product Owner, đối chiếu toàn bộ backend/frontend, lên kế hoạch chi tiết và sửa toàn bộ các sai/thiếu nghiệp vụ (kèm Opt-A `editStaffId` tùy chọn) theo đúng Contract-First và TDD RED → GREEN.
Kept: Toàn bộ `mock/`, `tool/`, `client/package*.json`, các test hiện có khác (`admin-s4`, `auth-security`, `chat-schedule-r1-r2`, `p11-security-hardening`, `payments-r3-r4-r6-r8`, `reminders-r9`, `staff-uploads-s4-s5`, và toàn bộ `client/tests/*.test.mjs` cũ), `ext-makeup` trong `seed.js`, cùng toàn bộ lịch sử `AI-LOG.md` và `brief.md`.
Changed: Thực hiện trên nhánh `fix/truong-po-alignment`: (1) **Wave 1 Contract-First (`121023f`)** — cập nhật `docs/api/{02-catalogue,03-chat,05-bookings,07-staff,09-notifications}.md` (bảo toàn 100% block ví dụ `contract-check.mjs`). (2) **Wave 2 TDD RED (`9f742a9`)** — thêm `server/test/po-alignment.test.js` (9/9 FAIL đúng lý do). (3) **Wave 3 Backend GREEN (`server/src/`)** — thêm `server/src/assets/studio.webp` + `server/src/routes/assets.js` allowlist tĩnh `GET /api/assets/:filename` (`200 image/webp`, `nosniff`, chặn traversal `404`); sửa `schema.sql` (bỏ `UNIQUE` cũ trên `notifications.booking_id`, thêm partial unique index `idx_notifications_one_pending_per_booking`, thêm cột `proposals.invalidation_reason`, `bookings.deposit_clash_reason`, `bookings.edit_staff_id`); thêm `ext-outfit` (`price: 0`) trong `seed.js`; `bookingService.js` & `paymentService.js` bảo toàn dòng reminder `sent` cũ và tạo dòng `pending` mới kèm `DD/MM/YYYY` trong `message`, giữ lịch sử `sent` khi hủy booking, lưu/xóa `deposit_clash_reason`, hỗ trợ `editStaffId` tùy chọn (mặc định `photographerId`), trả thông điệp `409` chứa `"Khách đã gửi yêu cầu đổi giờ"`; `chatService.js` chặn nhắn vào hội thoại `Hoàn thành` (`409`), gắn `invalidation_reason` (`customer_changed_schedule` / `admin_replaced_proposal`), bắt buộc khung giờ/thợ make-up khi hội thoại có `ext-makeup`; `staffService.js` trả `bookingStatus: "Đã hủy"` chỉ cho job thuộc booking đã hủy; `catalogueService.js` đọc động `studio.openingHours` từ `system_settings`. (4) **Lỗi phát hiện qua kiểm thử & `code-reviewer` độc lập:** (a) trong `chatService.js`, chuyển `checkScheduleClash` lên trước kiểm tra `ext-makeup` để giữ ưu tiên `409` ngoài giờ mở cửa cho `chat-schedule-r1-r2.test.js:372`; (b) race condition ở `upsertReminderForBooking` có thể ghi đè `sent` về `pending` → đã khóa `FOR UPDATE`, ưu tiên `pending` trước `failed`, thêm `AND email_status IN ('pending', 'failed')` và fallback insert qua `nextReminderId`; (c) `nextReminderId` có thể lặp 99.998 vòng khi `bookingId.length > 29` → rút gọn prefix an toàn `<= 40` ký tự và áp dụng đồng bộ sang `paymentService.js`; (d) shallow merge ở `AdminBookings.jsx` giữ lại `depositClashReason` cũ → thay bằng `updatedBooking` trực tiếp và khóa input `finalLink` khi `isSubmitting`. (5) Cập nhật 2 assertion lỗi thời trong `server/test/bookings-r2-r5-r6-r7.test.js` (dòng `439–473` và `557–565`) khớp đúng contract `docs/api/09-notifications.md` commit `121023f`. (6) **Wave 4 Frontend (`client/src/`)** — `StaffJobCard`/`JobStatusForm`/`PreviewUploadForm` hiện badge `"Booking đã hủy"` và khóa form khi `bookingStatus === 'Đã hủy'`; `ChatThread.jsx` khóa composer khi `Hoàn thành`, phân biệt `customer_changed_schedule` / `admin_replaced_proposal`, đổi `/review` → `/my-bookings`; `AdminInbox.jsx` hiện lý do `"Khách đã gửi yêu cầu đổi giờ"` và deep-link `/admin/:bookingId`; `PaymentAction.jsx` ưu tiên `booking.depositClashReason` và cảnh báo khóa danh sách ảnh đã lưu gần nhất khi `isDirty`; `BookingGallery.jsx`/`MyBookings.jsx`/`AdminBookings.jsx` hiển thị `depositClashReason`; `ClashChecker.jsx` để server trả nguyên văn lỗi giờ mở cửa; `PaymentResult.jsx` sửa wording `paymentStatus`; thêm `client/tests/po-alignment.test.mjs` và rebuild `client/dist/` (`index-D2pWBwN7.js` 471.23 kB, `index-CxO-2mD_.css` 28.24 kB). Đã kiểm chứng: `server` `npm run seed` x2 PASS, `npm test` **49/49 PASS** (9/9 suites, 0 fail, 0 skipped), `tool/contract-check.mjs` standalone **9/9 file (147/147 examples, 0 FAIL)**, `checks/p11-security-qa.mjs` **108/108 PASS**, `client` `npm test` **47/47 PASS**, `authRouting.test.js` **6/6 PASS**, `npm run build` 0 lỗi, live smoke test (`GET /api/assets/studio.webp` `200 image/webp`, `..%2F..%2Fpackage.json` `404`, `POST /api/conversations/CONV-1023/messages` `409`, `GET /api/staff/jobs` sau hủy `GS-1021` trả `bookingStatus: "Đã hủy"`), `process.env` chỉ còn tại `server/src/config/env.js:13`, `git diff --check` sạch.
Rejected: Không xóa `ext-makeup` và giữ nhãn `'Gửi email thất bại'` trong `bookingRules.js` để không phá test hiện có (`auth-security.test.js:757`, `customer-payment.test.mjs:384`); không triển khai Opt-B (`Kỷ yếu lớp` `guestCount`) và Opt-C (chat thường không truyền `conversationId`) để giữ đúng phạm vi PA#4 và tiến độ P12; không tự merge PR.

### 2026-12-22 — Khắc phục dứt điểm các lỗi nghiệp vụ PO còn tồn đọng (Wave A–E)
Tool: Antigravity (orchestrator + `pa4-coder` + `code-reviewer`).
Request: Đối chiếu lại toàn bộ kết quả tái kiểm toán nghiệp vụ PO, lập kế hoạch và sửa dứt điểm các lỗi còn tồn đọng (giữ nguyên các ràng buộc khóa cứng bởi test/contract cũ).
Kept: `ext-makeup.price = 350000` (bảo toàn `auth-security.test.js:757`), `AND n.milestone_at > $1` trong `reminderService.js` (bảo toàn `reminders-r9.test.js:612`), nhãn `'Gửi email thất bại'` (bảo toàn `customer-payment.test.mjs:384`), enum `staff_jobs.status` chuẩn PA#3/PA#4, cùng toàn bộ lịch sử `AI-LOG.md` & `brief.md`.
Changed: Thực hiện trên nhánh `fix/truong-po-alignment`: (1) **Wave A Contract-First (`d282af1`)** — bổ sung `GET /api/assets/:filename` vào bảng mục lục `docs/api/README.md`, cập nhật `02-catalogue.md` (3 gói cho 3 dịch vụ, ghi chú `ext-makeup` `+0₫` phụ thu), `03-chat.md` (`bookingStatus`, bảo toàn `ext-makeup` khi thêm `ext-outfit`, kiểm tra makeup của gói), `05-bookings.md` (`extraIds`, `editStaffId`, `depositClashReason` kèm số tiền VND), `07-staff.md` (`JOB-1023-EDIT` `16:00–17:00`), `09-notifications.md` (`GS-1023` kèm `DD/MM/YYYY`). (2) **Wave B TDD RED (`7e2c8a0`)** — thêm `server/test/po-remaining-fixes.test.js` (8/8 FAIL đúng lý do). (3) **Wave C Backend (`server/src/`)** — thêm gói `pkg-class-basic` (`class`) và `pkg-portrait-cv` (`portrait`), seed `JOB-1023-EDIT` (`16:00–17:00`, `u-tuan`), chuẩn hóa `N-GS-1023-REMINDER.message` kèm `DD/MM/YYYY` trong `seed.js`; `chatService.js` hợp nhất giữ `ext-makeup` khi khách chỉ thêm `ext-outfit` trên `Đã chốt lịch`, kiểm tra makeup cho cả gói bao gồm make-up (`pkg-grad-premium`), trả `bookingStatus` khi hội thoại có booking; `schema.sql` & `bookingService.js` lưu/trả `extraIds` và trả nhất quán `editStaffId: row.edit_staff_id ?? null`; `paymentService.js` ghi số tiền định dạng `540.000₫` trong `depositClashReason`; `reminderService.js` in `DD/MM/YYYY` trong email wrapper; `scheduleService.js` thêm tên thứ tiếng Việt (UTC-safe) vào thông báo lỗi ngoài giờ mở cửa. (4) **Wave D Frontend (`client/src/`)** — `CustomerChat.jsx` truyền `bookingStatus`, đổi copy phụ thu sang `(không cộng thêm vào giá gói)`; `ChatThread.jsx` ẩn chính sách cọc 30% cả trong `ProposalCard` khi `hideDepositPolicy`; `Home.jsx` ghi rõ `"Không tính thêm phí"`; `api/bookings.js` & `AdminInbox.jsx` thêm dropdown tùy chọn `Nhân sự chỉnh ảnh` (`editStaffId`); `AdminBookings.jsx` hiển thị `Nhân sự chỉnh ảnh` & `Dịch vụ bổ sung` (dùng `hasOwnProperty`); thêm `client/tests/po-remaining-fixes.test.mjs` (6 tests) và rebuild `client/dist/` (`index-DQO1YCSb.js` 473.59 kB). (5) **Lỗi phát hiện qua review & verification:** (a) cập nhật `server/test/reminders-r9.test.js:719` khớp `docs/api/09-notifications.md` commit `d282af1`; (b) `code-reviewer` bắt race condition `handleCreateBooking` trong `AdminInbox.jsx` khi Admin đổi hội thoại giữa chừng → đã chặn bằng `activeConvIdRef` và `controller.signal.aborted`; (c) đồng bộ ví dụ JSON trong `docs/api/03-chat.md` (`CONV-1023` với `bookingStatus: "Đã đặt lịch"`) và `docs/api/05-bookings.md` (`extraIds`, `editStaffId`) + chuẩn hóa `editStaffId: row.edit_staff_id ?? null` trong `bookingService.js`; (d) cập nhật `checks/p11-security-qa.mjs` từ `packages.length === 1` → `3` khớp 3 gói mẫu mới. Đã kiểm chứng toàn hệ thống: `server` `npm run seed` x2 PASS, `TZ=UTC npm test` **57/57 PASS** (10/10 suites, 0 fail, 0 skipped), `tool/contract-check.mjs` standalone **9/9 file (147/147 examples, 0 FAIL)**, `checks/p11-security-qa.mjs` **108/108 PASS**, `client` `npm test` **53/53 PASS**, `authRouting.test.js` **6/6 PASS**, `npm run build` 0 lỗi, `process.env` duy nhất ở `server/src/config/env.js:13`, `git diff --check` sạch.
Rejected: Không xóa `AND n.milestone_at > $1`, không đổi `ext-makeup.price` về `0`, không triển khai `guestCount` cho `Kỷ yếu lớp` (chỉ có gói cố định `pkg-class-basic`) và không tách riêng bảng giờ mở cửa T2–T6/T7–CN để giữ nguyên 100% tương thích test cũ (`reminders-r9`, `auth-security`, `admin-s4`, `p11-security-hardening`). Không push hay tự merge PR.

### 2026-12-22 — Mở PR #35/#36 và hoàn tất kiểm chứng E2E toàn luồng P12 (G1–G11, SMTP, Persistence, xoay `JWT_SECRET`)
Tool: Antigravity (orchestrator + `pa4-coder`).
Request: Đẩy nhánh và mở PR cho phần sửa review PR #34 và đồng bộ nghiệp vụ PO, sau đó triển khai kiểm chứng E2E G1–G11 của Task P12.
Kept: Toàn bộ `server/`, `client/`, `docs/api/`, `server/test/`, `client/tests/` (0 file mã nguồn hay test cũ bị sửa trên nhánh `fix/truong-pa4-e2e-qa`), cùng toàn bộ lịch sử `AI-LOG.md` & `brief.md`.
Changed: (1) Push và tạo **PR #35** (`fix/truong-pr34-p10-review` → `feat/quan-fe-real-api`) và **PR #36** (`fix/truong-po-alignment` → `pa4`), không tự merge. (2) Tách nhánh `fix/truong-pa4-e2e-qa` và kiểm chứng **S2 thiếu `JWT_SECRET`** (thoát mã `1`: `[env] Configuration error: JWT_SECRET is required and must not be empty.`). (3) Tạo bộ harness `checks/p12-e2e-qa.mjs`, dữ liệu kiểm chứng `checks/p12/e2e-audit.json` và báo cáo tiếng Việt `checks/pa4-e2e-qa.md`, chạy **Google Chrome headless thật + `npx vite preview` (`:4173`) + Express (`:3001`) + PostgreSQL 17 (`gradstudio_test`) + SMTP sink `node:net`**. Kết quả **`node checks/p12-e2e-qa.mjs`**: **15/15 PASS, 0 FAIL, cleanup=clean** (0 unexpected console/page errors; G1 tải 3 services/3 packages + `/api/assets/studio.webp` `1440x960` + `Không tính thêm phí`; G2 sai mật khẩu `401` & login OK; G3 `CONV-1024` phụ thu 0₫ & `CONV-1023` khóa composer; G4 reply `Đang tư vấn`; G5 trùng `Mai` `08:00–12:00` + lỗi Thứ Bảy ngoài giờ; G6 `linh` đồng ý & `thao` chọn `editStaffId=u-staff3` tạo `GS-1024`; G7 từ chối `?status=success`, ký HMAC-SHA512 `54000000` → `Đã đặt lịch`, `reminders.js` gửi đúng 1 email chứa `GS-1024`, `24/10/2026`, `13:00`, `Phòng B`, chạy lại lần 2 gửi `0` email; G8 `mai`/`tuan` hoàn tất & upload PNG hiển thị `blob:` URL `0` `<img src="/api/...">`; G9 chọn ảnh + revoke sạch `blobCreatedOnGallery=1, blobLeakedAfterUnmount=0` + trả 70% `126000000` → `Đã thanh toán đủ` + khóa lùi `shoot` `409`; G10 `staff3` xong `JOB-1024-EDIT` + `thao` gắn `finalLink` + `Nhận ảnh` → `GS-1024` & `CONV-1024` `Hoàn thành` + hủy `GS-1021` hiện badge `Booking đã hủy` khóa 2 fieldset; G11 tạo `e2e-admin@gradstudio.test` & đổi `openingHours` sang `07:30–21:00`; Persistence sau restart giữ nguyên toàn bộ dữ liệu; Rotation đổi `JWT_SECRET` trả `401`, xóa token `localStorage`, redirect `/login` kèm thông báo hết hạn). Ghi nhận trung thực 2 điểm nhỏ không chặn: `/favicon.ico` trả `404` trên `vite preview` (2 lần), và máy local chưa cài binary `mailpit` nên kiểm chứng SMTP dùng `node:net` (vẫn chạy đúng giao thức SMTP thật của `nodemailer`).
Rejected: Không sửa 2 browser test PA#3 cũ (`client/tests/browser/{customer-payment,routes-states}.test.mjs`) vốn còn tham chiếu `/test-payment`; đã ghi chú trong `checks/pa4-e2e-qa.md`. Không tự merge PR.

### 2026-12-23 — P13: Soạn hoàn chỉnh `BACKEND.md` đủ 10 mục bắt buộc
Tool: Antigravity.
Request: Kiểm tra tiến độ `origin/pa4` (P10/P11/P12 đã merge) và hoàn thiện tài liệu `BACKEND.md` đủ 10 mục theo rubric PA#4.
Kept: Toàn bộ `server/`, `docs/api/`, `client/`, `checks/`, và lịch sử `AI-LOG.md` & `brief.md` trước đó.
Changed: Đồng bộ `pa4` lên `93afdcb` (đã gồm PR #34/#35 P10, PR #36 đồng bộ PO, PR #37 P12) và tạo nhánh `docs/viet-backend-md`. Soạn mới `BACKEND.md` bằng tiếng Anh đủ 10 mục theo `PA4-rubric-express-back-end.pdf` (tr. 5–6): (1) Team, (2) How to run it + bảng đủ 16 biến `server/.env.example`, (3) 7 Demo accounts, (4) Data model đủ 19 bảng PostgreSQL & 6 sequences, (5) Rules and checks bảng 14 dòng `R1–R9`/`S1–S5` + 14 mục request kiểm chứng độc lập trên fresh seed, (6) Uploads (`UPLOAD_DIR`, magic bytes JPEG/PNG, 5 MiB, auth đọc file), (7) Sign-in (`localStorage`, lý do lựa chọn, phòng vệ XSS, `401` khi xoay `JWT_SECRET`), (8) Payments & reminders (VNPay Sandbox `sandbox.vnpayment.vn`, thẻ test NCB, xác thực Return URL HMAC-SHA512, lệnh `npm run reminders`), (9) Product owner decisions (`PO #1–#8` từ `#WAD2431`, ghi chú chưa có permalink trong log cục bộ), (10) Not done. Lưu 2 commit tách biệt (`9055a15` cho `BACKEND.md` và commit tiếp theo cho `brief.md`/`AI-LOG.md`). Đã kiểm chứng tự động: đối chiếu `BACKEND.md` đạt `16/16` biến `.env.example`, `7/7` demo emails, `19/19` bảng `schema.sql`, `10/10` mục đánh số, `14/14` dòng & mục kiểm tra `R1–R9`/`S1–S5`, `35/35` tên test khớp nguyên văn trong 10 file `server/test/` (57 tests); kiểm chứng `cd server && JWT_SECRET="" node src/index.js` thoát mã `1` với `[env] Configuration error: JWT_SECRET is required and must not be empty.`. Ghi chú trung thực: PostgreSQL cục bộ chưa bật (`127.0.0.1:5432 ECONNREFUSED`) nên không chạy lại `npm test` / `contract-check.mjs` trong lượt tài liệu này (số liệu test/QA tham chiếu từ bằng chứng đã merge ở `checks/pa4-security-contract-qa.md` và `checks/pa4-e2e-qa.md`).
Rejected: Không chỉnh sửa bất kỳ file nào trong `server/`, `docs/api/`, `client/`, hoặc `checks/`; không tự ý chạy `git push`.

### 2026-12-23 — P14: Review & merge PR #38, kiểm định clean-room, hoàn thiện `BACKEND.md`, viết `SELF_ASSESSMENT_REPORT.md` và đóng gói zip nộp bài
Tool: Antigravity.
Request: Review PR #38 trên GitHub, đưa ra tiến độ hiện tại, merge PR #38 vào `pa4`, kiểm tra và tự chấm thật chặt theo phong cách nhận xét PA#3, viết `SELF_ASSESSMENT_REPORT.md` cho PA#4 và đóng gói file `.zip` nộp bài gọn sạch (không chứa file thừa).
Kept: Toàn bộ `server/src/`, `server/test/`, `server/package*.json`, `server/.env.example`, `docs/api/`, `client/src/`, `client/dist/`, `client/tests/`, `checks/`, và lịch sử `AI-LOG.md` & `brief.md` trước đó (`0 byte` thay đổi mã nguồn và test).
Changed: (1) Review và merge **PR #38** (`docs/viet-backend-md` → `pa4` bằng `--merge`, không squash) vào `b0e23e1`. (2) Chạy kiểm chứng clean-room đầy đủ trên bản merge: `cd server && rm -rf node_modules && npm ci --ignore-scripts` (sạch pure-JS), `npm test` đạt **57/57 PASS (0 fail, 0 skipped, ~54,2s)**, `npm run seed && npm run seed` idempotent 2 lần, `JWT_SECRET="" node src/index.js` thoát mã `1` (`S2`), chạy độc lập 9/9 file `docs/api/*.md` sau fresh seed bằng `tool/contract-check.mjs` đạt **147/147 ví dụ PASS (0 FAIL)**, chạy `node checks/p11-security-qa.mjs` đạt **108/108 PASS**, chạy `npm --prefix client test` đạt **53/53 PASS**, quét tĩnh `S1` (0 nội suy SQL từ input) và `S2` (0 file `.env`/`marking.env` trong `git log --all`), kiểm tra lịch sử commit TDD và `brief.md`/`AI-LOG.md`. (3) Khi rà soát `BACKEND.md` (từ PR #38), phát hiện 3 điểm lệch nhỏ so với runtime/rubric: Mục 5 `S4` viết dạng gạch đầu dòng prose thay vì block `http`, `R5` ghi mơ hồ `400 / 409` thay vì tách rõ `400` (ảnh ngoài booking) và `409` (vượt giới hạn 30 ảnh), và ví dụ `R1` thiếu trường `outsideOpeningHours` cùng chuỗi `summary` hơi khác `scheduleService.js`; đã sửa gọn trong commit tách biệt `a4b3cf5` (`docs(backend): refine R1, R5, and S4 standalone checks in BACKEND.md`). (4) Viết mới `SELF_ASSESSMENT_REPORT.md` cho PA#4 với tổng điểm tự đánh giá trung thực **92 / 100** (áp dụng bài học lệch điểm `+11` ở PA#3, chủ động trừ điểm ở các tiêu chí còn hạn chế như thiếu permalink PO, thiếu prompt P05–P07 trong `brief.md`, 2 commit đồng bộ test PO sau code, và vài commit gộp), cập nhật `brief.md` và `AI-LOG.md`. (5) Đóng gói file nộp `24120218-24120245-24120486_92.zip` từ danh sách sạch gồm `.git/`, toàn bộ file tracked và `client/dist/`, loại bỏ hoàn toàn `node_modules/`, `server/.env`, `server/uploads/`, `docs/PA#4/`, file plan và bản zip PA#3 cũ. Kiểm chứng `git diff b0e23e1..HEAD -- server/ docs/api/ client/` rỗng (`0 byte`).
Rejected: Không chỉnh sửa hay làm yếu bất kỳ file nào trong `server/test/`, `server/src/`, `docs/api/` hay `client/`; không đưa `server/.env`, `marking.env`, `node_modules/`, `server/uploads/` hoặc các file thừa vào file zip; không tự ý `git push`.

## PA#5

### 2026-12-25 — Khởi tạo nhánh `PA05`, phân tích rubric PA#5 và lập kế hoạch phân công song song (`H01–H12`)
Tool: Antigravity.
Request: Đọc rubric PA#5 (`Harness and AI dossier`), đối chiếu hiện trạng thực tế trên `origin/pa4` (`b0e23e1`), lập kế hoạch chi tiết và chia việc song song ít phụ thuộc nhất cho 3 thành viên tương tự PA#4, sau đó tạo nhánh `PA05` và đẩy bảng phân công lên remote.
Kept: Toàn bộ mã nguồn `server/`, `client/`, `docs/api/`, `checks/`, `AGENTS.md`, và toàn bộ các mục lịch sử PA#2, PA#3, PA#4 trong `AI-LOG.md` và `brief.md` (0 dòng lịch sử cũ bị sửa).
Changed: Tách nhánh `PA05` từ `origin/pa4` (`b0e23e1`) và tạo `docs/PA#5/plan.md` (commit riêng; đặt trong `docs/PA#5/` theo cấu trúc `docs/PA#3/` vì `.gitignore` bỏ qua `tasks/`) gồm: kiểm toán 6 tiêu chí rubric PA#5 so với hiện trạng repo (xác định khoảng trống chính là thiếu Prettier, ESLint, GitHub Actions CI, pre-commit hook và entry `Tool: none`), hợp đồng 6 tên script gate cố định (`format:check`, `lint`, `test`, `build`) để 3 thành viên chạy song song không xung đột file, sơ đồ DAG phụ thuộc và bảng 12 task `H01–H12` chia đều 4 task/người (Quân: `H01, H02, H08, H12`; Trường: `H03, H05, H09, H11`; Việt: `H04, H06, H07, H10`), cùng ngân hàng 5 sự cố `Self-review` đã đối chiếu commit hash thật trong git. Tách commit riêng cho `brief.md` (Prompt 38–39 nguyên văn) và mở mục `## PA#5` trong `AI-LOG.md` theo đúng quy tắc Criterion 6. Đã kiểm chứng: `git diff --check` sạch, `git log -n 2 --stat` tách đúng 2 commit, `git diff origin/pa4..HEAD -- server/ client/ docs/api/ AGENTS.md` trống.
Rejected: Không dùng `git add -f` đẩy file vào thư mục `tasks/` đã bị `.gitignore` bỏ qua, không chỉnh sửa bất kỳ entry cũ nào của PA#2–PA#4 trong `AI-LOG.md`, không trộn thay đổi kế hoạch với file cấu hình gate/CI trong cùng một commit, và không merge vào `main`.

### 2026-12-27 — Review toàn diện trạng thái đồ án & đồng bộ 2 commit cuối PA#4 (`a4b3cf5`, `fcc1bc3`) vào `PA05`
Tool: Antigravity.
Request: Review kỹ trạng thái hiện tại của đồ án trước khi triển khai các task PA#5, sau đó thực hiện Bước 0: đẩy 2 commit nộp bài cuối của PA#4 lên `origin/pa4`, merge `pa4` vào `PA05` giữ nguyên lịch sử `AI-LOG.md`/`brief.md`/`BACKEND.md`/`SELF_ASSESSMENT_REPORT.md`, thêm `docs/PA#4/` vào `.gitignore` và đẩy `origin/PA05`.
Kept: Toàn bộ mã nguồn `server/`, `client/`, `docs/api/`, `checks/`, `AGENTS.md`, `docs/PA#5/plan.md`, cùng toàn bộ lịch sử `## PA#2`, `## PA#3`, `## PA#4` (đã khôi phục đầy đủ khớp từng byte với bản `pa4` `fcc1bc3`) và entry `2026-12-25` của `## PA#5` trong `AI-LOG.md`.
Changed: (1) Trong lượt review toàn diện đã phát hiện nhánh `pa4` local (`fcc1bc3`) đi trước `origin/pa4` (`b0e23e1`) 2 commit nộp bài cuối PA#4 (`a4b3cf5` sửa 3 điểm `R1`/`R5`/`S4` trong `BACKEND.md` và `fcc1bc3` thêm `SELF_ASSESSMENT_REPORT.md` PA#4 cùng mục log P14 trong `AI-LOG.md` & `brief.md`), khiến nhánh `PA05` (tách từ `origin/pa4`) bị thiếu mục P14 của `AI-LOG.md` và quay lại bản `BACKEND.md` cũ; đồng thời kiểm chứng `npm --prefix client test` (53/53 PASS), `authRouting.test.js` (6/6 PASS), `S2` thiếu `JWT_SECRET` thoát mã `1`, `server/package-lock.json` có `hasInstallScript: []` (cảnh báo `client/package-lock.json` có `esbuild`/`fsevents` cần test thật với `--ignore-scripts` ở `H02`/`H04`), `0` secret trong `git log --all`, `0` `.skip`/`.only`/`.todo`, và 15/15 commit hash trong `docs/PA#5/plan.md` đều hợp lệ. (2) Chạy `git push origin pa4` (fast-forward `b0e23e1..fcc1bc3`). (3) Chạy `git merge --no-ff pa4` vào `PA05` tạo merge commit `8588cf0`: giải quyết conflict ở `AI-LOG.md` bằng cách đặt nguyên văn mục `2026-12-23 — P14` cuối `## PA#4` ngay trước `## PA#5` (xác minh bằng `diff -u` khớp **100% từng byte** với `pa4:AI-LOG.md`), giải quyết conflict ở `brief.md` bằng cách đặt `Prompt 38` (P14) trước rồi nối tiếp 2 prompt PA#5 nguyên văn đánh số `Prompt 39`–`40`, và nhận bản `BACKEND.md` + `SELF_ASSESSMENT_REPORT.md` mới nhất của PA#4. (4) Commit tách biệt `b70de8b` thêm `docs/PA#4/` vào `.gitignore` để `git status` sạch. (5) Cập nhật `brief.md` (Prompt 41–42 nguyên văn) và `AI-LOG.md` trong commit riêng rồi kiểm chứng `git status`, `git diff --check`, `git diff -- server/ client/ docs/api/` trống và `npm --prefix client test` / `authRouting.test.js` trước khi push `origin/PA05`.
Rejected: Không rebase/squash/rewrite lịch sử Git, không xóa hay sửa bất kỳ ký tự nào của các mục PA#2–PA#4 trong `AI-LOG.md`, không commit thư mục tham khảo `docs/PA#4/` vào repo, và không chỉnh sửa `server/` hay `client/` ở bước đồng bộ nhánh này.

### 2026-12-28 — H02 (Bước 1 — Prettier RED): Thiết lập cấu hình Prettier và kiểm chứng gate `format:check` fail thật trên `client/`
Tool: Antigravity.
Request: Đọc trực tiếp codebase thực tế trong `client/` (`package.json`, `vite.config.js`, `src/`, `tests/`), cài `prettier` (pure-JS, không có install script) vào `devDependencies`, tạo `client/.prettierrc.json` bám sát style hiện có và `client/.prettierignore`, thêm scripts `format:check` & `format` vào `client/package.json` và chạy `npm --prefix client run format:check` để ghi nhận trạng thái RED thật; tuyệt đối không chạy `prettier --write` hay sửa `client/src/`, `server/`, `AGENTS.md`.
Kept: Toàn bộ mã nguồn `client/src/`, `client/tests/`, `client/dist/`, `server/`, `docs/api/`, `AGENTS.md`, toàn bộ script hiện hữu (`dev`, `build`, `preview`, `test`, `test:browser`) trong `client/package.json`, và toàn bộ lịch sử `## PA#2`, `## PA#3`, `## PA#4` cùng các mục trước đó của `## PA#5` trong `AI-LOG.md`.
Changed: Trên nhánh `chore/quan-client-gates`, (1) cài `prettier@3.10.3` vào `devDependencies` của `client/package.json` bằng `npm --prefix client install --save-dev --ignore-scripts prettier` (cập nhật `client/package-lock.json`, `0 vulnerabilities`, xác minh `prettier` không có `install` script). (2) Tạo `client/.prettierrc.json` (`semi: true`, `singleQuote: true`, `jsxSingleQuote: false`, `tabWidth: 2`, `trailingComma: "all"`, `printWidth: 100`, `endOfLine: "lf"`) và `client/.prettierignore` (bỏ qua `dist/`, `node_modules/`, `package-lock.json`, `.vite/`). (3) Thêm `"format:check": "prettier --check ."` và `"format": "prettier --write ."` vào `client/package.json`. (4) Kiểm chứng: chạy `npm --prefix client run format:check` thoát mã `1` (**RED thật**, báo lỗi định dạng trên **60 file**: `index.html`, 38 file trong `src/`, 21 file trong `tests/`); kiểm tra `git diff -- client/src client/tests server AGENTS.md` trống `0 byte`; `npm --prefix client test` vẫn **53/53 PASS**; đồng thời chạy dry-run Prettier trong bộ nhớ (không ghi ổ đĩa) đối chiếu với 3 file structural regex test (`po-alignment.test.mjs`, `po-remaining-fixes.test.mjs`, `pr34-fixes.test.mjs`) và phát hiện sớm 1 dòng dài ở `AdminBookings.jsx` cần tách biến gọn ở bước format GREEN để tránh làm gãy regex `po-remaining-fixes.test.mjs:71` mà không sửa test.
Rejected: Không chọn `trailingComma: "es5"` hay `printWidth: 80` vì sẽ đi ngược style thực tế của `client/` và xung đột với các structural test hiện hữu; không chạy `prettier --write` hay chỉnh sửa bất kỳ file nào trong `client/src/`, `client/tests/`, `server/`, `AGENTS.md` ở bước RED này.

### 2026-12-28 — H02 (Bước 2 — Prettier GREEN): Chuẩn hóa định dạng `client/` và xác nhận `format:check`, `test`, `build` đều PASS
Tool: Antigravity.
Request: Chạy `npm --prefix client run format` để chuẩn hóa định dạng mã nguồn trong `client/`, sau đó kiểm chứng `npm --prefix client run format:check`, `npm --prefix client test` và `npm --prefix client run build` đều PASS; không thay đổi logic nghiệp vụ hay nội dung test, không sửa file ngoài `client/` (trừ `AI-LOG.md` và `brief.md`).
Kept: Toàn bộ logic nghiệp vụ và toàn bộ assertion trong `client/tests/` và `client/src/utils/authRouting.test.js`, toàn bộ `server/`, `docs/api/`, `AGENTS.md`, `client/.prettierrc.json`, `client/.prettierignore`, và toàn bộ lịch sử `## PA#2`–`## PA#4` cùng các mục trước của `## PA#5` trong `AI-LOG.md`.
Changed: Trên nhánh `chore/quan-client-gates` (sau commit RED `cc8c28a`), (1) chạy `npm --prefix client run format` định dạng lại toàn bộ 60 file trong `client/` khớp chuẩn Prettier (`format:check` PASS 100%). (2) Chạy `npm --prefix client test` phát hiện 1/53 test fail đúng như dự đoán dry-run trước đó: `F3: AdminBookings displays editStaffId and extraIds safely` trong `client/tests/po-remaining-fixes.test.mjs:71` vì biểu thức `Array.isArray(activeBooking.extraIds) && activeBooking.extraIds.length > 0` lồng sâu trong JSX của `client/src/screens/AdminBookings.jsx` bị Prettier bẻ xuống 2 dòng. (3) Khắc phục sạch không đổi logic nghiệp vụ và không chạm bất kỳ test nào: tách biểu thức thành biến cục bộ `const hasExtras = Array.isArray(activeBooking.extraIds) && activeBooking.extraIds.length > 0;` ngay cạnh `const hasLateReceived` trong cùng IIFE ở `client/src/screens/AdminBookings.jsx` để vừa `printWidth: 100` trên 1 dòng. (4) Chạy kiểm chứng đầy đủ sau sửa: `npm --prefix client run format:check` **PASS** (`All matched files use Prettier code style!`), `npm --prefix client test` **53/53 PASS (0 fail, 0 skipped)**, `node --test client/src/utils/authRouting.test.js` **6/6 PASS**, `npm --prefix client run build` **PASS** (`dist/index.html`, `dist/assets/index-CxO-2mD_.css`, `dist/assets/index-uw2904YX.js`, 0 lỗi). Cập nhật `brief.md` và `AI-LOG.md`, kiểm tra `git diff -- server/ docs/api/ AGENTS.md` trống và lịch sử `AI-LOG.md` PA#2–PA#4 khớp từng byte với `pa4`.
Rejected: Không chỉnh sửa hay nới lỏng regex của `client/tests/po-remaining-fixes.test.mjs` để làm xanh test, không dùng `// prettier-ignore` để lách rule, và không đụng vào bất kỳ file nào ngoài `client/`, `brief.md`, `AI-LOG.md`.

### 2026-12-28 — H02 (Bước 3 & 4 — ESLint RED → GREEN): Thiết lập ESLint 9 flat config, sửa sạch 16 lỗi thật và gộp `authRouting.test.js` vào `client` `test`
Tool: Antigravity.
Request: (Bước 3 — RED) Cài 5 gói pure-JS (`eslint`, `@eslint/js`, `globals`, `eslint-plugin-react`, `eslint-plugin-react-hooks`) vào `client/`, tạo `client/eslint.config.mjs`, thêm script `"lint": "eslint ."` và chạy xác nhận lỗi RED thật mà chưa sửa `client/src/`. (Bước 4 — GREEN) Sửa sạch toàn bộ lỗi lint mà không dùng `eslint-disable`, gộp `src/utils/authRouting.test.js` vào script `"test"` trong `client/package.json`, và chạy kiểm chứng đầy đủ 5 lệnh (`ci --ignore-scripts`, `format:check`, `lint`, `test`, `build`).
Kept: Toàn bộ bộ test `client/tests/*.test.mjs` và `client/src/utils/authRouting.test.js` (0 byte chỉnh sửa assertion, 0 `.skip`/`.only`), toàn bộ `server/`, `docs/api/`, `AGENTS.md`, cấu hình Prettier, và toàn bộ lịch sử `## PA#2`–`## PA#4` cùng các mục trước của `## PA#5` trong `AI-LOG.md`.
Changed: Trên nhánh `chore/quan-client-gates`: (1) **Bước 3 (RED, commit `084dcbf`):** Cài `eslint@^9.39.5` (chọn v9 vì `eslint-plugin-react@7.37.5` yêu cầu `eslint <= 9.x`), `@eslint/js@^9.39.5`, `globals@^17.15.1`, `eslint-plugin-react@^7.37.5`, `eslint-plugin-react-hooks@^5.2.0` bằng `--ignore-scripts` (`0 vulnerabilities`, `0` gói mới có install script); tạo `client/eslint.config.mjs` (bỏ qua `dist/**`, `node_modules/**`, `.vite/**`, tách `globals.browser` cho `src/` và `globals.node` cho test/config, bật `js.configs.recommended`, React recommended + `jsx-runtime`, `eqeqeq`, `no-unused-vars`, `react-hooks/rules-of-hooks`, `react-hooks/exhaustive-deps` mức `error`); thêm `"lint": "eslint ."` vào `client/package.json`; chạy `npm --prefix client run lint` thoát mã `1` bắt được **16 lỗi thật trên 10 file** (`0` lỗi giả). (2) **Bước 4 (GREEN):** Sửa dứt điểm toàn bộ 16 lỗi và dọn luôn 1 comment `// eslint-disable-line react-hooks/exhaustive-deps` tồn dư cũ ở `ClashChecker.jsx:103` (toàn bộ `client/` còn **0 dòng `eslint-disable`**): `ClashChecker.jsx` (dùng `initialValuesRef` cho effect reset + bọc `staffList`/`makeupStaffOptions`/`photographerOptions`/`roomOptions` bằng `useMemo`); `CustomerChat.jsx` (bọc `packages` bằng `useMemo`); `BookingGallery.jsx` (xóa import thừa `Icon` + memoize `serverSelection` theo `JSON.stringify` để giữ đủ dependency không reset thừa); `useBookingGallery.js` (3 lỗi) & `useMyBookings.js` (4 lỗi — snapshot các object ref controller cố định ngay đầu `useEffect` để dùng trong cleanup); `Advice.jsx` (thêm `key="booking-date"` cho `<time>` trong mảng `fields`); `Login.jsx` (bỏ `Boolean(...)` thừa); `staff/validation.js`, `utils/authRouting.js`, `utils/bookingRules.js` (thay regex ký tự điều khiển `\u0000-\u001f\u007f` bằng hàm `hasControlChar` kiểm tra mã ký tự `<= 0x1f || === 0x7f`). (3) Cập nhật `"test": "node --test tests/*.test.mjs src/utils/authRouting.test.js"` trong `client/package.json`, chạy lại `npm --prefix client run format` để chuẩn format sau sửa lint. (4) **Kiểm chứng đủ 5 lệnh PASS 100%:** `rm -rf client/node_modules && npm --prefix client ci --ignore-scripts` PASS (`249 packages, 0 vulnerabilities`); `npm --prefix client run format:check` PASS; `npm --prefix client run lint` PASS (`0 errors, 0 warnings`); `npm --prefix client test` **59/59 PASS** (`53 + 6`, `0 fail, 0 skipped`); `npm --prefix client run build` PASS (`dist/assets/index-CnZ77Laz.js`, `1.12s`); xác minh `grep -rn "eslint-disable" client/src/ client/tests/` rỗng, `git diff -- client/tests/ server/ docs/api/ AGENTS.md` trống và lịch sử PA#2–PA#4 trong `AI-LOG.md` khớp từng byte với `pa4`.
Rejected: Không cài `eslint@10` vì xung đột peerDependency với `eslint-plugin-react@7.37.5`; không tắt bất kỳ rule nào và không thêm bất kỳ comment `eslint-disable` nào (đồng thời dọn bỏ luôn 1 `eslint-disable-line` cũ tại `ClashChecker.jsx:103`); không sửa hay làm yếu bất kỳ file test nào.

### 2026-12-28 — Đồng bộ nhánh và đọc phân công của Việt
Tool: OpenAI Codex (Ponytail, Using Superpowers)
Request: Pull nhánh PA05, đọc các mốc PA trước và trả lời của PO, phân tích phần việc Việt trước khi bắt đầu.
Kept: Giữ các mục nhật ký cũ và commit riêng trên nhánh tài liệu PA#4 của Việt.
Changed: Ghi nguyên văn yêu cầu vào brief.md. Đã chạy git fetch, git pull --ff-only, đối chiếu lịch sử AGENTS.md, kế hoạch PA05, script của Quân và báo cáo PA#4. git diff -- server/test và git diff -- docs/api đều rỗng.
Rejected: Chưa triển khai H04/H06/H07/H10 hoặc chạy npm test vì yêu cầu lần này chỉ là đồng bộ và phân tích. Không dùng số liệu trong kế hoạch như kết quả kiểm chứng của lần này.

### 2026-12-28 — H04 · Kiểm tra client và server trên GitHub Actions
Tool: OpenAI Codex
Request: Kiểm tra phụ thuộc và chia công việc của Việt thành các commit nhỏ.
Kept: Dùng npm test của H02 để chạy cả authRouting một lần. Giữ nguyên test, seed, hợp đồng và mã ứng dụng.
Changed: Tách job client (c5c462f), PostgreSQL 17 và server (0fa9e98), kiểm tra S2 (887393f). actionlint đạt. Bản tạm Node 22 cài được cả hai bằng npm ci --ignore-scripts. npm test server đạt 57/57 trên DB trống, seed hai lần thành công, JWT_SECRET rỗng trả mã 1 đúng thông báo. Client ee7d71a đạt format:check, lint, 59/59 test và build. git diff -- server/test và git diff -- docs/api rỗng.
Rejected: Không bỏ qua lỗi khi thiếu script. PA05 chưa có H02/H03, server báo thiếu format:check và lint. Chưa push nên chưa có kết quả GitHub Actions cho workflow này.

### 2026-12-28 — H06 và bản nháp H07 · Đối chiếu lịch sử và kiểm tra hợp đồng
Tool: OpenAI Codex
Request: Làm các phần có đủ dữ liệu trước, tách commit theo nội dung kiểm chứng.
Kept: Đối chiếu nguyên văn phần đầu nhật ký với bản PA#2 giải nén và các mốc Git a8d7717, 8daeb16, fcc1bc3. Chưa có zip PA#3 và PA#4 để so sánh độc lập.
Changed: Dùng git log --follow -p -- AGENTS.md, git show và log kiểm thử để ghi 7 thay đổi quy tắc, 5 sự cố. Chạy lại ESLint ở 084dcbf thấy 16 lỗi, ee7d71a đạt. Chạy contract-check dùng chung DB đạt 126/147 và thiếu ví dụ GET /api/assets/:filename trong kiểm tra tổng. Seed riêng từng file rồi chạy --only đạt 147/147 trên 9 file. Lần đầu bộ lọc hash nhận nhầm MSSV, đã loại đúng 3 MSSV và kiểm tra lại bằng git cat-file -e đủ 30 hash trong HARNESS.md. git diff --check origin/PA05, git diff -- server/test và git diff -- docs/api đều sạch.
Rejected: Không tự ghi Tool: none hoặc điểm H10 trước khi nhóm viết mục 7 và có bằng chứng H09/H11. Bản nháp còn chờ tích hợp H02/H03/H05, cập nhật H08 và kết quả CI thật.

### 2026-12-28 — Review và tích hợp PR #39 của Quân
Tool: OpenAI Codex
Request: Review và merge H02 vào PA05.
Kept: Giữ năm commit của Quân, toàn bộ client tại ee7d71a, lịch sử prompt của PA05 và bốn prompt H02.
Changed: Khi review phát hiện ee7d71a thay toàn bộ brief.md. Đã nối phần H02 sau 444 dòng gốc trong bản merge. Kiểm tra trên Node 22 bằng npm ci --ignore-scripts, format:check, lint, npm test (59/59, không bỏ qua) và build đều đạt. Đối chiếu 23 tệp test và hỗ trợ sau khi định dạng bản gốc bằng Prettier cho kết quả trùng khớp. git diff -- server/test và git diff --cached -- server/test docs/api rỗng.
Rejected: Loại phương án merge tự động làm mất lịch sử prompt. Không squash các mốc RED và GREEN.

### 2026-12-28 — Đồng bộ H04 sau khi tích hợp H02
Tool: OpenAI Codex
Request: Kiểm tra kết quả push PR #39 và cập nhật H04.
Kept: Giữ toàn bộ prompt và nhật ký hai nhánh theo thứ tự commit, giữ client đã kiểm chứng tại ee7d71a.
Changed: Xác nhận PR #39 đã merge và git ls-remote trả về 14976be cho PA05. Xử lý xung đột brief.md và AI-LOG.md khi nhập PA05 vào H04. Đã chạy git diff -- server/test và git diff -- docs/api, cả hai đều rỗng.
Rejected: Không tạo PR từ PA05 vào main vì nhóm đang tích hợp H04 qua PR #40.

### 2026-12-28 — H06/H07 · Kiểm chứng CI trước và sau H02
Tool: OpenAI Codex
Request: Tiếp tục H06, H07 và cập nhật bằng chứng sau khi đã liên hệ Trường.
Kept: Khi đồng bộ 3d91dee, giữ các mục nhật ký của cả hai nhánh theo thời gian. Đối chiếu lại nhật ký với bản PA#2 giải nén và ba mốc Git PA#2–PA#4, tất cả khớp phần đầu theo từng byte.
Changed: Trong ae25359 và 583533f, thêm liên kết 8 job từ 4 lần chạy, đối chiếu SHA, sự kiện và kết quả qua GitHub API. Chạy lại format:check trên Node 22, cc8c28a báo 60 file và df389fc đạt. Ghi nhận review PR #39 bảo toàn brief.md. Bộ lọc hash ban đầu nhận nhầm mã lần chạy GitHub, đã tách ID khỏi 34 hash ngắn và xác minh bằng git cat-file -e. git diff -- server/test, git diff -- docs/api và git diff --check đều sạch.
Rejected: Không ghi nhận toàn workflow xanh khi chỉ client đạt. Server dừng vì thiếu script của H03. Mục 7 dành cho nhóm tự viết và H09 dành cho kiểm tra thủ công.

### 2026-12-28 — PA#5 H03: Thiết lập Prettier + ESLint cho `server/` theo chu trình RED → GREEN
Tool: Antigravity.
Request: Kiểm tra tiến độ PA#5 trên `origin/PA05` (PR #39 H02 của Quân đã merge, PR #40 H04 của Việt đang chờ H03) và triển khai H03 (Formatter Prettier + Linter ESLint pure-JS cho `server/`) theo đúng yêu cầu từng phần một commit riêng.
Kept: Toàn bộ `client/`, `.github/`, `docs/`, `AGENTS.md`, logic nghiệp vụ và toàn bộ assertion trong 10 file `server/test/`, cùng lịch sử PA#2–PA#4 và mục PA#5 trước đó trong `AI-LOG.md`.
Changed: Trên nhánh `chore/truong-server-gates` (tách từ `PA05` `14976be`), tách 5 commit độc lập (Criterion 6): (1) `fcf390b` thêm `server/.prettierrc.json`, `server/.prettierignore`, cài `prettier@^3.10.3` (khớp `client/` H02) và script `format:check`/`format` — xác nhận **RED** (`exit 1`, **39 file** chưa đúng format); (2) `51535c6` chạy `npm run format` để `format:check` **GREEN**; (3) `484571f` thêm `server/eslint.config.mjs` (cùng `eslint@^9.39.5`, `@eslint/js@^9.39.5`, `globals@^17.15.1` pure-JS) với các rule `eqeqeq`, `no-unused-vars`, `no-eval`, `no-implied-eval` và `no-restricted-syntax` chặn truy cập `process.env` trực tiếp ngoài `src/config/env.js` (S2) — xác nhận **RED** (`exit 1`, bắt được lỗi thật tại `server/src/services/uploadService.js:65`: `no-control-regex`); (4) sửa sạch `uploadService.js` bằng helper `stripControlChars` (kiểm tra mã ký tự `code > 0x1f && code !== 0x7f`, **0 `eslint-disable`**) và thêm `.env`, `.env.*`, `!.env.example` vào `server/.prettierignore` để `lint` **GREEN**; (5) commit `AI-LOG.md` & `brief.md`. Đã kiểm chứng clean-room: `rm -rf server/node_modules && npm ci --ignore-scripts` (218 gói, pass), `npm run format:check` (pass), `npm run lint` (0 lỗi, 0 cảnh báo), probe âm tính `process.env.JWT_SECRET` ngoài `env.js` bị chặn (`exit 1`), `grep eslint-disable` trống, và `TZ=UTC npm test` đạt **57/57 PASS** (`10/10` suites, `0` fail, `0` skipped, ~49.4s).
Rejected: Không dùng `eslint-disable no-control-regex`, không sửa/nới lỏng rule hoặc bỏ qua `server/test/`, không cài gói cần install script, không tự merge PR.

### 2026-12-28 — PA#5 H05: Tạo pre-commit hook thuần bash (`.githooks/pre-commit`)
Tool: Antigravity.
Request: Triển khai Task H05 — pre-commit hook thuần bash (không dùng `husky`) chặn file bí mật/upload và chạy `format:check` + `lint` cho thư mục có thay đổi staged.
Kept: Toàn bộ `client/`, `server/`, `docs/`, `AGENTS.md`, và các mục lịch sử PA#2–PA#5 trước đó trong `AI-LOG.md`.
Changed: Trên nhánh `chore/truong-precommit-hook` (tách từ `PA05` `14976be`), thêm `.githooks/pre-commit` (`chmod +x`, kích hoạt cục bộ qua `git config core.hooksPath .githooks`) tách thành 2 commit độc lập (hook riêng, `AI-LOG.md` riêng). Hook thực hiện 2 lớp kiểm tra: (1) chặn file staged nhạy cảm (`.env`, `.env.*` trừ `.env.example`, `marking.env`, `*.pem`, `*.key`, `credentials.json`, `uploads/*`, `server/uploads/*`); (2) tự động chạy `format:check` và `lint` cho `client/` hoặc `server/` khi có file staged tương ứng (chỉ gọi khi script đã tồn tại trong `package.json`). Đã kiểm chứng trực tiếp 5 probe RED → GREEN mà không để lại file rác: (a) staged `server/marking.env` giả → **BLOCKED (`exit 1`)**; (b) staged `client/src/hook-probe.js` sai format → Prettier **BLOCKED (`exit 1`)**; (c) staged `client/src/hook-probe.js` có `unusedVar` → ESLint **BLOCKED (`exit 1`)**; (d) & (e) file sạch → **PASS (`exit 0`)**.
Rejected: Không dùng `husky` để tránh rủi ro script cài đặt và giữ tương thích tuyệt đối với `npm ci --ignore-scripts`; không thêm `--no-verify` hay bỏ qua kiểm tra secret; không tự merge PR.

### 2026-12-28 — PA#5 Review, merge PR #41 (H03) & PR #42 (H05) của Trường và hardening `.githooks/pre-commit`
Tool: Antigravity.
Request: Review thật kỹ PR #41 (`chore/truong-server-gates`, H03) và PR #42 (`chore/truong-precommit-hook`, H05) rồi merge vào `PA05`.
Kept: Giữ nguyên toàn bộ 5 commit RED → GREEN của PR #41 (`fcf390b`..`f9ca8b0`) và 2 commit của PR #42 (`ec69769`, `f173f54`) không squash; giữ nguyên toàn bộ `docs/api/`, `AGENTS.md`, toàn bộ assertion trong `server/test/` & `client/tests/`, và toàn bộ lịch sử `## PA#2`–`## PA#4` cùng các mục `## PA#5` trước đó trong `AI-LOG.md` và `brief.md`.
Changed: (1) **Kiểm chứng độc lập PR #41 trên worktree riêng:** xác nhận `fcf390b` RED thật (`format:check` `exit 1`, 39 file), đối chiếu `51535c6` khớp từng byte với Prettier trên 39/39 file (0 thay đổi logic/assertion/seed), xác nhận `484571f` RED thật (`uploadService.js:65 no-control-regex`), kiểm chứng toán học `stripControlChars` khớp 100% trên đủ 65.536 mã UTF-16 (`0` sai lệch), xác nhận `server/package-lock.json` có 218 gói và `0` gói `hasInstallScript`, probe `process.env.JWT_SECRET` ngoài `env.js` bị ESLint chặn (`exit 1`), `npm run seed` × 2 idempotent PASS, `contract-check.mjs --only 07-staff.md` 33/33 PASS. (2) **Review & bắt 2 lỗi thật trong PR #42 (`.githooks/pre-commit`):** tái hiện được lỗi (a) `git diff --cached --name-only` thiếu `-c core.quotepath=false` khiến Git bọc ngoặc kép đường dẫn có dấu tiếng Việt làm `server/uploads/ảnh.jpg` và `thư-mục/.env` **lọt qua (`exit 0`)**, và (b) `if echo "${STAGED_FILES}" | grep -q '^client/'` dưới `set -euo pipefail` dính `SIGPIPE` (`141`) khi danh sách staged >64KB làm âm thầm bỏ qua `format:check`/`lint`. (3) **Approve & merge `--no-ff` vào `PA05`:** gửi review `APPROVED` trên GitHub cho PR #41 và PR #42; merge PR #41 (`e7fb153`) và PR #42 (`01ab817`, xử lý xung đột `AI-LOG.md` bằng cách giữ nguyên cả mục H03 và H05 theo thứ tự thời gian). (4) **Hardening commit riêng (`8dda322`):** cập nhật `.githooks/pre-commit` dùng `git -c core.quotepath=false diff --cached --name-only --diff-filter=ACMR -z` với vòng lặp NUL-delimited, chặn `uploads/*`/`server/uploads/*` trước allowlist `.env.example`, theo dõi `TOUCH_CLIENT`/`TOUCH_SERVER` ngay trong vòng lặp (bỏ pipe `echo | grep -q`), và truyền tham số `node -e` qua `process.argv` có kiểm tra `fs.existsSync`. (5) **Kiểm chứng tổng thể trên `PA05` sau merge & fix:** `bash -n .githooks/pre-commit` + 11/11 probe hook PASS (chặn `server/uploads/ảnh.jpg`, `thư mục/.env`, `server/uploads/.env.example`, `marking.env`, `.pem`/`.key`/`credentials.json`, cho phép `server/.env.example`, kích hoạt đủ `format:check` + `lint` với >2.100 file staged chứa `client/src/mẫu.js`); `client/` (`ci --ignore-scripts`, `format:check`, `lint`, `test` **59/59 PASS**, `build` PASS); `server/` (`ci --ignore-scripts`, `format:check`, `lint`, `TZ=UTC npm test` **57/57 PASS**, S2 thiếu `JWT_SECRET` thoát `1`); `0` dòng `eslint-disable` toàn repo; `git diff -- docs/api/ AGENTS.md` rỗng; `AI-LOG.md` PA#2–PA#4 khớp từng byte với `origin/pa4`. Ghi nhận nguyên văn prompt vào `brief.md`.
Rejected: Không squash commit lịch sử RED → GREEN của Trường; không đẩy sửa trực tiếp lên nhánh cá nhân `chore/truong-precommit-hook` của Trường; không bỏ qua 2 lỗi edge-case của pre-commit hook sau khi tái hiện thành công; không sửa hay làm yếu bất kỳ file test nào.

### 2026-12-28 — PA#5 Review & đồng bộ PR #40 (H04) của Việt, bổ sung hardening CI
Tool: Antigravity.
Request: Review PR #40 (`ci/viet-github-actions`, H04) và tiến hành sửa xung đột + các điểm cải thiện CI giúp Việt (không tự merge).
Kept: Giữ nguyên toàn bộ 7 commit gốc của Việt (`b8e9ab7`..`3d91dee`), giữ nguyên toàn bộ mục nhật ký và lịch sử prompt của cả `PA05` và `ci/viet-github-actions` theo thứ tự thời gian; giữ nguyên toàn bộ `server/`, `client/`, `docs/`, `AGENTS.md` và `.githooks/`.
Changed: (1) Merge `origin/PA05` (`c866b91`) vào `ci/viet-github-actions` (`d55141d`), giải quyết conflict `AI-LOG.md` và `brief.md` (giữ nguyên toàn bộ nội dung hai nhánh, bổ sung dòng trống bị thiếu trước `## Prompt 43`), xác nhận 0 conflict marker và `git diff --name-only origin/PA05 -- server/ client/ docs/ AGENTS.md .githooks/` rỗng. (2) Tách commit riêng `3a091fd` hardening `.github/workflows/ci.yml`: giới hạn `push.branches: [main, PA05]` + `pull_request.branches: [main, PA05]` kèm `concurrency` (`cancel-in-progress: true`) để không chạy trùng 2 run cho cùng một lần push PR; thêm `::add-mask::` cho `JWT_SECRET` và `VNP_HASH_SECRET` sinh ngẫu nhiên trước khi ghi vào `$GITHUB_ENV`; thêm bước `npm run seed && npm run seed` để kiểm chứng tính idempotent tường minh trước `npm test`. (3) Kiểm chứng cục bộ: `pyyaml` parse `.github/workflows/ci.yml` hợp lệ (`jobs=['client', 'server']`, `server_steps=9`); kiểm chứng `JWT_SECRET='' timeout 5s node server/src/index.js` thoát `EXIT=1` đúng thông báo `JWT_SECRET is required and must not be empty.`; `git diff -- server/test docs/api client/ server/` rỗng. Sẽ theo dõi run GitHub Actions trên PR #40 sau khi push để xác nhận cả `client` và `server` chuyển sang xanh (nối tiếp các run RED `52225539307`, `52225545002`).
Rejected: Không tự merge PR #40; không force-push hay squash commit lịch sử của Việt; không sửa code ứng dụng hay test; không ghi nhận trước kết quả GitHub Actions khi chưa chạy thực tế.

### 2026-12-28 — PA#5 Review & merge PR #40 (H04 GitHub Actions CI) vào `PA05`
Tool: Antigravity.
Request: Review kỹ và merge PR còn lại (PR #40 — `ci/viet-github-actions`, H04) vào `PA05`.
Kept: Giữ nguyên toàn bộ 10 commit của PR #40 (7 commit gốc của Việt `b8e9ab7`..`3d91dee` + 3 commit đồng bộ & hardening CI của Trường `d55141d`..`7c2f3ba`) không squash; giữ nguyên toàn bộ `client/`, `server/`, `docs/`, `AGENTS.md`, `.githooks/`, và lịch sử `## PA#2`–`## PA#4` cùng các mục `## PA#5` trước đó trong `AI-LOG.md` và `brief.md`.
Changed: (1) Kiểm tra toàn bộ diff PR #40 so với `origin/PA05` (`c866b91`): chỉ chạm đúng 3 file (`.github/workflows/ci.yml`, `AI-LOG.md`, `brief.md`), `0` conflict marker, `0` dòng bị xóa trong `brief.md`, `AI-LOG.md` khớp từng byte lịch sử PA#2–PA#4 với `origin/pa4`, và `origin/PA05` đã là ancestor của `7c2f3ba`. (2) Đối chiếu trực tiếp log GitHub Actions run `52255142748` trên `7c2f3ba`: job `client` **SUCCESS** (`format:check`, `lint`, `npm test` **59/59 PASS**, `0` fail, `0` skipped, `vite build` `1.79s`); job `server` **SUCCESS** (`format:check`, `lint`, `npm run seed` × 2 idempotent PASS, `npm test` **57/57 PASS**, `0` fail, `0` skipped, kiểm tra S2 thiếu `JWT_SECRET` thoát mã `1` đúng thông báo `JWT_SECRET is required`), không có `continue-on-error: true`, có `permissions: contents: read`, `concurrency`, `::add-mask::`. (3) Gửi review `APPROVED` trên GitHub cho PR #40, merge `--no-ff` vào `PA05` (`064e873`), chạy kiểm tra `.githooks/pre-commit`, đối chiếu `git diff -- server/ client/ docs/api/ AGENTS.md` rỗng và ghi nhận nguyên văn prompt vào `brief.md`.
Rejected: Không squash hay fast-forward làm mất dấu merge PR; không sửa code ứng dụng hay test; không bỏ qua kiểm tra log thực tế của run GitHub Actions `52255142748`.

### 2026-12-29 — H06/H07 · Đối chiếu ZIP và xác minh CI sau khi tích hợp
Tool: OpenAI Codex
Request: Kiểm tra PA3.zip, PA4.zip, tiến độ của Trường và tiếp tục hồ sơ.
Kept: Giữ nguyên nhật ký PA#2–PA#4. Hai ZIP đều qua kiểm tra CRC. Bản PA#4 khớp toàn bộ 246.735 byte đầu nhật ký. PA#3 khớp 891 dòng đầu. Riêng dòng 892–897 của bản nộp trên nhánh codex/pa3-submission là mục “Rà soát tiến độ sau T15 và chuẩn bị ZIP tối giản PA#3” ngày 02/12/2026, đã vắng từ bản nộp PA#4.
Changed: Đồng bộ e786680, bổ sung kết quả đối chiếu và 4 job xanh trong HARNESS.md. Xác nhận GitHub Actions đạt trên PR #40 và PA05, bao gồm seed hai lần và S2. Thử hook với server/uploads/ảnh.jpg trong kho tạm, ec69769 trả 0 và 8dda322 trả 1. Kiểm tra git cat-file -e đủ 47 hash, git diff --check origin/PA05, git diff -- server/test và git diff -- docs/api đều đạt.
Rejected: Không chèn hồi tố mục của nhánh đóng gói vào PA#3. Không tự ghi bằng chứng thủ công H09 hoặc nội dung nhóm tự viết ở mục 7.

### 2026-12-29 — H10 · Khung báo cáo tự đánh giá PA#5
Tool: OpenAI Codex
Request: Phân tích rubric và chuẩn bị khung SELF_ASSESSMENT_REPORT.md theo docs/PA#5/plan.md đã được Việt xác nhận.
Kept: Tách nhánh H10 từ 449d434 để giữ nguyên PR #43. Dẫn bằng chứng thực tế, ghi nhận phần chênh lệch nhật ký PA#3 và phạm vi CI.
Changed: Tạo bảng sáu tiêu chí, mục hạn chế và bảng bằng chứng cần bổ sung. Xác minh PR #43 đạt hai job, kiểm tra đủ 100 điểm tối đa, liên kết nội bộ và tiêu đề đích, git cat-file -e cho 13 hash trong báo cáo và 47 hash trong HARNESS.md. git diff -- server/test, git diff -- docs/api và git diff --check sạch.
Rejected: Không dùng khoảng điểm dự kiến làm điểm thực tế. Chưa chạy lại npm test vì chỉ thay tài liệu. Điểm chờ H07, H08, H09 và H11.

### 2026-12-29 — Đính chính nhật ký PA#3 theo rubric và kiểm chứng H07
Tool: OpenAI Codex
Request: Đối chiếu hồ sơ với rubric PA#5 chính thức và hoàn thiện bằng chứng.
Kept: Giữ nguyên các mục PA#2–PA#4. Chép nguyên văn bên dưới mục chỉ có ở dòng 892–897 của gradstudio-team/AI-LOG.md trong PA3.zip, nhánh codex/pa3-submission. Ngày và mã commit trong trích đoạn thuộc bản nộp cũ.
Changed: Trong fc9ef2d, bổ sung lý do thay đổi quy tắc, đối chiếu sự cố và ghi thử nghiệm Vite. Ở bản sao 449d434 với Node 22.24.0, npm ci --ignore-scripts đạt, npm run build trả 1 khi tạm di chuyển main.jsx, trả 0 sau khi khôi phục. git diff -- server/test và git diff --check sạch.
Rejected: Không sửa hồi tố nhật ký và không coi lần thử build chủ động là lỗi lịch sử CI.

**Trích nguyên văn từ PA3.zip**

```text
### 2026-12-02 — Rà soát tiến độ sau T15 và chuẩn bị ZIP tối giản PA#3
Tool: Codex.
Request: Kiểm tra lại tiến độ nhóm; nếu đã xong thì kiểm tra/viết lại báo cáo, đóng gói ZIP và tránh thêm tài liệu đề không yêu cầu.
Kept: Giữ toàn bộ client/src, contract docs/api, mock, lockfile và lịch sử Git; không sửa bất biến/fixture. Giữ nguyên các mục PA#2, prompt và nhật ký PA#3 cũ. Giữ mức tự đánh giá 98/100, đủ 9 tiêu chí và phần chưa làm được.
Changed: Đối chiếu PDF rubric PA#3 và lịch sử main 25d872e; xác nhận PR20 đã merge ở 8daeb16 và T15 ở eb611dc. Cập nhật FRONTEND.md về trạng thái tích hợp, môi trường, thứ tự chạy checker/browser và thành phần ZIP; thay liên kết đến tài liệu phụ bằng đường dẫn source hoặc lệnh tra lịch sử. Viết lại SELF_ASSESSMENT_REPORT.md bằng tiếng Việt, sửa mô tả metadata tác giả theo git shortlog, phân biệt bằng chứng cũ/mới. Chạy build production (dist không đổi nội dung), unit 26/26, auth routing 6/6, mock 24/24, contract trên mock mới 121/121 ví dụ và 33/33 endpoint, browser 86/86 TAP nodes (0 fail/skip/cancel), 48 lượt direct/F5, 111 phép đo ở 360/768/1280px, 21 ca mode và 8 mục tiêu bàn phím; không lỗi runtime/console. Nu 26.11.28 chạy cục bộ trên 126 HTML mới: 0 errors, 11 warnings và 3 info về void elements. Kiểm tra trực quan ảnh admin 360px và gallery hoàn thành 1280px. Lỗi thao tác kiểm tra: sandbox không mở localhost/Chrome nên chuyển sang quyền chạy ngoài sandbox; lượt browser đầu ngoài sandbox bị EADDRINUSE do mock checker riêng chiếm 3001, được browser.log bắt; dừng mock sau khi checker xong, chạy lại toàn bộ browser đạt 86/86, không sửa ứng dụng hay hạ assertion. Công cụ apply_patch từ chối thao tác xóa/thêm cùng một đường dẫn báo cáo; ghi lại tệp rồi kiểm tra diff. Chỉ dùng các tệp báo cáo sẵn có, nối nguyên văn prompt mới vào brief.md. Tạo bản sao độc lập, lọc tài liệu phụ và commit cục bộ trên codex/pa3-submission; không xóa tài liệu khỏi workspace nhóm. Đóng gói 24120218-24120245-24120486_98.zip; kiểm tra CRC, đủ tệp bắt buộc, không node_modules/tài liệu phụ, đối chiếu byte sau giải nén, Git sạch và git fsck --full đạt. Chạy trực tiếp mock từ bản giải nén không cài npm: catalogue, đăng nhập, bookings có token và assets dist đều PASS. Kiểm tra git diff -- docs/api mock trống và git diff --check sạch.
Rejected: Không thêm báo cáo QA/manifest/ảnh/log vào repo hay ZIP; bằng chứng mới để trong thư mục tạm. Loại khỏi bản sao nộp các kế hoạch/tasks, design/prototype cũ, screenshots, PDF đề, bảng phân công và bộ evidence QA cũ. Giữ docs/api vì rubric bắt buộc; giữ .git đầy đủ, client/dist và công cụ chạy kiểm thử. Không cài dependency dự án, không sửa contract/mock, không sửa/push/merge nhánh main, không chạy lại npm audit rồi suy diễn từ dữ liệu cũ.
```

### 2026-12-29 — H10 · Tự đánh giá theo rubric chính thức
Tool: OpenAI Codex
Request: Kiểm tra và hoàn thiện báo cáo khi có PDF rubric giảng viên.
Kept: Giữ các dẫn chứng đã xác minh, tách riêng thay đổi H07 và H10. Giữ mục phản hồi của nhóm để các thành viên tự viết.
Changed: Đọc 7 trang rubric, đối chiếu sáu tiêu chí và chấm theo bằng chứng hiện có trong b5d10d9. Kiểm tra bằng chương trình tổng 83/100 khớp tên ZIP dự kiến, liên kết nội bộ, 48 hash HARNESS.md và 15 hash báo cáo qua git cat-file -e. Đối chiếu lại PA3.zip và PA4.zip. git diff --check 449d434 và git diff --exit-code 449d434 -- docs/api server/test đều sạch.
Rejected: Không trừ điểm vì thiếu TypeScript do rubric ghi rõ đây là tùy chọn. Không tính trước bằng chứng H08, H09, H11 hoặc lịch sử CI nhiều mốc. Không chạy lại npm test trong lần sửa tài liệu này.

### 2026-12-29 — H08: Rút gọn & đồng bộ `AGENTS.md` cho PA#5
Tool: Antigravity.
Request: Đọc trực tiếp các file thực tế hiện có (`AGENTS.md`, `client/package.json`, `server/package.json`, `.github/workflows/ci.yml`, `.githooks/pre-commit`, kiểm tra `HARNESS.md` và xác minh 5 commit hash sự cố thật bằng `git show --stat`) để rút gọn và cập nhật `AGENTS.md` cho PA#5 (~100–140 dòng, đọc trọn trong <= 2 phút); sau đó chỉ append thêm 1 entry mới dưới `## PA#5` của `AI-LOG.md` và cập nhật nguyên văn toàn bộ prompt vào `brief.md`.
Kept: Toàn bộ mã nguồn `client/`, `server/`, `docs/api/`, `.github/workflows/ci.yml`, `.githooks/pre-commit`, cùng toàn bộ lịch sử `## PA#2`, `## PA#3`, `## PA#4` và các entry `## PA#5` trước đó trong `AI-LOG.md` (0 dòng cũ bị sửa/xóa) và toàn bộ prompt cũ trong `brief.md`; giữ đúng các nguyên tắc cốt lõi về stack pure-JS (`npm ci --ignore-scripts`), Contract-first, R1–R9, S1–S5 và quy trình TDD.
Changed: Trên nhánh `docs/quan-agents-pa5`, rút gọn và đồng bộ `AGENTS.md` từ **200 dòng xuống 105 dòng** (viết bằng tiếng Anh): (1) Đổi tiêu đề thành `# GradStudio — Agent Rules & Development Guidelines` (bỏ `PA#4`); loại bỏ các phần dư của PA#4 gồm danh sách chi tiết **7 demo accounts** (đã có trong `BACKEND.md` / `server/src/db/seed.js`), mục **`8. Protocol for Updating brief.md`**, và các đoạn mô tả dài từng điều khoản **R1–R9** & **S1–S5** (cô đọng R1–R9 thành 2 gạch đầu dòng cốt lõi về server-side integer VND pricing, clash check nửa mở `[start, end)`, slot chỉ giữ sau cọc VNPay Sandbox, không nhảy trạng thái; cô đọng S1–S5 thành 2 gạch đầu dòng cốt lõi về parameterized SQL, không secret/fallback, không open CORS, ownership trong SQL, upload magic bytes + UUID). (2) Đồng bộ 100% bộ lệnh gate PA#5 sau khi đối chiếu trực tiếp với `client/package.json`, `server/package.json`, `.github/workflows/ci.yml`, `.githooks/pre-commit` và `tools/contract-check.mjs`: `client/` (`cd client && npm run format:check`, `cd client && npm run lint`, `cd client && npm test`, `cd client && npm run build`), `server/` (`cd server && npm run format:check`, `cd server && npm run lint`, `cd server && npm run seed`, `cd server && npm test`), ghi chú CI parity (`npm ci --ignore-scripts`, `cd server && npm run seed && npm run seed`, S2 `cd server && JWT_SECRET='' node src/index.js` thoát `1` với `JWT_SECRET is required`), lệnh contract check từ repo root `node tools/contract-check.mjs --base http://localhost:3001` (vì `server/package.json` không có script `contract-check`), và lệnh bật pre-commit hook `git config core.hooksPath .githooks`. (3) Bổ sung **Never List** cụ thể cho GradStudio (cấm `eslint-disable`/tắt rule lint-format, cấm đổi schema ngoài `server/src/db/schema.sql`, cấm gọi gateway ngoài VNPay Sandbox hoặc gửi email thật ngoài SMTP/Mailpit, cấm push/merge thẳng vào `main` thiếu PR + peer review). (4) Thêm mục **Rules Added From Real Incidents** với 4 quy tắc gắn 5 commit hash thật đã xác minh bằng `git show --stat`: `18cb146` & `cf02dc7` (bắt buộc peer review trước khi merge & kiểm tra luồng auth/logout), `f70fde4` (chạy lại `npm run seed` + `contract-check` trên DB fresh-seed sau khi sửa ràng buộc/seed), `59b7ab8` (validate IP bằng `net.isIP`, khóa giữ slot bằng `pg_advisory_xact_lock`, lọc `AND role = 'staff'` trong SQL), và `95f947d` (bảo vệ reminder đã gửi khi đổi lịch bằng partial unique index `idx_notifications_one_pending_per_booking` + `FOR UPDATE`). (5) Cập nhật mục **Protocol for Updating `AI-LOG.md`** từ `## PA#4` sang `## PA#5` (giữ nguyên PA#2–PA#4, hỗ trợ `Tool: none` cho công việc thủ công). Kiểm chứng: `wc -l AGENTS.md` = `105` dòng, xác minh `HARNESS.md` chưa tồn tại trên nhánh nên không ghi đoán cứng, và xác nhận `git diff` trên `AI-LOG.md` & `brief.md` chỉ thêm dòng mới ở cuối file (`0` dòng cũ bị xóa/sửa).
Rejected: Không đoán cứng script `contract-check` trong `server/package.json` hay tham chiếu `HARNESS.md` khi chưa tồn tại trên nhánh; không sửa/xóa bất kỳ entry lịch sử nào trong `AI-LOG.md` hoặc `brief.md`; không chạm vào `client/`, `server/` hay `docs/api/`.

### 2026-12-29 — PA#5 Review, chỉnh sửa và đồng bộ PR #44 (H08) `AGENTS.md`
Tool: Antigravity.
Request: Review kỹ PR #43 (Việt — H06/H07) và PR #44 (Quân — H08), sau đó sửa các điểm góp ý trên PR #44 của Quân và merge vào `PA05`.
Kept: Giữ nguyên toàn bộ 2 commit gốc của Quân (`a58c4d3`, `f7cdd42`) không squash; giữ nguyên cấu trúc 106 dòng của `AGENTS.md`, 5 commit hash sự cố đã xác minh (`18cb146`, `cf02dc7`, `f70fde4`, `59b7ab8`, `95f947d`), toàn bộ `client/`, `server/`, `docs/api/`, `.github/`, `.githooks/`, và toàn bộ lịch sử `## PA#2`–`## PA#5` trong `AI-LOG.md` và `brief.md`.
Changed: Trên nhánh `docs/quan-agents-pa5`, tách commit riêng `de3298f` sửa các điểm lệch với `HARNESS.md` / CI: (1) chuẩn hóa đường dẫn gốc `tool/contract-check.mjs` (kèm chú thích wrapper `tools/contract-check.mjs`); (2) đồng bộ bảng lệnh gate dùng `npm --prefix` chạy từ thư mục gốc repo (khớp `HARNESS.md`); (3) bổ sung `timeout 10s` vào lệnh S2 `JWT_SECRET='' timeout 10s node server/src/index.js`; (4) làm rõ lệnh `contract-check` phải `npm --prefix server run seed` trước **từng** file kèm `--only` để đạt `147/147` (vì chạy chung 1 state chỉ đạt `126/147`); (5) giữ lại 1 dòng ngắn quy ước chỉ append nguyên văn prompt vào `brief.md` dưới mục 7 (`Protocol for Updating AI-LOG.md & brief.md`). Kiểm chứng: `wc -l AGENTS.md` = `106` dòng, 0 dòng bị xóa trong `AI-LOG.md` và `brief.md`, `git diff -- client/ server/ docs/ .github/ .githooks/` rỗng. Sẽ chờ GitHub Actions xanh trên PR #44 rồi approve và merge `--no-ff` vào `PA05`.
Rejected: Không squash hay force-push; không đụng vào code ứng dụng, test hoặc PR #43 của Việt.

### 2026-12-29 — PA#5 Đồng bộ & merge PR #43 (H06, H07) `HARNESS.md`
Tool: Antigravity.
Request: Merge PR #43 (`docs/viet-harness-md`, H06 & H07 của Việt) vào `PA05` sau khi đã review kỹ và đã merge PR #44 (`e8d7891`).
Kept: Giữ nguyên toàn bộ 16 commit gốc của Việt (`d1e9bd6`..`34f5f42`) không squash; giữ nguyên toàn bộ `HARNESS.md` (170 dòng), `AGENTS.md` (106 dòng), toàn bộ `server/`, `client/`, `docs/`, `.github/`, `.githooks/`, và toàn bộ lịch sử `## PA#2`–`## PA#5` trong `AI-LOG.md` và `brief.md` (0 dòng bị xóa).
Changed: Merge `origin/PA05` (`e8d7891`) vào `docs/viet-harness-md` (`1e99f4a`), giải quyết xung đột tại `AI-LOG.md` và `brief.md` bằng cách giữ đủ toàn bộ nội dung cả hai nhánh theo thứ tự thời gian (xác nhận `0` conflict marker, `0` dòng bị xóa so với `origin/PA05`, và `git diff --name-only origin/PA05 -- server/ client/ docs/ AGENTS.md .github/ .githooks/` rỗng). Các kiểm chứng review trước đó: 47/47 commit hash trong `HARNESS.md` tồn tại thật, 5/5 đường dẫn dẫn chiếu tồn tại, `34f5f42` chỉ append mục đính chính PA#3 (không sửa hồi tố PA#2–PA#4), tác giả merge `14976be`/`064e873` chính xác. Lưu ý còn mở trước H12: cả 3 thành viên cần tự viết tay mục 7 (`What we would change`) của `HARNESS.md`. Chờ CI xanh sau khi push rồi approve và merge `--no-ff` vào `PA05`.
Rejected: Không squash hay force-push; không sửa nội dung `HARNESS.md` của Việt hoặc tự viết thay mục 7 (`What we would change`).

### 2026-12-30 — Đồng bộ H08 và cập nhật H10 sau PR #43, #44
Tool: OpenAI Codex
Request: Kiểm tra tiến độ nhóm và tiếp tục phần việc của Việt.
Kept: Đồng bộ PA05 tại 87acee0, giữ đủ nội dung nhật ký và prompt hai nhánh. Mục 7 chờ nhóm tự viết.
Changed: Bổ sung hai thay đổi quy tắc của H08 trong bd24334, đối chiếu đủ 9 mốc git log --follow và 8 lệnh. Cập nhật tiêu chí 1 từ 11 lên 13 trong a9f91c7. Xác minh CI 52498795128 thành công, 50 hash trong HARNESS.md và 17 hash trong báo cáo bằng git cat-file -e, liên kết nội bộ, tổng 85/100 và tên ZIP dự kiến. git diff --check origin/PA05 và git diff --exit-code origin/PA05 -- client server docs/api đều sạch.
Rejected: Không tính trước bằng chứng kiểm toán H09 và lần chạy từ bản sạch H11. Chỉ sửa tài liệu nên chưa chạy lại npm test.

### 2026-12-30 — PA#5 H09: Kiểm toán thủ công secret, Human Gates và bằng chứng CI
Tool: none
Request: Tự kiểm toán thủ công (không dùng AI) secret/file nhạy cảm trong repo và lịch sử git, kiểm tra `server/.env.example`, và lưu bằng chứng RED → GREEN trên GitHub Actions.
Kept: `git ls-files` chỉ ghi nhận `server/.env.example` (toàn bộ giá trị là placeholder: `JWT_SECRET=change-me-to-a-long-random-secret`, `VNP_HASH_SECRET=replace-with-vnpay-sandbox-hash-secret`); `VNP_URL` trỏ VNPay Sandbox (`https://sandbox.vnpayment.vn/paymentv2/vpcpay.html`), SMTP trỏ Mailpit (`localhost:1025`, user/pass rỗng). Không sửa code ứng dụng, test hay các mục `AI-LOG.md` cũ.
Changed: Thêm `checks/ci-runs.png` ghi lại chuỗi 13 run `GradStudio CI` từ `#1`–`#4` đỏ (`31eb78b`, `3d91dee`, PR #40) đến `#5`–`#13` xanh (gồm run `52255142748` trên PR #40 và `87acee0` trên `PA05`). Kết quả thực tế 4 lệnh kiểm toán: (1) `git ls-files` chỉ ra `server/.env.example`; (2) `git log --all --stat` cho `.env`/`marking.env`/`uploads/`/`*.pem`/`*.key`/`credentials.json` trả về trống; (3) `git log --all -S 'JWT_SECRET='` chỉ khớp 10 commit (`3a091fd`, `969361c`, `887393f`, `0fa9e98`, `ee7d71a`, `fcc1bc3`, `9055a15`, `2b08476`, `2aed5de`, `d70e44d`), tất cả đều là `openssl rand -hex 32`, `JWT_SECRET=''` hoặc văn bản placeholder/tài liệu; (4) `cat server/.env.example` xác nhận không có khóa hay mật khẩu thật.
Rejected: Không phát hiện secret thật, file `.env`, `marking.env` hoặc file `uploads/` trong repo và toàn bộ lịch sử Git; không sửa hồi tố lịch sử commit.

### 2026-12-30 — H10 · Cập nhật bằng chứng H09 và đính chính phạm vi đếm
Tool: OpenAI Codex
Request: Tiếp tục H10 sau khi Việt merge PR #45.
Kept: Giữ nguyên nội dung mục kiểm toán thủ công của Trường, ảnh CI và hai phần nhật ký khi đồng bộ 37fb2d8.
Changed: Tại 48c01f3, git log 48c01f3 -S 'JWT_SECRET=' cho 15 commit. Khi thêm -- . ':(exclude)AI-LOG.md' thu được đúng 10 commit đã liệt kê. Đây là phép đối chiếu bổ sung, không xác nhận lệnh Trường đã dùng. Đã liên kết bằng chứng trong b9d781d, kiểm tra 54 hash HARNESS.md và 17 hash báo cáo, liên kết nội bộ, tổng 87/100 và tên ZIP. git diff --check origin/PA05 và git diff --exit-code origin/PA05 -- client server docs/api đều sạch.
Rejected: Chưa chấm mức 9–10 cho Human Gates vì thiếu lý do nhóm tự thực hiện kiểm toán. Chưa tính bằng chứng H11.

### 2026-12-30 — PA#5 Review/merge PR #46 (H10) và kiểm chứng clean-room H11 (`checks/gates-final.txt`)
Tool: Antigravity.
Request: Kiểm tra nhiệm vụ còn lại sau khi Việt merge PR #45 (H09); review & merge PR #46 (H10 của Việt) rồi chạy kiểm chứng bản clone sạch H11 theo đúng các lệnh trong `HARNESS.md` mục 3 để xuất `checks/gates-final.txt`.
Kept: Giữ nguyên toàn bộ 13 commit gốc của Việt trên PR #46 (`fff980a`..`2749f82`), toàn bộ `server/`, `client/`, `docs/`, `AGENTS.md`, `HARNESS.md`, `SELF_ASSESSMENT_REPORT.md`, và toàn bộ lịch sử `## PA#2`–`## PA#5` trong `AI-LOG.md` và `brief.md` (`0` dòng cũ bị xóa).
Changed: (1) **Review & merge PR #46 (H10):** xác nhận tổng điểm khớp chính xác (`13+20+24+18+8+4 = 87/100`, `24120218-24120245-24120486_87.zip`), liên kết đúng `checks/ci-runs.png` và đối chiếu số liệu 10 commit `JWT_SECRET=` của H09, CI xanh (`52580757606`), `0` dòng bị xóa trong `AI-LOG.md`/`brief.md` → gửi review `APPROVED` và merge `--no-ff` vào `origin/PA05` (`7fa24aa`). (2) **H11 fresh-copy clean-room tại `7fa24aa`:** tạo bản clone sạch `/tmp/gradstudio-fresh` kèm **PostgreSQL 17.12 cô lập** (`/tmp/gradstudio-pgdata-h11`, `127.0.0.1:5432`, DB `gradstudio_pa5`), `Node v22.22.1`, `npm 9.2.0`, `TZ=UTC`, `APP_NOW=2026-10-23T14:00`, secret sinh ngẫu nhiên qua `openssl rand -hex 32` (không in vào log). Chạy nguyên văn toàn bộ 13 bước trong `HARNESS.md` mục 3 và lưu nguyên văn stdout/stderr + mã thoát vào `checks/gates-final.txt` (commit `9c2509c`, `1.222` dòng, **0** secret lộ ra log): `server ci --ignore-scripts` (`exit=0`), `client ci --ignore-scripts` (`exit=0`), `server format:check` (`exit=0`), `server lint` (`exit=0`), `server seed` × 2 (`exit=0`), `server test` (**57/57 PASS**, `10/10` suites, `0` fail/skipped, `48.67s`), `client format:check` (`exit=0`), `client lint` (`exit=0`), `client test` (**59/59 PASS**, `5/5` suites gồm `authRouting`, `0` fail/skipped, `0.41s`), `client build` (`dist/assets/index-CnZ77Laz.js`, `exit=0`), S2 `JWT_SECRET=''` (`exit=1`, `JWT_SECRET is required and must not be empty.`), `contract-check.mjs` fresh-seed từng file (**9/9 file PASS = 147/147 ví dụ, 0 FAIL**: `7+4+19+8+30+27+33+12+7`), và `.githooks/pre-commit` (`bash -n`, `core.hooksPath=.githooks`, `exit=0`). Đã xóa sạch `/tmp/gradstudio-fresh` và `/tmp/gradstudio-pgdata-h11` sau khi chạy.
Rejected: Không chỉnh sửa output gốc trong `checks/gates-final.txt` (giữ nguyên byte nhị phân JPEG của `contract-check.mjs` ở `07-staff.md`); không in giá trị `JWT_SECRET`/`VNP_HASH_SECRET` ra log; không tự viết thay mục 7 (`What we would change`) của `HARNESS.md` hay sửa `SELF_ASSESSMENT_REPORT.md` của Việt; không tự merge PR H11.

### 2026-12-30 — PA#5 Review PR #47 (H11), hoàn thiện HARNESS.md (§2, §3, §6, §7) và chốt SELF_ASSESSMENT_REPORT.md (91/100)
Tool: Antigravity (Ponytail, Superpowers)
Request: Review nhánh H11 (`origin/test/truong-gates-final`) của Trường để Việt merge PR #47 vào `PA05`; sau đó hoàn thiện các mục còn mở trong `HARNESS.md` (gắn dẫn chứng H11, hoàn thiện Mục 6 `Human gates` kèm lý do giữ cho con người, và Mục 7 `What we would change`), đối chiếu kỹ rubric chính thức PA#5 (`PA5-rubric-harness-and-ai-dossier.pdf`) để cập nhật `SELF_ASSESSMENT_REPORT.md` trung thực và tối ưu điểm.
Kept: Toàn bộ mã nguồn `client/`, `server/`, `docs/api/`, `.github/workflows/ci.yml`, `.githooks/pre-commit`, `AGENTS.md`, `checks/gates-final.txt` (`9c2509c`), `checks/ci-runs.png` (`20d2976`), và nguyên vẹn toàn bộ lịch sử `## PA#2`–`## PA#5` trong `AI-LOG.md` cùng `brief.md` (`0` dòng cũ bị sửa/xóa; `git diff 7fa24aa..HEAD -- client/ server/ docs/api/ .github/ .githooks/ AGENTS.md` rỗng).
Changed: (1) **Review H11 (`9c2509c`, `37712f4`):** xác minh `checks/gates-final.txt` đạt 13/13 bước clean-room trên `7fa24aa` (`server` 57/57, `client` 59/59, `build`, S2 `exit=1`, `contract-check` 9/9 = 147/147, `pre-commit` syntax, 0 secret lộ, 0 chỉnh sửa code/test), ghi nhận 2 lưu ý (minh bạch khung mẫu `48c01f3` → kết quả thật `1c74bd0` của H09 và mốc `7fa24aa` vs `final`); Việt đã merge PR #47 (`4a70576`). (2) **Commit `3392d5a` (`HARNESS.md`):** cập nhật `Where it runs` thêm `pre-commit hook` và commit fix cho bảng gate (§2); gắn dẫn chứng `checks/gates-final.txt` (`9c2509c`, `4a70576`) và phạm vi không đổi code sau `7fa24aa` (§3); bổ sung chi tiết xóa `eslint-disable-line` duy nhất ở `cffc6a9` (§5); hoàn thiện bảng kiểm soát kỹ thuật và đoạn `Why these steps stayed with humans` cho Mục 6 (`1c74bd0` `Tool: none` từ khung `48c01f3`, các mục `Rejected` `14976be`/`05376b3`, và H12); viết 1 đoạn hoàn chỉnh cho Mục 7 (`What we would change`) gắn trực tiếp các số liệu thật (`cc8c28a`, `fcf390b`, `084dcbf`, `cffc6a9`, `484571f`, `5140fcd`, `1f8467f`, `f70fde4`, `31eb78b`). (3) **Commit `5079643` (`SELF_ASSESSMENT_REPORT.md`):** gắn dẫn chứng H11, Mục 6 và Mục 7, bỏ các dòng `pending`, chốt tổng **91/100** (`14+21+24+19+9+4`, khớp `24120218-24120245-24120486_91.zip`). (4) **Kiểm chứng:** 58/58 commit hash trong `HARNESS.md` và 41/41 commit hash trong `SELF_ASSESSMENT_REPORT.md` hợp lệ qua `git cat-file -e`; mọi liên kết file/anchor nội bộ hợp lệ; `0` `eslint-disable` / `.skip` / `.only` / `continue-on-error`; `.githooks/pre-commit` PASS trên từng commit.
Rejected: Không ghi giả `Tool: none` cho phần tài liệu do trợ lý soạn; không xóa hay chỉnh sửa lịch sử `brief.md`/`AI-LOG.md` cũ; không sửa code, CI, hook hay `AGENTS.md` sau `7fa24aa` để giữ nguyên giá trị kiểm chứng của `checks/gates-final.txt`; không kê khống Criterion 2 lên 24–25 (giữ trần 21/25 vì CI chỉ có lịch sử ở PA#5 và trigger `[main, PA05]`) nhằm tránh phạt `Honesty adjustment`.

### 2026-12-30 — PA#5 Rà soát cuối phần của Việt theo rubric chính thức
Tool: Antigravity (Ponytail, Superpowers)
Request: Kiểm tra lại toàn bộ trước khi push để Quân tổng hợp; chỉ tối ưu các phần thuộc trách nhiệm của Việt (H04, H07, H10).
Kept: `client/`, `server/`, `docs/api/`, `.githooks/`, `AGENTS.md` và mọi lệnh gate không đổi kể từ `7fa24aa`; điểm tự chấm giữ 91/100; toàn bộ mục cũ trong `AI-LOG.md` và `brief.md`.
Changed: Đọc lại đủ 7 trang rubric (lượt trước đọc PDF bị lỗi, đã đính chính với người dùng). (1) `7e8f7e7`: bỏ bộ lọc nhánh của `push` trong `.github/workflows/ci.yml` để CI chạy trên mọi push đúng yêu cầu rubric tiêu chí 2; không đổi lệnh nào; Prettier parse YAML được (cảnh báo dấu nháy `APP_NOW` có sẵn từ trước). (2) `3bd371e`: thêm sự cố PA#3 — trợ lý thêm `// eslint-disable-line react-hooks/exhaustive-deps` trong `ClashChecker.jsx` ở `38bdab7`, Quân gỡ ở `cffc6a9`, quy tắc cấm `eslint-disable` thêm ở `a58c4d3` (đã kiểm `git log -S` và `git show a58c4d3`); ghi rõ comment đã che lỗi khỏi ESLint nên phát hiện là do người đọc khi sửa lint. Sửa câu Mục 7 từng gộp nhầm comment này vào 16 lỗi lint và bỏ ví dụ `31eb78b` không hợp lý; sửa câu Mục 6 thành "Trường ghi nhận kiểm toán là việc thủ công (`Tool: none`)" thay vì khẳng định chi tiết không kiểm chứng được. Xác minh tác giả 9 merge commit PA#5 khớp bảng Human gates. (3) `186ad04`: cập nhật báo cáo theo sáu sự cố, CI mọi push và ghi chú H12 cần chạy lại `checks/gates-final.txt` trên commit gắn tag `final`.
Rejected: Không tối ưu code vì rubric PA#5 không chấm chất lượng code và sẽ làm `checks/gates-final.txt` hết hiệu lực; không rút gọn `AGENTS.md` (phần của Quân); không tự viết mục "việc giữ lại vì chưa hiểu" khi nhóm chưa cung cấp ví dụ thật; không nâng điểm tự chấm vì con số này chỉ dùng để so lệch, không cộng điểm thật.

### 2026-12-30 — PA#5 Hoàn thiện mục 6 và mục 7 trong HARNESS.md
Tool: Antigravity.
Request: Hoàn thiện câu lý do giữ bước kiểm toán H09 cho người làm ở mục 6 (dòng 165) và 4 gạch đầu dòng nhìn lại ở mục 7 (dòng 178) của `HARNESS.md` sau khi merge PR #47 (H11).
Kept: Giữ nguyên toàn bộ mục 1–5, số liệu H09–H11 và toàn bộ lịch sử `AI-LOG.md` cũ (`0` dòng cũ bị xóa).
Changed: Cập nhật dòng 165 (mục 6: lý do không dán dữ liệu nhạy cảm vào AI và người nộp bài trực tiếp xác nhận trước khi gắn tag/đóng zip) và mục 7 (4 ý nhìn lại gắn các mốc thật `cc8c28a`, `fcf390b`, `ec69769`, `8dda322`, `14976be`, `34f5f42`, `126/147` vs `147/147`, `35/35`); sửa lỗi gõ `..` cuối dòng 165 và bổ sung ký tự xuống dòng cuối file; `git diff --check` sạch.
Rejected: Không gán `Tool: none` cho nội dung giữ nguyên văn bản gợi ý của AI; ghi trung thực `Tool: Antigravity` (nhóm đã đọc lại, đối chiếu số liệu thật và đồng thuận sử dụng); giữ nguyên entry `Tool: none` thật của H09 (`1c74bd0`).

### 2026-12-30 — PA#5 Tích hợp rà soát bằng chứng cho PR #49
Tool: OpenAI Codex
Request: Triển khai các chỉnh sửa sau khi review PR #48 và PR #49.
Kept: Giữ nguyên các mục AI-LOG.md cũ, mục của PR #48 về lý do kiểm toán H09 do người thực hiện và mức tự chấm 91/100. Giữ bằng chứng H11 tại `7fa24aa` và các lệnh gate hiện hành.
Changed: Tách 16 lỗi ESLint được báo khỏi cảnh báo reset effect bị suppression che ở `084dcbf`; chạy lại lint trước và sau khi gỡ comment và xác nhận `cffc6a9` đạt. Làm rõ phạm vi gate CI và gate cục bộ, mô tả đúng bản tóm tắt lỗi fixture PR #33 và giữ yêu cầu kiểm chứng lại trên tag `final`.
Rejected: Không coi bản tóm tắt PR #33 là stdout/stderr gốc và không dùng lần chạy H11 trên `7fa24aa` làm bằng chứng cho lần chạy trên tag `final`.

### 2026-12-30 — PA#5 Bổ sung bằng chứng gate và rút gọn rules file
Tool: OpenAI Codex
Request: Củng cố tiêu chí gate, sửa hook kiểm tra file stage một phần, rút AGENTS.md và nối quy tắc cấm suppression với sự cố ESLint.
Kept: Giữ nguyên lệnh formatter, lint và test của ứng dụng, hồ sơ H11 tại SHA cũ và các mục nhật ký đã ghi.
Changed: Test hồi quy ở 07cb446 báo đỏ khi hook chấp nhận file stage lỗi. Sửa hook ở 21f1490 để chạy trên bản sao Git index và xác nhận cả hai ca stage một phần đều xanh. Rút AGENTS.md từ 1.366 xuống 510 từ ở aba8033 và bổ sung dòng a58c4d3 trong timeline với bằng chứng ClashChecker.
Rejected: Không dùng việc chạy gate trên nhánh PR thay cho bằng chứng trên tag final. H12 cần chạy lại bản sao sạch sau khi xác định commit nộp.

### 2026-12-30 — H12 Gắn tag final và xác minh các gate trên bản nộp
Tool: OpenAI Codex
Request: Gắn tag final cho merge commit PA05, clone mới, checkout tag, chạy đủ các gate và cập nhật checks/gates-final.txt theo đúng SHA.
Kept: Tag `final` trỏ đúng merge commit `40378c44391db45b3eae0d57bfc810a06518da21`. H11 tại `7fa24aa` vẫn có bằng chứng trong commit `9c2509c`.
Changed: Đẩy tag bằng tài khoản Trường theo yêu cầu, clone mới từ GitHub và chạy trên Node 22.22.1 với PostgreSQL 17.12 tạm. Cả hai lượt cài đặt, formatter, lint, seed lặp lại, 57/57 test server, 59/59 test client, build, S2 (exit 1 như dự kiến), 147/147 ví dụ contract và hai ca hồi quy hook đều đạt. Lưu transcript với SHA đầy đủ, rồi đồng bộ HARNESS.md và báo cáo tự chấm.
Rejected: Giữ nguyên tag sau lần chạy. Lần chạy cũ tại `7fa24aa` được ghi riêng trong lịch sử H11.

### 2026-12-30 — PA#5 Bổ sung bằng chứng gate PA#3 và PA#4
Tool: OpenAI Codex
Request: Thêm log test PA03–PA04, commit đỏ và commit sửa vào mục 2 của HARNESS.md để giảng viên dễ đối chiếu.
Kept: Giữ nguyên mức tự chấm tiêu chí 2 là 21/25, tag `final`, transcript H12 và các mục nhật ký cũ.
Changed: Bổ sung bảng bốn lần kiểm tra cục bộ từ PA#3 và PA#4. Đối chiếu log TAP, báo cáo P11, mục nhật ký PR #33 và các commit đỏ/sửa tương ứng.
Rejected: Không gán các lần chạy cục bộ PA#3–PA#4 cho lịch sử GitHub Actions của PA#5.
