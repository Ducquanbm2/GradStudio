# Implementation Plan — T07: Core Auth, API Client, ProtectedRoute & Layout

## 1. Mục tiêu
Xây dựng lớp lõi Frontend cho GradStudio (PA#3) trong `client/src/` để các màn hình tính năng (G1–G11) dùng chung:
- `apiClient` (`client/src/api/*`)
- `AuthContext`, `AuthProvider`, `useAuth` (`client/src/context/*`)
- `ProtectedRoute`, `Layout`, và các component trạng thái dùng chung `Loading`, `ErrorState`, `EmptyState`, `NotFound` (`client/src/components/*`)

## 2. Hiện trạng & Ràng buộc từ Contract
- **`client/package.json`:** Đã có `react` (`19.2.7`), `react-dom` (`19.2.7`), `react-router-dom` (`^7.18.7`).
- **`client/vite.config.js`:** Đã proxy `/api` → `http://localhost:3001` cho cả `server.proxy` và `preview.proxy`.
- **Contract (`docs/api/01-auth.md` & `docs/api/README.md`):**
  - `POST /api/auth/login` → `{ token, user: { id, name, email, role, specialty } }`
  - `GET /api/auth/me` → `{ user }` (header `Authorization: Bearer <token>`)
  - `POST /api/auth/logout` → `{ ok: true, message }` (header `Authorization: Bearer <token>`)
  - 4 roles: `customer`, `staff`, `admin`, `superadmin`
  - Chuẩn lỗi thống nhất: `{ error: { code, message, fields } }` (`400` có `fields` theo từng input; `401/403/404/409/500` có `fields: {}`).

## 3. Danh sách file sẽ tạo mới / chỉnh sửa

### Tạo mới
1. **`client/src/api/client.js`**
   - Wrapper quanh `fetch` dùng đường dẫn tương đối `/api/...`.
   - Tự động gắn `Authorization: Bearer <token>` nếu có token.
   - Chuẩn hóa lỗi thành `ApiError` (`status`, `code`, `message`, `fields`) để form `react-hook-form` map được `error.fields` ở HTTP `400`.
   - Kích hoạt callback `onUnauthorized` khi gặp `401` (ngoại trừ `POST /api/auth/login`).
2. **`client/src/api/auth.js`**
   - `loginApi({ email, password })`
   - `getMeApi()`
   - `logoutApi()`
3. **`client/src/context/AuthContext.jsx`**
   - Cung cấp `AuthContext`, `AuthProvider`, `useAuth()`.
   - State: `user`, `token`, `role`, `isLoading`, `isAuthenticated`.
   - Tự khôi phục phiên khi F5 bằng `GET /api/auth/me`.
   - Hàm `login` và `logout` (xóa sạch state trong context và `localStorage`).
4. **`client/src/components/ProtectedRoute.jsx`**
   - `isLoading === true` → render `<Loading />`.
   - Chưa đăng nhập → `<Navigate to="/login" state={{ from: location }} replace />`.
   - Sai `role` → hiển thị trạng thái từ chối truy cập (`403`).
5. **`client/src/components/Layout.jsx`**
   - Khung semantic (`header`, `nav`, `main`, `footer`), responsive `360px / 768px / 1280px`, tap target `>= 44px`.
   - Menu điều hướng theo `role` và nút **Đăng xuất**.
6. **`client/src/components/StateViews.jsx`**
   - `Loading`: trạng thái đang tải.
   - `ErrorState`: hiển thị `message` + nút **Thử lại (Retry)**.
   - `EmptyState`: thông báo dữ liệu trống.
   - `NotFound`: màn hình `404` cho route không tồn tại.

### Chỉnh sửa
7. **`client/src/main.jsx`**
   - Bọc `<BrowserRouter>` và `<AuthProvider>`, khai báo route `/login`, các route bảo vệ mẫu theo role và `*` → `<NotFound />` để kiểm thử T07.

## 4. Luồng dữ liệu (`apiClient` ↔ `AuthContext` ↔ `ProtectedRoute` ↔ `Layout`)

```text
[AuthProvider]
   ├── Đăng ký tokenGetter & onUnauthorized cho apiClient
   ├── Khi mount (F5): đọc token từ localStorage → nếu có, gọi GET /api/auth/me
   │      ├── 200 OK → setUser(user), isLoading = false
   │      └── 401    → xóa token & user, isLoading = false
   ├── login(): gọi POST /api/auth/login → lưu token vào localStorage + setUser/setToken
   └── logout(): gọi POST /api/auth/logout (best-effort) → xóa sạch token & user ở state + localStorage

[ProtectedRoute] (đọc useAuth())
   ├── isLoading === true → render <Loading />
   ├── !isAuthenticated   → redirect /login (kèm state.from = location hiện tại)
   ├── sai role           → render màn hình 403 Không có quyền truy cập
   └── hợp lệ             → render <Outlet /> (bên trong <Layout />)

[Layout] (đọc useAuth())
   └── Render nav links theo user.role + tên user + nút Đăng xuất
```

## 5. Các Edge Case cần xử lý
- **F5 trên trang bảo vệ:** Giữ `isLoading = true` cho đến khi `GET /api/auth/me` hoàn tất để `ProtectedRoute` hiển thị `<Loading />`, không bị văng nhầm về `/login`.
- **Lỗi `401` giữa phiên:** `apiClient` gọi `onUnauthorized` (trừ `POST /api/auth/login`), `AuthContext` xóa sạch `user` + `token`, tự đẩy về `/login`.
- **Quay lại đúng route cũ sau login:** `ProtectedRoute` truyền `state={{ from: location }}`; sau khi `login()` thành công sẽ điều hướng về `location.state?.from?.pathname` (hoặc trang chủ mặc định theo `role`).
- **Tránh duplicate request:** Vô hiệu hóa nút submit / Retry khi đang tải.

## 6. Kế hoạch kiểm thử với Mock Server (`mock/server.mjs`)
1. Chạy `node mock/server.mjs` (port `3001`) và `npm run dev` trong `client/`.
2. **Chưa login vào route bảo vệ:** Truy cập trực tiếp route bảo vệ → chuyển sang `/login`; đăng nhập đúng role → quay lại đúng route cũ.
3. **F5 trên route bảo vệ:** Nhấn F5 khi đã đăng nhập → giữ nguyên route, không văng về `/login`.
4. **Sai role:** Đăng nhập `customer` (`linh@gradstudio.test`) vào route `admin`/`superadmin` → hiển thị từ chối truy cập (`403`).
5. **Sign out:** Bấm **Đăng xuất** → xóa sạch `AuthContext` và `localStorage`, chuyển về `/login`, vào lại route bảo vệ bị chặn.
6. **Lỗi `400` / `401`:** Nhập sai email format → nhận `400` với `error.fields`; nhập sai mật khẩu → nhận `401` với `error.message` tiếng Việt.
