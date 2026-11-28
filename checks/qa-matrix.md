# Ma trận QA PA#3 — chưa thực thi

Mỗi case: normal/slow/error/empty, 360/768/1280px, route trực tiếp/F5 theo bảng routes
FRONTEND.md khi được tích hợp. Bằng chứng phải ghi commit build + role + mode + width.

| Case | Role | Nội dung cần xác minh | Trạng thái |
|---|---|---|---|
| G1 | Guest/Customer | Catalogue từ API, ảnh cục bộ, không cần login | Chờ app |
| G2 | Bốn role | Login đúng/sai, về home đúng role, sign-out xóa context | Chờ T07 |
| G3 | Customer | Chat + Booking Request, label/400/giữ input/chống gửi đôi | Chờ T04/T10 |
| G4 | Admin | Inbox bốn trạng thái, reply cập nhật ngay | Chờ T04/T11 |
| G5 | Admin | 09:00 trùng Mai 08–12, lý do và giờ trống bằng chữ | Chờ T04/T11 |
| G6 | Customer/Admin | Đồng ý/từ chối giờ; Tạo booking disabled có lý do trước đồng ý; tạo Chờ cọc 30% | Chờ T04/T10/T11 |
| G7 | Customer | Mốc makeup 13–14/chụp 14–16, cọc 540000/giá1800000, reminders/email; payment success/fail | Chờ T04/T09 |
| G8 | Mai/Tuấn | Việc riêng, PATCH status, upload hợp lệ/sai type/0/5MiB/+1, lỗi field | Chờ Gate 2/T13 |
| G9 | Customer | Gallery, tối đa 30 ảnh, trả1260000, final link + Nhận ảnh → Hoàn thành | Chờ T04/T09 |
| G10 | Admin | Booking/payment list, đổi/hủy có clash-check, gắn final link | Chờ T04/T12 |
| G11 | Superadmin | List/create Admin, settings opening hours/reminder; validate và giữ input | Chờ T04/T12 |
| Routes | Mỗi role | Signed-out redirect/back, forbidden, direct URL/F5, unknown route NotFound | Chờ T07 |
| States | Mỗi role | slow loading; error Retry không reload; empty rõ; không request lặp | Chờ app |
| Semantics | Mỗi màn | landmarks, một h1, heading liên tục, label/alt/focus, a/Link vs button | Chờ app |
| Geometry | Mỗi màn | Không tràn ngang ba widths, tap>=44px ở360, text>=16, contrast>=4.5:1 | Chờ app |
| HTML | Mỗi màn | Nu trên DOM sau React render, doctype; 0 lỗi, lưu output thật | Chờ app |
| Contract | API | Toàn bộ ví dụ/endpoint coverage PASS, log không lộ token/password | Chờ T04 |

Không thay các ô Chờ bằng PASS khi chưa có bằng chứng. Không dùng kết quả QA PA#2 thay cho PA#3.
