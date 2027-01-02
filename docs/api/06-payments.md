# 06 · Payments API

Đặc tả các endpoint thanh toán qua **Test Payment Gateway** cho khoản cọc **30%** (luồng **G7**) và khoản **70%** còn lại (luồng **G9**), cũng như lịch sử thanh toán để khách hàng và Admin theo dõi (**G10**).

> **Cổng thanh toán Sandbox (PA#3 & PA#4 · Quy tắc R8):**
> - Ở PA#3 mock, `POST /api/payments` trả về `checkoutUrl` trỏ tới `/test-payment/:id`.
> - Ở PA#4 Express, backend tích hợp **VNPay Sandbox** (`VNP_TMN_CODE`, `VNP_HASH_SECRET`, `VNP_URL`, `VNP_RETURN_URL`): `POST /api/payments` khởi tạo phiên có thời hạn **15 phút** (`expiresAt`, khớp `vnp_ExpireDate`) và trả về `checkoutUrl` có chữ ký `HMAC-SHA512`; màn kết quả gọi `POST /api/payments/:id/confirm` gửi toàn bộ `gatewayParams` (`vnp_*`) để server xác thực chữ ký bằng `crypto.timingSafeEqual`, kiểm tra `vnp_TxnRef` và `vnp_Amount === payment.amount * 100` (**R3**), rồi cập nhật trạng thái trong PostgreSQL transaction (**R4**, idempotent theo **R8**).
> - **Chạy độc lập sau `npm run seed`:** Mục 2 tự chạy bước tiên quyết chọn ảnh cho `GS-1023` và tạo `GS-1024` để toàn bộ file chạy độc lập không cần file khác. Mục 4 chỉ chạy các ví dụ từ chối (`400`/`401`/`403`/`404`) vì chữ ký `vnp_SecureHash` hợp lệ chỉ có từ cổng thanh toán hoặc khóa bí mật của server.

---

## 1. `GET /api/payments`

- **Roles được phép:** `customer`, `admin`.
- **Mô tả:** Lấy danh sách giao dịch thanh toán. `customer` chỉ nhận được các giao dịch thuộc booking của chính mình; `admin` nhận được toàn bộ giao dịch để đối soát ở màn G10. Trong `MOCK_MODE=empty`, `payments` trả về `[]`.

### Query Parameters

| Tham số | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `bookingId` | `string` | Không | Lọc theo mã booking (ví dụ `GS-1024`), độ dài `1–20` ký tự, `[A-Za-z0-9-]` |
| `status` | `string` | Không | Một trong: `pending`, `succeeded`, `failed` |

### Ví dụ thành công (`200 OK`)

```http
GET /api/payments
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "payments": [
    {
      "id": "PAY-1023-DEP",
      "bookingId": "GS-1023",
      "customerId": "u-linh",
      "packageName": "Gói Tốt nghiệp Premium",
      "type": "deposit",
      "amount": 540000,
      "status": "succeeded",
      "checkoutUrl": "/test-payment/PAY-1023-DEP",
      "redirectUrl": "/my-bookings?bookingId=GS-1023",
      "failureReason": null,
      "expiresAt": null,
      "receivedAfterExpiry": false,
      "createdAt": "…",
      "paidAt": "…"
    },
    …
  ]
}
```

### Ví dụ lỗi tham số lọc không hợp lệ (`400 Bad Request`)

```http
GET /api/payments?status=unknown
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Tham số lọc giao dịch không hợp lệ.",
    "fields": {
      "status": "Trạng thái phải là pending, succeeded hoặc failed."
    }
  }
}
```

### Ví dụ lỗi chưa đăng nhập (`401 Unauthorized`)

```http
GET /api/payments
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Bạn cần đăng nhập để xem lịch sử thanh toán.",
    "fields": {}
  }
}
```

### Ví dụ lỗi sai vai trò (`403 Forbidden`)

```http
GET /api/payments
Authorization: Bearer {{token:mai}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Tài khoản nhân sự không có quyền truy cập danh sách thanh toán.",
    "fields": {}
  }
}
```

---

## 2. `POST /api/payments`

- **Roles được phép:** `customer`.
- **Mô tả:** Khởi tạo một phiên thanh toán cho cọc 30% (`deposit`) hoặc 70% còn lại (`remaining`). Số tiền `amount` được tính tự động ở phía server theo gói của booking (`GS-1024`: `540000` cho `deposit`, `1260000` cho `remaining`), client không tự gửi số tiền. Mỗi phiên thanh toán mới có hạn **15 phút** được trả về ở trường `expiresAt` (ISO 8601), khớp chính xác với tham số `vnp_ExpireDate` trong `checkoutUrl` gửi sang VNPay Sandbox.

### Request Body

| Trường | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `bookingId` | `string` | Có | Mã booking hợp lệ, độ dài `1–20` ký tự |
| `type` | `string` | Có | Một trong: `deposit`, `remaining` |

### Các trường bổ sung trong `payment` Response

| Trường | Kiểu | Mô tả |
|---|---|---|
| `expiresAt` | `string \| null` | Mốc hết hạn phiên thanh toán (ISO 8601, bằng `createdAt + 15 phút`, khớp `vnp_ExpireDate` khi tạo phiên mới; có thể là `null` ở bản ghi lịch sử từ seed). |
| `receivedAfterExpiry` | `boolean` | Mặc định `false`; chuyển sang `true` nếu cổng xác nhận thành công nhưng server nhận kết quả sau thời điểm `expiresAt` (xem mục 4). |

### Quy tắc nghiệp vụ (`409 Conflict`)

- **Chống tạo phiên trùng khi phiên cũ còn hạn:** Nếu cùng `bookingId` và cùng đợt (`deposit` hoặc `remaining`) đang có một phiên `status = "pending"` còn hạn (`expires_at > now`), server từ chối bằng `409 CONFLICT` và trong `error.message` **nêu rõ giờ hết hạn theo định dạng `HH:MM`** (ví dụ `14:15`). Khi phiên trước đã hết hạn (`now >= expires_at`) hoặc chuyển `failed`, khách hàng được phép tạo phiên mới ngay.
- **`type = "deposit"`:** Chỉ được phép khi `booking.status = "Chờ cọc 30%"`, `booking.paymentStatus = "Chờ cọc 30%"` **và** `booking.depositReserved = false`. Nếu booking đã có `depositReserved = true` (đã ghi nhận tiền cọc giữ chỗ sau khi xảy ra trùng lịch lúc confirm R4, đang chờ Admin sắp xếp lại lịch) hoặc đã cọc/hủy/hoàn thành → trả `409 CONFLICT`.
- **`type = "remaining"` (70% còn lại — Quy tắc R6):** Bắt buộc đồng thời các điều kiện sau, nếu thiếu bất kỳ điều kiện nào trả `409 CONFLICT`:
  1. `booking.status = "Đã đặt lịch"` và `booking.paymentStatus = "Đã cọc 30%"`.
  2. Công việc `Chụp ảnh` (`task_type = "shoot"`) của booking đã ở trạng thái `Hoàn thành`.
  3. Khách hàng đã chọn ảnh chỉnh sửa trong gallery với số lượng hợp lệ: `1 <= selectedPhotoIds.length <= booking.editedPhotosLimit` (ít nhất `1` ảnh và không vượt giới hạn gói).
  - Trong thời gian phiên `remaining` đang `pending` và còn hạn (`expires_at > now`), công việc `Trang điểm` (`makeup`) và `Chụp ảnh` (`shoot`) của booking bị khóa ở trạng thái `Hoàn thành` (`07-staff.md`, **PO #1 Q1 & PO #3 Q1**).
- **Quy tắc R3:** Client tuyệt đối không tự gửi `amount` (nếu gửi trường thừa ngoài schema `bookingId`, `type` sẽ bị từ chối `400 VALIDATION_ERROR`).

### Ví dụ lỗi chưa hoàn thành buổi chụp trước khi thanh toán 70% (`409 Conflict` — Quy tắc R6)

```http
POST /api/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"bookingId": "GS-1021", "type": "remaining"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "CONFLICT",
    "message": "…",
    "fields": {}
  }
}
```

### Ví dụ lỗi chưa chọn ảnh trước khi thanh toán 70% (`409 Conflict` — Quy tắc R6)

```http
POST /api/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"bookingId": "GS-1023", "type": "remaining"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "CONFLICT",
    "message": "Vui lòng chọn ít nhất 1 ảnh chỉnh sửa trong gallery trước khi thanh toán 70% còn lại.",
    "fields": {}
  }
}
```

### Bước tiên quyết chạy độc lập — Chọn ảnh cho `GS-1023` (`200 OK`)

```http
PUT /api/bookings/GS-1023/gallery/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"selectedPhotoIds": ["PREV-1023-01", "PREV-1023-02"]}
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

### Ví dụ thành công — Tạo giao dịch 70% còn lại cho `GS-1023` (`201 Created`)

```http
POST /api/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"bookingId": "GS-1023", "type": "remaining"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "payment": {
    "id": "…",
    "bookingId": "GS-1023",
    "customerId": "u-linh",
    "packageName": "Gói Tốt nghiệp Premium",
    "type": "remaining",
    "amount": 1260000,
    "status": "pending",
    "checkoutUrl": "…",
    "redirectUrl": "/bookings/GS-1023/gallery",
    "failureReason": null,
    "expiresAt": "…",
    "receivedAfterExpiry": false,
    "createdAt": "…",
    "paidAt": null
  }
}
```

### Bước tiên quyết chạy độc lập — Chốt đề xuất và tạo `GS-1024`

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
  "note": "Make-up 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B."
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
  "decision": "accepted"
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

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId": "CONV-1024"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "booking": {
    "id": "GS-1024",
    "status": "Chờ cọc 30%",
    "paymentStatus": "Chờ cọc 30%",
    …
  }
}
```

### Ví dụ thành công — Tạo giao dịch cọc 30% cho `GS-1024` (`201 Created`)

```http
POST /api/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"bookingId": "GS-1024", "type": "deposit"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "payment": {
    "id": "…",
    "bookingId": "GS-1024",
    "customerId": "u-linh",
    "packageName": "Gói Tốt nghiệp Premium",
    "type": "deposit",
    "amount": 540000,
    "status": "pending",
    "checkoutUrl": "…",
    "redirectUrl": "/my-bookings?bookingId=GS-1024",
    "failureReason": null,
    "expiresAt": "…",
    "receivedAfterExpiry": false,
    "createdAt": "…",
    "paidAt": null
  }
}
```

### Ví dụ lỗi đang có phiên `pending` còn hạn cho cùng booking & đợt (`409 Conflict`)

```http
POST /api/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"bookingId": "GS-1024", "type": "deposit"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "CONFLICT",
    "message": "…",
    "fields": {}
  }
}
```

### Ví dụ lỗi client tự gửi `amount` (`400 Bad Request` — Quy tắc R3)

```http
POST /api/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"bookingId": "GS-1023", "type": "remaining", "amount": 1000}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Thông tin khởi tạo thanh toán chưa hợp lệ.",
    "fields": {
      "amount": "Không được phép tự truyền số tiền thanh toán."
    }
  }
}
```

### Ví dụ lỗi Validation (`400 Bad Request`)

```http
POST /api/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"bookingId": "", "type": "full"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Thông tin khởi tạo thanh toán chưa hợp lệ.",
    "fields": {
      "bookingId": "Vui lòng chọn mã booking cần thanh toán.",
      "type": "Loại thanh toán phải là deposit hoặc remaining."
    }
  }
}
```

### Ví dụ lỗi không đúng vai trò (`403 Forbidden`)

```http
POST /api/payments
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"bookingId": "GS-1024", "type": "deposit"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Chỉ khách hàng mới được khởi tạo giao dịch thanh toán.",
    "fields": {}
  }
}
```

### Ví dụ lỗi truy cập tạo giao dịch cho booking của khách hàng khác (`403 Forbidden` — S4)

```http
POST /api/payments
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{"bookingId": "GS-1024", "type": "deposit"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Bạn không có quyền thanh toán cho booking của khách hàng khác.",
    "fields": {}
  }
}
```

### Ví dụ lỗi không tìm thấy booking (`404 Not Found`)

```http
POST /api/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"bookingId": "GS-9999", "type": "deposit"}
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

## 3. `GET /api/payments/:id`

- **Roles được phép:** `customer`, `admin`.
- **Mô tả:** Lấy chi tiết một phiên thanh toán và thông tin tóm tắt của booking liên quan để hiển thị trên trang Test Payment Gateway (`/test-payment/:id`). Nếu mở trực tiếp URL với ID chưa tồn tại (ví dụ trước bước G7), trả về `404` để Frontend hiển thị thông báo rõ ràng thay vì trắng trang.

### Path Parameters

| Tham số | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `id` | `string` | Có | Mã giao dịch thanh toán, độ dài `1–40` ký tự |

### Ví dụ thành công (`200 OK`)

```http
GET /api/payments/PAY-1023-DEP
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "payment": {
    "id": "PAY-1023-DEP",
    "bookingId": "GS-1023",
    "customerId": "u-linh",
    "packageName": "Gói Tốt nghiệp Premium",
    "type": "deposit",
    "amount": 540000,
    "status": "succeeded",
    "checkoutUrl": "…",
    "redirectUrl": "/my-bookings?bookingId=GS-1023",
    "failureReason": null,
    "expiresAt": null,
    "receivedAfterExpiry": false,
    "createdAt": "…",
    "paidAt": "…"
  },
  "booking": {
    "id": "GS-1023",
    "packageName": "Gói Tốt nghiệp Premium",
    "status": "Đã đặt lịch",
    "paymentStatus": "Đã cọc 30%",
    "depositReserved": false,
    "price": 1800000,
    "depositAmount": 540000,
    "remainingAmount": 1260000
  }
}
```

### Ví dụ lỗi truy cập giao dịch của khách hàng khác (`403 Forbidden` — S4)

```http
GET /api/payments/PAY-1023-DEP
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Bạn không có quyền xem giao dịch thanh toán của khách hàng khác.",
    "fields": {}
  }
}
```

### Ví dụ không tìm thấy giao dịch (`404 Not Found`)

```http
GET /api/payments/PAY-KHONG-TON-TAI
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{
  "error": {
    "code": "NOT_FOUND",
    "message": "Không tìm thấy phiên thanh toán hoặc giao dịch chưa được khởi tạo.",
    "fields": {}
  }
}
```

---

## 4. `POST /api/payments/:id/confirm`

- **Roles được phép:** `customer` (chủ giao dịch).
- **Mô tả (Quy tắc R3, R4, R8):** Xác nhận kết quả thanh toán trả về từ **VNPay Sandbox** (qua `gatewayParams` chứa chữ ký `vnp_SecureHash` thuật toán `HMAC-SHA512`).
  - **Xác thực chữ ký & số tiền (R3, R8):** Server sắp xếp các tham số `vnp_*` (trừ `vnp_SecureHash`, `vnp_SecureHashType`), ký lại bằng `VNP_HASH_SECRET` và kiểm tra bằng `crypto.timingSafeEqual`. Sai hoặc thiếu chữ ký trả `400 INVALID_SIGNATURE`. Tiếp theo đối chiếu `vnp_TxnRef` với giao dịch và `Number(vnp_Amount) === payment.amount * 100` (**R3**); nếu không khớp trả `409 CONFLICT` (hoặc `400`) và không thay đổi dữ liệu.
  - **Xử lý nguyên tử trong PostgreSQL transaction (khóa bản ghi `FOR UPDATE`):**
    1. **Cổng báo thành công (`vnp_ResponseCode === "00"` và `vnp_TransactionStatus === "00"`) và còn trong hạn (`expires_at IS NULL` hoặc `now <= expires_at`):**
       - Với `type = "deposit"`: server kiểm tra lại trùng lịch tài nguyên (**R1** / **R4**).
         - **Nếu slot còn trống:** cập nhật `payment.status = "succeeded"`, ghi `paidAt`/`gatewayTransactionNo`/`gatewayResponseCode`, chuyển booking sang `status = "Đã đặt lịch"`, `paymentStatus = "Đã cọc 30%"`, `depositReserved = false`, tạo `schedule_blocks`, tạo đủ `staff_jobs` (**PO #5 Q1 & PO #7 Q11**) gồm **3 việc** — `Trang điểm` (`makeup`, chỉ tạo khi booking có make-up; bỏ qua nếu booking không có make-up), `Chụp ảnh` (`shoot`), và `Chỉnh ảnh` (`edit`, giao cho nhân sự phụ trách chỉnh ảnh — mặc định có thể là thợ chụp của booking) — đều ở trạng thái `Chưa thực hiện`, và tạo reminder trong `notifications` theo cấu hình `reminderHoursBefore` của Superadmin → trả `200 OK`.
         - **Nếu trùng lịch lúc confirm cọc (R4):** vẫn commit ghi nhận đã thu tiền từ cổng để không mất tiền khách: cập nhật `payment.status = "succeeded"` (kèm `paidAt`, `gatewayTransactionNo`, `gatewayResponseCode`), `booking.status` **giữ nguyên `"Chờ cọc 30%"`**, `booking.paymentStatus = "Đã cọc 30%"`, `booking.depositReserved = true`, **không tạo** `schedule_blocks`/`staff_jobs`/`notifications` → trả `409 CONFLICT` đúng One Error Shape với `error.message` nêu rõ lý do trùng (nhân sự/phòng và khung giờ bị chiếm).
       - Với `type = "remaining"`: cập nhật `payment.status = "succeeded"`, chuyển `booking.paymentStatus = "Đã thanh toán đủ"`, khóa danh sách ảnh chọn ở bản lưu gần nhất, khóa vĩnh viễn công việc `Trang điểm` (`makeup`) và `Chụp ảnh` (`shoot`) ở trạng thái `Hoàn thành`, đồng thời mở khóa cho nhân viên bắt đầu công việc `Chỉnh ảnh` (`edit`) (**PO #1 Q1, PO #3 Q1, PO #7 Q8 & Q11**) → trả `200 OK`.
    2. **Nhận kết quả sau hạn phiên (R8):** Xác minh chữ ký/tham số và kết quả thành công từ cổng (`vnp_ResponseCode === "00"` & `vnp_TransactionStatus === "00"`), nhưng thời điểm xác nhận đã vượt quá hạn phiên (`expires_at IS NOT NULL` và `now > expires_at`):
       - Cập nhật `payment.status = "failed"`, `payment.receivedAfterExpiry = true`, lưu `gatewayTransactionNo`/`gatewayResponseCode`/`failureReason`.
       - **Không đổi** trạng thái booking (`booking.status`, `booking.paymentStatus`, `booking.depositReserved` giữ nguyên) và **không tính** giao dịch này vào phần đã thanh toán; không tạo `schedule_blocks`/`staff_jobs`/`notifications`.
       - Trả `409 CONFLICT` đúng One Error Shape kèm lý do phiên đã quá hạn.
    3. **Hủy hoặc thất bại từ cổng thanh toán (`vnp_ResponseCode !== "00"` hoặc `vnp_TransactionStatus !== "00"`):**
       - Cập nhật `payment.status = "failed"`, lưu `gatewayResponseCode`, `gatewayTransactionNo` (nếu có) và `failureReason`.
       - **Không đổi** trạng thái booking (`booking.status`, `booking.paymentStatus`, `booking.depositReserved` giữ nguyên).
       - Trả `200 OK` kèm `payment` (`status: "failed"`), `booking` hiện tại và `redirectUrl`. Khách hàng được phép gọi `POST /api/payments` tạo phiên mới ngay lập tức.
    4. **Tính idempotent khi gửi lại kết quả VNPay hợp lệ (R8):**
       - Khi gửi lại **cùng kết quả VNPay hợp lệ lần 2** (hoặc tải lại trang kết quả) trên giao dịch đã kết thúc (`succeeded`/`failed`):
         - Nếu giao dịch đã hoàn tất bình thường (`payment.status = "succeeded"` và `booking.depositReserved = false` với cọc, hoặc `remaining` đã `succeeded`) → trả **`200 OK`** kèm trạng thái `payment`, `booking`, `redirectUrl` đã lưu; **không trả `500`**, **không nhân đôi** `schedule_blocks`, `staff_jobs` hay `notifications`.
         - Nếu giao dịch đã ghi nhận kết quả lỗi nghiệp vụ trước đó (`payment.status = "succeeded"` & `booking.depositReserved = true` do trùng lịch R4; hoặc `payment.status = "failed"` & `payment.receivedAfterExpiry = true` do nhận sau hạn R8) → trả lại nhất quán `409 CONFLICT` (trạng thái đã lưu), không làm thay đổi dữ liệu hay tạo bản ghi trùng.
         - Nếu giao dịch đã `failed` do hủy/thất bại từ cổng (`receivedAfterExpiry = false`) và gửi lại cùng mã thất bại đó → trả **`200 OK`** kèm trạng thái `failed` đã lưu, không đổi booking và không trả `500`.
         - Nếu gửi lại một kết quả **khác** với kết quả đã lưu của giao dịch đã kết thúc (ví dụ giao dịch đã `failed` nhưng gửi lại mã thành công, hoặc khác `vnp_ResponseCode`/`vnp_TransactionNo`) → từ chối `409 CONFLICT`, không đổi dữ liệu.
  - Thứ tự kiểm tra: token (`401`) → role (`403`) → cấu trúc `gatewayParams` tối thiểu (`400 VALIDATION_ERROR`) → tồn tại giao dịch (`404`) → quyền sở hữu `payment.customerId` (`403`) → xác thực chữ ký `vnp_SecureHash` (`400 INVALID_SIGNATURE`) → đối chiếu `vnp_TxnRef`/`vnp_Amount` (`409`) → xử lý idempotent / hết hạn / R4 / cập nhật trạng thái trong transaction.
  - **Lưu ý kiểm thử hợp đồng:** Vì chữ ký `vnp_SecureHash` hợp lệ chỉ được sinh bởi cổng thanh toán/khóa bí mật, các block HTTP chạy tự động bên dưới kiểm chứng các tình huống từ chối (`400`/`401`/`403`/`404`); các cấu trúc response `200 OK` và `409 Conflict` cho từng nhánh xử lý sau khi xác thực chữ ký được đặc tả trong các block JSON tham chiếu bên dưới.

### Path Parameters

| Tham số | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `id` | `string` | Có | Mã giao dịch thanh toán, độ dài `1–40` ký tự |

### Request Body

| Trường | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `gatewayParams` | `object` | Có | Map tham số trả về từ VNPay Sandbox (`vnp_TxnRef`, `vnp_Amount`, `vnp_ResponseCode`, `vnp_TransactionStatus`, `vnp_SecureHash`, ...) |

### Đặc tả Response thành công / idempotent lần 2 (`200 OK` — tham chiếu)

```json
{
  "payment": {
    "id": "PAY-1024-DEP",
    "bookingId": "GS-1024",
    "customerId": "u-linh",
    "packageName": "Gói Tốt nghiệp Premium",
    "type": "deposit",
    "amount": 540000,
    "status": "succeeded",
    "checkoutUrl": "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?...",
    "redirectUrl": "/my-bookings?bookingId=GS-1024",
    "failureReason": null,
    "expiresAt": "2026-10-23T14:20:00+07:00",
    "receivedAfterExpiry": false,
    "createdAt": "2026-10-23T14:05:00+07:00",
    "paidAt": "2026-10-23T14:06:00+07:00"
  },
  "booking": {
    "id": "GS-1024",
    "status": "Đã đặt lịch",
    "paymentStatus": "Đã cọc 30%",
    "depositReserved": false
  },
  "redirectUrl": "/my-bookings?bookingId=GS-1024"
}
```

### Đặc tả Response khi hủy hoặc thất bại từ cổng (`200 OK` — tham chiếu)

> Trạng thái lưu trong DB: `payment.status = "failed"`, `payment.receivedAfterExpiry = false`, `booking` giữ nguyên trạng thái trước đó; khách có thể gọi `POST /api/payments` tạo phiên mới ngay.

```json
{
  "payment": {
    "id": "PAY-1024-DEP",
    "bookingId": "GS-1024",
    "customerId": "u-linh",
    "packageName": "Gói Tốt nghiệp Premium",
    "type": "deposit",
    "amount": 540000,
    "status": "failed",
    "checkoutUrl": "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?...",
    "redirectUrl": "/my-bookings?bookingId=GS-1024",
    "failureReason": "Khách hàng hủy giao dịch trên cổng thanh toán VNPay (mã 24).",
    "expiresAt": "2026-10-23T14:20:00+07:00",
    "receivedAfterExpiry": false,
    "createdAt": "2026-10-23T14:05:00+07:00",
    "paidAt": null
  },
  "booking": {
    "id": "GS-1024",
    "status": "Chờ cọc 30%",
    "paymentStatus": "Chờ cọc 30%",
    "depositReserved": false
  },
  "redirectUrl": "/my-bookings?bookingId=GS-1024"
}
```

### Đặc tả Response khi trùng lịch lúc confirm cọc (`409 Conflict` — Quy tắc R4, tham chiếu)

> Trạng thái lưu trong DB: `payment.status = "succeeded"`, `booking.status = "Chờ cọc 30%"`, `booking.paymentStatus = "Đã cọc 30%"`, `booking.depositReserved = true` (không tạo `schedule_blocks`/`staff_jobs`/`notifications`).

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "Khung giờ đã bị booking khác đặt trước (Phòng B bận 14:00–16:00). Khoản cọc 30% đã được ghi nhận giữ chỗ; vui lòng liên hệ Admin để đổi lịch.",
    "fields": {}
  }
}
```

