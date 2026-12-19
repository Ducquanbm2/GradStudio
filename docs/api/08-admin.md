# 08 · Admin Accounts & System Settings API

Đặc tả các endpoint quản trị cấp cao của Superadmin: xem và tạo tài khoản Admin, xem và cập nhật cấu hình hệ thống gồm giờ mở cửa studio và thời gian nhắc lịch trước buổi chụp (phục vụ luồng **G11** và liên kết tính toán `remindAt` với [09-notifications.md](09-notifications.md)).

Quy ước chung, `Authorization: Bearer <token>` và error shape tuân theo [README.md](README.md).

---

## 0. Quy tắc phân quyền & Liên kết với `09-notifications.md`

- **Phạm vi quyền:**
  - `GET /api/admin/accounts`, `POST /api/admin/accounts`, `PUT /api/admin/settings`: chỉ `superadmin`.
  - `GET /api/admin/settings`: cho phép cả `admin` và `superadmin` (để màn clash check / đặt lịch của Admin đọc giờ mở cửa từ API thay vì hardcode).
- **Cấu hình mặc định (cho `T06`):**
  - `openingHours`: `{ "start": "08:00", "end": "20:00" }`.
  - `reminderHoursBefore`: `24` (giờ, số nguyên trong khoảng `1–168`).
