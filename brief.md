# PA#3 — GradStudio Prompts (`brief.md`)

## Prompt 1 (Lập kế hoạch thực hiện T07)
Lên cho tôi
**Yêu cầu:** Chưa code vội. Hãy đọc codebase hiện tại và lập cho tôi một **bản kế hoạch triển khai chi tiết (Implementation Plan)** cho T07.

### 1. Tài liệu & code cần đọc trước khi lên plan
Hãy kiểm tra các file sau để đảm bảo kế hoạch khớp 100% với dự án:
- `AGENTS.md` (quy ước code và kiến trúc của dự án)
- `client/package.json` và `client/vite.config.js` (kiểm tra thư viện đã cài và cấu hình proxy `/api`)
- `docs/api/README.md` và `docs/api/01-auth.md` (chốt chính xác format `Authorization: Bearer <token>`, response của auth, danh sách `role`, và cấu trúc lỗi `400` theo từng field)
- `mock/server.mjs` và `mock/data/*` (kiểm tra các endpoint auth thật đang chạy trên mock server và tài khoản seed để test)

### 2. Phạm vi công việc của T07
Xây dựng lõi Frontend trong các thư mục `client/src/context/*`, `client/src/api/*`, `client/src/components/*`:
1. **`apiClient` (`client/src/api/*`)**:
   - Dùng đường dẫn tương đối `/api/...` (không hardcode host/port).
   - Tự động gắn header `Authorization: Bearer <token>` nếu có token.
   - Chuẩn hóa lỗi trả về, đặc biệt parse lỗi `400` theo từng field đúng theo contract.
   - Xử lý trường hợp `401` (token hết hạn/không hợp lệ).
2. **`AuthContext` + `AuthProvider` + `useAuth` (`client/src/context/*`)**:
   - Quản lý trạng thái user hiện tại (`user`, `role`, `token`, `isLoading`).
   - Hỗ trợ khôi phục phiên đăng nhập khi F5 (tránh bị văng ra login khi đang tải).
   - Cung cấp hàm `login` và `logout` (khi sign out phải xóa sạch state trong context và storage).
3. **`ProtectedRoute` & `Layout` theo role (`client/src/components/*`)**:
   - `ProtectedRoute`: Chưa login mà vào route bảo vệ -> chuyển sang `/login` và lưu lại đường dẫn cũ để login xong quay lại đúng route; đã login nhưng sai `role` -> từ chối truy cập.
   - `Layout`: Hiển thị khung giao diện/navigation tương ứng với từng `role` trong dự án.
4. **Các component UI trạng thái dùng chung (`client/src/components/*`)**:
   - `NotFound` (404)
   - `Loading`
   - `Error` (có nút `Retry` gọi lại action)
   - `Empty`

### 3. Định dạng kế hoạch mong muốn
Hãy trình bày plan rõ ràng gồm:
- Danh sách chính xác các file sẽ **tạo mới** hoặc **chỉnh sửa** kèm vai trò từng file.
- Thiết kế luồng dữ liệu giữa `apiClient` ↔ `AuthContext` ↔ `ProtectedRoute` ↔ `Layout`.
- Các edge case cần xử lý (F5 trang bảo vệ, lỗi 401, chuyển hướng về đúng route cũ sau login).
- Kế hoạch kiểm thử trực tiếp với Mock Server (`mock/server.mjs`) để xác nhận pass đủ tiêu chí:
  1. Chưa login vào route bảo vệ -> chuyển login rồi quay lại đúng route.
  2. Sai role -> từ chối truy cập.
  3. Sign out -> xóa sạch context.

Sau khi tôi duyệt plan này, bạn mới bắt đầu viết code.


## Prompt 2 (Cài đặt T07 theo implement_plan_T07)