### Đặc tả Response khi nhận kết quả sau hạn phiên (`409 Conflict` — Quy tắc R8, tham chiếu)

> Trạng thái lưu trong DB: `payment.status = "failed"`, `payment.receivedAfterExpiry = true`; booking không đổi trạng thái và không tính giao dịch này vào phần đã trả.

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "Phiên thanh toán đã quá hạn (hết hạn lúc 14:20). Giao dịch nhận sau hạn không được tính vào lịch hẹn; vui lòng liên hệ studio để đối soát.",
    "fields": {}
  }
}
```

### Ví dụ lỗi thiếu `gatewayParams` (`400 Bad Request`)

```http
POST /api/payments/PAY-1023-DEP/confirm
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"gatewayParams": {}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Thiếu tham số xác nhận từ cổng thanh toán.",
    "fields": {
      "gatewayParams": "Vui lòng gửi đầy đủ tham số gatewayParams từ cổng thanh toán."
    }
  }
}
```

### Ví dụ lỗi chữ ký `vnp_SecureHash` giả mạo (`400 Bad Request` — Quy tắc R8)

```http
POST /api/payments/PAY-1023-DEP/confirm
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{
  "gatewayParams": {
    "vnp_TxnRef": "PAY-1023-DEP",
    "vnp_Amount": "54000000",
    "vnp_ResponseCode": "00",
    "vnp_TransactionStatus": "00",
    "vnp_SecureHash": "0000000000000000000000000000000000000000000000000000000000000000"
  }
}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "INVALID_SIGNATURE",
    "message": "Chữ ký xác thực cổng thanh toán không hợp lệ.",
    "fields": {
      "gatewayParams": "Chữ ký vnp_SecureHash không khớp."
    }
  }
}
```

### Ví dụ lỗi chưa đăng nhập (`401 Unauthorized`)

```http
POST /api/payments/PAY-1023-DEP/confirm
Content-Type: application/json

