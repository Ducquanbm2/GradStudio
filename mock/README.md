# Mock PA#3 (T06, phần contract đã có)

Chạy ở repo root với Node 18+; không cài package:

```sh
node mock/server.mjs
```

PORT mặc định 3001. MOCK_MODE hỗ trợ normal (~150 ms), slow (~2000 ms), error
(500 trừ login), empty (mọi mảng là [], kể cả nested). Dữ liệu khởi tạo từ
mock/data/seed.mjs; state trong RAM reset sau restart, token demo cũ vẫn hợp lệ.
Server ghi một dòng method/path/status cho mỗi request; không ghi body hoặc token.

## Phạm vi hiện tại

Đã có handler cho 13 endpoint thuộc auth, catalogue, payments, staff và notifications.
20 endpoint flow/admin trong README chưa có schema T04 nên chưa triển khai. T06 chưa
đạt Gate 2; frontend API integration và QA G1–G11 phải chờ T04 rồi full checker PASS.
Không suy diễn contract T04, không thay endpoint table để bỏ lỗi coverage.

GS-1024 bắt đầu Chờ cọc 30%; xác nhận cọc thành công mới tạo việc, giữ lịch và reminder.
GS-1023 đã cọc, có preview mẫu để phục vụ phần gallery sau khi T04 được merge.
Preview PA#3 kiểm tra metadata/byte count rồi có thể bỏ binary theo rubric; response
trỏ tới minh họa SVG cục bộ, không có ảnh người thật. Gallery được cập nhật trong state;
HTTP GET gallery chờ contract 05, không tự tạo schema/handler cho endpoint đó.

## Kiểm chứng

```sh
node --test mock/tests/*.test.mjs
```

Khởi động một mock mới trước khi chạy ví dụ:

```sh
node tools/contract-check.mjs --base http://localhost:3001 --strict-values --json checks/t06-contract-check.json
```

tools/contract-check.mjs chỉ gọi checker gốc ở tool/; không thay đổi parser hay exit code.
FRONTEND.md hiện chỉ có bảng Demo accounts cần cho checker, không phải T15 hoàn tất.
Khi chưa có T04, checker vẫn phải trả lỗi coverage cho các endpoint thiếu ví dụ dù
mọi ví dụ đang có đã trả đúng. Xem báo cáo checks/ thay vì suy diễn PASS toàn app.

## Changes

- 2026-11-28: Khởi tạo T06 cho phần T03/T05 đã có contract, theo quyết định chờ T04 của Việt; thêm test HTTP thật, seed, modes, ownership và multipart bounded body.
