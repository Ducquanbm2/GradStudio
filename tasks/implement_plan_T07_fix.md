# Báo cáo Audit & Kế hoạch sửa lỗi T07 (Core Auth, Layout & Routing)

Ngày lập: 2026-12-01  
Phạm vi rà soát: `client/src/main.jsx`, `client/src/components/Layout.jsx`, `client/src/components/ProtectedRoute.jsx`, `client/src/components/LoginPage.jsx`, `client/src/components/StateViews.jsx`, `client/src/context/AuthContext.jsx`, `client/src/screens/*`.

---

## 1. Báo cáo Audit

### Nhóm 1: Hard-code UI không đồng bộ với `useAuth()`
1. **`PublicShell` luôn hiện nút "Đăng nhập" dù đã có session**
   - **Vị trí:** `client/src/main.jsx` (dòng 22–43).
   - **Hiện trạng:** `PublicShell` render cứng `<Link className="button" to="/login">Đăng nhập</Link>` (dòng 31) mà không đọc `useAuth()`.
   - **Hệ quả:** Khi user đã đăng nhập (ví dụ Linh) và bấm logo `GradStudio` để về `/`, header chuyển sang `PublicShell` và chỉ hiện nút "Đăng nhập" — tạo cảm giác bị đăng xuất dù `AuthContext` vẫn giữ token/user.

### Nhóm 2: Luồng điều hướng khi đã đăng nhập
2. **`/login` không tự chuyển hướng khi user đã đăng nhập**
   - **Vị trí:** `client/src/components/LoginPage.jsx` (dòng 33–43).
   - **Hiện trạng:** `LoginPage` chỉ kiểm tra `if (isLoading)` (dòng 42), không kiểm tra `isAuthenticated` / `user`.
   - **Hệ quả:** Nếu user đã đăng nhập mà truy cập trực tiếp `/login`, form đăng nhập vẫn hiển thị bình thường thay vì tự chuyển hướng về trang mặc định theo `role` (hoặc `state.from`).
3. **Bấm logo `GradStudio` ở các role**
   - **Vị trí:** `client/src/components/Layout.jsx` (dòng 42) và `client/src/main.jsx` (dòng 27).
   - **Hiện trạng:** Logo trỏ về `/`. Khi `PublicShell` và `Layout` được đồng bộ (hoặc dùng chung `Layout`), việc về `/` từ mọi role (Customer, Staff, Admin, Superadmin) là hợp lệ vì `/` là trang dịch vụ công khai, miễn là header vẫn giữ nguyên trạng thái đã đăng nhập và có nút điều hướng nhanh về khu vực của role đó (ví dụ: `Lịch chụp của tôi`, `Công việc của tôi`, `Tư vấn và lịch`, `Quản trị hệ thống`).

### Nhóm 3: Đồng bộ khi F5 và khi Sign out
4. **F5 tại route public (`/`) có thể nhấp nháy nút "Đăng nhập"**
   - **Vị trí:** `client/src/main.jsx` (`PublicShell`, dòng 22–43).
   - **Hiện trạng:** `PublicShell` không kiểm tra `isLoading` từ `useAuth()`. Trong lúc `AuthProvider` đang gọi `getMeApi()` để xác minh token trong `localStorage`, `PublicShell` (nếu có đọc `isAuthenticated`) sẽ thấy `isAuthenticated === false` ở nhịp render đầu tiên và nhấp nháy nút "Đăng nhập" trước khi chuyển sang tên user.
5. **Sign out từ bất kỳ trang nào**
   - **Vị trí:** `client/src/context/AuthContext.jsx` (`logout`, dòng 90–96; `clearSession`, dòng 25–43).
   - **Hiện trạng:** `logout()` gọi `logoutApi()` rồi gọi `clearSession(true)`, xóa `token`/`user` trong state và `localStorage`, sau đó `navigate('/login', { replace: true })`. Luồng này hoạt động đúng nếu mọi trang đều dùng chung header đọc từ `useAuth()`.

### Nhóm 4: Tính nhất quán của `Layout` / `NotFound` / `403` và thẻ `<a>`
6. **Trang `404` (`NotFound`) không có `Layout` (mất header/footer)**
   - **Vị trí:** `client/src/main.jsx` (dòng 108).
   - **Hiện trạng:** `<Route path="*" element={<NotFound />} />` nằm ngoài cả `PublicShell` lẫn `Layout`.
   - **Hệ quả:** Khi vào đường dẫn không tồn tại, trang chỉ hiện card lỗi trơ trọi, không có header, không thấy trạng thái đang đăng nhập và không có menu quay về khu vực của role.
7. **Trang `403` trong `ProtectedRoute` thiếu nút quay về trang hợp lệ theo `role`**
   - **Vị trí:** `client/src/components/ProtectedRoute.jsx` (dòng 28–36).
   - **Hiện trạng:** Khi `roles && !roles.includes(role)`, component render thông báo `403 Không có quyền truy cập` nằm trong `ProtectedRoute` (bên ngoài `Layout`), nên:
     - Mất luôn header/footer của `Layout` (không thấy tên user, không có nút Đăng xuất trên header).
     - Không có nút/link quay về trang mặc định của `role` hiện tại.
