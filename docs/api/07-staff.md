# 07 · Staff Jobs và Preview Upload API

Phục vụ G8: Staff biết **khi nào, ở đâu, làm gì**, cập nhật công việc và thêm preview vào booking.
Quy ước chung, Bearer token, status và error shape theo [README.md](README.md).
Các giới hạn upload dưới đây là quyết định khởi tạo T05; đề yêu cầu nhóm tự đặc tả giới hạn.

## 0. Quy tắc chung, schema và tiền đề ví dụ

- `staff` chỉ xem/sửa job của chính mình, chỉ upload và xem tệp preview của booking mình được phân công. `admin` xem/sửa mọi job, upload và xem tệp preview cho booking trong studio. Trong bốn API của tài liệu này, `customer` chỉ được gọi mục 4 cho booking của chính mình (không được gọi mục 1–3); `superadmin` không được gọi bốn API này.
- Mọi request cần `Authorization: Bearer <token>`. Không nhận staffId/customerId từ body để đổi người phụ trách hoặc vượt quyền.
- ID là chuỗi ASCII khớp `[A-Za-z0-9-]{1,40}`. Ngày phải là ngày lịch hợp lệ dạng `YYYY-MM-DD`; giờ `HH:mm`, theo giờ Việt Nam; `start < end`.
- Các response job có đủ các field sau, không có field nullable. Dữ liệu lịch/khách/địa điểm được lấy từ booking và assignment, không lấy từ input cập nhật status.

