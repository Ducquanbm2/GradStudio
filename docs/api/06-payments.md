# 06 · Payments API

Đặc tả các endpoint thanh toán qua **Test Payment Gateway** cho khoản cọc **30%** (luồng **G7**) và khoản **70%** còn lại (luồng **G9**), cũng như lịch sử thanh toán để khách hàng và Admin theo dõi (**G10**).

> **Cổng thanh toán Sandbox (PA#3 & PA#4 · Quy tắc R8):**
> - Ở PA#3 mock, `POST /api/payments` trả về `checkoutUrl` trỏ tới `/test-payment/:id`.
> - Ở PA#4 Express, backend tích hợp **VNPay Sandbox** (`VNP_TMN_CODE`, `VNP_HASH_SECRET`, `VNP_URL`, `VNP_RETURN_URL`): `POST /api/payments` trả về `checkoutUrl` có chữ ký `HMAC-SHA512`; màn kết quả gọi `POST /api/payments/:id/confirm` gửi toàn bộ `gatewayParams` (`vnp_*`) để server xác thực chữ ký bằng `crypto.timingSafeEqual`, kiểm tra `vnp_TxnRef` và `vnp_Amount === payment.amount * 100` (**R3**), rồi cập nhật trạng thái trong PostgreSQL transaction (**R4**).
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
- **Mô tả:** Khởi tạo một phiên thanh toán cho cọc 30% (`deposit`) hoặc 70% còn lại (`remaining`). Số tiền `amount` được tính tự động ở phía server theo gói của booking (`GS-1024`: `540000` cho `deposit`, `1260000` cho `remaining`), client không tự gửi số tiền.

### Request Body

| Trường | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `bookingId` | `string` | Có | Mã booking hợp lệ, độ dài `1–20` ký tự |
| `type` | `string` | Có | Một trong: `deposit`, `remaining` |

### Quy tắc nghiệp vụ (`409 Conflict`)

- `type = "deposit"` chỉ được phép khi booking đang ở trạng thái `Chờ cọc 30%`.
- `type = "remaining"` (**R6**) chỉ được phép khi booking đang ở trạng thái `Đã đặt lịch`, `paymentStatus = "Đã cọc 30%"` **và** khách hàng đã chọn ít nhất 1 ảnh chỉnh sửa trong gallery (`selectedPhotoIds.length >= 1`).
- **Quy tắc R3:** Client tuyệt đối không tự gửi `amount` (nếu gửi trường thừa ngoài schema `bookingId`, `type` sẽ bị từ chối `400 VALIDATION_ERROR`).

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
    "createdAt": "…",
    "paidAt": null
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
    "createdAt": "…",
    "paidAt": "…"
  },
  "booking": {
    "id": "GS-1023",
    "packageName": "Gói Tốt nghiệp Premium",
    "status": "Đã đặt lịch",
    "paymentStatus": "Đã cọc 30%",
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
  - Server sắp xếp các tham số `vnp_*` (trừ `vnp_SecureHash`, `vnp_SecureHashType`), ký lại bằng `VNP_HASH_SECRET` và kiểm tra bằng `crypto.timingSafeEqual`. Sai hoặc thiếu chữ ký trả `400 INVALID_SIGNATURE`.
  - Server đối chiếu `vnp_TxnRef` với giao dịch và `Number(vnp_Amount) === payment.amount * 100` (**R3**).
  - Trong PostgreSQL transaction (**R4**), chỉ giao dịch đang `pending` mới được cập nhật; xác nhận lại giao dịch đã `succeeded`/`failed` (kể cả khi gửi song song) trả `409 CONFLICT`.
  - Nếu `vnp_ResponseCode === "00"` và `vnp_TransactionStatus === "00"`: với `type = "deposit"`, server kiểm tra lại trùng lịch (**R1** / **R4**), chuyển booking sang `Đã đặt lịch` / `Đã cọc 30%`, ghi `schedule_blocks`, tạo `staff_jobs` và tạo reminder trong `notifications`; với `type = "remaining"`, chuyển `paymentStatus` thành `Đã thanh toán đủ`.
  - Nếu mã trả về khác `"00"`: chuyển `payment.status = "failed"` kèm `failureReason` và giữ nguyên trạng thái booking trước đó.
  - Thứ tự kiểm tra: token (`401`) → role (`403`) → cấu trúc `gatewayParams` tối thiểu (`400 VALIDATION_ERROR`) → tồn tại giao dịch (`404`) → quyền sở hữu `payment.customerId` (`403`) → xác thực chữ ký `vnp_SecureHash` (`400 INVALID_SIGNATURE`) → đối chiếu `vnp_TxnRef`/`vnp_Amount` & trạng thái `pending` (`409`).
  - **Lưu ý kiểm thử hợp đồng:** Vì chữ ký `vnp_SecureHash` hợp lệ chỉ được sinh bởi cổng thanh toán/khóa bí mật, các block HTTP chạy tự động bên dưới kiểm chứng các tình huống từ chối (`400`/`401`/`403`/`404`); cấu trúc response `200 OK` được đặc tả trong block JSON tham chiếu bên dưới.

### Path Parameters

| Tham số | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `id` | `string` | Có | Mã giao dịch thanh toán, độ dài `1–40` ký tự |

### Request Body

| Trường | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `gatewayParams` | `object` | Có | Map tham số trả về từ VNPay Sandbox (`vnp_TxnRef`, `vnp_Amount`, `vnp_ResponseCode`, `vnp_TransactionStatus`, `vnp_SecureHash`, ...) |

### Đặc tả Response thành công (`200 OK` — tham chiếu)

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
    "createdAt": "2026-10-23T14:05:00+07:00",
    "paidAt": "2026-10-23T14:06:00+07:00"
  },
  "booking": {
    "id": "GS-1024",
    "status": "Đã đặt lịch",
    "paymentStatus": "Đã cọc 30%"
  },
  "redirectUrl": "/my-bookings?bookingId=GS-1024"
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

- `2026-12-14`: Cập nhật `06-payments.md` cho PA#4: VNPay Sandbox HMAC-SHA512 (`R8`), giao dịch nguyên tử (`R4`), chống tự truyền `amount` (`R3`), bắt buộc chọn ảnh trước 70% (`R6`), chạy độc lập sau `npm run seed`, `confirm` bằng `gatewayParams` với các ví dụ từ chối (`INVALID_SIGNATURE`, S4 `customer2`) (Task P02).
- `2026-11-27`: Khởi tạo contract cho `06-payments.md` (Task T03).
