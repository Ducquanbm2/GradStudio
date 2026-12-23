# 05 · Bookings & Gallery API

Đặc tả các endpoint quản lý booking, tạo booking từ hội thoại đã chốt lịch, đổi/hủy lịch có kiểm tra trùng, xem gallery preview, chọn ảnh chỉnh sửa, gắn link file cuối và bấm `Nhận ảnh` (phục vụ luồng **G6**, **G7**, **G9**, **G10**).

Quy ước chung, `Authorization: Bearer <token>`, tên trạng thái và error shape tuân theo [README.md](README.md).

---

## 0. Quy tắc nghiệp vụ, Schema và Tiền đề Fixture

- **Phạm vi quyền:**
  - `customer`: chỉ xem booking/gallery của chính mình, lưu danh sách ảnh chọn và bấm `Nhận ảnh`.
  - `staff`: chỉ xem chi tiết/gallery của booking mà mình có ít nhất một công việc được phân công.
  - `admin`: xem toàn bộ booking/gallery, tạo booking mới, đổi lịch/hủy lịch và gắn link file hoàn chỉnh.
  - `superadmin`: không truy cập các endpoint vận hành booking (`403 FORBIDDEN`).
- **Trạng thái booking (`status`):** `Chờ cọc 30%`, `Đã đặt lịch`, `Hoàn thành`, `Đã hủy`.
- **Trạng thái thanh toán (`paymentStatus`):** `Chờ cọc 30%`, `Đã cọc 30%`, `Đã thanh toán đủ`.
- **Chính sách tạo booking & ràng buộc PA#4:**
  - **R1 & R2 (Tạo booking chỉ sau khi khách đồng ý):** Chỉ được tạo booking khi hội thoại đã có đề xuất ở trạng thái `accepted` (`conversation.status = "Đã chốt lịch"`), ngược lại trả `409 CONFLICT` (**R2**). Booking mới khởi tạo ở `status = "Chờ cọc 30%"`, `paymentStatus = "Chờ cọc 30%"` và **chưa giữ slot chính thức** (**R1**) cho đến khi cọc 30% thành công ở `06-payments.md`.
  - **R5 (Chọn ảnh chỉnh sửa):** `PUT /api/bookings/:id/gallery/selection` chỉ chấp nhận danh sách không rỗng gồm các `previewId` duy nhất thuộc chính booking đó và không vượt quá `editedPhotosLimit` (`30`).
  - **R6 (Gắn link ảnh cuối & Nhận ảnh hoàn tất — PO #7 Q11):** `PATCH /api/bookings/:id/final-link` chỉ thành công khi `status = "Đã đặt lịch"`, `paymentStatus = "Đã thanh toán đủ"` **và** công việc `Chỉnh ảnh` (`edit`) đã `Hoàn thành` (trước đó trả `409 CONFLICT`). `POST /api/bookings/:id/receive` chỉ thành công khi `status = "Đã đặt lịch"`, `paymentStatus = "Đã thanh toán đủ"` và `finalLink` khác `null`.
  - **R7 (Đổi lịch & Hủy lịch):** `PATCH /api/bookings/:id` chạy lại clash check **R1** khi đổi lịch và từ chối nếu trùng tài nguyên; khi hủy sẽ giải phóng slot nhân sự, phòng và reminder `pending`.
  - **S4 (Ranh giới sở hữu):** `customer2` (`u-customer2`) không xem/sửa được booking/gallery của `Linh`, và `staff3` (`u-staff3`) không xem được booking/gallery mình không được phân công (`403 FORBIDDEN`).
- **Fixture ban đầu & chạy độc lập trên database vừa `npm run seed`:**
  - `GS-1023`: booking của `Linh` (`u-linh`), `pkg-grad-premium`, ngày `2026-10-18`, `status = "Đã đặt lịch"`, `paymentStatus = "Đã cọc 30%"`, đã có 2 ảnh preview (`PREV-1023-01`, `PREV-1023-02`), `selectedPhotoIds = []`, `finalLink = null`.
  - `GS-1022`: booking của `Linh` (`u-linh`), `pkg-grad-premium`, ngày `2026-10-10`, `status = "Đã đặt lịch"`, `paymentStatus = "Đã thanh toán đủ"`, đã có ảnh preview, `selectedPhotoIds = ["PREV-1022-01"]`, công việc `Chỉnh ảnh` (`edit`) đã `Hoàn thành`, `finalLink = null` (dùng cho ví dụ gắn `finalLink` và `POST /api/bookings/GS-1022/receive`).
  - `GS-1021`: booking của `Linh` (`u-linh`), `pkg-grad-premium`, ngày `2026-10-28`, `status = "Đã đặt lịch"`, `paymentStatus = "Đã cọc 30%"`, chụp `10:00–12:00` với Tuấn tại `Phòng B` (dùng cho ví dụ đổi lịch và hủy lịch ở `PATCH /api/bookings/:id`).
  - `GS-1024`: **chưa tồn tại** trên DB vừa seed; mục 1 kiểm tra từ chối `409` trên `CONV-1024` (đang `Chưa trả lời`), sau đó tự chạy bước tiên quyết gửi đề xuất & đồng ý cho `CONV-1024` rồi mới tạo `GS-1024` (`Chờ cọc 30%`) để toàn bộ file chạy độc lập sau `npm run seed`.
  - `GS-9999`: ID không tồn tại.

### Schema Booking

| Trường | Kiểu | Giới hạn & Mô tả |
|---|---|---|
| `id` | `string` | Mã booking (`[A-Za-z0-9-]{1,40}`, ví dụ `GS-1024`) |
| `conversationId` | `string \| null` | Mã hội thoại nguồn (`CONV-1024`) |
| `customerId` | `string` | ID khách hàng (`u-linh`) |
| `customerName` | `string` | Tên khách hàng (`Linh`) |
| `packageId` | `string` | Mã gói chụp (`pkg-grad-premium`) |
| `packageName` | `string` | Tên gói chụp (`Gói Tốt nghiệp Premium`) |
| `extraIds` | `string[]` | Danh sách ID dịch vụ bổ sung được lưu từ hội thoại (có thể rỗng `[]`) |
| `shootType` | `string` | Loại chụp (`Tốt nghiệp cá nhân`) |
| `editedPhotosLimit` | `integer` | Số ảnh chỉnh sửa tối đa theo gói (`30`) |
| `price` | `integer` | Tổng giá trị gói tính bằng VNĐ (`1800000`) |
| `depositAmount` | `integer` | Tiền cọc 30% (`540000`) |
| `remainingAmount` | `integer` | Tiền còn lại 70% (`1260000`) |
| `date` | `string` | Ngày chụp (`YYYY-MM-DD`) |
| `makeupStart` | `string \| null` | Giờ bắt đầu make-up (`HH:mm`), `null` nếu không có |
| `makeupEnd` | `string \| null` | Giờ kết thúc make-up (`HH:mm`), `null` nếu không có |
| `makeupStaffId` | `string \| null` | ID nhân sự make-up (`u-mai`), `null` nếu không có |
| `makeupStaffName` | `string \| null` | Tên nhân sự make-up (`Mai`), `null` nếu không có |
| `shootStart` | `string` | Giờ bắt đầu chụp (`HH:mm`) |
| `shootEnd` | `string` | Giờ kết thúc chụp (`HH:mm`) |
| `photographerId` | `string` | ID thợ chụp (`u-tuan`) |
| `photographerName` | `string` | Tên thợ chụp (`Tuấn`) |
| `editStaffId` | `string` (tùy chọn) | ID tài khoản `staff` phụ trách công việc `Chỉnh ảnh` (`edit`), trả về khi đã được phân công |
| `roomId` | `string` | ID phòng studio (`room-b`) |
| `roomName` | `string` | Tên phòng studio (`Phòng B`) |
| `status` | `string` | `Chờ cọc 30%`, `Đã đặt lịch`, `Hoàn thành`, `Đã hủy` |
| `paymentStatus` | `string` | `Chờ cọc 30%`, `Đã cọc 30%`, `Đã thanh toán đủ` |
| `depositReserved` | `boolean` | Mặc định `false`; `true` khi đã thu cọc 30% nhưng slot bị trùng lúc xác nhận (**R4**), đang chờ Admin đổi lịch |
| `depositClashReason` | `string` (tùy chọn) | Chỉ xuất hiện khi `depositReserved === true` và hệ thống có ghi nhận lý do trùng lịch khi xác nhận cọc 30%, bao gồm số tiền cọc định dạng VNĐ (ví dụ `540.000₫`) kèm lý do trùng nhân sự/phòng, giúp màn Customer & Admin hiển thị lại chính xác sau khi tải lại trang (**PO #2 câu 2 & #7 I.1**) |
| `lateReceivedAmount` | `integer` | Mặc định `0`; tổng tiền VNĐ của các giao dịch `receivedAfterExpiry = true` để Admin đối soát hoàn ngoài hệ thống (không tính vào phần đã thanh toán của booking, **PO #2 câu 3**) |
| `holdPolicy` | `string` | Ghi chú chính sách giữ lịch sau cọc 30% |
| `finalLink` | `string \| null` | Link file ảnh hoàn chỉnh do Admin gắn, `null` nếu chưa có |
| `cancelReason` | `string \| null` | Lý do hủy nếu `status = "Đã hủy"`, ngược lại `null` |
| `createdAt` | `string` | ISO 8601 timestamp |
| `updatedAt` | `string` | ISO 8601 timestamp |

### Schema Preview (khớp `07-staff.md`)

Mỗi phần tử trong `previews` của `GET /api/bookings/:id/gallery` dùng đúng schema `Preview` đã đặc tả trong [07-staff.md](07-staff.md): `id`, `bookingId`, `fileName`, `mimeType`, `size`, `imageUrl`, `uploadedBy`, `uploadedAt`.

---

## 1. `POST /api/bookings`

- **Roles được phép:** `admin`.
- **Mô tả:** Tạo booking mới từ một hội thoại đã chốt lịch (`proposal.status === "accepted"`). Booking mới có `status = "Chờ cọc 30%"`, `paymentStatus = "Chờ cọc 30%"`, gắn `conversation.bookingId` và kiểm tra lại trùng lịch trước khi tạo.
  - **Chặn khi khách vừa gửi yêu cầu đổi giờ (PO #3 câu 3):** Nếu hội thoại đã quay từ `Đã chốt lịch` về `Đang tư vấn` vì khách gửi yêu cầu đổi ngày/giờ/gói mới trước lúc tạo booking, server trả `409 CONFLICT` với `error.message` chứa cụm `"Khách đã gửi yêu cầu đổi giờ"`.
  - **Yêu cầu make-up khi có `ext-makeup` (PO #4 câu 2):** Nếu hội thoại có dịch vụ bổ sung `ext-makeup`, đề xuất/dữ liệu tạo booking bắt buộc phải có đầy đủ `makeupStart`, `makeupEnd` và `makeupStaffId` hợp lệ; nếu thiếu trả `400 VALIDATION_ERROR`.
  - **Phân công nhân sự chỉnh ảnh tùy chọn (PO #7 III.11):** Hỗ trợ trường tùy chọn `editStaffId` trong request body (mặc định dùng `photographerId` nếu bỏ trống; nếu truyền vào thì phải là một tài khoản có vai trò `staff` tồn tại).

### Request Body

| Trường | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `conversationId` | `string` | Có | Mã hội thoại đã `Đã chốt lịch` (`[A-Za-z0-9-]{1,40}`) |
| `editStaffId` | `string` | Không | ID tài khoản `staff` phụ trách công việc `Chỉnh ảnh` (`edit`, `[A-Za-z0-9-]{1,40}`); mặc định bằng `photographerId` nếu bỏ trống, phải là người dùng `staff` tồn tại nếu có truyền (**PO #7 III.11**) |

### Ví dụ lỗi xung đột khi khách chưa đồng ý đề xuất (`409 Conflict`)

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "conversationId": "CONV-1024"
}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "CONFLICT",
    "message": "Không thể tạo booking vì khách hàng chưa đồng ý khung giờ đề xuất trong hội thoại.",
    "fields": {}
  }
}
```

### Bước tiên quyết chạy độc lập — Chốt đề xuất cho `CONV-1024` (`200 OK`)

```http
POST /api/conversations/CONV-1024/proposal
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "date": "2026-10-24",
  "makeupStart": "13:00",
  "makeupEnd": "14:00",
  "makeupStaffId": "u-mai",
  "shootStart": "14:00",
  "shootEnd": "16:00",
  "photographerId": "u-tuan",
  "roomId": "room-b",
  "note": "Make-up 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B. Lịch chỉ được giữ sau khi thanh toán cọc 30% thành công."
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "conversation": {
    "id": "CONV-1024",
    "status": "Đang tư vấn",
    …
  },
  …
}
```

```http
POST /api/conversations/CONV-1024/proposal/respond
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{
  "decision": "accepted",
  "note": "Linh đồng ý khung giờ 13:00–16:00 ngày 24/10 nhé."
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "conversation": {
    "id": "CONV-1024",
    "status": "Đã chốt lịch",
    …
  },
  …
}
```

### Ví dụ thành công — Tạo booking `GS-1024` từ `CONV-1024` (`201 Created`)

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "conversationId": "CONV-1024"
}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "booking": {
    "id": "GS-1024",
    "conversationId": "CONV-1024",
    "customerId": "u-linh",
    "customerName": "Linh",
    "packageId": "pkg-grad-premium",
    "packageName": "Gói Tốt nghiệp Premium",
    "shootType": "Tốt nghiệp cá nhân",
    "editedPhotosLimit": 30,
    "price": 1800000,
    "depositAmount": 540000,
    "remainingAmount": 1260000,
    "date": "2026-10-24",
    "makeupStart": "13:00",
    "makeupEnd": "14:00",
    "makeupStaffId": "u-mai",
    "makeupStaffName": "Mai",
    "shootStart": "14:00",
    "shootEnd": "16:00",
    "photographerId": "u-tuan",
    "photographerName": "Tuấn",
    "roomId": "room-b",
    "roomName": "Phòng B",
    "status": "Chờ cọc 30%",
    "paymentStatus": "Chờ cọc 30%",
    "depositReserved": false,
    "extraIds": ["ext-makeup"],
    "editStaffId": "u-tuan",
    "lateReceivedAmount": 0,
    "holdPolicy": "Lịch được giữ sau khi thanh toán cọc 30% thành công và hệ thống kiểm tra lại tài nguyên.",
    "finalLink": null,
    "cancelReason": null,
    "createdAt": "…",
    "updatedAt": "…"
  }
}
```

### Ví dụ lỗi Validation (`400 Bad Request`)

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "conversationId": ""
}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Thông tin tạo booking chưa hợp lệ.",
    "fields": {
      "conversationId": "Vui lòng chọn hội thoại đã chốt lịch."
    }
  }
}
```

### Ví dụ lỗi sai vai trò (`403 Forbidden`)

```http
POST /api/bookings
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{
  "conversationId": "CONV-1024"
}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Chỉ Admin mới được tạo booking từ hội thoại.",
    "fields": {}
  }
}
```

### Ví dụ lỗi hội thoại đã có booking (`409 Conflict`)

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "conversationId": "CONV-1024"
}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "CONFLICT",
    "message": "Hội thoại CONV-1024 đã được tạo booking GS-1024 trước đó.",
    "fields": {}
  }
}
```