Hãy bắt đầu triển khai \*\*T07\*\* theo đúng Implement_plan_T07.\
\
\### Nguyên tắc thực hiện\
1\. \*\*Đúng phạm vi & cấu trúc:\*\* Chỉ tạo/sửa các file đã thống nhất trong \`client/src/context/\*\`, \`client/src/api/\*\`, \`client/src/components/\*\` (và file router/entry liên quan nếu cần). Không sửa code của \`mock/\` hay \`docs/\`.\
2\. \*\*Tuân thủ tuyệt đối \`AGENTS.md\` và API Contract:\*\*\
&#x20;  \- Mọi API call dùng đường dẫn tương đối \`/api/...\`.\
&#x20;  \- Gắn \`Authorization: Bearer \<token>\` và parse lỗi \`400\` theo từng field khớp với \`docs/api/README.md\` và \`01-auth.md\`.\
&#x20;  \- Không hardcode dữ liệu giả vào logic production; mọi luồng auth phải chạy thật với \`mock/server.mjs\`.\
3\. \*\*Code sạch, dễ bảo trì:\*\* Xử lý đầy đủ các edge case đã nêu trong plan (trạng thái \`isLoading\` khi F5, lỗi \`401\`, lưu \`from\` location để redirect lại đúng route sau khi login, xóa sạch context + storage khi sign out).\
\
\### Kiểm tra sau khi code xong\
Sau khi hoàn tất, hãy tự chạy các bước kiểm tra sau và báo cáo kết quả cho tôi:\
1\. Chạy \`npm run build\` trong \`client/\` để đảm bảo không có lỗi biên dịch/import.\
2\. Kiểm tra lại toàn bộ 3 tiêu chí nghiệm thu với Mock Server (\`mock/server.mjs\`):\
&#x20;  \- Chưa login vào route bảo vệ -> chuyển \`/login\` rồi quay lại đúng route.\
&#x20;  \- Đã login nhưng sai \`role\` -> từ chối truy cập.\
&#x20;  \- Sign out -> xóa sạch context và storage.\
3\. Liệt kê ngắn gọn danh sách file đã tạo/sửa và hướng dẫn tôi cách test nhanh trên trình duyệt (kèm tài khoản seed tương ứng từ mock server).


## Prompt 3 (Kiểm tra sau T07 & lỗi header về trang chủ)

khi tôi xong task T07 thì có thể chạy những task nào tiếp theo nhỉ. Với lại khi tôi demo thì tôi thấy màn hình nó hơi đơn giản. Với lại khi tôi đăng nhập vào một tài khoản khách sau đó tôi ấn vào gradstudio để về màn hình chính thì nó lại đăng xuất nhỉ.

## Prompt 4 (Audit toàn diện & lập kế hoạch sửa T07)

Chưa sửa code vội. Từ lỗi tôi vừa phát hiện (bấm logo `GradStudio` về `/` thì header `PublicShell` vẫn hiện nút "Đăng nhập" dù `AuthContext` vẫn còn session), hãy **rà soát toàn bộ codebase Frontend (`client/src/`)** và lập cho tôi một **kế hoạch sửa lỗi + audit toàn diện** để đảm bảo không còn lỗi này hoặc bất kỳ lỗi tương tự nào khác.

### 1. Yêu cầu sửa lỗi cụ thể
- Đồng bộ lại header/shell giữa các route public (`/`, `/login`, 404...) và các route bảo vệ (`/review`, `/advice`, `/admin`, `/staff`) bằng cách dùng chung `Layout` hoặc cho `PublicShell` đọc trực tiếp từ `useAuth()`.
- Khi đã đăng nhập: header phải hiển thị đúng tên user, điều hướng theo `role` và nút "Đăng xuất" ở **mọi trang** (kể cả trang chủ `/` và trang lỗi `NotFound`).

### 2. Audit toàn diện các lỗi tương tự (Bắt buộc kiểm tra kỹ)
Hãy kiểm tra toàn bộ `main.jsx`, `AuthContext`, `ProtectedRoute`, `Layout`, `PublicShell`, và các trang hiện có để tìm và liệt kê mọi vấn đề thuộc các nhóm sau:
1. **Hard-code UI không đồng bộ với `useAuth()`:** Còn component/header/nút bấm nào đang render cố định trạng thái "chưa đăng nhập" hoặc "đã đăng nhập" mà không đọc từ `useAuth()` không?
2. **Luồng điều hướng khi đã đăng nhập:**
   - Nếu user **đã đăng nhập** mà cố tình vào `/login`, app có tự chuyển hướng về trang mặc định theo `role` (hoặc trang trước đó) không, hay vẫn hiện form đăng nhập?
   - Bấm vào logo `GradStudio` ở các role khác nhau (Customer, Staff, Admin) nên về `/` hay về trang chủ của role đó, và trạng thái header có giữ nguyên không?
3. **Đồng bộ khi F5 và khi Sign out:**
   - F5 ở cả route public (`/`) lẫn route bảo vệ có giữ đúng trạng thái header mà không bị nhấp nháy nút "Đăng nhập" (nhờ check `isLoading`) không?
   - Bấm "Đăng xuất" từ bất kỳ trang nào (kể cả từ `/`) có xóa sạch `AuthContext` + storage và cập nhật giao diện ngay lập tức không?
4. **Tính nhất quán của `Layout` / `NotFound` / `403`:**
   - Khi vào route không tồn tại (`*`) hoặc bị từ chối quyền (`403`), header có vẫn hiển thị đúng trạng thái đang đăng nhập và có lối quay về trang hợp lệ theo `role` không?
   - Có link điều hướng nào bị dùng thẻ `<a>` gây reload toàn trang (làm mất state tạm) thay vì `<Link>` của `react-router-dom` không?

### 3. Đầu ra mong muốn
Trình bày rõ thành 2 phần:
1. **Báo cáo Audit:** Liệt kê tất cả các điểm bất nhất/lỗi tìm thấy (ghi rõ file và dòng/component).
2. **Kế hoạch sửa (Fix Plan):** Danh sách file sẽ chỉnh sửa, cách sửa ngắn gọn, và kịch bản test lại toàn bộ luồng (Customer, Staff, Admin) trên trình duyệt.

Xuất ra file implement_plan_T07_fix.

## Prompt 5 (Sửa lỗi theo implement_plan_T07_fix)
Hãy triển khai fix lỗi theo đúng implement_plan_T07_fix. Tuân thủ đầy đủ nguyên tắt đã nêu ra phiá trên. Sau khi code xong thì nhớ chạy kiểm tra lại và liệt kê ngắn gọn danh sách file đã tạo/sửa

## Prompt 6 (Sửa 4 điểm review PR T07)

PR T07 vừa có review và cần sửa 4 điểm trước khi merge. Hãy đọc kỹ các vị trí liên quan và sửa triệt để cả 4 vấn đề sau:

1. **[P1] Xử lý lỗi xác minh phiên `/api/auth/me` & tránh gọi lại khi chuyển route**
   - File: `client/src/context/AuthContext.jsx` (quanh dòng 68–76) và các component liên quan (`ProtectedRoute`, `Layout`).
   - Sửa: Phân biệt rõ lỗi `401` với lỗi mạng/`5xx`. Chỉ gọi `clearSession` khi API trả `401` hoặc user chủ động đăng xuất.
   - Khi `/api/auth/me` lỗi `500` hoặc lỗi mạng: giữ nguyên token/storage, chuyển sang trạng thái lỗi xác minh phiên kèm nút **Retry** để gọi lại `/me`; tuyệt đối không bỏ qua guard của `ProtectedRoute`.
   - Tách `useEffect` khôi phục phiên khỏi `clearSession` (hoặc callback thay đổi theo điều hướng) để không gọi lại `/api/auth/me` mỗi lần chuyển route.

2. **[P2] Xử lý Promise rejection khi logout thất bại**
   - File: `client/src/context/AuthContext.jsx` (dòng 90–96) và `client/src/components/Layout.jsx` (dòng 31–34).
   - Sửa: Bắt lỗi (`try/catch`) khi `logoutApi` bị lỗi `500` hoặc lỗi mạng, vẫn luôn xóa phiên local trong `finally` và điều hướng về `/login` mà không để phát sinh uncaught `ApiError`.

3. **[P2] Xóa landmark `main` bị lồng ở trang 404**
   - File: `client/src/components/StateViews.jsx` (dòng 37).
   - Sửa: Bỏ `role="main"` khỏi card `NotFound` (vì `Layout.jsx` đã bọc bằng thẻ `<main>`).

4. **[P2] Khôi phục cấu trúc cũ của `AI-LOG.md`**
   - File: `AI-LOG.md` (từ dòng 63).
   - Sửa: Giữ nguyên 100% heading và nội dung lịch sử từ nhánh `pa3` (giữ nguyên `## PA#3` và các mục `###` cũ), chỉ append thêm các entry mới của T07 dưới đúng `## PA#3`.

