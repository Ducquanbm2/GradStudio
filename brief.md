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