8. **Vẫn còn thẻ `<a href="...">` gây reload toàn trang (hoặc dùng hash cũ `#/...`)**
   - **Vị trí:**
     - `client/src/components/StateViews.jsx` (dòng 39): `<a className="button" href="/">Về trang chủ</a>` — gây full-page reload khi bấm từ `NotFound`.
     - `client/src/screens/Advice.jsx` (dòng 61): `<a className="button" href="#/review">Tạo booking ...</a>` — dùng hash route cũ của PA#2.
     - `client/src/screens/Services.jsx` (dòng 50): `<a className="button" href="#/advice">Admin studio · Mở hội thoại...</a>` — dùng hash route cũ của PA#2.

---

## 2. Kế hoạch sửa (Fix Plan)

### Danh sách file sẽ chỉnh sửa và cách sửa

1. **`client/src/components/Layout.jsx`**
   - Cho `Layout` đọc `{ isAuthenticated, isLoading, user, logout } = useAuth()`.
   - Khi `isLoading === true`: không render nút "Đăng nhập" để tránh nhấp nháy khi F5 (có thể hiển thị trạng thái chờ gọn nhẹ ở vùng nav).
   - Khi `isAuthenticated === true`: hiển thị `navItems` theo `user.role`, badge `user.name · roleLabels[user.role]`, và nút `Đăng xuất`.
   - Khi `isAuthenticated === false`: hiển thị `<Link className="button" to="/login">Đăng nhập</Link>`.

2. **`client/src/main.jsx`**
   - Xóa `PublicShell` (không còn cần shell riêng bị hard-code).
   - Bọc các route public (`/`, `/login`) và route `*` (`NotFound`) bằng `<Route element={<Layout />}>` để mọi trang đều dùng chung một `Layout` duy nhất.
   - Đưa `<Route element={<Layout />}>` ra bọc bên ngoài `ProtectedRoute` (hoặc giữ `Layout` bọc ngoài cùng cho cả public, protected và `*`) để ngay cả khi `ProtectedRoute` trả về màn `403`, người dùng vẫn thấy đầy đủ header/footer và nút `Đăng xuất`.

3. **`client/src/components/LoginPage.jsx`**
   - Lấy thêm `isAuthenticated`, `role` từ `useAuth()`.
   - Nếu `!isLoading && isAuthenticated`, tự động `<Navigate to={getReturnPath(location.state?.from, role)} replace />` để không hiện form đăng nhập khi đã có session.

4. **`client/src/components/ProtectedRoute.jsx`**
   - Ở trạng thái `403` (`roles && !roles.includes(role)`), bổ sung nút `<Link className="button" to={defaultRouteByRole[role] || '/'}>Về khu vực của tôi</Link>` (dùng chung mapping route mặc định theo role) để user có lối thoát rõ ràng.

5. **`client/src/components/StateViews.jsx` (và các màn hình có thẻ `<a>` cũ)**
   - Đổi `<a className="button" href="/">Về trang chủ</a>` trong `NotFound` (`StateViews.jsx`) thành `<Link className="button" to="/">Về trang chủ</Link>`.
   - (Khuyến nghị) Đổi `<a href="#/review">` ở `Advice.jsx` và `<a href="#/advice">` ở `Services.jsx` sang `<Link to="/review">` và `<Link to="/advice">` để đồng bộ `BrowserRouter`, không phụ thuộc `LegacyHashRedirect`.

---

### Kịch bản kiểm tra trên trình duyệt (Verification Plan)

Thực hiện trên `npm run build` + `npx vite preview` (hoặc `npm run dev` kèm `mock/server.mjs` đang chạy):

1. **Luồng Customer (`linh@gradstudio.test` / `linh-demo`):**
   - Đăng nhập thành công -> vào `/review`, header hiện `Lịch chụp của tôi | Linh · Khách hàng | Đăng xuất`.
   - Bấm logo `GradStudio` về `/` -> header **vẫn giữ nguyên** `Lịch chụp của tôi | Linh · Khách hàng | Đăng xuất` (không hiện nút "Đăng nhập").
   - F5 tại `/` -> không nhấp nháy nút "Đăng nhập", vẫn giữ trạng thái đã đăng nhập.
   - Truy cập `/login` -> tự động chuyển hướng về `/review`.
   - Truy cập `/duong-dan-sai` (404) -> vẫn có header đang đăng nhập; bấm `Về trang chủ` không reload trang.
   - Truy cập `/admin` (403) -> hiện thông báo 403 trong `Layout` đầy đủ header, có nút quay về `/review`.
   - Bấm `Đăng xuất` từ `/` -> xóa session, chuyển về `/login`, header đổi thành nút `Đăng nhập`.

2. **Luồng Staff (`mai@gradstudio.test` / `mai-demo`):**
   - Đăng nhập -> vào `/staff`.
   - Bấm logo `GradStudio` về `/` -> header vẫn hiện `Công việc của tôi | Mai · Nhân sự | Đăng xuất`.
   - Truy cập `/review` hoặc `/admin` -> hiện `403` có header đầy đủ và nút quay về `/staff`.

3. **Luồng Admin (`thao@gradstudio.test` / `thao-demo`) & Superadmin (`superadmin@gradstudio.test` / `superadmin-demo`):**
   - Đăng nhập Admin -> vào `/advice`, bấm logo `GradStudio` về `/` vẫn giữ nav `Tư vấn và lịch | Khu vực Admin | Thảo · Admin | Đăng xuất`.
   - Truy cập `/superadmin` bằng tài khoản Admin -> hiện `403` có nút quay về `/advice`.
   - Đăng xuất, đăng nhập Superadmin -> vào `/superadmin`, kiểm tra tương tự khi về `/` và vào `/login`.