### Kiểm tra sau khi sửa
- Chạy `npm run build` trong `client/` đảm bảo PASS.
- Xác nhận lại kịch bản với `MOCK_MODE=error`:
  1. Login ở `normal`, chuyển `error`, F5 `/` -> không bị mất phiên, hiện lỗi + Retry; bấm Retry khi về `normal` thì khôi phục lại bình thường.
  2. Login ở `normal`, chuyển `error`, bấm Đăng xuất -> xóa phiên, về `/login` và không có uncaught error trong console.
- Kiểm tra DOM trang 404 chỉ còn đúng 1 landmark `main`.
- Kiểm tra `git diff pa3 -- AI-LOG.md` chỉ có phần append mới, không sửa các dòng lịch sử cũ.


## Prompt 7 (Merge T07 và thực hiện phần Trường)

tiến hành merger vào và làm phần của mình đi

### Làm rõ về dependency giao diện

Tailwind là gì giải thích cho tôi trước

### Chấp thuận thêm Tailwind

Đồng ý thêm Tailwind vào build và ghi tài liệu


## Prompt 8 (Tiếp tục QA sau khi merge T07/G8)

tiến hành merger vào và làm phần của mình đi


## Prompt 9 (Phần Trường phải chờ người khác review và merge)

đừng tự merger, phần của mình thì làm sao xong tạo pr để người khác review để merger


