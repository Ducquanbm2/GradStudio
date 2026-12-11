# Mock PA#3 — T06

Chạy ở repo root với Node 18+; không cài package:

```sh
node mock/server.mjs
```

PORT mặc định 3001. MOCK_MODE: normal (~150 ms), slow (~2000 ms), error
(500 trừ login), empty (mọi mảng response là [], kể cả nested).
Seed ở mock/data/seed.mjs; state trong RAM reset sau restart. Token demo cũ vẫn hợp lệ.
Log chỉ method/path/status, không ghi body, password hoặc token.

## Phạm vi

Đủ 33 endpoint theo docs/api/README.md và T03/T04/T05: auth, catalogue,
chat/proposal, schedule/clash, bookings/gallery, payments, Staff, Admin/settings,
notifications. Contract là nguồn chân lý; không sửa checker gốc hoặc thêm dependency.

GS-1024 chưa tồn tại lúc khởi động: Admin đề xuất trong CONV-1024, Linh đồng ý,
Admin tạo booking Chờ cọc 30%. Cọc thành công mới tạo jobs, assignment và reminder.
GS-1023 ngày 18/10 đã cọc, có 2 preview; GS-1022 đủ tiền chờ final link/receive;
GS-1021 ngày 28/10 dùng đổi/hủy. Giữ fixture Linh/Thảo/Mai/Tuấn/Phòng B.
Reminder mặc định 24 giờ trước mốc sớm nhất; settings thay đổi chỉ tính lại pending.
Đổi lịch cập nhật jobs/assignment/reminder; hủy giải phóng tài nguyên, khóa payment cũ.

Upload đúng một JPEG/PNG, 1–5242880 byte. PA#3 kiểm tra metadata/byte count,
bỏ binary theo rubric và dùng minh họa SVG cục bộ. Gallery cập nhật trong RAM.
Ảnh ở /api/mock-assets/ để đi qua proxy /api hiện có cả dev và preview;
server chỉ đọc asset cố định, không dùng tên upload làm đường dẫn filesystem.
Đây là mock tài khoản/thanh toán/email, không phải backend production.

## Kiểm chứng

```sh
node --test mock/tests/*.test.mjs
```

Khởi động mock mới, rồi terminal khác:

```sh
node tools/contract-check.mjs --base http://localhost:3001 --strict-values --json checks/t06-contract-check.json
```

tools/ chỉ gọi checker gốc tool/, giữ parser và exit code.
Kết quả ngày 2026-11-29: 24/24 test HTTP, 121/121 ví dụ strict-values,
coverage 33/33, exit 0. Bằng chứng thật ở checks/t06-*.
FRONTEND.md hiện chỉ có Demo accounts phục vụ checker; T15 chưa hoàn tất.
G8 chờ lõi T07, QA giao diện toàn app chờ các màn G1–G11.

## Changes

- 2026-11-29: Đồng bộ T04 đã merge; thêm 20 endpoint flow/Admin, seed theo schema thật, token/roles, gallery, reminder theo settings; sửa payment cũ sau hủy và asset URL qua proxy. Full checker PASS.
- 2026-11-28: Khởi tạo phần T03/T05 theo quyết định chờ T04; test HTTP, modes, ownership và multipart bounded body.
