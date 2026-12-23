# 02 · Catalogue API

Đặc tả các endpoint công khai cho trang chủ & danh mục dịch vụ của GradStudio (phục vụ luồng **G1** — không yêu cầu đăng nhập, đồng thời cung cấp danh sách gói/dịch vụ bổ sung cho form đặt lịch ở **G3**).

---

## 1. `GET /api/catalogue`

- **Roles được phép:** `public` (không yêu cầu đăng nhập).
- **Mô tả:** Lấy thông tin giới thiệu studio, danh sách dịch vụ, các gói chụp, dịch vụ bổ sung (extras), ảnh mẫu và đánh giá khách hàng.
- **Lưu ý `MOCK_MODE=empty`:** Các mảng `services`, `packages`, `extras`, `samplePhotos`, `reviews` đều trả về `[]` để Frontend hiển thị trạng thái `empty` rõ ràng.

### Query Parameters

| Tham số | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `serviceId` | `string` | Không | Lọc danh sách `packages` và `samplePhotos` theo nhóm dịch vụ (`class`, `graduation`, `portrait`). Chỉ gồm `[a-z0-9-]`, tối đa `40` ký tự. |

### Response `200 OK`

| Trường | Kiểu | Mô tả |
|---|---|---|
| `studio` | `object` | Thông tin chung: `name`, `tagline`, `address`, `openingHours` (phản ánh cấu hình `system_settings` đang có hiệu lực theo định dạng `openingStart–openingEnd`, mặc định `08:00–20:00`), `holdPolicy` |
| `services` | `array` | Danh sách nhóm dịch vụ (`id`, `name`, `startingPrice`, `unit`, `description`) |
| `packages` | `array` | Danh sách gói chụp chi tiết (`id`, `serviceId`, `name`, `shootType`, `durationHours`, `editedPhotosLimit`, `price`, `depositRate`, `depositAmount`, `remainingAmount`, `description`, `includes`). Mỗi nhóm dịch vụ (`class`, `graduation`, `portrait`) có ít nhất 1 gói trong `packages` (bổ sung `pkg-class-basic` và `pkg-portrait-cv` bên cạnh `pkg-grad-premium`). |
| `extras` | `array` | Dịch vụ bổ sung (`id`, `name`, `price`, `unit`, `description`). Danh sách bao gồm `ext-makeup` (`Make-up chuyên nghiệp`, `price: 350000` chỉ giữ làm giá tham khảo tương thích ngược — giá booking luôn tính chặt theo giá gói, phụ thu `+0₫` theo **R3, PO #4 câu 2 & #8 câu 6**) và `ext-outfit` (`Thuê trang phục`, `price: 0`, không tính thêm phí và không kiểm trùng trang phục theo **PO #4 câu 2 & #8 câu 10**) |
| `samplePhotos` | `array` | Ảnh mẫu minh họa không chứa người thật (`id`, `serviceId`, `title`, `imageUrl`, `alt`) |
| `reviews` | `array` | Đánh giá khách hàng (`id`, `author`, `packageName`, `rating`, `comment`, `date`) |

### Ví dụ thành công (`200 OK`)

```http
GET /api/catalogue
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "studio": {
    "name": "GradStudio",
    "tagline": "Studio chụp ảnh tốt nghiệp, kỷ yếu và chân dung chuyên nghiệp.",
    "address": "Phòng B · 128 Nguyễn Văn Cừ, Q.5, TP.HCM",
    "openingHours": "08:00–20:00",
    "holdPolicy": "Lịch được giữ sau khi thanh toán cọc 30% thành công và hệ thống kiểm tra lại tài nguyên."
  },
  "services": [
    {
      "id": "class",
      "name": "Kỷ yếu lớp",
      "startingPrice": 350000,
      "unit": "/người",
      "description": "Một bộ ảnh chung để cả lớp lưu lại những năm tháng bên nhau."
    },
    …
  ],
  "packages": [
    {
      "id": "pkg-grad-premium",
      "serviceId": "graduation",
      "name": "Gói Tốt nghiệp Premium",
      "shootType": "Tốt nghiệp cá nhân",
      "durationHours": 2,
      "editedPhotosLimit": 30,
      "price": 1800000,
      "depositRate": 30,
      "depositAmount": 540000,
      "remainingAmount": 1260000,
      "description": "Gói chụp tốt nghiệp cá nhân trong 2 giờ, hỗ trợ make-up và chọn tối đa 30 ảnh chỉnh sửa.",
      "includes": […]
    },
    …
  ],
  "extras": [
    {
      "id": "ext-makeup",
      "name": "Make-up chuyên nghiệp",
      "price": 350000,
      "unit": "/lần",
      "description": "Trang điểm và làm tóc trước buổi chụp 60 phút."
    },
    …
  ],
  "samplePhotos": [
    {
      "id": "photo-sample-01",
      "serviceId": "graduation",
      "title": "Góc chụp tốt nghiệp tối giản",
      "imageUrl": "…",
      "alt": "Mũ tốt nghiệp xanh coban và cuộn bằng trên bục trắng tại phòng studio ánh sáng tự nhiên"
    },
    …
  ],
  "reviews": [
    {
      "id": "rev-01",
      "author": "Khách hàng M.H.",
      "packageName": "Gói Tốt nghiệp Premium",
      "rating": 5,
      "comment": "Tư vấn giờ chụp và make-up rõ ràng, chọn ảnh online rất tiện.",
      "date": "2026-10-12"
    },
    …
  ]
}
```

### Ví dụ lỗi lọc tham số không hợp lệ (`400 Bad Request`)

```http
GET /api/catalogue?serviceId=invalid_service_id!
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Tham số lọc dịch vụ không hợp lệ.",
    "fields": {
      "serviceId": "Mã nhóm dịch vụ chỉ được chứa chữ thường, số và dấu gạch ngang."
    }
  }
}
```

---

## 2. `GET /api/packages/:id`

- **Roles được phép:** `public` (không yêu cầu đăng nhập).
- **Mô tả:** Lấy thông tin chi tiết của một gói chụp cụ thể theo `id`. Trong `MOCK_MODE=empty`, endpoint trả một object đơn vẫn hoạt động bình thường.

### Path Parameters

| Tham số | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `id` | `string` | Có | Độ dài `1–50` ký tự, chỉ gồm `[a-z0-9-]` |

### Ví dụ thành công (`200 OK`)

```http
GET /api/packages/pkg-grad-premium
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "package": {
    "id": "pkg-grad-premium",
    "serviceId": "graduation",
    "name": "Gói Tốt nghiệp Premium",
    "shootType": "Tốt nghiệp cá nhân",
    "durationHours": 2,
    "editedPhotosLimit": 30,
    "price": 1800000,
    "depositRate": 30,
    "depositAmount": 540000,
    "remainingAmount": 1260000,
    "description": "Gói chụp tốt nghiệp cá nhân trong 2 giờ, hỗ trợ make-up và chọn tối đa 30 ảnh chỉnh sửa.",
    "includes": […]
  }
}
```

### Ví dụ không tìm thấy gói chụp (`404 Not Found`)

```http
GET /api/packages/pkg-khong-ton-tai
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{
  "error": {
    "code": "NOT_FOUND",
    "message": "Không tìm thấy gói chụp được yêu cầu.",
    "fields": {}
  }
}
```

---

## 3. `GET /api/assets/:filename`

- **Roles được phép:** `public` (không yêu cầu đăng nhập).
- **Mô tả:** Phục vụ ảnh tĩnh công khai dùng cho `samplePhotos[].imageUrl` (ví dụ `/api/assets/studio.webp`) để hiển thị trực tiếp trên trang chủ mà không gặp lỗi `404`.
- **Allowlist & Bảo mật:**
  - Chỉ cho phép tên tệp nằm trong danh sách allowlist (`studio.webp`).
  - Thành công trả `200 OK` với `Content-Type: image/webp` và header `X-Content-Type-Options: nosniff`.
  - Mọi tên tệp không nằm trong allowlist hoặc có dấu hiệu path traversal đều trả `404 Not Found` theo One Error Shape (`error.code = "NOT_FOUND"`, `error.fields = {}`).

### Path Parameters

| Tham số | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `filename` | `string` | Có | Chỉ chấp nhận allowlist `studio.webp`; các giá trị khác hoặc đường dẫn traversal trả `404 NOT_FOUND` |

---

## Changes

- `2026-12-22`: Làm rõ mỗi dịch vụ (`class`, `graduation`, `portrait`) có ít nhất 1 gói trong `packages` (`pkg-class-basic`, `pkg-portrait-cv`, `pkg-grad-premium`) và `ext-makeup.price` (`350000`) chỉ giữ làm giá tham khảo tương thích ngược — giá booking luôn theo giá gói (`+0₫` phụ thu, R3, PO #4 câu 2 & #8 câu 6).
- `2026-12-22`: Bổ sung quy tắc endpoint ảnh tĩnh công khai `GET /api/assets/:filename` (allowlist `studio.webp`), đồng bộ `studio.openingHours` theo `system_settings`, và ghi nhận extra `ext-outfit` (`Thuê trang phục`, giá `0`, không kiểm trùng) theo PO #4 câu 2 & #7 câu 4.
- `2026-11-27`: Khởi tạo contract cho `02-catalogue.md` (Task T03).