## Prompt 10 (Hoàn tác lần merge G8 để chờ đồng đội review)

G8/PR #4 đã merge trước chỉ dẫn mới của bạn. Sau chỉ dẫn đó, mình chưa merge thêm PR nào; `main` giữ nguyên. cái này hoàn lại để chỉ tạo pr để người khác duyệt được không vì nhóm trưởng quy định ch dducojw review thì k dc merger


## Prompt 11 (Cho phép merge riêng PR hoàn tác G8)

tự merger cái 10 đó để về trạng thái cũ đi


## Prompt 12 (Review chất lượng PR G8 thay thế)

review xem cái pr11 đủ chất lượng vfa đúng yêu cầu chưa

### Lựa chọn về kiểm tra HTML

Dùng bằng chứng Nu đã lưu, không gửi HTML ra ngoài
## Prompt 13 (Cải tiến PR G8 sau review)

tiến hành đánh pr và cải tiến code cho tòan diện và đúng đầy đủ đi


## Prompt 14 (Đóng PR11, hoàn thiện rồi tạo PR thay thế)

đóng pr 11 đi, rồi cải tiến sao cho tối ưu và tốt nhất để hoàn thành task rồi mới push lên tạo pr lại

## Prompt 15 (Tiếp tục hoàn thiện sau khi đổi tài khoản)

tôi đã đổi tài khoản, hãy tiếp tục làm cho xong đi

## Prompt 16 (Lập kế hoạch T08 — G1 và G2)

