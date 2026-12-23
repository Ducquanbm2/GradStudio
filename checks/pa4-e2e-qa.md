# Báo cáo QA E2E PA#4 — P12 (Headless Chrome + Express + PostgreSQL 17 + SMTP)

- **Suite:** `P12-E2E-QA` ([checks/p12-e2e-qa.mjs](checks/p12-e2e-qa.mjs))
- **Audit JSON:** [checks/p12/e2e-audit.json](checks/p12/e2e-audit.json)
- **Nhánh / HEAD:** `fix/truong-pa4-e2e-qa` (`bb78682`)
- **Thời gian chạy:** `2026-12-22T16:19:39.209Z` → `2026-12-22T16:19:53.639Z` (~14,4s)
- **Trạng thái tổng thể:** **PASS (`15/15` checks đạt, `0` lỗi)**
- **Dọn dẹp tiến trình & thư mục tạm:** `cleanup=clean` (Chrome, `vite preview`, Express, SMTP sink, temp profile, temp `UPLOAD_DIR`)

## Môi trường kiểm thử thực tế

- **Trình duyệt:** Google Chrome headless (`--headless=new --remote-debugging-port=0`), điều khiển qua DevTools helper hiện có (`client/tests/browser/devtools.mjs`).
- **Frontend:** `npx vite preview --host 127.0.0.1 --port 4173 --strictPort` (`http://127.0.0.1:4173`), proxy `/api` → `http://localhost:3001`.
- **Backend & DB:** Express (`PORT=3001`) kết nối PostgreSQL 17 (`gradstudio_test`), seed mới trước khi chạy với `APP_NOW=2026-10-23T14:00`.
- **Thanh toán:** Chặn điều hướng ngoài tới `sandbox.vnpayment.vn` để kiểm tra `vnp_Amount` và `vnp_SecureHash`, sau đó ký Return URL bằng HMAC-SHA512 (`VNP_HASH_SECRET` đọc từ `server/.env`, không in/lưu secret).
- **Email SMTP:** Server SMTP offline nội bộ (`node:net`, cổng động `127.0.0.1:39897`), không gọi SMTP thật ra Internet.

## Tổng hợp chỉ số (nguyên bản từ `e2e-audit.json`)

| Chỉ số | Giá trị |
|---|---:|
| `totalChecks` | `15` |
| `passed` | `15` |
| `failed` | `0` |
| `unexpectedConsoleErrors` | `0` |
| `unexpectedPageErrors` | `0` |
| `favicon404Count` | `2` |
| `expectedNegativeEventsCaptured` | `2` |
| `smtpMessagesCaptured` | `1` |
| `interceptedVnpayRedirects` | `2` |

## Kết quả chi tiết G1–G11, Persistence & `JWT_SECRET`