---

## 2. `GET /api/bookings`

- **Roles được phép:** `customer`, `admin`.
- **Mô tả:** Lấy danh sách booking theo quyền (`customer` chỉ thấy booking của mình, `admin` thấy toàn bộ). Hỗ trợ lọc `?status=...`. Trong `MOCK_MODE=empty`, `bookings` trả về `[]`.

### Query Parameters

| Tham số | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `status` | `string` | Không | Một trong: `Chờ cọc 30%`, `Đã đặt lịch`, `Hoàn thành`, `Đã hủy` |

### Ví dụ thành công — Customer xem lịch chụp của mình (`200 OK`)

```http
GET /api/bookings
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "bookings": [
    {
      "id": "GS-1024",
      "conversationId": "CONV-1024",
      "customerId": "u-linh",
      "customerName": "Linh",
      "packageId": "pkg-grad-premium",
      "packageName": "Gói Tốt nghiệp Premium",
      "shootType": "Tốt nghiệp cá nhân",
      "editedPhotosLimit": 30,
      "price": 1800000,
      "depositAmount": 540000,
      "remainingAmount": 1260000,
      "date": "2026-10-24",
      "makeupStart": "13:00",
      "makeupEnd": "14:00",
      "makeupStaffId": "u-mai",
      "makeupStaffName": "Mai",
      "shootStart": "14:00",
      "shootEnd": "16:00",
      "photographerId": "u-tuan",
      "photographerName": "Tuấn",
      "roomId": "room-b",
      "roomName": "Phòng B",
      "status": "Chờ cọc 30%",
      "paymentStatus": "Chờ cọc 30%",
      "depositReserved": false,
      "extraIds": ["ext-makeup"],
      "editStaffId": "u-tuan",
      "lateReceivedAmount": 0,
      "holdPolicy": "…",
      "finalLink": null,
      "cancelReason": null,
      "createdAt": "…",
      "updatedAt": "…"
    },
    …
  ]
}
```