- **Tác động khi cập nhật `reminderHoursBefore` (PO #7 câu 13):** Theo quyết định mới nhất của PO, khi Superadmin thay đổi `reminderHoursBefore`, giá trị mới **chỉ áp dụng cho các nhắc lịch tạo sau đó** (booking mới xác nhận sau thời điểm đổi hoặc nhắc được tính lại khi đổi lịch sau đó). Các reminder đã tạo giữ nguyên `remindAt` ban đầu.
- **Tác động khi cập nhật `openingHours` (PO #7 câu 4):** Các booking hiện có được **giữ nguyên**, kể cả khi nằm ngoài giờ mở cửa mới; chỉ các lần Admin đề xuất giờ, tạo booking hoặc đổi lịch sau thời điểm cập nhật mới phải nằm trong khung giờ mở cửa mới.
- **Phạm vi quản lý tài khoản Admin (PO #8 câu 1):** Superadmin chỉ xem danh sách và tạo mới tài khoản Admin (không sửa thông tin, không xóa tài khoản).

---

## 1. `GET /api/admin/accounts`

- **Roles được phép:** `superadmin`.
- **Mô tả:** Lấy danh sách các tài khoản có vai trò `admin` trong hệ thống. Không trả trường `password`. Trong `MOCK_MODE=empty`, `accounts` trả về `[]`.

### Ví dụ thành công (`200 OK`)

```http
GET /api/admin/accounts
Authorization: Bearer {{token:superadmin}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "accounts": [
    {
      "id": "u-thao",
      "name": "Thảo",
      "email": "thao@gradstudio.test",
      "role": "admin",
      "createdAt": "…"
    },
    …
  ]
}
```

### Ví dụ lỗi chưa đăng nhập (`401 Unauthorized`)

```http
GET /api/admin/accounts
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Bạn cần đăng nhập để xem danh sách tài khoản Admin.",
    "fields": {}
  }
}
```

### Ví dụ lỗi sai vai trò (`403 Forbidden`)

```http
GET /api/admin/accounts
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Chỉ Superadmin mới có quyền quản lý tài khoản Admin.",
    "fields": {}
  }
}
```

---

## 2. `POST /api/admin/accounts`

- **Roles được phép:** `superadmin`.
- **Mô tả:** Tạo mới một tài khoản Admin. Email không phân biệt chữ hoa/thường và không được trùng với tài khoản đã tồn tại (`409 CONFLICT`). Mật khẩu được băm bằng `bcryptjs` trước khi lưu database (tuyệt đối không lưu plain-text), server luôn gán cố định `role = "admin"` (không nhận `role` từ client) và response không bao giờ trả lại mật khẩu.

### Request Body

| Trường | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `name` | `string` | Có | Họ tên hiển thị, độ dài `2–80` ký tự sau khi trim |
| `email` | `string` | Có | Định dạng email hợp lệ, độ dài `5–120` ký tự, duy nhất |
| `password` | `string` | Có | Mật khẩu khởi tạo, độ dài `6–100` ký tự |

### Ví dụ thành công (`201 Created`)

```http
POST /api/admin/accounts
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{
  "name": "Minh",
  "email": "minh@gradstudio.test",
  "password": "minh-admin-demo"
}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "account": {
    "id": "…",
    "name": "Minh",
    "email": "minh@gradstudio.test",
    "role": "admin",
    "createdAt": "…"
  }
}
```

### Ví dụ lỗi Validation (`400 Bad Request`)

```http
POST /api/admin/accounts
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{
  "name": "A",
  "email": "khong-hop-le",
  "password": "123"
}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Thông tin tài khoản Admin chưa hợp lệ.",
    "fields": {
      "name": "Tên hiển thị phải từ 2 đến 80 ký tự.",
      "email": "Email không đúng định dạng.",
      "password": "Mật khẩu phải có ít nhất 6 ký tự."
    }
  }
}
```

### Ví dụ lỗi trùng email (`409 Conflict`)

```http
POST /api/admin/accounts
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{
  "name": "Thảo Trùng",
  "email": "thao@gradstudio.test",
  "password": "thao-demo-2"
}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "CONFLICT",
    "message": "Email thao@gradstudio.test đã tồn tại trong hệ thống.",
    "fields": {}
  }
}
```

### Ví dụ lỗi sai vai trò (`403 Forbidden`)

```http
POST /api/admin/accounts
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "name": "Admin Phụ",
  "email": "phu@gradstudio.test",
  "password": "phu-admin-demo"
}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Chỉ Superadmin mới được tạo tài khoản Admin mới.",
    "fields": {}
  }
}
```

---

## 3. `GET /api/admin/settings`

- **Roles được phép:** `admin`, `superadmin`.
- **Mô tả:** Lấy cấu hình hệ thống hiện tại gồm khung giờ mở cửa studio và số giờ nhắc lịch trước buổi chụp.

### Ví dụ thành công (`200 OK`)

```http
GET /api/admin/settings
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "settings": {
    "openingHours": {
      "start": "08:00",
      "end": "20:00"
    },
    "reminderHoursBefore": 24,
    "updatedAt": "…"
  }
}
```

### Ví dụ lỗi sai vai trò (`403 Forbidden`)

```http
GET /api/admin/settings
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Chỉ Admin hoặc Superadmin mới được xem cấu hình hệ thống.",
    "fields": {}
  }
}
```

---

## 4. `PUT /api/admin/settings`

- **Roles được phép:** `superadmin`.
- **Mô tả:** Cập nhật giờ mở cửa studio và số giờ nhắc lịch trước buổi chụp. Theo **PO #7 câu 4 & câu 13**, đổi `openingHours` giữ nguyên mọi booking đã tồn tại (chỉ áp dụng cho đề xuất/booking/đổi lịch mới sau đó), và đổi `reminderHoursBefore` chỉ áp dụng cho nhắc lịch mới tạo hoặc tính lại khi đổi lịch sau đó (không sửa `remindAt` của các nhắc đã tạo).

### Request Body

| Trường | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `openingHours` | `object` | Có | Chứa `start` (`HH:mm`) và `end` (`HH:mm`), bắt buộc `start < end` |
| `reminderHoursBefore` | `integer` | Có | Số nguyên từ `1` đến `168` (giờ) |

### Ví dụ thành công (`200 OK`)

```http
PUT /api/admin/settings
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{
  "openingHours": {
    "start": "08:00",
    "end": "21:00"
  },
  "reminderHoursBefore": 12
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "settings": {
    "openingHours": {
      "start": "08:00",
      "end": "21:00"
    },
    "reminderHoursBefore": 12,
    "updatedAt": "…"
  }
}
```

### Ví dụ lỗi Validation (`400 Bad Request`)

```http
PUT /api/admin/settings
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{
  "openingHours": {
    "start": "20:00",
    "end": "08:00"
  },
  "reminderHoursBefore": 0
}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Cấu hình hệ thống chưa hợp lệ.",
    "fields": {
      "openingHours": "Giờ đóng cửa phải sau giờ mở cửa.",
      "reminderHoursBefore": "Thời gian nhắc lịch phải là số nguyên từ 1 đến 168 giờ."
    }
  }
}
```

### Ví dụ lỗi sai vai trò (`403 Forbidden`)

```http
PUT /api/admin/settings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "openingHours": {
    "start": "08:00",
    "end": "21:00"
  },
  "reminderHoursBefore": 24
}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Chỉ Superadmin mới được thay đổi cấu hình hệ thống.",
    "fields": {}
  }
}
```

---

## Changes

- `2026-12-19`: Đồng bộ `08-admin.md` với quyết định PO #7 câu 4 & câu 13 (đổi `reminderHoursBefore` chỉ áp dụng cho nhắc lịch mới tạo hoặc tính lại khi đổi lịch, không sửa nhắc đã tạo; đổi `openingHours` giữ nguyên booking hiện có) và PO #8 câu 1 (Fix P02).
- `2026-12-14`: Bổ sung quy tắc băm mật khẩu bằng `bcryptjs` và cố định `role = "admin"` phía server cho `POST /api/admin/accounts` (PA#4 P02).
- `2026-11-29`: Khởi tạo contract cho `08-admin.md` (Task T04) phục vụ quản lý tài khoản Admin và cấu hình hệ thống (G11), đồng bộ quy tắc tính lại `remindAt` với `09-notifications.md`.
