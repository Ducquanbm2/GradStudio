# GradStudio PA#3 — Frontend handoff

Tài liệu cập nhật theo tiến độ triển khai **T08 (G1 · Home/Catalogue công khai và G2 · Đăng nhập/Điều hướng)** trên nền lõi **T07**. Một số màn nghiệp vụ chi tiết (chat/đặt lịch, thanh toán, gallery, staff/admin/superadmin đầy đủ) thuộc các task tiếp theo; bản `FRONTEND.md` đủ bảy mục sẽ được hoàn thiện ở T15.

## Demo accounts

Tài khoản giả dùng riêng cho mock, thống nhất với `docs/api/01-auth.md`.

| Name in examples | Role | E-mail | Password |
|---|---|---|---|
| linh | customer | linh@gradstudio.test | linh-demo |
| thao | admin | thao@gradstudio.test | thao-demo |
| mai | staff | mai@gradstudio.test | mai-demo |
| tuan | staff | tuan@gradstudio.test | tuan-demo |
| superadmin | superadmin | superadmin@gradstudio.test | superadmin-demo |

> Quy tắc: không có nút đổi nhanh vai trò khi đã đăng nhập; muốn đổi vai trò cần đăng xuất rồi đăng nhập lại bằng tài khoản tương ứng. Trên màn `/login`, phần gợi ý chỉ điền sẵn email/mật khẩu vào form cho thao tác gửi thông thường.

## Routes hiện có và phân quyền

| Đường dẫn | Màn hình | Quyền truy cập | Ghi chú |
|---|---|---|---|
| `/` | `Home` (G1) | Công khai (`public`) | Tải `GET /api/catalogue` không cần đăng nhập; hiển thị CTA theo vai trò khi đã xác minh phiên. |
| `/login` | `Login` (G2) | Công khai (`public`) | Nếu đã đăng nhập, chuyển hướng về `from` hợp lệ hoặc route mặc định theo vai trò. |
| `/review` | `Review` | `customer` | Route mặc định của `customer` (khung T07/PA#2). |
| `/advice` | `Advice` | `admin` | Route mặc định của `admin` (khung T07/PA#2). |
| `/admin` | `RoleLanding` | `admin` | Placeholder khu vực Admin. |
| `/staff` | `RoleLanding` | `staff` | Route mặc định của `staff` (placeholder). |
| `/superadmin` | `RoleLanding` | `superadmin` | Route mặc định của `superadmin` (placeholder). |
| `*` | `NotFound` | Công khai (`public`) | Mọi đường dẫn không khớp hiển thị màn 404 trong `Layout`. |

### Route mặc định theo vai trò

- `customer` → `/review`
- `staff` → `/staff`
- `admin` → `/advice`
- `superadmin` → `/superadmin`

## Cách chạy và kiểm thử nhanh T08

1. Khởi động mock server tại thư mục gốc với một trong bốn `MOCK_MODE` (`normal`, `slow`, `error`, `empty`):
   ```sh
   MOCK_MODE=normal node mock/server.mjs
   ```
2. Build và chạy bản preview trong `client/` (proxy `/api` sang `http://localhost:3001`):
   ```sh
   npm run build
   npx vite preview --host 127.0.0.1 --port 4173 --strictPort
   ```
3. Chạy unit test helper điều hướng tại thư mục gốc:
   ```sh
   node --test client/src/utils/authRouting.test.js
   ```

## Giới hạn tích hợp hiện tại

- Phần styling T08 dùng trực tiếp `client/src/styles.css` hiện có để tránh xung đột nhánh cài đặt Tailwind CSS (T13).
- Chưa bao gồm nút hiện/ẩn mật khẩu, bộ lọc `?serviceId=` trên catalogue, và các màn nghiệp vụ G3–G11 ở các task khác.