### Ví dụ lỗi trạng thái lọc không hợp lệ (`400 Bad Request`)

```http
GET /api/bookings?status=pending
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Tham số lọc booking không hợp lệ.",
    "fields": {
      "status": "Trạng thái phải là Chờ cọc 30%, Đã đặt lịch, Hoàn thành hoặc Đã hủy."
    }
  }
}
```

### Ví dụ lỗi chưa đăng nhập (`401 Unauthorized`)

```http
GET /api/bookings
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Bạn cần đăng nhập để xem danh sách booking.",
    "fields": {}
  }
}
```

---

## 3. `GET /api/bookings/:id`

- **Roles được phép:** `customer` (chủ booking), `staff` (được phân công vào booking), `admin`.
- **Mô tả:** Xem chi tiết một booking theo mã `id`.

### Ví dụ thành công (`200 OK`)

```http
GET /api/bookings/GS-1024
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "booking": {
    "id": "GS-1024",
    "conversationId": "CONV-1024",
    "customerId": "u-linh",
    "customerName": "Linh",
    "packageId": "pkg-grad-premium",
    "packageName": "Gói Tốt nghiệp Premium",
    "shootType": "Tốt nghiệp cá nhân",
    "editedPhotosLimit": 30,
    "price": 1800000,
    "depositAmount": 540000,
    "remainingAmount": 1260000,
    "date": "2026-10-24",
    "makeupStart": "13:00",
    "makeupEnd": "14:00",
    "makeupStaffId": "u-mai",
    "makeupStaffName": "Mai",
    "shootStart": "14:00",
    "shootEnd": "16:00",
    "photographerId": "u-tuan",
    "photographerName": "Tuấn",
    "roomId": "room-b",
    "roomName": "Phòng B",
    "status": "Chờ cọc 30%",
    "paymentStatus": "Chờ cọc 30%",
    "depositReserved": false,
    "extraIds": ["ext-makeup"],
    "editStaffId": "u-tuan",
    "lateReceivedAmount": 0,
    "holdPolicy": "…",
    "finalLink": null,
    "cancelReason": null,
    "createdAt": "…",
    "updatedAt": "…"
  }
}
```

