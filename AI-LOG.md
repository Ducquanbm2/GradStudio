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