Tôi sắp triển khai task \*\*T08 (GĐ 2 · Customer — Màn G1, G2)\*\* trên nhánh \`feat/quan-g1-g2\`.\
\
\*\*Yêu cầu:\*\* Chưa code vội. Hãy đọc codebase hiện tại và lập cho tôi một \*\*bản kế hoạch triển khai chi tiết (Implementation Plan)\*\* cho T08.\
\
\### 1. Tài liệu & code cần đọc trước khi lên plan\
Hãy kiểm tra kỹ các file sau để đảm bảo kế hoạch khớp 100% với dự án:\
\- \`AGENTS.md\` (quy ước code, semantics/accessibility, và quy tắc ghi \`AI-LOG.md\` — chỉ append dưới \`## PA#3\`, không sửa heading lịch sử).\
\- \`docs/api/README.md\`, \`docs/api/01-auth.md\`, \`docs/api/02-catalogue.md\` (chốt chính xác endpoint, field, response shape cho catalogue dịch vụ, extras, ảnh mẫu, reviews và auth).\
\- \`mock/server.mjs\` và \`mock/data/\*\` (kiểm tra dữ liệu seed catalogue, reviews, demo accounts và hành vi của 4 chế độ \`MOCK_MODE\`: \`normal\`, \`slow\`, \`error\`, \`empty\`).\
\- Core FE từ T07 trong \`client/src/context/\*\`, \`client/src/api/\*\`, \`client/src/components/\*\` và router trong \`client/src/main.jsx\` (tận dụng tối đa \`apiClient\`, \`useAuth\`, \`Layout\`, \`Loading\`, \`Error+Retry\`, \`Empty\`).\
\
\### 2. Phạm vi công việc của T08\
Tập trung vào \`client/src/screens/Home.jsx\` và \`client/src/screens/Login.jsx\` (cùng các file router/api liên quan nếu cần):\
1\. \*\*Màn G1 (\`Home.jsx\`):\*\*\
&#x20;  \- Hiển thị Home + Catalogue dịch vụ, extras, ảnh mẫu, và reviews \*\*lấy hoàn toàn từ API\*\* (tuyệt đối \*\*không hardcode\*\* dữ liệu catalogue/reviews).\
&#x20;  \- Xem công khai \*\*không cần đăng nhập\*\* (nhưng vẫn đồng bộ header/CTA hợp lý khi người dùng đã đăng nhập).\
&#x20;  \- Xử lý mượt mà cả \*\*4 \`MOCK_MODE\`\*\* (\`normal\`, \`slow\` -> hiện \`Loading\`, \`error\` -> hiện \`Error + Retry\` không cần reload trang, \`empty\` -> hiện \`Empty\`).\
2\. \*\*Màn G2 (\`Login.jsx\`):\*\*\
&#x20;  \- Hỗ trợ đăng nhập (gồm cả quick sign-in / gợi ý các \*\*demo accounts\*\* của các role từ seed để dễ test).\
&#x20;  \- Đăng nhập xong: nếu có \`from\` từ \`ProtectedRoute\` thì quay lại đúng route đó; nếu vào trực tiếp \`/login\` thì tự điều hướng về \*\*home mặc định của role\*\* tương ứng.\
&#x20;  \- Đảm bảo luồng \*\*Sign-out\*\* hoạt động sạch sẽ (không uncaught error) và form login hiển thị rõ lỗi \`400\`/\`401\` theo contract, chống double submit khi đang gửi request (\`MOCK_MODE=slow\`).\
\
\### 3. Định dạng kế hoạch mong muốn\
Trình bày plan rõ ràng gồm:\
\- Danh sách file sẽ \*\*tạo mới\*\* hoặc \*\*chỉnh sửa\*\* kèm vai trò từng file.\
\- Danh sách các API endpoint sẽ gọi ở G1 và G2 + cách map dữ liệu từ response.\
\- Cách xử lý 4 \`MOCK_MODE\` (đặc biệt là Retry không reload trang ở \`error\` và trạng thái rỗng ở \`empty\`) và đảm bảo chuẩn HTML semantics (không lồng thẻ \`main\`, không tràn ngang ở 360/768/1280).\
\- Kịch bản kiểm thử trực tiếp với \`mock/server.mjs\` trên trình duyệt.\
\
Có thể đề xuất thêm nếu có gì hay. Viết ra một file implement_plan_T08.md nhé. Đừng vội cài đặt

## Prompt 17 (Triển khai T08 — G1 và G2)

Tôi duyệt `implement_plan_T08.md`. Hãy bắt đầu triển khai **T08 (GĐ 2 · Customer · G1, G2)** trên nhánh `feat/quan-g1-g2` theo đúng kế hoạch, kèm các quy tắc chốt sau:

### 1. Quy tắc về Styling & Dependency (Bắt buộc)
- **Không cài đặt Tailwind CSS** và **không chỉnh sửa `package.json`, `package-lock.json`, hay `vite.config.js`** (vì nhánh T13 của thành viên khác đang đảm nhận phần cài Tailwind để tránh conflict).
- Dùng trực tiếp `client/src/styles.css` hiện có để style cho G1 (`Home.jsx`) và G2 (`Login.jsx`). Đặt tên class rõ ràng, gọn gàng (tránh đè style toàn cục quá rộng) để sau khi merge Tailwind từ `pa3` vào sẽ không bị vỡ giao diện.

### 2. Phạm vi triển khai
- Tập trung hoàn thiện 100% phần cốt lõi G1, G2, helper `authRouting`, sửa nhỏ `StateViews` (heading level), `ProtectedRoute` và `AuthContext` (tách logout chủ động khỏi `from`) đúng như trong plan.
- **Bỏ qua** phần "Đề xuất bổ sung" ở cuối plan (chưa cần làm nút hiện/ẩn mật khẩu hay bộ lọc dịch vụ trong lượt này).
- Tuyệt đối không sửa `docs/api/` hoặc `mock/`.
- Khi cập nhật `AI-LOG.md` và `brief.md`, chỉ append vào cuối đúng mục quy định, giữ nguyên toàn bộ heading và nội dung lịch sử cũ.

### 3. Kiểm tra sau khi code xong
Sau khi hoàn tất, hãy tự chạy các bước sau và báo cáo ngắn gọn kết quả:
1. Chạy `node --test client/src/utils/authRouting.test.js` đảm bảo PASS.
2. Chạy `npm run build` trong `client/` đảm bảo PASS, không lỗi biên dịch.
3. Chạy `git diff -- docs/api mock client/package.json client/package-lock.json` xác nhận không có thay đổi ngoài phạm vi.
4. Liệt kê danh sách file đã tạo/sửa và hướng dẫn ngắn cách test nhanh G1/G2 với 4 `MOCK_MODE`.

## Prompt 18 (Review và merge PR #12 và PR #13 vào pa3)

Hãy review rồi merge 2 pr vào nhánh PA#3 giúp tôi. Đặc biệt để ý chỗ cái đặt tailwind nhé

## Prompt 19 (Kiểm tra tiến độ nhóm để tiếp tục T14)

kiểm tra tình hình xem các người khác đã làm đủ chưa để hoàn thành nốt phần việc của mình

## Prompt 20 (Kiểm tra tiến độ pa3 và triển khai Task T10 — G3, G6 Customer Chat)

## Prompt 21 (Lập kế hoạch T09 — G7, G9 và Payment)

Tôi sắp triển khai task \*\*T09 (GĐ 2 · Customer · G7, G9 · Payment)\*\* trên nhánh \`feat/quan-g7-g9-payment\` (tách từ \`pa3\`).\
\
\*\*Yêu cầu:\*\* Chưa code vội. Hãy đọc codebase hiện tại và lập cho tôi một \*\*bản kế hoạch triển khai chi tiết (Implementation Plan)\*\* cho T09.\
\
\### 1. Tài liệu & code cần đọc trước khi lên plan\
Hãy kiểm tra kỹ các file sau để đảm bảo kế hoạch khớp 100% với dự án:\
\- \`AGENTS.md\` và \`FRONTEND.md\` (quy ước code, semantics/accessibility, và quy tắc ghi \`AI-LOG.md\` — chỉ append dưới \`## PA#3\`, giữ nguyên heading lịch sử).\
\- \`docs/api/README.md\`, \`05-bookings.md\`, \`06-payments.md\`, \`09-notifications.md\` (chốt chính xác endpoint, state machine của booking, cấu trúc reminders/email status, payment 30%/70%, chọn ảnh tối đa 30 ảnh, nhận ảnh -> Hoàn thành, và mã lỗi \`400\`/\`409\`).\
\- \`mock/server.mjs\` và \`mock/data/seed.mjs\` (kiểm tra dữ liệu seed các booking của khách hàng, ảnh preview, reminders, và hành vi của 4 \`MOCK_MODE\`).\
\- Code FE hiện có trong \`client/src/main.jsx\`, \`client/src/api/\*\`, \`client/src/context/AuthContext.jsx\`, \`client/src/components/\*\`, \`client/src/utils/authRouting.js\` (tận dụng \`apiClient\`, \`useAuth\`, \`ProtectedRoute\`, \`Layout\`, \`StateViews\`, và kiểm tra xem \`pa3\` hiện tại đã có Tailwind chưa — \*\*không tự ý cài thêm package mới\*\*).\
\
\### 2. Phạm vi công việc của T09\
Xây dựng 3 màn hình trong \`client/src/screens/\` (cùng các file API/hook/router liên quan):\
1\. \*\*Màn G7 (\`client/src/screens/MyBookings.jsx\`):\*\*\
&#x20;  \- Hiển thị danh sách \*\*Lịch chụp của tôi\*\* lấy từ API, kèm trạng thái booking, thanh toán, \*\*reminders + email status\*\*.\
&#x20;  \- Điều hướng mượt sang \*\*Test Payment Gateway\*\* (thanh toán cọc 30% hoặc 70% còn lại tùy trạng thái) và sang \*\*BookingGallery\*\* (G9).\
2\. \*\*Route Test Payment Gateway (\`client/src/screens/TestPayment.jsx\`):\*\*\
&#x20;  \- Mô phỏng cổng thanh toán với 2 kịch bản \*\*Thành công / Thất bại\*\* gọi đúng API contract.\
&#x20;  \- \*\*Tiêu chí bắt buộc:\*\* Nếu người dùng \*\*mở trực tiếp URL\*\* (hoặc vào Test Payment trước khi qua G7, thiếu query/state, hoặc bookingId không hợp lệ/không cần thanh toán) → phải hiển thị \*\*thông báo rõ ràng kèm lối quay về\*\*, tuyệt đối \*\*không trắng trang\*\* hay crash.\
3\. \*\*Màn G9 (\`client/src/screens/BookingGallery.jsx\`):\*\*\
&#x20;  \- Hiển thị gallery ảnh preview của booking từ API.\
&#x20;  \- Cho phép \*\*chọn tối đa 30 ảnh\*\* (hiển thị bộ đếm \`X/30\`, chặn/báo rõ khi vượt quá 30 và đồng bộ theo contract).\
&#x20;  \- Hỗ trợ luồng \*\*trả 70% còn lại\*\* (qua Test Payment) và bấm \*\*Nhận ảnh -> Hoàn thành\*\* (cập nhật trạng thái ngay từ response API, chống double submit).\
\
\### 3. Yêu cầu kỹ thuật & định dạng kế hoạch\
Trình bày plan rõ ràng gồm:\
\- Danh sách file sẽ \*\*tạo mới\*\* hoặc \*\*chỉnh sửa\*\* (kể cả cập nhật route trong \`client/src/main.jsx\`, điều hướng ở \`Layout\`/\`authRouting\` nếu cần).\
\- Danh sách chính xác các API endpoint sẽ gọi ở G7, TestPayment, G9 + cách map dữ liệu và xử lý lỗi (\`400\`/\`401\`/\`403\`/\`404\`/\`409\`/\`500\`).\
\- Cách xử lý các edge case: mở trực tiếp URL \`/bookings/...\`, \`/test-payment\` khi chưa qua G7, F5 tại từng màn, chọn quá 30 ảnh, chống double submit, và xử lý đủ \*\*4 \`MOCK_MODE\`\*\* (\`normal\`, \`slow\`, \`error\` + Retry không reload trang, \`empty\`).\
\- Đảm bảo chuẩn HTML semantics (1 \`\<main>\`, 1 \`\<h1>\` mỗi màn) và responsive không tràn ngang ở 360/768/1280px.\
\- Kịch bản kiểm thử trực tiếp với \`mock/server.mjs\` trên trình duyệt.\
\
Viết implement_plan_T09 cho tôi nhé.

## Prompt 22 (Triển khai T09 — G7, G9 và Payment)

Thực hiện implement_plan_T09. Và tuần thủ các quy tắc ở trên nhé

## Prompt 23 (Sửa lỗi treo và fail bộ test trình duyệt T09)

Background task chạy `client/tests/browser/*.test.mjs` vừa bị treo suốt 1 tiếng sau dòng 14 (test 1 `T09 customer G7, TestPayment, and G9 full flows in normal mode` bị FAIL, test 2 PASS rồi treo không thoát).

Hãy làm 3 việc:
1. Kiểm tra lại file `client/tests/browser/customer-payment.test.mjs`, đảm bảo luôn đóng sạch (close/kill) browser, mock server và vite preview trong khối `finally` hoặc `after` để `node --test` không bị treo tiến trình.
2. Chạy riêng `node --test client/tests/browser/customer-payment.test.mjs` để xem chi tiết lỗi của test 1 rồi sửa lỗi đó.
3. Sau khi pass, kiểm tra lại `npm run build` trong `client/` và báo cáo kết quả cho tôi.
## Prompt 24 (Kiểm tra tiến độ pa3 và triển khai Task T10 — G3, G6 Customer Chat)

oke tôi đã tự làm tay thấy khá ổn rồi, bạn hãy kiểm tra lại lần nữa giúp tôi để tiếp tục làm task của mình

Oke bắt đầu làm đi, nhớ sau khi làm xong phải tự review và báo cáo lại những gì đã thực hiện cho tôi để tránh sai sót

## Prompt 25 (Triển khai Task T11 — G4 Admin Inbox, G5 Clash Check và G6 Admin Tạo Booking)

Đã merge t10 rồi, tiếp tục t11 thôi

## Prompt 26 (Review T14 và không tự merge)

review lại xem nãy giờ luna làm gì rồi tiến hành chỉnh sửa cải tiến nếu cần sau đó tiến hành làm tiếp, kh dc tự ý merger gì nhé

## Prompt 27 (Triển khai Task T12 — G10 Admin Bookings và G11 Superadmin Panel)

oke merged, tiếp tục thôi nào

## Prompt 28 (Tiếp tục phần QA có thể làm)

tiến hành lên kế hoạch sau đó làm các phần có thể làm đi

## Prompt 29 (Lập kế hoạch phối hợp runner, G10 và T14)

| Thành viên       | Việc cần làm tiếp                                                                                                                                              |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Quân**         | Sửa lệnh browser test trong PR #18 để chạy tuần tự bằng `--test-concurrency=1`, tránh tranh chấp cổng. Chạy lại, bổ sung kết quả vào PR và nhờ đồng đội review |
| **Việt**         | Sửa G10: sau khi hủy booking, loại booking khỏi danh sách lọc “Đã đặt lịch” và cập nhật số lượng ngay. Tạo PR sửa lỗi riêng để review                          |
| **Trường — bạn** | Kiểm tra lại hai bản sửa; sau khi T09 tích hợp, chạy nghiệm thu G1–G11 trên `pa3`, hoàn tất HTML/Nu và cập nhật PR #5                                          |

&#x20;tiến hành lên kế hoạch chi tiết để triển 3 cái này luôn đi


## Prompt 30 (Triển khai ba phần Quân, Việt và Trường)

tiến hành thực hiện cho cả 3 người theo kế hoạch đi

## Prompt 31 (Triển khai Task T11 — G4 Admin Inbox, G5 Clash Check và G6 Admin Tạo Booking)

Đã merge t10 rồi, tiếp tục t11 thôi

## Prompt 32 (Triển khai Task T12 — G10 Admin Bookings và G11 Superadmin Panel)

oke merged, tiếp tục thôi nào


## Prompt 33 (Triển khai runner T09, G10 và QA T14)

tiến hành thực hiện cho cả 3 người theo kế hoạch đi


## Prompt 34 (Triển khai sửa G10 theo kế hoạch)

tiến hành thực hiện cho cả 3 người theo kế hoạch đi


## Prompt 35 (Merge PR #18 và PR #19 vào nhánh `pa3`)

Hãy merge 2 pr #18 #19 vào pa3


## Prompt 36 (Hoàn tất nghiệm thu T14 và mở PR mới)

tiến hành kiểm tra xem task này đã hoàn thành chưa, nếu chưa thì làm tiếp cho xong sau đó mở pr

## Prompt 37 (Kiểm tra tiến độ và hoàn thiện T15 nộp bài)

Kiểm tra thử tiến độ PA#3 nhóm tôi làm tới đâu rồi. Để nộp thì tiếp theo phải làm những gì nhỉ

Okee bạn hãy làm đi, hoàn thành hết giúp tôi

(Làm rõ thêm: nhóm chỉ bám theo brief và rubric gốc, chưa dựa vào post PO ngoài nào; cập nhật `FRONTEND.md`, `SELF_ASSESSMENT_REPORT.md`, `AI-LOG.md`, `brief.md`, kiểm tra/build lại, commit lên `pa3` rồi merge `pa3` -> `main` và tạo file `.zip` nộp luôn.)
