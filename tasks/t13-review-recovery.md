# T13 — Khôi phục quy trình review G8

Ngày: 2026-12-01. Yêu cầu: hoàn lại merge G8/PR #4 chưa được đồng đội review.
Không đổi main hoặc tự merge PR. PR #4 đã merged nên không thể mở lại như PR chưa merge.

## Các mốc đã xác minh

- pa3: 95da6d504f6777d8ca9e9e58ef6f6903c3926698, merge PR #4.
- Parent đầu: 24d5747b48fc5160fca3bc80f85b276990ee0e95, merge T07/PR #9.
- G8 gốc: f7b7c4c791119a8aca56e494596cebf4fde25110, feat/truong-g8-staff.
- QA: cf02dc7, PR #5 OPEN/Draft; chưa đưa các bản vá dependency vào pa3.
- Main: a8d771711141e3bcf576624660f10758257f0773, PA#2.

## Kế hoạch thực hiện

1. Từ origin/pa3, nhánh fix/truong-revert-g8-merge tạo commit revert merge #4,
   chọn parent 1 để giữ T07. Hoàn tác client source/config/lock/dist và phần hướng dẫn
   G8 trong FRONTEND.md về T07; giữ AI-LOG, brief và bằng chứng/plan T13 như lịch sử.
2. Kiểm tra diff client/FRONTEND so với 24d5747; docs/api/mock/checker phải giữ nguyên.
   Cài đúng lock nhánh hoàn tác, build và chạy mock tests. Không nhận full G1–G11 đã đạt.
3. Push nhánh hoàn tác, mở PR base pa3. Chỉ người khác review và merge bằng Create a
   merge commit. Cho tới khi họ merge, pa3 vẫn chứa G8; không báo là đã hoàn tác pa3.
4. Trên đúng nhánh feat/truong-g8-staff, fast-forward đến nhánh hoàn tác rồi tạo
   commit hoàn tác commit revert, giữ append-only logs và quy tắc review. Nhờ đó
   G8 có commit mới để trở lại khi revert đã vào pa3; không force-push/cherry-pick
   toàn bộ lịch sử hoặc đổi nhánh của task. Kiểm tra client/FRONTEND khớp G8 gốc.
5. Push nhánh G8 đã chuẩn bị, mở PR thay thế base pa3 ở trạng thái Draft và ghi
   phụ thuộc PR hoàn tác. Trước khi revert được merge, diff client của PR mới
   chưa hiện G8 vì pa3 vẫn chứa G8 gốc; không đánh dấu ready hoặc duyệt lúc này.
   Sau khi đồng đội merge PR hoàn tác, merge-base của PR thay thế sẽ là commit
   revert, diff G8 sẽ xuất hiện đầy đủ. Fetch origin, kiểm tra diff và conflict;
   chỉ chuyển ready khi diff đúng, rồi chờ người khác review và merge. Nếu cần
   đồng bộ pa3, dùng merge commit và giữ prompt/log ở hai phía.
6. Giữ PR #5 draft, ghi dependency chờ G8 review lại. QA phải đồng bộ pa3 và bản
   G8 mới sau khi G8 được duyệt; không dùng PR QA để đưa G8 trở lại trước review.

## Giới hạn

Khi pa3 vẫn chứa G8 gốc, PR G8 thay thế base pa3 chưa có diff client đầy đủ.
PR này chỉ là Draft để theo dõi phụ thuộc; PR hoàn tác phải được người khác
duyệt/merge trước, sau đó mới được review G8. Không trỏ PR vào nhánh tạm hoặc
tự merge để vượt bước review này.
Các bằng chứng T13 lưu lại thuộc bản G8 đã chạy trước đây, có ngày/mốc trong log.

## Kết quả thực hiện

Nhánh hoàn tác: client/ và FRONTEND.md khớp 24d5747; dist build lại khớp byte.
24/24 mock tests, build và 29 Auth/rollback browser cases PASS, không runtime exception.
Kiểm tra Staff placeholder, không gọi endpoint G8; ba viewport và bốn modes.
Contract/mock/checker không đổi, AI-LOG/brief giữ nguyên prefix lịch sử.
Lượt npm ci có audit tự động chờ mạng đã dừng; cài lại chính lock từ cache với
--offline --ignore-scripts --no-audit --no-fund rồi kiểm tra build. Không nhận audit
nhánh T07 là sạch; bản vá audit riêng vẫn trên PR #5 chờ review.
Bằng chứng mới: checks/t13-revert-{build,tests,auth}.log, t13-revert-auth.json,
t13-revert-verification.json. Chưa có full G1–G11; pa3 và main chưa đổi.