{"gatewayParams": {}}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Bạn cần đăng nhập để xác nhận thanh toán.",
    "fields": {}
  }
}
```

### Ví dụ lỗi xác nhận giao dịch của khách hàng khác (`403 Forbidden` — S4)

```http
POST /api/payments/PAY-1023-DEP/confirm
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{
  "gatewayParams": {
    "vnp_TxnRef": "PAY-1023-DEP",
    "vnp_Amount": "54000000",
    "vnp_ResponseCode": "00",
    "vnp_TransactionStatus": "00",
    "vnp_SecureHash": "0000000000000000000000000000000000000000000000000000000000000000"
  }
}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Bạn không có quyền xác nhận giao dịch của khách hàng khác.",
    "fields": {}
  }
}
```

### Ví dụ lỗi không tìm thấy giao dịch (`404 Not Found`)

```http
POST /api/payments/PAY-KHONG-TON-TAI/confirm
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{
  "gatewayParams": {
    "vnp_TxnRef": "PAY-KHONG-TON-TAI",
    "vnp_Amount": "54000000",
    "vnp_ResponseCode": "00",
    "vnp_TransactionStatus": "00",
    "vnp_SecureHash": "0000000000000000000000000000000000000000000000000000000000000000"
  }
}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{
  "error": {
    "code": "NOT_FOUND",
    "message": "Không tìm thấy giao dịch thanh toán PAY-KHONG-TON-TAI.",
    "fields": {}
  }
}
```

### Ví dụ lỗi xung đột khi tạo lại cọc cho booking đã cọc 30% (`409 Conflict`)

```http
POST /api/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"bookingId": "GS-1023", "type": "deposit"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "CONFLICT",
    "message": "Booking GS-1023 đã thanh toán cọc 30%, không thể tạo lại giao dịch cọc.",
    "fields": {}
  }
}
```

---

## Changes

- `2026-12-21`: Đồng bộ danh sách công việc `staff_jobs` được tạo khi xác nhận cọc 30% thành công và quy tắc khóa/mở khóa công việc ở đợt 70% theo quyết định chính thức của Product Owner (**PO #1 Q1, PO #3 Q1, PO #5 Q1, PO #7 Q8 & Q11**): khi booking chuyển sang `Đã đặt lịch` hệ thống tạo đủ 3 việc `Trang điểm` (`makeup`, nếu booking có make-up), `Chụp ảnh` (`shoot`) và `Chỉnh ảnh` (`edit`); phiên 70% `pending` còn hạn khóa `makeup`/`shoot` ở `Hoàn thành`; xác nhận đủ 70% khóa vĩnh viễn `makeup`/`shoot`, khóa danh sách ảnh chọn và mở khóa cho nhân viên bắt đầu việc `Chỉnh ảnh` (`edit`).
- `2026-12-19`: Cập nhật Contract-First `06-payments.md` theo quyết định PO cho P04: bổ sung `expiresAt` (hạn phiên 15 phút khớp `vnp_ExpireDate`) và `receivedAfterExpiry` trên payment, `depositReserved` trên booking; bổ sung quy tắc `409` chống phiên `pending` còn hạn kèm giờ `HH:MM`, chặn tạo lại cọc khi `depositReserved = true`, và yêu cầu `Chụp ảnh` đã `Hoàn thành` + chọn `1..editedPhotosLimit` ảnh cho đợt `remaining` (70%); đặc tả rõ 4 nhánh `confirm` gồm trùng lịch R4 (`409`, `payment.status = "succeeded"`, `booking.depositReserved = true`), nhận sau hạn R8 (`409`, `payment.status = "failed"`, `receivedAfterExpiry = true`), idempotent lần 2 (`200`/trạng thái đã lưu, không nhân đôi job/reminder), và hủy/thất bại từ cổng (`payment.status = "failed"`, cho phép tạo phiên mới ngay) (Task P04).
- `2026-12-14`: Cập nhật `06-payments.md` cho PA#4: VNPay Sandbox HMAC-SHA512 (`R8`), giao dịch nguyên tử (`R4`), chống tự truyền `amount` (`R3`), bắt buộc chọn ảnh trước 70% (`R6`), chạy độc lập sau `npm run seed`, `confirm` bằng `gatewayParams` với các ví dụ từ chối (`INVALID_SIGNATURE`, S4 `customer2`) (Task P02).
- `2026-11-27`: Khởi tạo contract cho `06-payments.md` (Task T03).
