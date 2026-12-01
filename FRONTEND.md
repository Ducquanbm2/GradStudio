# GradStudio PA#3 — Frontend handoff

Tài liệu khởi tạo trong T06 để công cụ contract-check đăng nhập đúng tài khoản demo.
Đây chưa phải FRONTEND.md đủ bảy mục của T15; Quân sẽ hoàn thiện cách chạy, routes,
dependencies, API/modes và giới hạn sau khi các màn được tích hợp.

## Demo accounts

Tài khoản giả dùng riêng cho mock, thống nhất với `docs/api/01-auth.md`.

| Name in examples | Role | E-mail | Password |
|---|---|---|---|
| linh | customer | linh@gradstudio.test | linh-demo |
| thao | admin | thao@gradstudio.test | thao-demo |
| mai | staff | mai@gradstudio.test | mai-demo |
| tuan | staff | tuan@gradstudio.test | tuan-demo |
| superadmin | superadmin | superadmin@gradstudio.test | superadmin-demo |


## T13 — Màn Staff G8 và dependency được duyệt

Ngày 2026-12-01, người dùng đồng ý thêm Tailwind vào build và ghi tài liệu.
Dev dependencies khóa chính xác: tailwindcss 4.3.5 và @tailwindcss/vite 4.3.5.
Cài đặt ban đầu dùng --ignore-scripts; native package cần thiết được cung cấp qua
optional dependency đúng platform, không thêm lifecycle script của dự án.
Vite plugin theo https://tailwindcss.com/docs/installation/using-vite.
Chỉ import theme/utilities, không bật Preflight; styles.css hiện hữu ở layer components
để giữ design tokens và cho phép utility có chủ đích ghi đè. Không dùng CDN.

```sh
# root, terminal 1 — Node built-in, không npm install cho mock
node mock/server.mjs
# terminal 2
npm --prefix client ci --ignore-scripts
npm --prefix client run build
npm --prefix client run preview -- --host 127.0.0.1
```

| Route | Role | Chức năng |
|---|---|---|
| /staff | staff (Mai/Tuấn) | G8: danh sách việc, lọc ngày, cập nhật trạng thái, gửi preview |

Mở trực tiếp /staff khi chưa đăng nhập sẽ về /login rồi quay lại route ban đầu.
Đăng xuất trước khi đổi tài khoản. Không có shortcut đổi role.
Tài khoản ở bảng Demo accounts phía trên; seed hiện có công việc đã xác nhận từ
GS-1021/1022/1023; GS-1024 được tạo và có việc sau flow thỏa thuận/booking/cọc.
Để trống ngày xem tất cả, không lấy ngày máy để ẩn fixture.

Upload: đúng một JPEG (.jpg/.jpeg) hoặc PNG (.png), MIME/đuôi file khớp, 1–5242880 byte.
Client chặn trước request; server vẫn kiểm tra quyền và điều kiện booking đã cọc,
công việc chụp Hoàn thành. Khi lỗi giữ file/input; khi thành công hiện ảnh/metadata
từ response và thêm vào gallery qua API. Không tự retry POST khi mất kết nối.

MOCK_MODE normal/slow/error/empty theo docs/api/README.md. Thử error rồi chuyển mock
về normal, giữ trang đang mở và bấm Thử lại; không F5 để thay thế Retry.

Test logic: node --test client/tests/*.test.mjs. Bằng chứng browser G8 được lưu
ở checks/t13-* sau kiểm tra. Tài liệu này chưa thay thế toàn bộ 7 mục T15 của Quân.


## T14 — Bản vá tooling hiện hữu

Vite được cập nhật từ 7.3.1 lên 7.3.8 trên nhánh QA để xử lý advisory audit,
khóa chính xác phiên bản, không nâng major hoặc thêm framework. Node cần ^20.19.0
hoặc >=22.12.0; môi trường kiểm tra Node 22.22.1. Đã đối chiếu release/changelog
https://github.com/vitejs/vite/releases/tag/v7.3.8 và peer dependency Tailwind.
Cài bản vá với --ignore-scripts, không audit fix --force.


Sau bản vá Vite, cập nhật lockfile các dependency bắc cầu trong khoảng cho phép:
postcss 8.5.34, nanoid 3.3.20, source-map-js 1.3.0, esbuild 0.28.2
(Vite 7.3.8 cho phép ^0.27.0 || ^0.28.0). Không thêm direct dependency/override.
Lệnh dùng: npm --prefix client update --ignore-scripts nanoid postcss source-map-js esbuild.
Audit sau cùng exit 0, total 0; bản trước/sau ở checks/t14-npm-audit*.json.
Build và 29 test PASS; hồi quy browser G8 21 + keyboard, Auth28 PASS trên lock mới.
Cần Node ^20.19.0 hoặc >=22.12.0 cho Vite.