### Ví dụ lỗi truy cập booking của khách hàng khác (`403 Forbidden`)

```http
GET /api/bookings/GS-1024
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Bạn không có quyền xem booking của khách hàng khác.",
    "fields": {}
  }
}
```

### Ví dụ không tìm thấy booking (`404 Not Found`)

```http
GET /api/bookings/GS-9999
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{
  "error": {
    "code": "NOT_FOUND",
    "message": "Không tìm thấy booking GS-9999.",
    "fields": {}
  }
}
```

---

## 4. `PATCH /api/bookings/:id`

- **Roles được phép:** `admin`.
- **Mô tả:** Đổi lịch (`action = "reschedule"`) hoặc hủy booking (`action = "cancel"`). Booking đã `Hoàn thành` hoặc `Đã hủy` không thể chỉnh sửa (`409 CONFLICT`).
  - **Khóa khi đang có phiên thanh toán còn hạn (PO #7 câu 2 & câu 3):** Cả `reschedule` và `cancel` đều trả `409 CONFLICT` (kèm giờ hết hạn `HH:MM`) nếu booking đang có giao dịch `pending` còn hạn (`expires_at > now`).
  - **Quy tắc đổi lịch (`action = "reschedule"` — PO #7 câu 1, 4, 7, 12 & PO #8 câu 6):**
    - Chỉ cho phép khi `status` là `Chờ cọc 30%` hoặc `Đã đặt lịch` **và** việc `Chụp ảnh` (`shoot`) chưa chuyển sang `Đang thực hiện`/`Hoàn thành` (nếu không trả `409 CONFLICT`).
    - Gói và giá bị khóa từ lúc tạo booking (**R3**). Khung giờ mới phải nằm trong `system_settings.openingHours` hiện tại và vượt qua clash check nửa mở `[start, end)` (**R1**, loại trừ chính booking đang sửa).
    - **Khôi phục booking `depositReserved = true` (PO #5 Q1, PO #7 Q1 & Q11):** Nếu booking đang `Chờ cọc 30%` nhưng `depositReserved = true` (đã thu cọc 30% trước đó mà bị trùng lịch lúc confirm R4) và giờ mới trống, server tự chuyển sang `status = "Đã đặt lịch"`, `paymentStatus = "Đã cọc 30%"`, `depositReserved = false`, tạo `schedule_blocks`, tạo đủ danh sách `staff_jobs` gồm **3 việc** — `Trang điểm` (`makeup`, chỉ tạo khi booking có make-up; bỏ qua nếu không có make-up), `Chụp ảnh` (`shoot`), và `Chỉnh ảnh` (`edit`, giao cho nhân sự phụ trách chỉnh ảnh, mặc định có thể là thợ chụp của booking) — đều ở trạng thái `Chưa thực hiện`, đồng thời tạo reminder mới (khách không phải thanh toán lại).
    - Tính lại reminder theo mốc sớm nhất mới (cập nhật reminder `pending` hoặc tạo/lên lịch reminder `pending` mới nếu reminder cũ đã `sent`).
  - **Quy tắc hủy lịch (`action = "cancel"` — PO #7 câu 2 & PO #8 câu 3):** Chuyển `status = "Đã hủy"`, giải phóng `schedule_blocks` và loại reminder `pending`, giữ `staff_jobs` hiển thị nhưng khóa cập nhật, và giữ nguyên `conversation.status = "Đã chốt lịch"`.

### Request Body

| Trường | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `action` | `string` | Có | Một trong: `reschedule`, `cancel` |
| `date` | `string` | Khi `reschedule` | `YYYY-MM-DD` |
| `makeupStart` | `string \| null` | Không | `HH:mm` |
| `makeupEnd` | `string \| null` | Không | `HH:mm` |
| `makeupStaffId` | `string \| null` | Không | ID nhân sự make-up |
| `shootStart` | `string` | Khi `reschedule` | `HH:mm` |
| `shootEnd` | `string` | Khi `reschedule` | `HH:mm`, `shootStart < shootEnd` |
| `photographerId` | `string` | Khi `reschedule` | ID thợ chụp |
| `roomId` | `string` | Khi `reschedule` | ID phòng studio |
| `cancelReason` | `string` | Khi `cancel` | Lý do hủy (`5–300` ký tự sau khi trim) |

### Ví dụ đổi lịch bị trùng tài nguyên (`409 Conflict`)

```http
PATCH /api/bookings/GS-1021
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "action": "reschedule",
  "date": "2026-10-24",
  "makeupStart": "08:00",
  "makeupEnd": "09:00",
  "makeupStaffId": "u-mai",
  "shootStart": "09:00",
  "shootEnd": "11:00",
  "photographerId": "u-tuan",
  "roomId": "room-b"
}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "SCHEDULE_CLASH",
    "message": "Không thể đổi lịch vì trùng tài nguyên: Mai bận 08:00–12:00 ngày 2026-10-24.",
    "fields": {}
  }
}
```

### Ví dụ đổi lịch thành công (`200 OK`)

```http
PATCH /api/bookings/GS-1021
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "action": "reschedule",
  "date": "2026-10-29",
  "makeupStart": null,
  "makeupEnd": null,
  "makeupStaffId": null,
  "shootStart": "10:00",
  "shootEnd": "12:00",
  "photographerId": "u-tuan",
  "roomId": "room-b"
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "booking": {
    "id": "GS-1021",
    "conversationId": null,
    "customerId": "u-linh",
    "customerName": "Linh",
    "packageId": "pkg-grad-premium",
    "packageName": "Gói Tốt nghiệp Premium",
    "shootType": "Tốt nghiệp cá nhân",
    "editedPhotosLimit": 30,
    "price": 1800000,
    "depositAmount": 540000,
    "remainingAmount": 1260000,
    "date": "2026-10-29",
    "makeupStart": null,
    "makeupEnd": null,
    "makeupStaffId": null,
    "makeupStaffName": null,
    "shootStart": "10:00",
    "shootEnd": "12:00",
    "photographerId": "u-tuan",
    "photographerName": "Tuấn",
    "roomId": "room-b",
    "roomName": "Phòng B",
    "status": "Đã đặt lịch",
    "paymentStatus": "Đã cọc 30%",
    "depositReserved": false,
    "extraIds": [],
    "editStaffId": null,
    "lateReceivedAmount": 0,
    "holdPolicy": "…",
    "finalLink": null,
    "cancelReason": null,
    "createdAt": "…",
    "updatedAt": "…"
  }
}
```

### Ví dụ hủy booking thành công (`200 OK`)

```http
PATCH /api/bookings/GS-1021
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "action": "cancel",
  "cancelReason": "Khách yêu cầu hủy buổi chụp dự phòng."
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "booking": {
    "id": "GS-1021",
    "conversationId": null,
    "customerId": "u-linh",
    "customerName": "Linh",
    "packageId": "pkg-grad-premium",
    "packageName": "Gói Tốt nghiệp Premium",
    "shootType": "Tốt nghiệp cá nhân",
    "editedPhotosLimit": 30,
    "price": 1800000,
    "depositAmount": 540000,
    "remainingAmount": 1260000,
    "date": "2026-10-29",
    "makeupStart": null,
    "makeupEnd": null,
    "makeupStaffId": null,
    "makeupStaffName": null,
    "shootStart": "10:00",
    "shootEnd": "12:00",
    "photographerId": "u-tuan",
    "photographerName": "Tuấn",
    "roomId": "room-b",
    "roomName": "Phòng B",
    "status": "Đã hủy",
    "paymentStatus": "Đã cọc 30%",
    "depositReserved": false,
    "extraIds": [],
    "editStaffId": null,
    "lateReceivedAmount": 0,
    "holdPolicy": "…",
    "finalLink": null,
    "cancelReason": "Khách yêu cầu hủy buổi chụp dự phòng.",
    "createdAt": "…",
    "updatedAt": "…"
  }
}
```

### Ví dụ lỗi Validation (`400 Bad Request`)

```http
PATCH /api/bookings/GS-1024
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "action": "cancel",
  "cancelReason": "Hủy"
}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Thông tin cập nhật booking chưa hợp lệ.",
    "fields": {
      "cancelReason": "Vui lòng nhập lý do hủy tối thiểu 5 ký tự."
    }
  }
}
```

---

## 5. `GET /api/bookings/:id/gallery`

- **Roles được phép:** `customer` (chủ booking), `staff` (được phân công), `admin`.
- **Mô tả:** Lấy danh sách ảnh preview, danh sách ID ảnh khách đã chọn, giới hạn số ảnh theo gói (`editedPhotosLimit`), link file ảnh hoàn chỉnh (`finalLink`) và cờ `canReceive` cho màn G9. Trong `MOCK_MODE=empty`, `previews` và `selectedPhotoIds` trả về `[]`.

### Ví dụ thành công (`200 OK`)

```http
GET /api/bookings/GS-1023/gallery
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "bookingId": "GS-1023",
  "status": "Đã đặt lịch",
  "paymentStatus": "Đã cọc 30%",
  "editedPhotosLimit": 30,
  "previews": [
    {
      "id": "PREV-1023-01",
      "bookingId": "GS-1023",
      "fileName": "gs1023-preview-01.jpg",
      "mimeType": "image/jpeg",
      "size": 245760,
      "imageUrl": "…",
      "uploadedBy": "u-tuan",
      "uploadedAt": "…"
    },
    …
  ],
  "selectedPhotoIds": [],
  "finalLink": null,
  "canReceive": false
}
```

### Ví dụ không tìm thấy booking (`404 Not Found`)

```http
GET /api/bookings/GS-9999/gallery
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{
  "error": {
    "code": "NOT_FOUND",
    "message": "Không tìm thấy gallery cho booking GS-9999.",
    "fields": {}
  }
}
```

---

## 6. `PUT /api/bookings/:id/gallery/selection`

- **Roles được phép:** `customer` (chủ booking).
- **Mô tả:** Lưu danh sách `selectedPhotoIds` khách chọn để studio chỉnh sửa. Mọi ID phải thuộc `previews` của chính booking đó và không vượt quá `editedPhotosLimit` (30 ảnh với `Gói Tốt nghiệp Premium`).
  - **Khóa danh sách sau thanh toán 70% (PO #8 câu 9 & #7 câu 10):** Khách được sửa danh sách ảnh chọn cho đến khi khoản 70% thanh toán thành công; khi `paymentStatus = "Đã thanh toán đủ"` (hoặc booking `Hoàn thành`/`Đã hủy`), mọi cập nhật đều trả `409 CONFLICT`.

### Request Body

| Trường | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `selectedPhotoIds` | `string[]` | Có | Mảng ID ảnh preview hợp lệ, không trùng lặp, độ dài `1..editedPhotosLimit` |

### Ví dụ thành công (`200 OK`)

```http
PUT /api/bookings/GS-1023/gallery/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{
  "selectedPhotoIds": ["PREV-1023-01", "PREV-1023-02"]
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "bookingId": "GS-1023",
  "editedPhotosLimit": 30,
  "selectedPhotoIds": ["PREV-1023-01", "PREV-1023-02"],
  "selectedCount": 2
}
```

### Ví dụ lỗi danh sách chọn rỗng (`400 Bad Request`)

```http
PUT /api/bookings/GS-1023/gallery/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{
  "selectedPhotoIds": []
}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Danh sách ảnh chọn chưa hợp lệ.",
    "fields": {
      "selectedPhotoIds": "Vui lòng chọn ít nhất 1 ảnh preview."
    }
  }
}
```

### Ví dụ lỗi sai vai trò (`403 Forbidden`)

```http
PUT /api/bookings/GS-1023/gallery/selection
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "selectedPhotoIds": ["PREV-1023-01"]
}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Chỉ khách hàng sở hữu booking mới được chọn ảnh chỉnh sửa.",
    "fields": {}
  }
}
```

---

### Ví dụ lỗi chọn ảnh trên booking của khách hàng khác (`403 Forbidden`)

```http
PUT /api/bookings/GS-1023/gallery/selection
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{
  "selectedPhotoIds": ["PREV-1023-01"]
}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Bạn không có quyền chọn ảnh trên booking của khách hàng khác.",
    "fields": {}
  }
}
```

## 7. `PATCH /api/bookings/:id/final-link`

- **Roles được phép:** `admin`.
- **Mô tả:** Admin gắn hoặc cập nhật đường dẫn tải bộ ảnh hoàn chỉnh (`finalLink`) cho booking (màn G10). Chỉ cho phép URL hợp lệ bắt đầu bằng `https://` hoặc `http://`, tối đa `500` ký tự.
  - **Điều kiện nghiệp vụ (PO #7 Q11):** Chỉ được gắn `finalLink` khi `booking.status = "Đã đặt lịch"`, `paymentStatus = "Đã thanh toán đủ"` **VÀ** công việc `Chỉnh ảnh` (`taskType = "edit"`) của booking đã ở trạng thái `Hoàn thành`. Nếu chưa trả đủ 70%, việc `Chỉnh ảnh` chưa `Hoàn thành`, hoặc booking không ở trạng thái `Đã đặt lịch` → trả `409 CONFLICT` kèm lý do cụ thể. Sau khi gắn `finalLink` thành công, công việc `Chỉnh ảnh` (`edit`) bị khóa trạng thái (`07-staff.md`).

### Request Body

| Trường | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `finalLink` | `string` | Có | URL hợp lệ (`http://` hoặc `https://`), độ dài `10–500` ký tự |

### Ví dụ thành công (`200 OK`)

```http
PATCH /api/bookings/GS-1022/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "finalLink": "https://drive.gradstudio.test/final/GS-1022"
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "booking": {
    "id": "GS-1022",
    "status": "Đã đặt lịch",
    "paymentStatus": "Đã thanh toán đủ",
    "finalLink": "https://drive.gradstudio.test/final/GS-1022",
    "updatedAt": "…"
  }
}
```

### Ví dụ lỗi chưa trả đủ 70% hoặc chưa hoàn thành việc chỉnh ảnh (`409 Conflict` — PO #7 Q11)

```http
PATCH /api/bookings/GS-1023/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "finalLink": "https://drive.gradstudio.test/final/GS-1023"
}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "CONFLICT",
    "message": "Booking GS-1023 chỉ được gắn link ảnh cuối sau khi đã thanh toán đủ 70% và công việc chỉnh ảnh đã Hoàn thành.",
    "fields": {}
  }
}
```

### Ví dụ lỗi URL không hợp lệ (`400 Bad Request`)

```http
PATCH /api/bookings/GS-1022/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "finalLink": "khong-phai-url"
}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Đường dẫn ảnh hoàn chỉnh không hợp lệ.",
    "fields": {
      "finalLink": "Vui lòng nhập URL hợp lệ bắt đầu bằng https:// hoặc http://."
    }
  }
}
```

### Ví dụ lỗi sai vai trò (`403 Forbidden`)

```http
PATCH /api/bookings/GS-1022/final-link
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{
  "finalLink": "https://drive.gradstudio.test/final/GS-1022"
}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Chỉ Admin mới được gắn link file ảnh hoàn chỉnh.",
    "fields": {}
  }
}
```

---

## 8. `POST /api/bookings/:id/receive`

- **Roles được phép:** `customer` (chủ booking).
- **Mô tả:** Khách hàng bấm **Nhận ảnh** ở màn G9 để xác nhận nhận bộ ảnh hoàn chỉnh, chuyển trạng thái booking sang `Hoàn thành` và **tự động chuyển hội thoại liên kết (`conversation.status`) sang `Hoàn thành`** (**PO #8 câu 4**).
- **Điều kiện nghiệp vụ (`409 Conflict`):** Booking phải đang ở trạng thái `Đã đặt lịch`, có `paymentStatus = "Đã thanh toán đủ"` và `finalLink` khác `null`.

### Ví dụ lỗi chưa thanh toán đủ 70% (`409 Conflict`)

```http
POST /api/bookings/GS-1023/receive
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "CONFLICT",
    "message": "Booking GS-1023 cần thanh toán đủ 70% còn lại và có link ảnh hoàn chỉnh trước khi nhận ảnh.",
    "fields": {}
  }
}
```

### Ví dụ thành công — Linh nhận ảnh cho `GS-1022` (`200 OK`)

```http
POST /api/bookings/GS-1022/receive
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "booking": {
    "id": "GS-1022",
    "status": "Hoàn thành",
    "paymentStatus": "Đã thanh toán đủ",
    "finalLink": "https://drive.gradstudio.test/final/GS-1022",
    "updatedAt": "…"
  }
}
```

### Ví dụ lỗi sai vai trò (`403 Forbidden`)

```http
POST /api/bookings/GS-1022/receive
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Chỉ khách hàng sở hữu booking mới được xác nhận nhận ảnh.",
    "fields": {}
  }
}
```

---

## Changes

- `2026-12-22`: Bổ sung `extraIds` và `editStaffId` (tùy chọn) vào `Schema Booking`; làm rõ `depositClashReason` kèm số tiền cọc định dạng VNĐ (ví dụ `540.000₫`) cùng lý do trùng nhân sự/phòng.
- `2026-12-22`: Làm rõ thông điệp `409` chứa "Khách đã gửi yêu cầu đổi giờ" khi khách gửi yêu cầu đổi lịch trước khi tạo booking, yêu cầu make-up khi có `ext-makeup`, trường tùy chọn `depositClashReason` khi `depositReserved: true`, và `editStaffId` tùy chọn khi tạo booking (PO #2 câu 2, #3 câu 3, #4 câu 2, #7 câu 11).
- `2026-12-21`: Đồng bộ quy tắc tạo công việc nhân viên và điều kiện gắn `finalLink` theo quyết định chính thức của Product Owner (**PO #5 Q1, PO #7 Q8 & Q11**): khi booking chuyển sang `Đã đặt lịch` (cọc thành công hoặc Admin đổi lịch khôi phục từ cọc bảo lưu `depositReserved = true`), hệ thống tạo đủ 3 việc gồm `Trang điểm` (`makeup`, nếu booking có make-up), `Chụp ảnh` (`shoot`) và `Chỉnh ảnh` (`edit`); `PATCH /api/bookings/:id/final-link` chỉ thành công khi booking đang `Đã đặt lịch`, đã thanh toán đủ 70% (`Đã thanh toán đủ`) **và** công việc `Chỉnh ảnh` (`edit`) đã `Hoàn thành` (trước đó trả `409 CONFLICT`), đồng thời khóa việc `edit` sau khi gắn link.
- `2026-12-19`: Đồng bộ `05-bookings.md` với P04 (`depositReserved`, `lateReceivedAmount`) và toàn bộ quyết định PO (khôi phục cọc giữ chỗ khi đổi lịch, khóa đổi/hủy khi có phiên thanh toán còn hạn, phạm vi đổi lịch theo trạng thái việc chụp & giờ mở cửa, khóa chọn ảnh sau trả 70%, gắn `finalLink` sau trả đủ và tự chuyển hội thoại sang `Hoàn thành` khi `Nhận ảnh`) (Fix P02).
- `2026-12-14`: Bổ sung bước tiên quyết tự chạy cho `CONV-1024` để `05-bookings.md` chạy độc lập sau `npm run seed`, bổ sung kiểm thử S4 `403 Forbidden` cho `customer2` và quy tắc R1/R2/R5/R6/R7 (PA#4 P02).
- `2026-11-29`: Khởi tạo contract cho `05-bookings.md` (Task T04) với 8 endpoint quản lý booking & gallery, bảo toàn trạng thái `GS-1024` (`Chờ cọc 30%`) và `GS-1023` (`Đã đặt lịch` / `Đã cọc 30%`) cho `06-payments.md`, `07-staff.md`, `09-notifications.md`.
