# 09 · Notifications và Reminders API

Phục vụ G7: Customer xem danh sách nhắc lịch và trạng thái email trong tài khoản.
Base `/api`, Bearer token và error shape theo [README.md](README.md); không thêm endpoint gửi email hay đánh dấu đã đọc trong T05.

## 0. Quy tắc nhắc lịch và fixture

- Chỉ tạo reminder cho booking đã cọc thành công và giữ lịch chính thức; booking đang Chờ cọc 30% không có reminder xác nhận lịch.
- Mỗi booking có tối đa **một reminder đang chờ gửi (`pending`)**, lấy `milestoneAt` là mốc bắt đầu sớm nhất trong các mốc khách cần có mặt (make-up nếu có, nếu không là giờ chụp). Khi đổi lịch sau khi reminder cũ đã `sent`, hệ thống giữ nguyên lịch sử reminder `sent` và tạo thêm một reminder `pending` mới cho mốc lịch mới (**PO #7 câu 12**).
- `remindAt = milestoneAt - số giờ nhắc trước của system settings`. Mặc định đề là **24 giờ**; lấy cấu hình có hiệu lực khi tạo/cập nhật lịch, không hardcode 24 ở FE. Theo quyết định **PO #7 câu 13**, đổi `reminderHoursBefore` chỉ áp dụng cho nhắc lịch mới tạo sau đó (booking mới xác nhận hoặc đổi lịch sau đó), **giữ nguyên** `remindAt` của các nhắc đã tạo.
- Với GS-1024: makeup 2026-10-24 13:00, chụp 14:00 tại Phòng B; `milestoneAt = 2026-10-24T13:00:00+07:00`, mặc định `remindAt = 2026-10-23T13:00:00+07:00`.
- Đổi lịch (**PO #7 câu 12**): tính lại reminder theo mốc sớm nhất mới (cập nhật/thay thế reminder `pending` cũ nếu chưa gửi; nếu reminder cũ đã `sent` thì giữ nguyên lịch sử bản ghi `sent` đó và tạo thêm một reminder `pending` mới cho mốc lịch mới). Hủy booking: loại reminder chưa gửi khỏi danh sách chờ gửi. Reminder đã gửi được giữ trong lịch sử với thời gian/nội dung đã gửi; không tự gửi lại qua GET. Cách điều phối này thuộc backend/bookings/settings, không được frontend tự suy diễn thời gian.
- `emailStatus`: `pending` (chưa gửi), `sent` (đã gửi), `failed` (gửi lỗi). `emailSentAt` chỉ khác null khi sent; `emailError` chỉ khác null khi failed. Mọi response có đủ ba field này, dùng null tường minh.
- PA#3 mô phỏng trạng thái email; sang PA#4 (quy tắc **R9**), worker định kỳ (`npm run reminders`, `server/src/jobs/reminders.js`) so sánh cửa sổ nhắc lịch theo mốc thời gian cấu hình `APP_NOW` từ `config/env.js`, gửi email qua `nodemailer` (SMTP), cập nhật `emailStatus = "sent"` + `emailSentAt` khi thành công hoặc `"failed"` + `emailError` đã lọc sạch không lộ stack trace nếu lỗi, và giữ tính idempotent (không gửi lại reminder đã `sent`). `GET /api/notifications` vẫn chỉ đọc, không gửi email và không tự đổi `emailStatus`.
- Trên database vừa chạy `npm run seed` cho PA#4, booking `GS-1023` (make-up `13:00–14:00` với Mai, chụp `14:00–16:00` với Tuấn tại `Phòng B` ngày `18/10/2026`) đã có sẵn reminder `N-GS-1023-REMINDER` cho `u-linh` ở trạng thái `pending` với nội dung `'Nhắc lịch GS-1023 ngày 18/10/2026: make-up 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B.'` để file này chạy độc lập.
- Contract 08 có thể đổi số giờ nhắc trước trước khi file 09 chạy. Ví dụ response giữ đầy đủ schema nhưng để wildcard ở `remindAt` vì phải dùng cấu hình mới; công thức và giá trị mặc định trên vẫn bắt buộc. Không giả định file 08 giữ nguyên một con số.

## 1. `GET /api/notifications`

- **Roles:** chỉ `customer`. Chỉ trả bản ghi có customerId bằng user.id từ token. Không nhận customerId để chọn tài khoản khác.
- **Body:** không có. Danh sách PA#3 không phân trang, sắp xếp bookingId giảm dần, id tăng dần để fixture ổn định.
- **Query:** `bookingId` không bắt buộc, chuỗi ASCII `[A-Za-z0-9-]{1,40}`. Có query thì lọc sau khi giới hạn quyền; không tìm thấy/booking của người khác trả 200 với mảng rỗng, không tiết lộ chủ sở hữu. Query khác hoặc lặp bookingId → 400 với tên field tương ứng.
- **Response 200:** `{ "notifications": Notification[] }`; không có bản ghi trả `{ "notifications": [] }`.

### Schema Notification

| Field | Type | Giới hạn / Ý nghĩa |
|---|---|---|
| `id`, `bookingId`, `customerId` | `string` | ID 1–40 ký tự theo quy tắc trên |
| `title` | `string` | 1–120 ký tự |
| `message` | `string` | 1–500 ký tự, chứa ngày chụp (`DD/MM/YYYY`) cùng mốc giờ sớm nhất và các mốc khách cần đến (**PO #4 câu 1**) |
| `milestoneAt` | `string` | ISO 8601 có timezone; mốc sớm nhất |
| `remindAt` | `string` | ISO 8601 có timezone; thời điểm dự kiến nhắc |
| `emailStatus` | `string` | `pending`, `sent`, `failed` |
| `emailSentAt` | `string \| null` | ISO 8601 khi sent, các status khác là null |
| `emailError` | `string \| null` | 1–500 ký tự khi failed, các status khác là null; không chứa thông tin nội bộ server |

Tất cả field đều bắt buộc; chỉ hai field được ghi `null` là nullable.

### Lỗi

| HTTP | error.code | Trường hợp / error.fields |
|---|---|---|
| 400 | VALIDATION_ERROR | Query không hợp lệ; ví dụ `fields.bookingId` |
| 401 | UNAUTHORIZED | Token thiếu/sai; fields `{}` |
| 403 | FORBIDDEN | Staff/Admin/Superadmin không phải Customer; fields `{}` |

404 và 409 không áp dụng cho endpoint danh sách chỉ đọc này. 500 theo error mode ở mục 2.

### Thành công — nhắc lịch `GS-1023` của Linh (chạy độc lập sau `npm run seed`)

```http
GET /api/notifications?bookingId=GS-1023
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "notifications": [
    {
      "id": "N-GS-1023-REMINDER",
      "bookingId": "GS-1023",
      "customerId": "u-linh",
      "title": "Nhắc lịch chụp GS-1023",
      "message": "Nhắc lịch GS-1023 ngày 18/10/2026: make-up 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B.",
      "milestoneAt": "2026-10-18T13:00:00+07:00",
      "remindAt": "…",
      "emailStatus": "pending",
      "emailSentAt": null,
      "emailError": null
    }
  ]
}
```

### Ranh giới sở hữu (S4) — `customer2` lọc `GS-1023` của Linh trả về rỗng

```http
GET /api/notifications?bookingId=GS-1023
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "notifications": []
}
```

### Danh sách trống — không có reminder trong phạm vi tài khoản

```http
GET /api/notifications?bookingId=GS-9999
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "notifications": []
}
```

### Booking ID rỗng — 400

```http
GET /api/notifications?bookingId=
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Bộ lọc nhắc lịch không hợp lệ.",
    "fields": {
      "bookingId": "Mã booking phải gồm 1–40 ký tự chữ, số hoặc dấu gạch ngang."
    }
  }
}
```

### Chưa đăng nhập — 401

```http
GET /api/notifications
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Bạn cần đăng nhập để xem nhắc lịch.",
    "fields": {}
  }
}
```

### Staff không được xem nhắc lịch Customer — 403

```http
GET /api/notifications
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Chỉ khách hàng được xem nhắc lịch trong tài khoản.",
    "fields": {}
  }
}
```

### Admin cũng không được xem thay tài khoản khách — 403

```http
GET /api/notifications
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Chỉ khách hàng được xem nhắc lịch trong tài khoản.",
    "fields": {}
  }
}
```

## 2. Bốn MOCK_MODE và kiểm chứng

| Mode | Kết quả |
|---|---|
| normal | Ví dụ phía trên, khoảng 150 ms; GET không có tác dụng phụ |
| slow | Cùng schema/status/quyền, chậm khoảng 2000 ms để G7 hiện loading |
| error | 500, `error.code = INTERNAL_ERROR`, message tiếng Việt, `error.fields = {}` |
| empty | 200 `{ "notifications": [] }` cho request hợp lệ sau xác thực/phân quyền |

Trong normal/slow/empty, lỗi auth/query vẫn theo mục 1; error mode theo README trả 500 cho endpoint này.
Email failed phải được hiển thị khác lỗi HTTP tải danh sách: failed nằm trong response 200 và vẫn cho xem reminder.
G7 hiển thị message/mốc thời gian/emailStatus từ API; lỗi HTTP có Retry không reload, empty có thông báo rõ.
T06 cần test thêm đủ ba emailStatus và nullable tương ứng, công thức nhắc trước khi thay cấu hình/đổi lịch, hủy lịch và ranh giới tài khoản.

## Changes

- `2026-12-22`: Đồng bộ nội dung `message` của `N-GS-1023-REMINDER` trong mục 0 và ví dụ response thành `'Nhắc lịch GS-1023 ngày 18/10/2026: make-up 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B.'`.
- `2026-12-22`: Làm rõ bảo toàn bản ghi reminder đã `sent` và tạo thêm bản ghi `pending` mới khi đổi lịch, cùng định dạng `message` chứa ngày chụp `DD/MM/YYYY` (PO #4 câu 1 & #7 câu 12).
- `2026-12-19`: Đồng bộ quy tắc nhắc lịch với quyết định PO #7 câu 12 & câu 13 (đổi cấu hình số giờ nhắc chỉ áp dụng cho nhắc mới tạo/đổi lịch sau đó, giữ nguyên nhắc đã tạo) (Fix P02).
- `2026-12-14`: Chuyển ví dụ sang fixture seed `GS-1023` (`N-GS-1023-REMINDER`) để chạy độc lập sau `npm run seed`, bổ sung kiểm thử S4 `customer2` và quy tắc R9 (`npm run reminders`, `APP_NOW`, SMTP `nodemailer`, idempotency) cho PA#4 (Task P02).
- `2026-11-28`: Khởi tạo contract T05 cho danh sách nhắc lịch theo README T03 và G7; đặc tả quyền Customer, mốc sớm nhất trừ thời gian cấu hình (mặc định 24 giờ), schema email status/null và ví dụ checker không phụ thuộc đồng hồ hoặc cấu hình file 08.
