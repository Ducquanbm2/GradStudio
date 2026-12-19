# 04 · Schedule & Clash Check API

Đặc tả các endpoint xem lịch nhân sự/phòng theo ngày và kiểm tra trùng lịch (clash check) kèm giải thích bằng chữ và gợi ý khung giờ trống (phục vụ luồng **G5** và bước đổi lịch ở **G10**).

Quy ước chung, `Authorization: Bearer <token>` và error shape tuân theo [README.md](README.md).

---

## 0. Quy tắc kiểm tra trùng lịch và Fixture

- **Phạm vi quyền:** Chỉ `admin` được gọi hai endpoint lịch tài nguyên và clash check. `customer`, `staff`, `superadmin` nhận `403 FORBIDDEN`.
- **Giải thích bằng chữ (không chỉ bằng màu):** `POST /api/schedule/clash-check` luôn trả `summary` mô tả rõ ràng có trùng hay không, nếu trùng thì nhân sự/phòng nào bận khung giờ nào, và mảng `suggestedSlots` gợi ý khung giờ trống trong ngày.
- **Chính sách giữ lịch (Quy tắc R1):** Chỉ booking ở trạng thái `Đã đặt lịch` (đã cọc 30%) hoặc block lịch cố định mới chiếm chỗ trong lịch tài nguyên và kích hoạt cảnh báo trùng lịch; booking mới ở trạng thái `Chờ cọc 30%` không giữ slot, và booking `Đã hủy` luôn nhả slot (không nằm trong `busySlots` và không gây trùng lịch — **PO #8 câu 3 & #7 câu 8**). Ngay cả khi `hasClash = false`, thông điệp nhắc rõ lịch chỉ được giữ chính thức sau khi khách thanh toán cọc 30% thành công.
- **Khoảng thời gian & phạm vi kiểm tra (PO #4 câu 2, #7 câu 4, #8 câu 10):**
  - Mọi khoảng bận dùng quy ước **nửa mở `[start, end)`**: lịch kết thúc lúc `14:00` không trùng với lịch bắt đầu lúc `14:00` (không có khoảng đệm).
  - Kiểm tra khung giờ nằm trong `system_settings.openingHours` hiện tại (nếu vượt ngoài giờ mở cửa, `POST /api/schedule/clash-check` trả `hasClash: true` kèm `summary` giải thích bằng tiếng Việt và nêu rõ giờ mở cửa). **Không** từ chối ngày trong quá khứ (như `2026-10-24`).
  - Chỉ kiểm trùng **nhân sự** (thợ make-up khi booking có make-up, thợ chụp) và **phòng studio**; **không** kiểm trùng số lượng trang phục (`Thuê trang phục`). Booking không có make-up bỏ qua bước kiểm trùng thợ make-up.
- **Fixture ngày `2026-10-24` (cho `T06` & `PA#4`):**
  - `u-mai` (`Mai`, chuyên môn `Make-up`): bận `08:00–12:00` (`Lịch make-up nhóm sáng`). Rảnh từ `12:00` đến hết giờ mở cửa (`20:00`).
  - `u-tuan` (`Tuấn`, chuyên môn `Chụp ảnh`): rảnh cả ngày `08:00–20:00`.
  - `u-staff3` (`Hùng`, chuyên môn `Chụp ảnh`): rảnh cả ngày `08:00–20:00`.
  - `room-b` (`Phòng B`): rảnh cả ngày `08:00–20:00`.
  - Khi đổi lịch một booking đã có (G10), client có thể truyền `excludeBookingId` để không tự báo trùng với chính booking đang đổi.

---

## 1. `GET /api/schedule/resources`

- **Roles được phép:** `admin`.
- **Mô tả:** Lấy danh sách nhân sự (make-up, photographer) và phòng studio kèm các khung giờ đã bận trong ngày `?date=YYYY-MM-DD`. Trong `MOCK_MODE=empty`, `staff` và `rooms` trả về `[]`.

### Query Parameters

| Tham số | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `date` | `string` | Có | Ngày lịch hợp lệ dạng `YYYY-MM-DD` (ví dụ `2026-10-24`) |

### Ví dụ thành công (`200 OK`)

```http
GET /api/schedule/resources?date=2026-10-24
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "date": "2026-10-24",
  "openingHours": {
    "start": "08:00",
    "end": "20:00"
  },
  "staff": [
    {
      "id": "u-mai",
      "name": "Mai",
      "specialty": "Make-up",
      "busySlots": [
        {
          "start": "08:00",
          "end": "12:00",
          "reason": "Lịch make-up nhóm sáng",
          "bookingId": null
        }
      ]
    },
    {
      "id": "u-tuan",
      "name": "Tuấn",
      "specialty": "Chụp ảnh",
      "busySlots": []
    },
    {
      "id": "u-staff3",
      "name": "Hùng",
      "specialty": "Chụp ảnh",
      "busySlots": []
    }
  ],
  "rooms": [
    {
      "id": "room-b",
      "name": "Phòng B",
      "busySlots": []
    }
  ]
}
```

### Ví dụ lỗi ngày không hợp lệ (`400 Bad Request`)

```http
GET /api/schedule/resources?date=2026-02-30
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Ngày tra cứu lịch tài nguyên không hợp lệ.",
    "fields": {
      "date": "Vui lòng nhập ngày hợp lệ theo định dạng YYYY-MM-DD."
    }
  }
}
```

### Ví dụ lỗi chưa đăng nhập (`401 Unauthorized`)

```http
GET /api/schedule/resources?date=2026-10-24
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Bạn cần đăng nhập để xem lịch nhân sự và phòng.",
    "fields": {}
  }
}
```

### Ví dụ lỗi sai vai trò (`403 Forbidden`)

```http
GET /api/schedule/resources?date=2026-10-24
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": {
    "code": "FORBIDDEN",
    "message": "Chỉ Admin mới được xem lịch phân bổ nhân sự và phòng.",
    "fields": {}
  }
}
```

---

## 2. `POST /api/schedule/clash-check`

- **Roles được phép:** `admin`.
- **Mô tả:** Kiểm tra xem khung giờ make-up (nếu có), khung giờ chụp, nhân sự và phòng dự kiến có nằm trong giờ mở cửa (`system_settings.openingHours`, không chặn ngày quá khứ) và có bị trùng lịch theo khoảng nửa mở `[start, end)` hay không (không kiểm trùng trang phục). Luôn trả về `200 OK` cho request hợp lệ với cờ `hasClash`, diễn giải `summary`, chi tiết `conflicts` và danh sách `suggestedSlots`.

### Request Body

| Trường | Kiểu | Bắt buộc | Giới hạn & Ràng buộc |
|---|---|---|---|
| `date` | `string` | Có | Ngày lịch hợp lệ `YYYY-MM-DD` |
| `makeupStart` | `string \| null` | Không | `HH:mm`; nếu có phải có `makeupEnd` và `makeupStaffId`, `makeupStart < makeupEnd` |
| `makeupEnd` | `string \| null` | Không | `HH:mm`; `makeupEnd <= shootStart` |
| `makeupStaffId` | `string \| null` | Không | ID nhân sự make-up (`u-mai`) |
| `shootStart` | `string` | Có | `HH:mm`, nằm trong giờ mở cửa studio |
| `shootEnd` | `string` | Có | `HH:mm`, `shootStart < shootEnd`, nằm trong giờ mở cửa |
| `photographerId` | `string` | Có | ID thợ chụp (`u-tuan`) |
| `roomId` | `string` | Có | ID phòng studio (`room-b`) |
| `excludeBookingId` | `string \| null` | Không | Mã booking cần loại trừ khi đang đổi lịch (G10) |

### Ví dụ phát hiện trùng lịch — Sáng `24/10/2026` lúc `09:00` (`200 OK`)

```http
POST /api/schedule/clash-check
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
  "roomId": "room-b"
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "hasClash": true,
  "summary": "Trùng lịch: Mai bận 08:00–12:00 ngày 2026-10-24 (Lịch make-up nhóm sáng), nên khung 09:00 không khả dụng.",
  "conflicts": [
    {
      "resourceType": "staff",
      "resourceId": "u-mai",
      "resourceName": "Mai",
      "busyStart": "08:00",
      "busyEnd": "12:00",
      "reason": "Mai bận 08:00–12:00 (Lịch make-up nhóm sáng)."
    }
  ],
  "suggestedSlots": [
    {
      "date": "2026-10-24",
      "makeupStart": "13:00",
      "makeupEnd": "14:00",
      "shootStart": "14:00",
      "shootEnd": "16:00",
      "label": "Make-up 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B"
    },
    …
  ]
}
```

### Ví dụ không trùng lịch — Chiều `24/10/2026` lúc `13:00–16:00` (`200 OK`)

```http
POST /api/schedule/clash-check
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
  "roomId": "room-b"
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "hasClash": false,
  "summary": "Không trùng lịch: Mai (13:00–14:00), Tuấn và Phòng B (14:00–16:00) đều trống. Lịch chỉ được giữ sau khi thanh toán cọc 30% thành công.",
  "conflicts": [],
  "suggestedSlots": []
}
```

### Ví dụ lỗi Validation (`400 Bad Request`)

```http
POST /api/schedule/clash-check
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "date": "2026-10-24",
  "shootStart": "16:00",
  "shootEnd": "14:00",
  "photographerId": "",
  "roomId": ""
}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Thông tin kiểm tra trùng lịch chưa hợp lệ.",
    "fields": {
      "shootEnd": "Giờ kết thúc chụp phải sau giờ bắt đầu.",
      "photographerId": "Vui lòng chọn thợ chụp.",
      "roomId": "Vui lòng chọn phòng studio."
    }
  }
}
```

### Ví dụ lỗi sai vai trò (`403 Forbidden`)

```http
POST /api/schedule/clash-check
Authorization: Bearer {{token:tuan}}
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
    "message": "Chỉ Admin mới được thực hiện kiểm tra trùng lịch.",
    "fields": {}
  }
}
```

---

## Changes

- `2026-12-19`: Đồng bộ quy tắc PO cho `04-schedule.md` (khoảng nửa mở `[start, end)`, kiểm tra giờ mở cửa từ `system_settings`, không chặn ngày quá khứ, không kiểm trùng trang phục và loại bỏ booking `Đã hủy` khỏi lịch bận) (Fix P02).
- `2026-12-14`: Bổ sung quy tắc R1 (chỉ `Đã đặt lịch` mới giữ slot) và nhân sự `u-staff3` (`Hùng`) vào ví dụ `GET /api/schedule/resources` khớp seed PA#4 (Task P02).
- `2026-11-29`: Khởi tạo contract cho `04-schedule.md` (Task T04) phục vụ kiểm tra trùng lịch nhân sự & phòng (G5, G10).