| Field | Type | Giới hạn / Ý nghĩa |
|---|---|---|
| `id`, `bookingId`, `staffId` | `string` | ID 1–40 ký tự theo quy tắc trên |
| `staffName`, `customerName` | `string` | 1–120 ký tự; tên người phụ trách và khách |
| `taskType` | `string` | `makeup`, `shoot` hoặc `edit` |
| `title` | `string` | 1–120 ký tự, công việc cần làm |
| `date` | `string` | `YYYY-MM-DD` |
| `start`, `end` | `string` | `HH:mm`, khoảng thời gian được giao |
| `location` | `string` | 1–200 ký tự; ví dụ `Phòng B` |
| `status` | `string` | `Chưa thực hiện`, `Đang thực hiện`, `Hoàn thành` |
| `bookingStatus` | `string` (tùy chọn) | Chỉ xuất hiện với giá trị `"Đã hủy"` trên object `Job` từ `GET /api/staff/jobs` khi booking cha đã bị hủy để màn Staff hiển thị nhãn `"Booking đã hủy"` và vô hiệu hóa thao tác, không làm thay đổi schema 12 trường bắt buộc của các booking đang hoạt động (**PO #7 III.8**) |

### Thứ tự chạy độc lập và dữ liệu seed cho PA#4

Các ví dụ chạy trong `MOCK_MODE=normal` hoặc trên PostgreSQL vừa chạy `npm run seed`, **độc lập không phụ thuộc file khác**:
- **Lịch `2026-10-28` (`GS-1021` của Linh):** `JOB-1021-SHOOT` giao cho `Tuấn` (`u-tuan`), `10:00–12:00`, `Phòng B`, trạng thái ban đầu `Chưa thực hiện`, booking ở `Đã đặt lịch` / `Đã cọc 30%`.
- **Lịch `2026-10-18` (`GS-1023` của Linh):** `JOB-1023-MAKEUP` giao cho `Mai` (`u-mai`, `13:00–14:00`, `Hoàn thành`), `JOB-1023-SHOOT` giao cho `Tuấn` (`u-tuan`, `14:00–16:00`, `Hoàn thành`) và `JOB-1023-EDIT` giao cho `Tuấn` (`u-tuan`, `taskType: "edit"`, `16:00–17:00`, title `"Chỉnh ảnh tốt nghiệp"`, `Chưa thực hiện`) tại `Phòng B`, kèm preview `PREV-1023-01`, `PREV-1023-02`.
- **Lịch `2026-10-10` (`GS-1022` của Linh):** booking đã trả đủ 70% (`paymentStatus = "Đã thanh toán đủ"`), có `JOB-1022-MAKEUP` (`u-mai`) và `JOB-1022-SHOOT` (`u-tuan`) đều ở trạng thái `Hoàn thành` (bị khóa vĩnh viễn theo PO #1 Q1, PO #3 Q1, PO #7 Q8).
- **Lịch `2026-10-27` (`GS-2001` của `customer2`):** `JOB-2001-SHOOT` giao cho `Hùng` (`u-staff3`). `staff3` **không** được phân công vào `GS-1021` hay `GS-1023` (dùng kiểm thử S4 `403 Forbidden`).

Fixture không có job vào `2099-01-01`; `JOB-KHONG-TON-TAI`, `GS-9999` và `PREV-KHONG-TON-TAI` không tồn tại.
Các ví dụ ở mục 1 → 2 → 3 → 4 chạy theo thứ tự: đọc việc (`GS-1021` / `GS-1023`), chuyển `JOB-1021-SHOOT` sang `Đang thực hiện`, chuyển ngược về `Chưa thực hiện` (`200`), kiểm tra khóa `409` trên `JOB-1022-SHOOT` đã trả đủ 70%, nhảy bước `JOB-1021-SHOOT` từ `Chưa thực hiện` sang `Hoàn thành` (`200`), upload preview vào `GS-1021`, và tải tệp ảnh preview được bảo vệ ở `GS-1023`.
`FRONTEND.md` cần bảng Demo accounts đủ 7 tài khoản theo `01-auth.md`.

## 1. `GET /api/staff/jobs`

- **Roles:** `staff`, `admin` theo phạm vi ở mục 0.
- **Body:** không có. Không phân trang trong PA#3; trả toàn bộ fixture trong phạm vi được phép.
- **Query:** chỉ `date` (không bắt buộc); nếu có phải là đúng một chuỗi ngày hợp lệ. Không có date thì không lọc ngày. Query không hỗ trợ hoặc lặp date trả `400` với field tương ứng.
- **Response 200:** `{ "jobs": Job[] }`, sắp xếp `date`, `start`, `id` tăng dần sau khi lọc quyền và ngày. Không có việc trả `{ "jobs": [] }`, không trả `404`. Với các job thuộc booking đã hủy, mỗi object `Job` bổ sung trường tùy chọn `bookingStatus: "Đã hủy"` (các booking chưa hủy không kèm trường này, giữ nguyên đủ 12 trường ở mục 0, **PO #7 III.8**).
- **Lỗi:** `400 VALIDATION_ERROR` (query), `401 UNAUTHORIZED` (token thiếu/sai), `403 FORBIDDEN` (role khác staff/admin). `404` và `409` không áp dụng cho danh sách này.

### Thành công — việc được giao cho Tuấn

```http
GET /api/staff/jobs?date=2026-10-28
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "jobs": [
    {
      "id": "JOB-1021-SHOOT",
      "bookingId": "GS-1021",
      "staffId": "u-tuan",
      "staffName": "Tuấn",
      "customerName": "Linh",
      "taskType": "shoot",
      "title": "Chụp ảnh tốt nghiệp",
      "date": "2026-10-28",
      "start": "10:00",
      "end": "12:00",
      "location": "Phòng B",
      "status": "Chưa thực hiện"
    }
  ]
}
```

### Thành công — Mai chỉ thấy việc của mình

```http
GET /api/staff/jobs?date=2026-10-18
Authorization: Bearer {{token:mai}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "jobs": [
    {
      "id": "JOB-1023-MAKEUP",
      "bookingId": "GS-1023",
      "staffId": "u-mai",
      "staffName": "Mai",
      "customerName": "Linh",
      "taskType": "makeup",
      "title": "Make-up tốt nghiệp",
      "date": "2026-10-18",
      "start": "13:00",
      "end": "14:00",
      "location": "Phòng B",
      "status": "Hoàn thành"
    }
  ]
}
```

### Thành công — Admin thấy cả ba job `GS-1023`

```http
GET /api/staff/jobs?date=2026-10-18
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "jobs": [
    {
      "id": "JOB-1023-MAKEUP",
      "bookingId": "GS-1023",
      "staffId": "u-mai",
      "staffName": "Mai",
      "customerName": "Linh",
      "taskType": "makeup",
      "title": "Make-up tốt nghiệp",
      "date": "2026-10-18",
      "start": "13:00",
      "end": "14:00",
      "location": "Phòng B",
      "status": "Hoàn thành"
    },
    {
      "id": "JOB-1023-SHOOT",
      "bookingId": "GS-1023",
      "staffId": "u-tuan",
      "staffName": "Tuấn",
      "customerName": "Linh",
      "taskType": "shoot",
      "title": "Chụp ảnh tốt nghiệp",
      "date": "2026-10-18",
      "start": "14:00",
      "end": "16:00",
      "location": "Phòng B",
      "status": "Hoàn thành"
    },
    {
      "id": "JOB-1023-EDIT",
      "bookingId": "GS-1023",
      "staffId": "u-tuan",
      "staffName": "Tuấn",
      "customerName": "Linh",
      "taskType": "edit",
      "title": "Chỉnh ảnh tốt nghiệp",
      "date": "2026-10-18",
      "start": "16:00",
      "end": "17:00",
      "location": "Phòng B",
      "status": "Chưa thực hiện"
    }
  ]
}
```

### Danh sách trống — không có việc trong ngày

```http
GET /api/staff/jobs?date=2099-01-01
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "jobs": []
}
```

### Ngày không tồn tại — 400

```http
GET /api/staff/jobs?date=2026-02-30
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Bộ lọc công việc không hợp lệ.",
    "fields": {
      "date": "Ngày phải là ngày hợp lệ theo định dạng YYYY-MM-DD."
    }
  }
}
```

### Chưa đăng nhập — 401

```http
GET /api/staff/jobs
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Bạn cần đăng nhập để xem công việc.",
    "fields": {}
  }
}
```

### Customer không được xem việc Staff — 403

```http
GET /api/staff/jobs
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Chỉ nhân sự và Admin được xem công việc.",
    "fields": {}
  }
}
```

## 2. `PATCH /api/staff/jobs/:id`

- **Roles:** `staff`, `admin`; staff chỉ sửa job có `staffId` bằng user.id của token.
- **Path:** `id` bắt buộc, theo quy tắc ID mục 0; sai định dạng → 400 với `fields.id`.
- **Body JSON:** đúng một field `status` bắt buộc, kiểu string, một trong ba giá trị mục 0. Thiếu/sai kiểu/sai enum → 400 với `fields.status`. Field ngoài schema → 400 với key field đó. JSON hỏng → 400 với `fields.body`.
- **Response 200:** `{ "job": Job }` đầy đủ sau cập nhật; không có field tạm hoặc response rỗng. Chỉ đổi status, giữ thông tin assignment.
- **Chuyển trạng thái (PO #1 Q1, PO #3 Q1, PO #7 Q8 & Q11):** Nhân viên được chuyển công việc của mình giữa 3 trạng thái (`Chưa thực hiện`, `Đang thực hiện`, `Hoàn thành`) theo **thứ tự bất kỳ** — cho phép nhảy bước (ví dụ `Chưa thực hiện → Hoàn thành`) và chuyển ngược (ví dụ `Hoàn thành → Đang thực hiện` hoặc `Đang thực hiện → Chưa thực hiện`). Gửi lại status hiện tại là `200 OK` (no-op, không tạo tác dụng phụ); vì vậy `PATCH` status có thể retry cùng giá trị. Booking `Đã hủy` hoặc `Hoàn thành` không cho cập nhật mọi job (`409 CONFLICT`). Ngoài ra áp dụng **2 khóa nghiệp vụ bắt buộc (`409 CONFLICT`)**:
  1. **Khóa việc `Trang điểm` (`makeup`) và `Chụp ảnh` (`shoot`):**
     - Khi booking đang có phiên thanh toán 70% (`type = "remaining"`) ở trạng thái `pending` và còn hạn (`expires_at > now`): bị khóa thay đổi trạng thái (giữ nguyên ở `Hoàn thành`), server trả `409 CONFLICT` với `error.message` nêu rõ khách đang thanh toán và **giờ hết hạn (`HH:MM`)**. Khi phiên đó hết hạn hoặc thất bại, nhân viên chuyển ngược lại bình thường (và lúc đó khách không còn đủ điều kiện tạo phiên trả 70%).
     - Khi booking đã trả đủ 70% (`paymentStatus = "Đã thanh toán đủ"`): bị **khóa vĩnh viễn** ở `Hoàn thành`, mọi yêu cầu thay đổi trạng thái đều trả `409 CONFLICT`.
  2. **Khóa việc `Chỉnh ảnh` (`edit`):**
     - **Trước khi đủ điều kiện chỉnh ảnh:** Chỉ được bắt đầu (chuyển khỏi `Chưa thực hiện` sang `Đang thực hiện` hoặc `Hoàn thành`) sau khi khách hàng đã chọn ảnh hợp lệ (`>= 1` ảnh) **và** booking đã trả đủ 70% (`paymentStatus = "Đã thanh toán đủ"`); trước đó mọi yêu cầu chuyển trạng thái đều trả `409 CONFLICT` kèm lý do.
     - **Sau khi Admin gắn `finalLink`:** Khi booking đã được Admin gắn link ảnh cuối (`finalLink !== null`), việc `Chỉnh ảnh` (`edit`) bị khóa vĩnh viễn, mọi yêu cầu thay đổi trạng thái đều trả `409 CONFLICT`.
- **Thứ tự kiểm tra:** token → role → định dạng path/body → tồn tại job → quyền sở hữu → trạng thái booking/job và 2 khóa nghiệp vụ. Job không có → 404; job của người khác → 403; không thay dữ liệu khi lỗi.

| HTTP | error.code | Trường hợp / error.fields |
|---|---|---|
| 400 | VALIDATION_ERROR | Field sai theo mô tả; message riêng cho từng field |
| 401 | UNAUTHORIZED | Thiếu/sai token; fields `{}` |
| 403 | FORBIDDEN | Sai role hoặc job không được giao; fields `{}` |
| 404 | NOT_FOUND | Không có job; fields `{}` |
| 409 | CONFLICT | Công việc bị khóa theo quy tắc PO (đang có phiên trả 70% `pending` còn hạn kèm giờ `HH:MM`, booking đã trả đủ 70%, chưa đủ điều kiện bắt đầu `edit`, đã gắn `finalLink`, hoặc booking `Đã hủy`/`Hoàn thành`); fields `{}` |

### Bắt đầu công việc — 200

```http
PATCH /api/staff/jobs/JOB-1021-SHOOT
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{
  "status": "Đang thực hiện"
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "job": {
    "id": "JOB-1021-SHOOT",
    "bookingId": "GS-1021",
    "staffId": "u-tuan",
    "staffName": "Tuấn",
    "customerName": "Linh",
    "taskType": "shoot",
    "title": "Chụp ảnh tốt nghiệp",
    "date": "2026-10-28",
    "start": "10:00",
    "end": "12:00",
    "location": "Phòng B",
    "status": "Đang thực hiện"
  }
}
```

### Gửi lại cùng status không tạo thay đổi thêm — 200

```http
PATCH /api/staff/jobs/JOB-1021-SHOOT
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{
  "status": "Đang thực hiện"
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "job": {
    "id": "JOB-1021-SHOOT",
    "bookingId": "GS-1021",
    "staffId": "u-tuan",
    "staffName": "Tuấn",
    "customerName": "Linh",
    "taskType": "shoot",
    "title": "Chụp ảnh tốt nghiệp",
    "date": "2026-10-28",
    "start": "10:00",
    "end": "12:00",
    "location": "Phòng B",
    "status": "Đang thực hiện"
  }
}
```

### Sai status — 400

```http
PATCH /api/staff/jobs/JOB-1021-SHOOT
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{
  "status": "done"
}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Trạng thái công việc không hợp lệ.",
    "fields": {
      "status": "Chọn Chưa thực hiện, Đang thực hiện hoặc Hoàn thành."
    }
  }
}
```

### Mai không được sửa job của Tuấn — 403

```http
PATCH /api/staff/jobs/JOB-1021-SHOOT
Authorization: Bearer {{token:mai}}
Content-Type: application/json

{
  "status": "Hoàn thành"
}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Bạn chỉ được cập nhật công việc được giao cho mình.",
    "fields": {}
  }
}
```

### Không có job — 404

```http
PATCH /api/staff/jobs/JOB-KHONG-TON-TAI
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "status": "Đang thực hiện"
}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{
  "error": {
    "code": "NOT_FOUND",
    "message": "Không tìm thấy công việc.",
    "fields": {}
  }
}
```

### Chuyển ngược trạng thái khi chưa trả đủ 70% — 200 (PO #7 Q8)

```http
PATCH /api/staff/jobs/JOB-1021-SHOOT
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{
  "status": "Chưa thực hiện"
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "job": {
    "id": "JOB-1021-SHOOT",
    "bookingId": "GS-1021",
    "staffId": "u-tuan",
    "staffName": "Tuấn",
    "customerName": "Linh",
    "taskType": "shoot",
    "title": "Chụp ảnh tốt nghiệp",
    "date": "2026-10-28",
    "start": "10:00",
    "end": "12:00",
    "location": "Phòng B",
    "status": "Chưa thực hiện"
  }
}
```

### Khóa việc chụp sau khi booking đã trả đủ 70% — 409 (PO #1 Q1, PO #3 Q1, PO #7 Q8)

```http
PATCH /api/staff/jobs/JOB-1022-SHOOT
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{
  "status": "Đang thực hiện"
}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "CONFLICT",
    "message": "Booking GS-1022 đã thanh toán đủ 70%, không thể thay đổi trạng thái công việc chụp ảnh.",
    "fields": {}
  }
}
```

> **Tham chiếu các trường hợp khóa `409 Conflict` khác theo PO (#1 Q1, #3 Q1, #7 Q8 & Q11):**
> - Đang có phiên thanh toán 70% `pending` còn hạn trên `makeup`/`shoot`: `error.code = "CONFLICT"`, `error.fields = {}`, `error.message` nêu rõ khách đang thanh toán và giờ hết hạn (`HH:MM`, ví dụ `"Khách hàng đang có phiên thanh toán 70% chờ xử lý đến 14:15; không thể thay đổi trạng thái công việc lúc này."`).
> - Bắt đầu việc `edit` khi khách chưa chọn ảnh hoặc chưa trả đủ 70%: `error.code = "CONFLICT"`, `error.fields = {}`, `error.message` nêu rõ chỉ được bắt đầu chỉnh ảnh sau khi khách đã chọn ảnh và thanh toán đủ 70%.
> - Cập nhật việc `edit` sau khi Admin đã gắn `finalLink`: `error.code = "CONFLICT"`, `error.fields = {}`, `error.message` nêu rõ công việc chỉnh ảnh đã bị khóa sau khi gắn link ảnh cuối.

### Chưa hoàn thành job chụp nên chưa được upload — 409

```sh
curl -i -X POST http://localhost:3001/api/bookings/GS-1021/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "file=@{{file:preview.png:100KB}};type=image/png"
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "CONFLICT",
    "message": "Booking chưa đủ điều kiện upload preview.",
    "fields": {}
  }
}
```

### Thiếu token khi cập nhật — 401

```http
PATCH /api/staff/jobs/JOB-1021-SHOOT
Content-Type: application/json

{
  "status": "Hoàn thành"
}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Bạn cần đăng nhập để cập nhật công việc.",
    "fields": {}
  }
}
```

### Hoàn thành buổi chụp — 200

```http
PATCH /api/staff/jobs/JOB-1021-SHOOT
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{
  "status": "Hoàn thành"
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "job": {
    "id": "JOB-1021-SHOOT",
    "bookingId": "GS-1021",
    "staffId": "u-tuan",
    "staffName": "Tuấn",
    "customerName": "Linh",
    "taskType": "shoot",
    "title": "Chụp ảnh tốt nghiệp",
    "date": "2026-10-28",
    "start": "10:00",
    "end": "12:00",
    "location": "Phòng B",
    "status": "Hoàn thành"
  }
}
```

## 3. `POST /api/bookings/:id/previews`

- **Roles:** `staff`, `admin`. Staff phải có ít nhất một job được giao trong booking; Admin không cần là người được phân công. Customer/superadmin → 403.
- **Path:** `id` là bookingId bắt buộc theo mục 0. Không có query.
- **Content-Type:** `multipart/form-data`, boundary do browser/curl tạo; không đặt tay header Content-Type khi dùng FormData hoặc `curl -F`.

### Body và giới hạn upload

| Field | Type | Bắt buộc | Giới hạn |
|---|---|---|---|
| `file` | multipart File | Có | Đúng một tệp ảnh JPEG hoặc PNG thật (xác định từ **magic bytes**), dung lượng 1–5.242.880 byte (5 MiB) |

- **Xác định loại tệp bằng magic bytes (PA#4 — S5):** Server xác định loại ảnh thật từ **magic bytes** (`FF D8 FF` cho JPEG → `image/jpeg`, `89 50 4E 47 0D 0A 1A 0A` cho PNG → `image/png`), không tin vào tên tệp hay `Content-Type` khai báo. Từ chối `400 VALIDATION_ERROR` (`error.fields.file`, không lưu gì lên đĩa) khi magic bytes không phải JPEG/PNG (ví dụ PDF `not-an-image.pdf`, SVG/GIF, tệp HTML đổi tên thành `photo.jpg` gửi với `image/jpeg`, hoặc `spoof.jpg`) hoặc khi `Content-Type` khai báo mâu thuẫn với magic bytes thật (ví dụ `wrong-type.png` gửi kèm `image/jpeg`). Không chấp nhận field `file` dạng text.
- **Giới hạn dung lượng và lỗi validation:** File có **1–5.242.880 byte**, tính cả hai đầu (5 MiB); giới hạn áp dụng byte của file, không tính multipart headers/boundary. File rỗng, thiếu file, nhiều file, field ngoài schema, sai magic bytes/MIME hoặc quá cỡ (từ 5.242.881 byte trở lên) → `400 VALIDATION_ERROR` và không lưu gì lên đĩa; lỗi file luôn ở `error.fields.file`, field ngoài schema dùng chính tên field đó.
- **Chống path traversal và tên lưu trữ (PA#4 — S5):** Khi một tệp JPEG/PNG thật (magic bytes hợp lệ) được gửi lên với tên gốc chứa đường dẫn hoặc phần mở rộng không phải ảnh như `../../index.js`, server **không được** dùng tên tệp từ client trên hệ thống tệp; thay vào đó server chuẩn hóa tên hiển thị `fileName` (1–100 ký tự, không chứa `/`, `\` hoặc ký tự điều khiển), lưu byte vật lý dưới tên UUID sinh phía server bên trong `UPLOAD_DIR` (`config/env.js`, nằm ngoài `server/src/`, không mở thư mục tĩnh công khai), trả `201 Created`, và phục vụ qua `GET /api/bookings/:id/previews/:previewId/file` với `Content-Type: image/jpeg` hoặc `image/png` (không bao giờ trả HTML).
- Client G8 kiểm tra loại/dung lượng trước khi gửi; server vẫn kiểm tra đầy đủ các quy tắc trên cho mọi request trực tiếp. ID/path ảnh luôn do server cấp.

### Điều kiện nghiệp vụ và kết quả

- Booking phải `Đã đặt lịch`, `paymentStatus` là `Đã cọc 30%` hoặc `Đã thanh toán đủ`, và ít nhất một job `shoot` của booking đã `Hoàn thành`; nếu không → 409. Đây là quy tắc T05 cho thứ tự chụp rồi upload; Admin cũng phải tuân theo.
- Response **201**: `{ "preview": Preview }`. Thêm đúng một ảnh vào gallery của chính booking, giữ các ảnh/lựa chọn đã có. GET gallery của contract 05 phải thấy ảnh mới. Upload không đổi paymentStatus hoặc tự chuyển booking thành Hoàn thành, không tự chọn ảnh thay khách.
- Mỗi POST thành công tạo ảnh mới, kể cả cùng tên file; không retry POST tự động khi mất response (có thể tạo trùng). Đọc lại gallery để đối chiếu trước khi người dùng quyết định gửi lại.
- Thứ tự kiểm tra: token → role → định dạng path → tồn tại booking → quyền assignment → điều kiện nghiệp vụ → multipart/file. Các lỗi không tạo preview.

| Response field | Type | Giới hạn / Ý nghĩa |
|---|---|---|
| `preview.id` | `string` | ID ảnh do server cấp, 1–40 ký tự |
| `preview.bookingId` | `string` | Chính ID booking trong path |
| `preview.fileName` | `string` | Tên file hiển thị đã chuẩn hóa, 1–100 ký tự (không chứa `/`, `\` hoặc ký tự điều khiển) |
| `preview.mimeType` | `string` | `image/jpeg` hoặc `image/png` |
| `preview.size` | `integer` | 1–5.242.880 byte |
| `preview.imageUrl` | `string` | URL ảnh cục bộ dùng được, do API trả, không CDN; 1–2048 ký tự |
| `preview.uploadedBy` | `string` | ID user từ token, 1–40 ký tự |
| `preview.uploadedAt` | `string` | ISO 8601 timestamp có timezone |

Tất cả field response đều bắt buộc, không nullable. `id`, `imageUrl`, `uploadedAt` là giá trị do server cấp nên ví dụ dùng wildcard cho giá trị, vẫn kiểm tra đủ tên field.

| HTTP | error.code | Trường hợp / error.fields |
|---|---|---|
| 400 | VALIDATION_ERROR | Path/body/file sai; field tương ứng có thông báo tiếng Việt |
| 401 | UNAUTHORIZED | Thiếu/sai token; fields `{}` |
| 403 | FORBIDDEN | Sai role hoặc không được phân công vào booking; fields `{}` |
| 404 | NOT_FOUND | Booking không tồn tại; fields `{}` |
| 409 | CONFLICT | Booking chưa đủ điều kiện upload; fields `{}` |

Trong các lệnh bên dưới, `{{token:tuan}}` và `{{file:...}}` là cú pháp checker. Chạy curl thủ công cần thay token/file thật. Kiểu `MB` của checker dùng hệ số 1024², nên `5MB` đúng bằng 5 MiB ở contract này.

### Thiếu token upload — 401

```sh
curl -i -X POST http://localhost:3001/api/bookings/GS-1021/previews -F "file=@{{file:preview.png:100KB}};type=image/png"
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Bạn cần đăng nhập để upload ảnh preview.",
    "fields": {}
  }
}
```

### Upload PNG hợp lệ — 201

```sh
curl -i -X POST http://localhost:3001/api/bookings/GS-1021/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "file=@{{file:preview.png:100KB}};type=image/png"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "preview": {
    "id": "…",
    "bookingId": "GS-1021",
    "fileName": "preview.png",
    "mimeType": "image/png",
    "size": 102400,
    "imageUrl": "…",
    "uploadedBy": "u-tuan",
    "uploadedAt": "…"
  }
}
```

### Đúng biên 5 MiB vẫn hợp lệ — 201

```sh
curl -i -X POST http://localhost:3001/api/bookings/GS-1021/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "file=@{{file:boundary.png:5MB}};type=image/png"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "preview": {
    "id": "…",
    "bookingId": "GS-1021",
    "fileName": "boundary.png",
    "mimeType": "image/png",
    "size": 5242880,
    "imageUrl": "…",
    "uploadedBy": "u-tuan",
    "uploadedAt": "…"
  }
}
```

### Vượt biên đúng một byte — 400

```sh
curl -i -X POST http://localhost:3001/api/bookings/GS-1021/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "file=@{{file:too-large.png:5242881B}};type=image/png"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Ảnh preview không hợp lệ.",
    "fields": {
      "file": "Dung lượng ảnh không được vượt quá 5 MiB (5242880 byte)."
    }
  }
}
```

### PDF sai định dạng — 400

```sh
curl -i -X POST http://localhost:3001/api/bookings/GS-1021/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "file=@{{file:not-an-image.pdf:1KB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Ảnh preview không hợp lệ.",
    "fields": {
      "file": "Chỉ chấp nhận ảnh JPEG hoặc PNG với MIME và phần mở rộng tương ứng."
    }
  }
}
```

### MIME không khớp extension — 400

```sh
curl -i -X POST http://localhost:3001/api/bookings/GS-1021/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "file=@{{file:wrong-type.png:1KB}};type=image/jpeg"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Ảnh preview không hợp lệ.",
    "fields": {
      "file": "Chỉ chấp nhận ảnh JPEG hoặc PNG với MIME và phần mở rộng tương ứng."
    }
  }
}
```

### Giả mạo magic bytes không phải JPEG thật — 400 (S5)

```sh
curl -i -X POST http://localhost:3001/api/bookings/GS-1021/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "file=@{{file:spoof.jpg:1KB}};type=image/jpeg"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Ảnh preview không hợp lệ.",
    "fields": {
      "file": "Nội dung tệp không khớp chữ ký ảnh JPEG/PNG hợp lệ."
    }
  }
}
```

### Field file không phải File — 400

```sh
curl -i -X POST http://localhost:3001/api/bookings/GS-1021/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "file="
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Ảnh preview không hợp lệ.",
    "fields": {
      "file": "Vui lòng gửi đúng một file ảnh."
    }
  }
}
```

### Customer không được upload — 403

```sh
curl -i -X POST http://localhost:3001/api/bookings/GS-1021/previews \
  -H "Authorization: Bearer {{token:linh}}" \
  -F "file=@{{file:preview.png:100KB}};type=image/png"
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Chỉ nhân sự và Admin được upload ảnh preview.",
    "fields": {}
  }
}
```

### Staff không được phân công không được upload — 403 (S4)

```sh
curl -i -X POST http://localhost:3001/api/bookings/GS-1021/previews \
  -H "Authorization: Bearer {{token:staff3}}" \
  -F "file=@{{file:preview.png:100KB}};type=image/png"
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Bạn không được phân công trong booking này.",
    "fields": {}
  }
}
```

### Không có booking — 404

```sh
curl -i -X POST http://localhost:3001/api/bookings/GS-9999/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "file=@{{file:preview.png:100KB}};type=image/png"
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{
  "error": {
    "code": "NOT_FOUND",
    "message": "Không tìm thấy booking.",
    "fields": {}
  }
}
```

## 4. `GET /api/bookings/:id/previews/:previewId/file`

- **Roles được phép (S4 & S5):** `customer` (chủ sở hữu booking), `staff` (được phân công ít nhất một công việc trong booking), `admin`. Người dùng khác vai trò hoặc không thuộc booking (`customer2`, `staff3` trên `GS-1023`) nhận `403 FORBIDDEN`.
- **Mô tả:** Phục vụ tệp ảnh preview thay cho thư mục tĩnh công khai. Với tệp mới upload, server đọc theo tên tệp lưu trữ trong `UPLOAD_DIR` (`path.basename`, chống path traversal); với ảnh preview seed sẵn chưa có tệp vật lý trên đĩa (`PREV-1023-01`), server trả về dữ liệu ảnh JPEG/PNG hợp lệ cục bộ.

### Thành công — Chủ booking tải ảnh preview (`200 OK`)

```http
GET /api/bookings/GS-1023/previews/PREV-1023-01/file
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: image/jpeg
```

### Chưa đăng nhập không được truy cập tệp preview (`401 Unauthorized` — S5)

```http
GET /api/bookings/GS-1023/previews/PREV-1023-01/file
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Bạn cần đăng nhập để xem ảnh preview.",
    "fields": {}
  }
}
```

### Khách hàng khác không được truy cập ảnh preview (`403 Forbidden` — S4)

```http
GET /api/bookings/GS-1023/previews/PREV-1023-01/file
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Bạn không có quyền truy cập ảnh preview của booking khác.",
    "fields": {}
  }
}
```

### Nhân sự không được phân công không được truy cập ảnh preview (`403 Forbidden` — S4)

```http
GET /api/bookings/GS-1023/previews/PREV-1023-01/file
Authorization: Bearer {{token:staff3}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Bạn không được phân công trong booking này.",
    "fields": {}
  }
}
```

### Không tìm thấy ảnh preview (`404 Not Found`)

```http
GET /api/bookings/GS-1023/previews/PREV-KHONG-TON-TAI/file
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{
  "error": {
    "code": "NOT_FOUND",
    "message": "Không tìm thấy ảnh preview.",
    "fields": {}
  }
}
```

## 5. Bốn MOCK_MODE, Bảo mật S5 và bàn giao tích hợp

| Mode | Kết quả |
|---|---|
| normal | Các ví dụ phía trên; khoảng 150 ms |
| slow | Cùng schema/status/quyền như normal, chậm khoảng 2000 ms |
| error | 500 cho cả bốn endpoint, cùng error shape README; không thay đổi dữ liệu |
| empty | GET trả `{ "jobs": [] }`; các response object job/preview vẫn bình thường nếu request đủ điều kiện |

500 dùng `error.code = INTERNAL_ERROR`, message tiếng Việt và `fields = {}`.
Các ví dụ thành công/error nghiệp vụ được chạy trong normal; không thêm block response 500 đứng riêng để checker hiểu nhầm là ví dụ chạy trong normal.
Test G8 còn phải kiểm tra giữ input khi lỗi 400, map field file/status, loading/error/Retry/empty và chống double submit.
Tiền đề normal/PATCH/upload vẫn cần mock thật xác minh trong T06; parse được tài liệu không chứng minh runtime PASS.

## Changes

- `2026-12-22`: Bổ sung `JOB-1023-EDIT` (`u-tuan`, `taskType: "edit"`, `16:00–17:00`, `Phòng B`, `"Chỉnh ảnh tốt nghiệp"`, `Chưa thực hiện`) vào mô tả seed `GS-1023` và ví dụ Admin `GET /api/staff/jobs?date=2026-10-18`.
- `2026-12-22`: Bổ sung trường tùy chọn `bookingStatus: "Đã hủy"` trên job thuộc booking đã hủy ở `GET /api/staff/jobs` để màn Staff hiển thị nhãn "Booking đã hủy" (PO #7 câu 8).
- `2026-12-21`: Cập nhật quy định chuyển trạng thái công việc Staff theo quyết định chính thức của Product Owner (**PO #1 Q1, PO #3 Q1, PO #7 Q8 & Q11**): cho phép nhân viên chuyển giữa 3 trạng thái (`Chưa thực hiện` / `Đang thực hiện` / `Hoàn thành`) theo thứ tự bất kỳ (nhảy bước và chuyển ngược), ngoại trừ 2 khóa bắt buộc trả `409 CONFLICT`: (a) việc `Trang điểm` (`makeup`) và `Chụp ảnh` (`shoot`) bị khóa (trả `409` kèm giờ hết hạn `HH:MM`) khi booking đang có phiên thanh toán 70% `pending` còn hạn và khóa vĩnh viễn sau khi booking đã trả đủ 70% (`Đã thanh toán đủ`); (b) việc `Chỉnh ảnh` (`edit`) chỉ được bắt đầu sau khi khách đã chọn ảnh và trả đủ 70% (trước đó trả `409`) và bị khóa vĩnh viễn sau khi Admin đã gắn `finalLink` (`409`); cập nhật ví dụ `PATCH /api/staff/jobs/:id` tương ứng (`JOB-1021-SHOOT` chuyển ngược `200`, `JOB-1022-SHOOT` bị khóa sau trả đủ 70% trả `409`).
- `2026-12-18`: Làm rõ quy tắc S5 cho tệp JPEG/PNG thật có tên chứa đường dẫn/phần mở rộng lạ (ví dụ `../../index.js`) được chuẩn hóa `fileName`, lưu dưới tên UUID trong `UPLOAD_DIR` và phục vụ bằng `Content-Type` ảnh tương ứng; giữ nguyên từ chối `400` với tệp giả mạo magic bytes hoặc sai MIME (Task P08).
- `2026-12-14`: Chuyển các ví dụ sang chạy độc lập trên database vừa `npm run seed` (`GS-1021` / `JOB-1021-SHOOT` và `GS-1023`), bổ sung kiểm thử S4 (`staff3`, `customer2`) và S5 (kiểm tra magic bytes `spoof.jpg` + endpoint bảo vệ `GET /api/bookings/:id/previews/:previewId/file`) cho PA#4 (Task P02).
- `2026-11-28`: Khởi tạo contract T05 cho Staff và preview theo README T03; bổ sung schema job/preview, quyền assignment, chuyển trạng thái, giới hạn JPEG/PNG 5 MiB và ví dụ biên để T06/G8 cùng triển khai một quy ước.