## Nhánh G8 chuẩn bị gửi lại

- PR hoàn tác: https://github.com/Ducquanbm2/GradStudio/pull/10, commit 05376b3,
  base pa3, OPEN; chỉ người khác review/merge.
- feat/truong-g8-staff fast-forward qua 05376b3 rồi tạo commit reapply riêng;
  AI-LOG, brief, quy tắc peer merge và bằng chứng rollback đều được giữ.
- Client/FRONTEND và dist build lại khớp byte với G8 f7b7c4c. Cài đúng lock gốc
  từ cache, build và 5/5 client validation tests PASS. Không lặp lại hay gán ngày mới
  cho bằng chứng browser/Nu cũ. Xem checks/t13-reapply-*.
- PR G8 thay thế phải Draft, base pa3 và chờ #10 được người khác merge. Khi đó
  merge-base chứa 05376b3 và full diff G8 mới hiện; kiểm tra diff trước chuyển ready.
- PR #5 giữ Draft, chờ chuỗi review G8 hoàn tất; pa3 và main chưa bị thay đổi.


## Bàn giao qua PR — 2026-12-01

- #10 OPEN, không Draft: https://github.com/Ducquanbm2/GradStudio/pull/10.
  Nhánh fix/truong-revert-g8-merge, base pa3, commit 05376b3.
- #11 OPEN/Draft: https://github.com/Ducquanbm2/GradStudio/pull/11.
  Đúng nhánh feat/truong-g8-staff, base pa3, reapply commit c630158.
- Đã ghi thứ tự #10 → #11 trên hai PR và chặn QA #5 bằng mô tả phụ thuộc;
  #5 vẫn Draft. Không bật auto-merge hoặc merge PR nào.
- Hiện diff client của #11 so với pa3 trống vì pa3 vẫn chứa G8; so với 05376b3
  là full G8. Sau khi đồng đội merge #10 bằng merge commit, merge-base của #11
  sẽ chứa 05376b3 nên diff G8 mới hiện đầy đủ; phải kiểm tra trước khi chuyển ready.
- Các log kiểm thử mới nằm trong checks/t13-revert-* và checks/t13-reapply-*;
  nhật ký/prompt trước đó giữ nguyên. Không thay nội dung API/mock/checker.


## Cập nhật theo chỉ dẫn cho phép merge riêng #10

Người dùng yêu cầu: “tự merger cái 10 đó để về trạng thái cũ đi”. Ngoại lệ này
thay thế yêu cầu chờ peer merge **chỉ với PR #10**, không cho phép merge #11/#5.

#10 đã MERGED bd71c0541260bc5d81ba57f1bf41ffcef1428b3e bằng merge commit,
đúng head rollback 05376b3. Trợ lý thực hiện theo yêu cầu mới; không phải peer approval.
Fetch xác nhận origin/pa3 client/FRONTEND/dist khớp T07 24d5747, API/mock/checker
không đổi, main vẫn PA#2 a8d7717. Build/tests đã chạy ở bản rollback trước đó;
không chạy lại vì merge không đổi cây source đã kiểm chứng.

PR #11 bây giờ có full diff G8, merge-base 05376b3; client/FRONTEND/dist vẫn khớp
G8 f7b7c4c. Cập nhật mô tả PR và bàn giao để người khác review/merge; PR #5 vẫn Draft
chờ G8 được duyệt cùng các màn còn thiếu. Các đoạn nói #10 chưa merge phía trên
là lịch sử theo từng mốc; trạng thái hiện tại nằm trong cập nhật này.

## Trạng thái mới nhất sau khi đóng PR #11 — 2026-12-01

PR #11 đã CLOSED theo chỉ dẫn của người dùng; PR không được merge. Nhánh
`feat/truong-g8-staff` đã push phần hoàn thiện T13. GitHub compare với `pa3`
hiện lấy `bd71c0541260bc5d81ba57f1bf41ffcef1428b3e` làm base và hiển thị đầy đủ
màn Staff, upload, Tailwind/build, test hồi quy cùng các log. PR thay thế #12 đã mở
base `pa3`, trạng thái OPEN/ready review: https://github.com/Ducquanbm2/GradStudio/pull/12.
Người khác review/merge; không bật auto-merge và không tự merge.

Kiểm chứng mới: 6 unit, 15 browser, client+mock 30/30, build PASS, strict checker
121/121 và 33/33. G8/Auth browser baseline đã lưu 21/21 cùng keyboard 1/1. Nu vẫn
chỉ dùng sáu snapshot đã lưu (0 lỗi); không gửi HTML mới ra ngoài. Chi tiết ở
`tasks/t13-improvements.md` và `checks/t13-improve-*.log`.
