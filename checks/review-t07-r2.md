# Review lại T07 — lần 2, 2026-12-01

PR: https://github.com/Ducquanbm2/GradStudio/pull/9
Head: 18cb146f460e7c8535c6d2b942c8bfc24c549a40, base pa3 597ba56.
Review trước ở checks/review-t07.md áp dụng cho 77efd41 / PR #8 đã đóng.

**Kết luận: không còn blocker được phát hiện trong phạm vi T07 đã kiểm tra.**
Bốn finding cũ đã được sửa và kiểm chứng. Có thể đưa T07 vào bước merge commit của nhóm;
lượt này chỉ review, không sửa source T07, merge, push hoặc gửi comment GitHub.

## Kiểm tra lại các finding

| Finding cũ | Kết quả | Bằng chứng |
|---|---|---|
| 500 auth/me xóa phiên, không Retry | Đã sửa | F5 protected/public khi mock error giữ khả năng khôi phục; Retry ở normal khôi phục Mai không login mới và performance.timeOrigin không đổi; nội dung protected bị chặn trong lúc lỗi |
| Logout 500 gây uncaught rejection | Đã sửa | Login khi mode error vẫn giữ phiên; logout 500 về login, không có Runtime.exceptionThrown |
| 404 có hai main landmarks | Đã sửa | DOM /not-found-review có đúng một main landmark và một h1 |
| Sửa heading/lịch sử AI-LOG | Đã sửa | Nội dung AI-LOG trong head mới bắt đầu bằng nguyên bản origin/pa3, chỉ append các mục T07/AGENTS mới |

## Hồi quy và phạm vi review

28/28 ca browser PASS trên Chrome headless profile tạm, production preview 4175 và
mock built-in thật 3001. Request ứng dụng ngoài origin localhost bị chặn. Không đọc
cookie/token/storage qua JavaScript để kiểm thử; giữ phiên được chứng minh bằng Retry
không login lại, xóa phiên được chứng minh bằng guard/login sau F5.

- Login Staff về đầy đủ path/query/hash ban đầu; 403 khi sai role.
- F5 protected trả 500: chỉ hiện lỗi/Retry, không hiện nội dung protected.
- Retry từ protected và header public khôi phục đúng phiên, không document reload.
- Chuyển route SPA không phát sinh GET /api/auth/me lặp lại.
- Lỗi mạng riêng auth/me qua CDP failRequest: có Retry, khôi phục đúng phiên.
- Response 401 riêng auth/me được mô phỏng qua CDP fulfillRequest: về login; F5 tiếp
  tục ở trạng thái logged-out. Đây là kiểm tra đường xử lý 401, không đổi mock/contract.
- Login được khi MOCK_MODE=error, logout trả 500 vẫn xóa phiên local, không unhandled error.
- 404 có một main landmark, một h1.
- Bốn role Linh/Thảo/Mai/Superadmin về đúng landing; mỗi landing tại 360/768/1280
  không có horizontal overflow.
- Slow login disable submit trong lúc pending; empty mode giữ user object để login.

npm run build PASS. Package/lock không đổi từ lần review trước nên dùng dependency đã
cài theo đúng lock ở bản sao trước, không thêm package. Build vẫn có cảnh báo directive
use client của react-router bị bundler bỏ qua; không lỗi biên dịch.

Review diff client/src: verifySession có request ID để bỏ kết quả cũ, giữ token khi
5xx/mạng, chỉ clearSession cho 401/logout; callback khôi phục ổn định qua điều hướng;
logout có catch/finally; ProtectedRoute không bỏ guard khi lỗi xác minh. Contract,
mock và checker gốc không đổi so với pa3.

Mutation: đảo error.status === 401 thành !== 401 trong bản sao /tmp khác rồi build;
bộ kiểm tra browser thất bại ngay ở case 500 (không còn state lỗi xác minh/Retry).
Source thật và bản copy head được review không bị sửa bởi mutation.

## Giới hạn và ghi chú không chặn

- Chưa nghiệm thu G1–G11/T14, chưa chạy Nu HTML checker hoặc contrast audit toàn app.
- Không có frontend test suite được commit trong T07; 28 ca ở đây là kiểm chứng review
  ngoài source. Các luồng Auth cần được giữ trong test hồi quy khi bổ sung màn thật.
- git diff --check của PR còn hai trailing-space Markdown đã có ở 77efd41:
  AGENTS.md:21 và tasks/implement_plan_T07_fix.md:3. Đây là nit định dạng, không lỗi auth.
- brief.md chuyển từ prompt PA#2 sang PA#3 cùng hướng dẫn prompt logging mới;
  review này không xác nhận nguồn gốc nguyên văn của các prompt hay nghiệm thu T15.
- Audit dependency đã ghi trong T14 là việc riêng còn mở; không nhận toàn bộ PA#3 sạch
  chỉ vì T07 không còn finding trong phạm vi review này.
- Tất cả Chrome/mock/preview test đã dừng sau kiểm tra. Không đổi branch/PR của đồng đội.

Bằng chứng nguyên bản: review-t07-r2-2026-12-01/build.log, browser-rereview.json,
mutation.log. Report cũ giữ nguyên để truy vết findings theo từng commit.
