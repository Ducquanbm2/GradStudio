# 03 · Chat & Booking Request API

Đặc tả các endpoint hội thoại giữa Khách hàng và Studio (Admin), gửi Booking Request, gửi đề xuất khung giờ và phản hồi đồng ý/từ chối khung giờ (phục vụ luồng **G3**, **G4**, **G6**).

Quy ước chung, `Authorization: Bearer <token>`, tên trạng thái và error shape tuân theo [README.md](README.md).

---

## 0. Quy tắc chung, Schema và Tiền đề Fixture

- **Phạm vi quyền:** `customer` chỉ xem/gửi tin nhắn và phản hồi đề xuất trên hội thoại của chính mình (`customerId === user.id`). `admin` xem/trả lời toàn bộ hội thoại trong inbox và gửi đề xuất khung giờ. `staff` và `superadmin` không được gọi các endpoint hội thoại (`403 FORBIDDEN`).
- **Trạng thái hội thoại (`status`):** `Chưa trả lời`, `Đang tư vấn`, `Đã chốt lịch`, `Hoàn thành`.
- **Trạng thái đề xuất (`proposal.status`):** `pending` (chờ khách phản hồi), `accepted` (khách đã đồng ý), `rejected` (khách từ chối).
- **Chính sách giữ lịch:** Đồng ý đề xuất trong chat chuyển hội thoại sang `Đã chốt lịch` để Admin mở khóa nút **Tạo booking**, **không** giữ slot trước khi thanh toán cọc 30% thành công.
- **Quy tắc vòng đời & đa hội thoại (PO #3 câu 3, PO #7 câu 2 & câu 5, PO #8 câu 4):**
  - Mỗi khách chỉ có tối đa một hội thoại đang mở chưa gắn booking (`status !== "Hoàn thành"` và `bookingId === null`). Khi khách gửi `POST /api/conversations` trong lúc đã có hội thoại chưa có booking, hệ thống nối yêu cầu/tin nhắn vào hội thoại đó (`200 OK`) thay vì tạo hội thoại trùng; nếu chưa có thì mở hội thoại mới (`201 Created`).
  - Khi hội thoại đang `Đã chốt lịch` (chưa tạo booking) mà khách gửi yêu cầu đặt lịch mới đổi ngày/giờ/gói (hoặc thêm `make-up` cần phân công người), đề xuất đã đồng ý hết hiệu lực ngay và hội thoại quay về `Đang tư vấn`. Nếu khách chỉ thêm dịch vụ không cần kiểm trùng người/phòng (như `ext-outfit` — `Thuê trang phục`) mà không đổi gói/ngày/giờ, hệ thống giữ nguyên trạng thái `Đã chốt lịch` và gộp/giữ lại `ext-makeup` hiện có (nếu có) thay vì âm thầm loại bỏ.
  - Các gói chụp đã bao gồm make-up (ví dụ `pkg-grad-premium`) cũng bắt buộc có đầy đủ trường make-up (`makeupStart`, `makeupEnd`, `makeupStaffId`) trên đề xuất/booking hợp lệ kể cả khi `extraIds` rỗng (sau bước kiểm tra giờ mở cửa và trùng lịch).
  - Hội thoại tự chuyển sang `Hoàn thành` khi booking gắn với hội thoại hoàn tất qua `POST /api/bookings/:id/receive` (Admin không tự đặt tay). Khi hội thoại đã ở trạng thái `Hoàn thành`, mọi yêu cầu gửi tin nhắn mới qua `POST /api/conversations/:id/messages` đều bị từ chối `409 CONFLICT` (khách cần mở hội thoại mới qua `POST /api/conversations`, theo **PO #7 câu 6 & #7a câu 5**). Nếu booking bị hủy (`Đã hủy`), hội thoại giữ nguyên `Đã chốt lịch`.
  - Khi đề xuất bị hệ thống tự động vô hiệu hóa (do khách gửi yêu cầu đổi ngày/giờ/gói/make-up hoặc Admin gửi đề xuất mới thay thế), đề xuất giữ `status: "rejected"` để tương thích ngược và gắn thêm trường tùy chọn `invalidationReason` (`'customer_changed_schedule' | 'admin_replaced_proposal'`) để UI phân biệt với trường hợp khách chủ động bấm từ chối (**PO #3 câu 3, #7 câu 5, #7b câu 3**).
- **Fixture ban đầu (cho `T06`):**
  - `CONV-1024`: hội thoại của `Linh` (`u-linh`), `status = "Chưa trả lời"`, yêu cầu `Gói Tốt nghiệp Premium` (`pkg-grad-premium`) ngày `2026-10-24` lúc `09:00`, kèm extra `ext-makeup`, `proposal = null`, `bookingId = null`.
  - `CONV-1023`: hội thoại trước đó của `Linh` (`u-linh`), `status = "Hoàn thành"`, `bookingId = "GS-1023"`.
  - `CONV-2001`: hội thoại trước đó của `Khánh` (`u-customer2`), `status = "Hoàn thành"`, `bookingId = "GS-2001"`.
  - `CONV-KHONG-TON-TAI`: ID không tồn tại.
- **Thứ tự chạy ví dụ (độc lập sau `npm run seed`):** Các ví dụ mục 1 → 6 chạy tuần tự độc lập trên database vừa chạy `npm run seed`. Mục 2 dùng `customer2` (vì `CONV-2001` đã `Hoàn thành`) để tạo hội thoại mới `CONV-1025` (giữ nguyên `CONV-1024` chưa có booking của `Linh`); mục 4–6 đưa `CONV-1024` qua chuỗi `Chưa trả lời` → `Đang tư vấn` → đề xuất `13:00–14:00` (Mai) & `14:00–16:00` (Tuấn, `Phòng B`) → `Đã chốt lịch`.
- **Kiểm tra ranh giới sở hữu (S4):** Tài khoản `customer2` (`Khánh`, `u-customer2`) không được phép xem/gửi tin nhắn hay phản hồi đề xuất trên hội thoại của `Linh` (`CONV-1024`).

### Schema Conversation

| Trường | Kiểu | Giới hạn & Mô tả |
|---|---|---|
| `id` | `string` | Mã hội thoại (`[A-Za-z0-9-]{1,40}`, ví dụ `CONV-1024`) |
| `customerId` | `string` | ID khách hàng (`u-linh`) |
| `customerName` | `string` | Tên khách hàng (`1–120` ký tự) |
| `packageId` | `string` | Mã gói chụp từ `/api/catalogue` (`pkg-grad-premium`) |
| `packageName` | `string` | Tên gói chụp (`1–120` ký tự) |
| `extraIds` | `string[]` | Danh sách ID dịch vụ bổ sung (có thể rỗng `[]`) |
| `preferredDate` | `string` | Ngày khách mong muốn (`YYYY-MM-DD`) |
| `preferredTime` | `string` | Giờ khách mong muốn (`HH:mm`) |
| `status` | `string` | `Chưa trả lời`, `Đang tư vấn`, `Đã chốt lịch`, `Hoàn thành` |
| `bookingId` | `string \| null` | Mã booking đã tạo từ hội thoại, `null` nếu chưa tạo |
| `bookingStatus` | `string` (tùy chọn) | Chỉ xuất hiện khi hội thoại đã gắn booking (`bookingId !== null`), ví dụ `"Đã hủy"` hoặc `"Hoàn thành"`, giúp UI Khách hàng ẩn lưu ý chính sách cọc trên booking đã hủy/hoàn thành |
| `proposal` | `Proposal \| null` | Khung giờ đề xuất mới nhất, `null` nếu Admin chưa đề xuất |
| `lastMessage` | `string` | Nội dung tin nhắn gần nhất (`1–1000` ký tự) |
| `updatedAt` | `string` | ISO 8601 timestamp có timezone |

### Schema Message

| Trường | Kiểu | Giới hạn & Mô tả |
|---|---|---|
| `id` | `string` | ID tin nhắn (`1–40` ký tự) |
| `conversationId` | `string` | Mã hội thoại |
| `senderId` | `string` | ID người gửi (`u-linh`, `u-thao`) |
| `senderName` | `string` | Tên hiển thị người gửi |
| `senderRole` | `string` | `customer` hoặc `admin` |
| `content` | `string` | Nội dung tin nhắn (`1–1000` ký tự) |
| `createdAt` | `string` | ISO 8601 timestamp có timezone |

### Schema Proposal

| Trường | Kiểu | Giới hạn & Mô tả |
|---|---|---|
| `id` | `string` | ID đề xuất (`1–40` ký tự) |
| `date` | `string` | Ngày chụp đề xuất (`YYYY-MM-DD`) |
| `makeupStart` | `string \| null` | Giờ bắt đầu make-up (`HH:mm`), `null` nếu không có make-up |
| `makeupEnd` | `string \| null` | Giờ kết thúc make-up (`HH:mm`), `null` nếu không có make-up |
| `makeupStaffId` | `string \| null` | ID nhân sự make-up (`u-mai`), `null` nếu không có |
| `makeupStaffName` | `string \| null` | Tên nhân sự make-up (`Mai`), `null` nếu không có |
| `shootStart` | `string` | Giờ bắt đầu chụp (`HH:mm`) |
| `shootEnd` | `string` | Giờ kết thúc chụp (`HH:mm`) |
| `photographerId` | `string` | ID thợ chụp (`u-tuan`) |
| `photographerName` | `string` | Tên thợ chụp (`Tuấn`) |
| `roomId` | `string` | ID phòng studio (`room-b`) |
| `roomName` | `string` | Tên phòng studio (`Phòng B`) |
| `note` | `string` | Ghi chú đề xuất (`0–500` ký tự), gồm nhắc lịch chỉ giữ sau cọc 30% |
| `status` | `string` | `pending`, `accepted`, `rejected` |
| `invalidationReason` | `string` (tùy chọn) | `'customer_changed_schedule' \| 'admin_replaced_proposal'` — chỉ xuất hiện khi đề xuất bị hệ thống tự động vô hiệu hóa (không xuất hiện khi đang `pending`/`accepted` hoặc khi khách chủ động từ chối), giữ tương thích với `status: "rejected"` (**PO #3 câu 3, #7 câu 5, #7b câu 3**) |
| `customerNote` | `string \| null` | Phản hồi thêm của khách hàng khi đồng ý/từ chối (`0–500` ký tự) |
| `proposedAt` | `string` | ISO 8601 timestamp |
| `respondedAt` | `string \| null` | ISO 8601 timestamp khi khách phản hồi, `null` nếu đang `pending` |

---

## 1. `GET /api/conversations`

- **Roles được phép:** `customer`, `admin`.
- **Mô tả:** Lấy danh sách hội thoại. `customer` chỉ nhận hội thoại của chính mình; `admin` nhận toàn bộ inbox. Hỗ trợ lọc theo `?status=...`. Trong `MOCK_MODE=empty`, `conversations` trả về `[]`.

### Query Parameters

| Tham số | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `status` | `string` | Không | Một trong: `Chưa trả lời`, `Đang tư vấn`, `Đã chốt lịch`, `Hoàn thành` |

### Ví dụ thành công — Customer xem hội thoại của mình (`200 OK`)

```http
GET /api/conversations
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "conversations": [
    {
      "id": "CONV-1024",
      "customerId": "u-linh",
      "customerName": "Linh",
      "packageId": "pkg-grad-premium",
      "packageName": "Gói Tốt nghiệp Premium",
      "extraIds": ["ext-makeup"],
      "preferredDate": "2026-10-24",
      "preferredTime": "09:00",
      "status": "Chưa trả lời",
      "bookingId": null,
      "proposal": null,
      "lastMessage": "…",
      "updatedAt": "…"
    },
    {
      "id": "CONV-1023",
      "customerId": "u-linh",
      "customerName": "Linh",
      "packageId": "pkg-grad-premium",
      "packageName": "Gói Tốt nghiệp Premium",
      "extraIds": ["ext-makeup"],
      "preferredDate": "2026-10-18",
      "preferredTime": "09:00",
      "status": "Hoàn thành",
      "bookingId": "GS-1023",
      "bookingStatus": "Đã đặt lịch",
      "proposal": null,
      "lastMessage": "…",
      "updatedAt": "…"
    }
  ]
}
```

### Ví dụ thành công — Admin lọc theo trạng thái (`200 OK`)

```http
GET /api/conversations?status=Ch%C6%B0a%20tr%E1%BA%A3%20l%E1%BB%9Di
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "conversations": [
    {
      "id": "CONV-1024",
      "customerId": "u-linh",
      "customerName": "Linh",
      "packageId": "pkg-grad-premium",
      "packageName": "Gói Tốt nghiệp Premium",
      "extraIds": ["ext-makeup"],
      "preferredDate": "2026-10-24",
      "preferredTime": "09:00",
      "status": "Chưa trả lời",
      "bookingId": null,
      "proposal": null,
      "lastMessage": "…",
      "updatedAt": "…"
    }
  ]
}
```

### Ví dụ lỗi tham số lọc không hợp lệ (`400 Bad Request`)

```http
GET /api/conversations?status=invalid
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Tham số lọc hội thoại không hợp lệ.",
    "fields": {
      "status": "Trạng thái phải là Chưa trả lời, Đang tư vấn, Đã chốt lịch hoặc Hoàn thành."
    }
  }
}
```

### Ví dụ lỗi chưa đăng nhập (`401 Unauthorized`)

```http
GET /api/conversations
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Bạn cần đăng nhập để xem danh sách hội thoại.",
    "fields": {}
  }
}
```

### Ví dụ lỗi sai vai trò (`403 Forbidden`)

```http
GET /api/conversations
Authorization: Bearer {{token:mai}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Tài khoản nhân sự không có quyền truy cập hộp thư tư vấn.",
    "fields": {}
  }
}
```

---

## 2. `POST /api/conversations`

- **Roles được phép:** `customer`.
- **Mô tả:** Khách hàng gửi Booking Request (gói chụp, ngày giờ mong muốn, dịch vụ bổ sung và tin nhắn mở đầu). Giờ mong muốn (`preferredDate`/`preferredTime`) chỉ là nhu cầu ban đầu, **không** bị chặn bởi giờ mở cửa hay ngày quá khứ (**PO #7 câu 4**).
  - **Định tuyến đa hội thoại (PO #7 câu 5 & #7 tiếp câu 2):** Nếu khách chưa có hội thoại mở chưa gắn booking (`status !== "Hoàn thành"` và `bookingId === null`), tạo hội thoại mới ở `status = "Chưa trả lời"` và trả `201 Created`. Nếu đã có (ưu tiên tin nhắn mới nhất), nối yêu cầu/tin nhắn vào hội thoại đó và trả `200 OK`; riêng khi hội thoại đang `Đã chốt lịch` (chưa tạo booking) mà yêu cầu đổi ngày/giờ/gói (hoặc thêm `make-up`), đề xuất đã đồng ý hết hiệu lực ngay và trạng thái quay về `Đang tư vấn` (**PO #3 câu 3**), còn chỉ thêm `Thuê trang phục` thì vẫn giữ `Đã chốt lịch`.

### Request Body

| Trường | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `packageId` | `string` | Có | ID gói chụp tồn tại trong `/api/catalogue`, `1–40` ký tự |
| `preferredDate` | `string` | Có | Ngày lịch hợp lệ dạng `YYYY-MM-DD` |
| `preferredTime` | `string` | Có | Giờ hợp lệ dạng `HH:mm` (00:00–23:59) |
| `extraIds` | `string[]` | Không | Mảng ID extras hợp lệ (mặc định `[]`) |
| `message` | `string` | Có | Tin nhắn mở đầu, độ dài `5–1000` ký tự sau khi trim |

### Ví dụ thành công (`201 Created` — `customer2` chưa có hội thoại mở chưa gắn booking)

```http
POST /api/conversations
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{
  "packageId": "pkg-grad-premium",
  "preferredDate": "2026-10-25",
  "preferredTime": "14:00",
  "extraIds": ["ext-makeup"],
  "message": "Mình muốn hỏi thêm lịch chụp tốt nghiệp dự phòng chiều 25/10 lúc 14:00."
}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "conversation": {
    "id": "CONV-1025",
    "customerId": "u-customer2",
    "customerName": "Khánh",
    "packageId": "pkg-grad-premium",
    "packageName": "Gói Tốt nghiệp Premium",
    "extraIds": ["ext-makeup"],
    "preferredDate": "2026-10-25",
    "preferredTime": "14:00",
    "status": "Chưa trả lời",
    "bookingId": null,
    "proposal": null,
    "lastMessage": "Mình muốn hỏi thêm lịch chụp tốt nghiệp dự phòng chiều 25/10 lúc 14:00.",
    "updatedAt": "…"
  },
  "messages": [
    {
      "id": "…",
      "conversationId": "CONV-1025",
      "senderId": "u-customer2",
      "senderName": "Khánh",
      "senderRole": "customer",
      "content": "Mình muốn hỏi thêm lịch chụp tốt nghiệp dự phòng chiều 25/10 lúc 14:00.",
      "createdAt": "…"
    }
  ]
}
```

### Ví dụ lỗi Validation (`400 Bad Request`)

```http
POST /api/conversations
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{
  "packageId": "",
  "preferredDate": "2026-02-30",
  "preferredTime": "25:99",
  "message": "Hi"
}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Thông tin yêu cầu đặt lịch chưa hợp lệ.",
    "fields": {
      "packageId": "Vui lòng chọn gói chụp.",
      "preferredDate": "Ngày mong muốn không hợp lệ (YYYY-MM-DD).",
      "preferredTime": "Giờ mong muốn không hợp lệ (HH:mm).",
      "message": "Tin nhắn cần có ít nhất 5 ký tự."
    }
  }
}
```

### Ví dụ lỗi sai vai trò (`403 Forbidden`)

```http
POST /api/conversations
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "packageId": "pkg-grad-premium",
  "preferredDate": "2026-10-25",
  "preferredTime": "14:00",
  "message": "Admin không thể tạo Booking Request thay khách."
}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Chỉ khách hàng mới được gửi Booking Request mới.",
    "fields": {}
  }
}
```

---

## 3. `GET /api/conversations/:id`

- **Roles được phép:** `customer` (chỉ chủ hội thoại), `admin`.
- **Mô tả:** Lấy chi tiết hội thoại, toàn bộ danh sách tin nhắn theo thứ tự thời gian tăng dần và khung giờ đề xuất hiện tại (nếu có).

### Path Parameters

| Tham số | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `id` | `string` | Có | Mã hội thoại (`[A-Za-z0-9-]{1,40}`) |

### Ví dụ thành công (`200 OK`)

```http
GET /api/conversations/CONV-1024
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "conversation": {
    "id": "CONV-1024",
    "customerId": "u-linh",
    "customerName": "Linh",
    "packageId": "pkg-grad-premium",
    "packageName": "Gói Tốt nghiệp Premium",
    "extraIds": ["ext-makeup"],
    "preferredDate": "2026-10-24",
    "preferredTime": "09:00",
    "status": "Chưa trả lời",
    "bookingId": null,
    "proposal": null,
    "lastMessage": "…",
    "updatedAt": "…"
  },
  "messages": [
    {
      "id": "…",
      "conversationId": "CONV-1024",
      "senderId": "u-linh",
      "senderName": "Linh",
      "senderRole": "customer",
      "content": "…",
      "createdAt": "…"
    },
    …
  ]
}
```

### Ví dụ lỗi truy cập hội thoại của khách hàng khác (`403 Forbidden`)

```http
GET /api/conversations/CONV-1024
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Bạn không có quyền truy cập hội thoại của khách hàng khác.",
    "fields": {}
  }
}
```

### Ví dụ không tìm thấy hội thoại (`404 Not Found`)

```http
GET /api/conversations/CONV-KHONG-TON-TAI
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{
  "error": {
    "code": "NOT_FOUND",
    "message": "Không tìm thấy hội thoại CONV-KHONG-TON-TAI.",
    "fields": {}
  }
}
```

---

## 4. `POST /api/conversations/:id/messages`

- **Roles được phép:** `customer` (chủ hội thoại), `admin`.
- **Mô tả:** Gửi tin nhắn mới trong hội thoại. Khi `admin` trả lời lần đầu vào hội thoại đang `Chưa trả lời`, trạng thái hội thoại tự động chuyển thành `Đang tư vấn`.
  - **Chặn gửi tin khi hội thoại đã `Hoàn thành` (PO #7 câu 6 & #7a câu 5):** Nếu hội thoại đang ở trạng thái `Hoàn thành`, mọi yêu cầu gửi tin nhắn mới đều bị từ chối với `409 CONFLICT` (khách hàng cần mở hội thoại mới qua `POST /api/conversations`).

### Request Body

| Trường | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `content` | `string` | Có | Nội dung tin nhắn, độ dài `1–1000` ký tự sau khi trim |

### Ví dụ thành công — Admin Thảo trả lời Linh (`201 Created`)

```http
POST /api/conversations/CONV-1024/messages
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "content": "Chào Linh, sáng 24/10 bạn Mai bận 08:00–12:00 nên 09:00 bị trùng lịch. Thảo gửi Linh khung giờ chiều trống nhé."
}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "message": {
    "id": "…",
    "conversationId": "CONV-1024",
    "senderId": "u-thao",
    "senderName": "Thảo",
    "senderRole": "admin",
    "content": "Chào Linh, sáng 24/10 bạn Mai bận 08:00–12:00 nên 09:00 bị trùng lịch. Thảo gửi Linh khung giờ chiều trống nhé.",
    "createdAt": "…"
  },
  "conversation": {
    "id": "CONV-1024",
    "status": "Đang tư vấn",
    "lastMessage": "Chào Linh, sáng 24/10 bạn Mai bận 08:00–12:00 nên 09:00 bị trùng lịch. Thảo gửi Linh khung giờ chiều trống nhé.",
    "updatedAt": "…"
  }
}
```

### Ví dụ lỗi nội dung rỗng (`400 Bad Request`)

```http
POST /api/conversations/CONV-1024/messages
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{
  "content": "   "
}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Nội dung tin nhắn không hợp lệ.",
    "fields": {
      "content": "Vui lòng nhập nội dung tin nhắn (1–1000 ký tự)."
    }
  }
}
```

---

## 5. `POST /api/conversations/:id/proposal`

- **Roles được phép:** `admin`.
- **Mô tả:** Admin gửi khung giờ đề xuất vào hội thoại sau khi kiểm tra trùng lịch.
  - Server kiểm tra lại giờ mở cửa hiện tại trong `system_settings.openingHours` (**PO #7 câu 4**, ngoài giờ trả `409 CONFLICT` nêu rõ khung giờ mở cửa bằng tiếng Việt; **không** chặn ngày quá khứ như `2026-10-24`) và kiểm tra trùng lịch nhân sự/phòng (**R1**, nếu trùng trả `409 SCHEDULE_CLASH`).
  - **Yêu cầu bắt buộc khi có `ext-makeup` (PO #4 câu 2):** Khi hội thoại có dịch vụ bổ sung `ext-makeup`, đề xuất của Admin bắt buộc phải có đầy đủ `makeupStart`, `makeupEnd` và `makeupStaffId` hợp lệ (nếu thiếu hoặc không hợp lệ trả `400 VALIDATION_ERROR`) và hệ thống phải kiểm tra trùng lịch cho nhân sự make-up đó.
  - **Thay thế đề xuất & khóa khi đã có booking (PO #7 câu 5 & #7 tiếp câu 3):** Nếu hội thoại đã có `bookingId !== null`, từ chối `409 CONFLICT` (phải đổi lịch qua `PATCH /api/bookings/:id`). Khi chưa có booking, gửi đề xuất mới sẽ **vô hiệu hóa đề xuất cũ** (kể cả đề xuất cũ từng `accepted`, giữ `status: "rejected"` kèm `invalidationReason: "admin_replaced_proposal"`), chuyển hội thoại về `Đang tư vấn` và khóa tạo booking cho đến khi khách đồng ý đề xuất mới nhất; chỉ đề xuất mới nhất ở trạng thái `pending` mới phản hồi được.
  - Đề xuất mới có `proposal.status = "pending"`, hội thoại ở `Đang tư vấn` và tự động thêm một tin nhắn hệ thống/tư vấn mô tả khung giờ đề xuất vào hội thoại.

### Request Body

| Trường | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `date` | `string` | Có | Ngày lịch hợp lệ `YYYY-MM-DD` |
| `makeupStart` | `string \| null` | Khi có `ext-makeup` | `HH:mm`; bắt buộc nếu hội thoại có `ext-makeup` (thiếu trả `400 VALIDATION_ERROR`); nếu có thì bắt buộc đi kèm `makeupEnd` và `makeupStaffId`, `makeupStart < makeupEnd` |
| `makeupEnd` | `string \| null` | Khi có `ext-makeup` | `HH:mm`; bắt buộc nếu hội thoại có `ext-makeup`, `makeupEnd <= shootStart` |
| `makeupStaffId` | `string \| null` | Khi có `ext-makeup` | ID nhân sự make-up (`u-mai`); bắt buộc và được kiểm tra trùng lịch nếu hội thoại có `ext-makeup` |
| `shootStart` | `string` | Có | `HH:mm` |
| `shootEnd` | `string` | Có | `HH:mm`, `shootStart < shootEnd` |
| `photographerId` | `string` | Có | ID thợ chụp (`u-tuan`) |
| `roomId` | `string` | Có | ID phòng studio (`room-b`) |
| `note` | `string` | Không | Ghi chú cho khách (`0–500` ký tự) |

### Ví dụ lỗi trùng lịch tài nguyên (`409 Conflict`)

```http
POST /api/conversations/CONV-1024/proposal
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "date": "2026-10-24",
  "makeupStart": "08:00",
  "makeupEnd": "09:00",
  "makeupStaffId": "u-mai",
  "shootStart": "09:00",
  "shootEnd": "11:00",
  "photographerId": "u-tuan",
  "roomId": "room-b",
  "note": "Thử đề xuất khung 09:00 bị trùng Mai."
}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "SCHEDULE_CLASH",
    "message": "Khung giờ đề xuất bị trùng lịch: Mai bận 08:00–12:00 ngày 2026-10-24.",
    "fields": {}
  }
}
```

### Ví dụ thành công — Admin Thảo đề xuất chiều 24/10 (`200 OK`)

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
    "proposal": {
      "id": "PROP-1024-01",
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
      "note": "Make-up 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B. Lịch chỉ được giữ sau khi thanh toán cọc 30% thành công.",
      "status": "pending",
      "customerNote": null,
      "proposedAt": "…",
      "respondedAt": null
    },
    "updatedAt": "…"
  },
  "message": {
    "id": "…",
    "conversationId": "CONV-1024",
    "senderId": "u-thao",
    "senderName": "Thảo",
    "senderRole": "admin",
    "content": "…",
    "createdAt": "…"
  }
}
```

### Ví dụ lỗi sai vai trò (`403 Forbidden`)

```http
POST /api/conversations/CONV-1024/proposal
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{
  "date": "2026-10-24",
  "shootStart": "14:00",
  "shootEnd": "16:00",
  "photographerId": "u-tuan",
  "roomId": "room-b"
}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Chỉ Admin mới được gửi đề xuất khung giờ.",
    "fields": {}
  }
}
```

---

## 6. `POST /api/conversations/:id/proposal/respond`

- **Roles được phép:** `customer` (chỉ chủ hội thoại).
- **Mô tả:** Khách hàng đồng ý (`accepted`) hoặc từ chối (`rejected`) khung giờ đề xuất đang `pending`.
  - Nếu `accepted`: `proposal.status = "accepted"`, `conversation.status = "Đã chốt lịch"` (mở khóa nút **Tạo booking** ở phía Admin).
  - Nếu `rejected`: `proposal.status = "rejected"`, `conversation.status = "Đang tư vấn"` để Admin đề xuất khung giờ khác.

### Request Body

| Trường | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `decision` | `string` | Có | Một trong: `accepted`, `rejected` |
| `note` | `string` | Không | Ghi chú phản hồi của khách (`0–500` ký tự) |

### Ví dụ thành công — Linh đồng ý khung giờ đề xuất (`200 OK`)

```http
POST /api/conversations/CONV-1024/proposal/respond
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{
  "decision": "accepted",
  "note": "Mình đồng ý khung giờ chiều 24/10 (make-up 13:00, chụp 14:00 tại Phòng B)."
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "conversation": {
    "id": "CONV-1024",
    "status": "Đã chốt lịch",
    "proposal": {
      "id": "PROP-1024-01",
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
      "note": "Make-up 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B. Lịch chỉ được giữ sau khi thanh toán cọc 30% thành công.",
      "status": "accepted",
      "customerNote": "Mình đồng ý khung giờ chiều 24/10 (make-up 13:00, chụp 14:00 tại Phòng B).",
      "proposedAt": "…",
      "respondedAt": "…"
    },
    "updatedAt": "…"
  },
  "message": {
    "id": "…",
    "conversationId": "CONV-1024",
    "senderId": "u-linh",
    "senderName": "Linh",
    "senderRole": "customer",
    "content": "…",
    "createdAt": "…"
  }
}
```

### Ví dụ lỗi Validation (`400 Bad Request`)

```http
POST /api/conversations/CONV-1024/proposal/respond
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{
  "decision": "maybe"
}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Phản hồi đề xuất không hợp lệ.",
    "fields": {
      "decision": "Giá trị decision phải là accepted hoặc rejected."
    }
  }
}
```

### Ví dụ lỗi xung đột khi phản hồi lại đề xuất đã chốt (`409 Conflict`)

```http
POST /api/conversations/CONV-1024/proposal/respond
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{
  "decision": "accepted"
}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "CONFLICT",
    "message": "Đề xuất khung giờ này đã được phản hồi trước đó.",
    "fields": {}
  }
}
```

---

## Changes

- `2026-12-22`: Bổ sung trường tùy chọn `bookingStatus` trên `Schema Conversation`, làm rõ việc gộp/giữ lại `ext-makeup` khi thêm `ext-outfit` trên hội thoại `Đã chốt lịch` chưa tạo booking, và yêu cầu trường make-up với gói đã bao gồm make-up (`pkg-grad-premium`) kể cả khi `extraIds` rỗng.
- `2026-12-22`: Làm rõ chặn gửi tin vào hội thoại `Hoàn thành` (`409`), trường tùy chọn `proposal.invalidationReason` phân biệt đề xuất bị thay thế / khách đổi giờ, và yêu cầu bắt buộc khung giờ/thợ make-up khi hội thoại có `ext-makeup` (PO #3 câu 3, #4 câu 2, #7 câu 5–6).
- `2026-12-19`: Đồng bộ quy tắc PO cho `03-chat.md` (nối hội thoại chưa có booking, đổi `201 Created` sang `customer2`, thay thế đề xuất mới/hủy hiệu lực đề xuất cũ, kiểm tra giờ mở cửa khi đề xuất và vòng đời tự động sang `Hoàn thành`) (Fix P02).
- `2026-12-14`: Ghi rõ chạy độc lập trên database vừa `npm run seed` và bổ sung kiểm thử S4 `403 Forbidden` cho `customer2` truy cập `CONV-1024` (PA#4 P02).
- `2026-11-29`: Khởi tạo contract cho `03-chat.md` (Task T04) phục vụ luồng G3, G4, G6 và nối chuỗi dữ kiện `CONV-1024` sang `05-bookings.md`.