| Nhóm | Kết quả | Bằng chứng chính |
|---|---|---|
| Setup | PASS | `seed.js` trên `gradstudio_test` exit code `0`. |
| G1 | PASS | 3 dịch vụ (`Kỷ yếu lớp`, `Tốt nghiệp`, `Chân dung/CV`), 3 gói, `/api/assets/studio.webp` tải thành công (`1440×960` sau khi cuộn vào khung nhìn do `loading="lazy"`), mục extras hiển thị `Không tính thêm phí` và không chứa `350.000`. |
| G2 | PASS | Sai mật khẩu `linh@gradstudio.test` trả HTTP `401`, hiển thị `"Email hoặc mật khẩu không chính xác."`, không lưu token; đăng nhập đúng chuyển hướng `/my-bookings` và lưu token vào `localStorage`. |
| G3 | PASS | `CONV-1024` có `ext-makeup` với nhãn `Make-up chuyên nghiệp (không cộng thêm vào giá gói)`; `CONV-1023` hiển thị thông báo hoàn thành và không render composer. |
| G4 | PASS | Admin `thao` phản hồi `CONV-1024`, trạng thái cập nhật thành `Đang tư vấn`. |
| G5 | PASS | Trùng lịch `2026-10-24` (`09:00–10:00` Mai, `10:00–12:00` Tuấn, `Phòng B`) báo tên `Mai`, khung `08:00–12:00` và `3` khung gợi ý; kiểm tra ngoài giờ Thứ Bảy (`19:00–21:00`) hiển thị thông báo từ server chứa `Thứ Bảy`; gửi đề xuất trống `13:00–16:00` thành công. |
| G6 | PASS | `linh` đồng ý đề xuất (`Đã chốt lịch`); `thao` chọn `#create-booking-edit-staff` = `u-staff3` (Hùng) và tạo `GS-1024` ở trạng thái `Chờ cọc 30%`, giá `1.800.000`, cọc `540.000`, `booking.editStaffId === "u-staff3"`. |
| G7 | PASS | Return URL không chữ ký (`?status=success`) bị từ chối (`invalid`), giữ `Chờ cọc 30%`. Cọc 30% tạo redirect VNPay (`vnp_Amount=54000000`, `vnp_SecureHash` 128 hex, `PAY-GS1024-DEP-001-0051`). Return URL ký HMAC-SHA512 chuyển `GS-1024` sang `Đã đặt lịch`. `reminders.js` lần 1 gửi `1` email chứa `GS-1024`, `24/10/2026`, `13:00`, `Phòng B` (`emailStatus === "sent"`); lần 2 gửi `0` email (idempotent). |
| G8 | PASS | `mai` hoàn tất `JOB-1024-MAKEUP` (dropdown linh hoạt vẫn giữ `3` lựa chọn); `tuan` hoàn tất `JOB-1024-SHOOT` và tải lên PNG preview thực qua `blob:` (`1` ảnh `blob:`, `0` ảnh `/api/bookings/`, `naturalWidth=8`). |
| G9 | PASS | `linh` mở `/bookings/GS-1024/gallery`, xem preview `blob:`, lưu 1 ảnh chọn. Khi rời `/gallery` về `/my-bookings`: `1` blob tạo ra, `0` blob rò rỉ. Thanh toán 70% (`vnp_Amount=126000000`, `PAY-GS1024-REM-002-A88D`) hiển thị `"trạng thái thanh toán của booking đã chuyển sang Đã thanh toán đủ"`. `tuan` thử lùi `JOB-1024-SHOOT` sau thanh toán 70% bị chặn HTTP `409`. |
| G10 | PASS | `staff3` (Hùng) hoàn tất `JOB-1024-EDIT`; `thao` gắn `https://drive.gradstudio.test/final/GS-1024`; `linh` bấm `Nhận ảnh` → `GS-1024` và `CONV-1024` sang `Hoàn thành` (composer ẩn). `thao` hủy `GS-1021` → `tuan` thấy badge `Booking đã hủy` và cả `2` `<fieldset>` đều bị `disabled`. |
| G11 | PASS | `/superadmin` hiển thị lưu ý thay đổi chỉ áp dụng cho mục tạo mới về sau; tạo thành công `e2e-admin@gradstudio.test`; cập nhật `openingHours` sang `07:30–21:00` và `GET /api/catalogue` phản ánh đúng. |
| Persistence | PASS | Restart Express không re-seed (cùng `JWT_SECRET`): `GS-1024` (`Hoàn thành`), `GS-1021` (`Đã hủy`), đăng nhập `e2e-admin@gradstudio.test` (`200`) và `openingHours` (`07:30–21:00`) đều giữ nguyên trong PG17. |
| JWT_Rotation | PASS | Restart Express với `JWT_SECRET` khác: Chrome mở `/my-bookings` nhận `401`, xóa token khỏi `localStorage`, redirect `/login` và hiện thông báo `"Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại."`. |
| Runtime_Health | PASS | `0` `console.error` ứng dụng, `0` `pageerror`, `2` log `401` âm tính có chủ đích (`/api/auth/login` sai mật khẩu ở G2 và `/api/auth/me` khi xoay `JWT_SECRET`). |

## Phát hiện nhỏ & ghi chú kiểm thử cũ

1. **Favicon 404 (nhẹ, không chặn luồng nghiệp vụ):** Trình duyệt gửi request tới `http://127.0.0.1:4173/favicon.ico` nhận HTTP `404` (`favicon404Count: 2` gồm 1 event Network + 1 log entry). Không ảnh hưởng logic ứng dụng; có thể bổ sung favicon ở bản sau nếu cần.
2. **Kiểm tra ngoài giờ (G5):** Khi nhập `19:00–21:00` ngày Thứ Bảy `2026-10-24`, server trả về conflict trong kết quả kiểm tra trùng lịch (`.clash-result-card.is-clash`) kèm tên ngày `Thứ Bảy` và gợi ý slot trống, thay vì báo lỗi form chặn cứng.
3. **2 test trình duyệt cũ PA#3:** `client/tests/browser/customer-payment.test.mjs` và `client/tests/browser/routes-states.test.mjs` (không chỉnh sửa theo phạm vi task) vẫn tham chiếu route cũ `/test-payment` của PA#3 và đã được thay thế về mặt kiểm thử E2E bằng `checks/p12-e2e-qa.mjs` chạy trên API thật & VNPay Sandbox.
