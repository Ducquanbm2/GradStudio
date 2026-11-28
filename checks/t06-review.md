# T06 — Kết quả phần API đã có contract

Ngày: 2026-11-28. Nhánh: `feat/truong-mock-server`.

## Kết quả thực tế

- `node --test mock/tests/api.test.mjs`: **16/16 PASS**, không skip.
- Thử nghiệm mutation ở bản sao /tmp: bỏ kiểm tra job ownership bị test phát hiện (200 thay vì 403); source repo giữ nguyên.
- Mock normal mới khởi động, checker gốc qua `tools/contract-check.mjs`, `--strict-values`: **58/58 ví dụ trả đúng** cả status, field và giá trị cố định.
- Coverage endpoint table: **13/33**, còn **20 endpoint T04** không có ví dụ/đặc tả. Checker trả **exit 1**, đúng một dòng FAIL coverage. **T06/Gate 2 chưa đạt**.
- Kiểm tra HTTP gồm biên 5 MiB và +1 byte, body 8 MiB bị từ chối bằng 400 thay vì đóng kết nối; ownership/role; token qua restart; state reset; normal/slow timing; error/empty kể cả nested array.
- Request log chỉ method/path/status; không có token/password/body.
- Contract T03/T05, client/, AGENTS.md và checker gốc tool/ không sửa để khớp code.
- Không chạy UI/build/Nu trong T06, không dùng kết quả PA#2 để kết luận PA#3.

## Bằng chứng

- `t06-contract-check.json`: đầu ra JSON nguyên bản checker, gồm `fails: 1`.
- `t06-contract-check.log`: toàn bộ output thật của checker, bao gồm 20 endpoint thiếu.
- `t06-mock-requests.log`: method/path/status của mock trong lượt đó.

Mock trong lượt ghi bằng chứng dùng cổng loopback ngẫu nhiên để tránh tranh chấp cổng;
base URL chính xác nằm trong JSON. Đã kiểm tra riêng entrypoint `node mock/server.mjs`
chạy mặc định cổng 3001. Server chỉ dùng Node built-in, không cần npm install.

## Lỗi đã bắt và sửa

1. Strict checker bắt sai error.code của login sai mật khẩu: UNAUTHORIZED thay INVALID_CREDENTIALS. Thêm test RED rồi sửa mock, không sửa contract.
2. Test query đặc biệt bắt __proto__ bị bỏ qua. Dùng map không có prototype và lookup booking bằng own-property.
3. Test body lớn bắt việc hủy stream gây ngắt kết nối. Đổi sang drain body có bộ nhớ giới hạn rồi trả lỗi field 400.

## Việc chờ T04/T07

Đợi `03-chat.md`, `04-schedule.md`, `05-bookings.md`, `08-admin.md` của Việt;
triển khai phần handler còn lại đúng contract và chạy lại từ seed sạch cho tới khi checker exit 0.
Sau đó mới tích hợp G8 với AuthContext/apiClient/ProtectedRoute/Layout từ T07.
Chưa push/PR nếu xác thực GitHub chưa được khôi phục; không merge T06 vào pa3 hoặc main trong tác vụ này.


## Công bố nhánh

Đã push nhánh feat/truong-mock-server và tạo draft PR #3 vào pa3: https://github.com/Ducquanbm2/GradStudio/pull/3. T05 là PR #2; T13/T14 chỉ là draft kế hoạch #4/#5. Chưa merge. Lượt gh auth ban đầu trong sandbox báo sai do giới hạn mạng; kiểm tra có quyền mạng xác nhận keyring hợp lệ.
