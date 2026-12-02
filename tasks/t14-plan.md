# T14 — QA tích hợp

> Cập nhật02/12/2026: đã nghiệm thu nguồn pa3 7143fcc, browser86/86 và Nu0errors; sẵn sàng peer review PR mới. Xem checks/t14-final/report.md (từ root). Các mốc cũ dưới đây là lịch sử.
Nhánh bắt buộc: `fix/qa-integration`, khởi tạo từ `origin/pa3`.
Ngày lập: 2026-11-28. Trạng thái: **đã lập kế hoạch, chưa QA app PA#3 đầy đủ**.

## Điều kiện bắt đầu

T04/T06 đủ contract/mock và full checker exit 0; T07–T13 được tích hợp vào pa3;
FRONTEND.md có bảng routes thực tế cùng tài khoản demo; không đoán path/import/interface.
T04 và T06 đã merge pa3; Gate 2 API đã đạt. T07–T13 còn thiếu nên không viết lại màn/lõi của thành viên khác để vượt gate.

## Quy trình

1. Sync pa3 vào nhánh QA bằng merge; không rebase/squash. Commit mốc sạch và ghi git log.
2. Build client, chạy vite preview với proxy /api và mock mới khởi động. Chặn mạng ngoài
   trong phiên browser test riêng; không thay cấu hình mạng/hạ bảo mật máy người dùng.
3. Mở từng route FRONTEND.md trực tiếp và F5 ở 360/768/1280px cho đúng role; kiểm tra
   signed-out redirect và quay lại route, sai role, NotFound, sign-out context.
4. Chạy luồng G1–G11 theo checks/qa-matrix.md với dữ kiện GS-1024, payment success/fail.
5. Restart mock cho normal/slow/error/empty; giữ token cũ để Retry. Không reload trang khi Retry;
   kiểm tra không request lặp và không submit hai lần.
6. Đo overflow thực từ DOM, tap target >=44px ở 360px, text >=16px, contrast >=4.5:1,
   landmarks/heading/label/focus. Dùng a/Link để điều hướng, button để hành động.
7. Lấy outerHTML sau React render cùng doctype; chạy Nu HTML Checker, giữ output thật 0 lỗi.
8. Chạy full contract-check trên seed sạch, lưu JSON/log gốc; tuyệt đối không bỏ endpoint/ví dụ để xanh.
9. Ghi issue theo màn/người phụ trách, tái kiểm tra sau khi họ sửa. Chỉ sửa lỗi trong phạm vi được giao;
   mọi thay đổi contract phải Changes trước mock rồi FE.
10. Commit bằng chứng và AI-LOG; báo rõ phần chưa kiểm thử. Không tự merge main/nộp zip (T15 của Quân).

## Lệnh dự kiến khi gate đạt

Từ root chạy `node mock/server.mjs`; trong client/ chạy `npm ci`, `npm run build`,
`npx vite preview`; root chạy `node tools/contract-check.mjs --base http://localhost:3001`.
Không chạy npm install cho mock. Giữ file dist theo quy định bài; loại node_modules khi T15 đóng gói.

## Acceptance criteria

- G1–G11 liên hoàn qua link/button thật, dữ liệu/API/status đúng, payment đủ cả hai kết quả.
- Các route direct/F5 qua ba widths, không console error/W3C error/tràn ngang, tap >=44px.
- Bốn modes cho UI có loading/error+Retry/empty, dữ liệu cập nhật từ response và không reload.
- contract-check đầy đủ PASS; bằng chứng có route/role/mode/viewport/build commit để tái kiểm tra.

## Bằng chứng phải lưu

Ảnh full-page theo screen-width-mode; console/network/request log không có token/password;
HTML đã render và kết quả Nu; JSON/log contract-check; bảng vấn đề với owner và trạng thái tái kiểm tra.
T06/PR #3 đã merge, bằng chứng API đủ Gate 2 nhưng không chứng minh QA UI đã đạt.

## Hiện trạng

Nhánh này chỉ chuẩn bị kế hoạch và ma trận. Các file checks/production-qa.txt,
validator-* và screenshots/ đang có từ PA#2 không chứng minh T14 đã đạt.
Chưa chạy G1–G11/viewport/browser/Nu cho PA#3 vì app chưa tích hợp; không ghi số lỗi bằng 0.


## Tiến độ 2026-11-29

- [x] Merge pa3 vào fix/qa-integration bằng da1715c, giữ log và plan/todo đầy đủ.
- [x] Kiểm tra source mock/docs/api/checker không đổi từ bản T06 đã nghiệm thu.
- [x] Build baseline sau npm ci đúng lock, ignore-scripts; không thêm dependency.
- [x] Preview HTTP smoke cho proxy catalogue/asset normal, server đã tắt sau test.
- [x] Audit hiện hữu, ghi issue/reachability và bàn giao owner, không chạy fix --force.
- [ ] T07 và toàn bộ màn PA#3 có thật; FRONTEND.md có routes thực tế.
- [ ] G1–G11 qua browser, bốn modes, ba viewport, direct/F5/auth/Retry.
- [ ] Console/geometry/accessibility/Nu rendered HTML có bằng chứng PASS.

Build baseline PASS không thay thế acceptance toàn app. PR #5 vẫn draft.
Các blocker cụ thể và lịch kiểm tra lại tại checks/t14-blockers.md.


## Tiếp tục QA sau T07/G8 — 2026-12-01

T07 MERGED 24d5747, T13/G8 MERGED 95da6d5; đồng bộ đúng nhánh QA bằng merge commit.
Các ghi chú chờ T07/T13 cũ là lịch sử. Full G1–G11 vẫn chờ các màn còn lại của Quân/Việt.

1. Giữ bằng chứng review T07 và T13 đã hoàn tất, ghi mốc merge/prompt vào log.
2. Xử lý QA-03: Vite 7.3.1 → 7.3.8 (bản vá cùng major, npm audit đề xuất),
   đã đọc changelog chính thức và metadata Node 20.19+/22.12+, Vite cho phép esbuild0.28.
   Cập nhật các transitive nanoid/postcss/source-map-js/esbuild trong khoảng semver hiện hữu,
   không audit fix --force, không thêm direct package/override hoặc sửa contract/mock.
3. Build + test29 + G8/browser, Auth hồi quy trên lock mới; npm audit exit0 mới đóng QA-03.
4. Update dependency/runs trong FRONTEND.md, checklist/blockers/PR #5 đúng tiến độ;
   giữ draft cho tới đủ G1–G11, main PA#2 nguyên trạng.


## Quyền merge cập nhật — 2026-12-01

Theo chỉ dẫn mới: phần Trường chỉ hoàn thiện → kiểm tra → push → PR,
**người khác review và merge**. Không tự merge PR cá nhân hoặc bật auto-merge.
T07/PR #9 và G8/PR #4 đã merge trước chỉ dẫn này; báo rõ trong status/log,
không tự rewrite/revert lịch sử chia sẻ. PR #5 giữ OPEN/Draft khi còn G1–G11 chưa đủ.


## Kết quả QA có thể thực hiện ngày 2026-12-01

QA-01 đã giải quyết, QA-03 được sửa trên nhánh QA (npm audit0), QA-02 còn mở.
Build +29 test, Auth28, G8(21+keyboard) PASS sau lock mới, 6 rendered HTML Nu0.
Bằng chứng t14-patched-*, t14-auth-regression.json, t14-g8-regression/; full G1–G11
chưa đủ màn nên PR #5 giữ draft và chờ người khác review/merge, không auto-merge.


## Lượt tiếp tục 01/12/2026 — QA các phần đã tích hợp

Nền: `origin/pa3` `187c9b5` (T12/PR #16 đã merge); nhánh `fix/qa-integration`.
Checkout làm việc: `/tmp/GradStudio-qa` vì workspace được cung cấp không tồn tại,
checkout gốc ở `Web/main_project/GradStudio` chỉ đọc trong phiên hiện tại.
PR T09 #17 CLOSED, chưa merge; không đưa code chưa duyệt của T09 vào nhánh QA.

| Bước | Công việc và tiêu chí | Bằng chứng / phụ thuộc |
|---|---|---|
| 1 | Đồng bộ T12 vào nhánh QA cá nhân, giữ toàn bộ log và prompt hai phía | Merge commit `6203ece`, không merge PR vào pa3 |
| 2 | G3: trì hoãn request tạo hội thoại, gửi hai lần qua UI, xác minh đúng một request và một hội thoại | Browser test; không thay mock/contract |
| 3 | G4: thử đủ bốn filter, đối chiếu danh sách API và URL, không tải lại trang | Browser test trên seed thật |
| 4 | G6: khách từ chối qua UI, trạng thái Đang tư vấn, Admin không thể tạo booking; giữ ca đồng ý cũ | Browser + API hậu kiểm |
| 5 | G10/G11: chạy test sẵn có; thêm route/F5/role/viewport/normal/slow/error/empty với mock thật; tái hiện lỗi bộ lọc nếu có | Kiểm tra code đã merge; lỗi màn giao chủ task |
| 6 | Khắc phục lỗi dọn tài nguyên của test nếu tái hiện; không che assertion lỗi sản phẩm | Giữ log thất bại và log sau sửa test |
| 7 | Build, unit, browser suite và contract trên mock mới; lưu giới hạn HTML/Nu | Không gửi HTML ra ngoài theo chỉ dẫn trước |
| 8 | Review diff, cập nhật ma trận/blocker/status/AI-LOG và PR #5; push nhánh cá nhân | PR tiếp tục Draft, reviewer khác merge |

Phần chờ: T09/G7/G9 và lỗi G2 của Quân; full G1–G11 và T15 chưa nghiệm thu.
Không báo đạt contrast, Nu hoặc toàn bộ accessibility nếu chưa đo được.

Kết quả lượt này: bước 1–7 đã thực hiện trong phạm vi code có sẵn; build/unit/contract
PASS, browser 58/62 TAP nodes PASS do lỗi G2/G10. 30 geometry, 15 mode, 2 keyboard
cases đã lưu. Nu mới chưa chạy theo giới hạn không gửi HTML ra ngoài. Bước bàn giao
và PR cập nhật theo checks/t14-followup.md; full T14 còn chờ T09 và hai bản sửa.

## Kế hoạch phối hợp ba phần — 01/12/2026

### Mục tiêu và mốc đối chiếu

Hoàn thiện runner T09, sửa danh sách lọc G10, rồi nghiệm thu T14 trên bản tích hợp.
Nguồn đã đọc: bảng phân công/Git workflow, AGENTS.md, PR #18, diff T12, các log QA.

- `pa3`: `187c9b5`; G10 vẫn lỗi sau hủy.
- PR #18: `feat/quan-g7-g9-payment`, `059b0c7`, OPEN. Logout đã được kiểm chứng đạt trên
  nhánh này; customer default là `/my-bookings`. Chưa dùng kết quả này để đóng lỗi ở pa3.
- PR #5: `fix/qa-integration`, `e9ecc94`, Draft; đã có sửa runner/cleanup và test G10 tái hiện.
- Lệnh browser gốc PR18: 15/17 TAP nodes PASS, hai fail do tranh chấp cổng.
- Bộ QA độc lập trên PR18: 63/65 PASS, chỉ lỗi G10 và test cha; contract 121/121, 33/33.
- Demo 4182 đang ở PR18. Checkout kế hoạch riêng `/tmp/GradStudio-qa-plan` giữ nhánh QA;
  checkout demo `/tmp/GradStudio-qa` đang detached tại PR18.

### Nhánh, phạm vi và review

| Phần | Người / nhánh đúng task | Nơi công bố | Gate |
|---|---|---|---|
| A — Runner T09 | Quân; `feat/quan-g7-g9-payment` | Cập nhật PR #18 vào pa3 | Lệnh test gốc exit 0, không skip/treo |
| B — G10 | Việt; `feat/viet-g10-g11`, đồng bộ pa3 trước khi sửa | PR sửa mới vào pa3; PR #16 cũ đã merge | RED tái hiện, GREEN sau sửa + hồi quy |
| C — T14 | Trường; `fix/qa-integration` | Cập nhật PR #5 vào pa3 | Nghiệm thu nguồn tích hợp thật và reviewer khác |

Ghi tác giả commit theo người thực sự thực hiện, không đổi danh tính sang tên chủ task.
Mỗi phần có commit riêng, log/prompt riêng. Không force-push, rebase/squash hoặc tự merge PR.
Nếu pa3/PR có commit mới trước khi bắt đầu, fetch và kiểm tra lại diff trước khi triển khai.

### A — Runner của Quân (có thể làm ngay)

**A1 — Sửa script nhỏ nhất.** File `client/package.json`, chỉ đổi `test:browser` thành:

```json
"test:browser": "npm run build && node --test --test-concurrency=1 tests/browser/*.test.mjs"
```

Tái sử dụng phần script đã có trên PR #5. Không chép cả package.json của QA vì nhánh QA
còn có bản vá Vite 7.3.8, trong khi PR18 hiện khóa 7.3.1; đây là hai thay đổi khác nhau.
Commit dự kiến: `test: serialize browser suites to avoid shared ports`.

**A2 — Kiểm tra dọn tài nguyên.** Chạy lệnh gốc với các cổng test ban đầu trống. Nếu còn
ENOTEMPTY hoặc tiến trình không thoát, lấy đúng helper cleanup từ PR #5 cho suite liên quan:
Chrome có process group riêng; luôn đóng mock/preview trong finally; xóa profile có retry.
Không bỏ assertion, không skip test và không chỉ tăng timeout để che treo.
Commit cleanup riêng nếu cần, không kéo toàn bộ nhánh QA vào T09.

**A3 — Kiểm tra và bàn giao.** Chạy lần lượt:

```sh
npm --prefix client test
node --test client/src/utils/authRouting.test.js
npm --prefix client run test:browser
```

Lệnh browser đã bao gồm production build. Kiểm tra logout Tuấn → Linh vẫn về
`/my-bookings`; không đổi đúng route này trở lại /review khi lấy test cũ.
Lưu stdout/exit code thật, xác nhận tiến trình tự kết thúc và cổng đã được giải phóng.
Cập nhật FRONTEND, append AI-LOG/brief và mô tả PR18; một đồng đội review trước tích hợp.
Chỉ kết luận PASS khi chính lệnh npm của PR đạt, không thay bằng kết quả harness khác.

### B — Sửa G10 của Việt (làm song song với A)

**B1 — Giữ ca RED.** Dùng mock normal mới, Thảo mở
`/admin/GS-1021?status=Đã%20đặt%20lịch`, nhập lý do hợp lệ rồi hủy.
Giữ kiểm tra: không đổi performance.timeOrigin; GS-1021 biến mất khỏi danh sách lọc;
số lượng 3 → 2; danh sách UI khớp GET bookings với cùng filter.
Lấy ca tái hiện từ `routes-states.test.mjs` của QA; không đổi seed hoặc API.

**B2 — Sửa cập nhật tại chỗ.** File chính `client/src/screens/AdminBookings.jsx`, hàm
`applyInPlaceBookingUpdate` (khoảng dòng 445 ở pa3 187c9b5).

1. Merge response vào đúng booking có cùng id.
2. Danh sách sau cập nhật phải thỏa bộ lọc đang có hiệu lực; nếu booking mới không còn
   khớp filter thì loại khỏi danh sách. Số lượng đang lấy từ length sẽ cập nhật theo.
3. Giữ chi tiết booking đang mở để người dùng đọc kết quả hủy và lý do khóa thao tác.
4. Bộ lọc Tất cả vẫn giữ booking với nhãn Đã hủy. Không reload document để sửa danh sách.
5. Nếu request hoàn tất sau khi người dùng chuyển filter/booking, không ghi response
   cũ lên chi tiết booking khác hoặc lọc danh sách theo một filter đã hết hiệu lực.

Ưu tiên thay đổi nhỏ trong cập nhật state; không thêm state count độc lập hoặc framework.
Nếu dùng hàm thuần để xử lý merge/filter thì chỉ tách khi nó làm logic dễ đọc và kiểm tra hơn.
Commit dự kiến: `fix(admin): keep booking lists consistent after cancellation`.

**B3 — Ma trận hồi quy bắt buộc.**

| Ca | Kết quả mong đợi |
|---|---|
| Hủy trong Đã đặt lịch | Loại đúng booking, count giảm, chi tiết vẫn có kết quả hủy |
| Hủy trong Tất cả | Vẫn thấy booking, đổi nhãn Đã hủy, không tạo phần tử trùng |
| Chuyển sang filter Đã hủy sau thao tác | Thấy booking đúng một lần, UI khớp API |
| Hủy phần tử cuối cùng khớp filter | Count 0 và empty state rõ ràng |
| Lỗi 400/409/500 hoặc mất mạng | Không tự biến mất booking khi chưa xác nhận thành công; giữ input/lỗi đúng |
| Request chậm và người dùng đổi filter | Dữ liệu cuối khớp filter hiện tại, không xuất hiện response cũ ghi đè |
| Đổi lịch và gắn finalLink | Hai chức năng dùng cùng hàm cập nhật vẫn hoạt động |

Chạy test focused trước, sau đó unit và npm browser command. Lưu RED/GREEN, build lại
dist, append log/prompt, mở PR sửa G10 mới vào pa3 cho đồng đội review.
Không mở lại PR #16 đã merge và không sửa contract/mock vì API đã trả đúng.

### C — Nghiệm thu T14 của Trường

**C1 — Chuẩn bị trước tích hợp.** Có thể chạy QA trên bản ghép thử ở checkout tạm của
hai bản sửa khi chúng đã có commit. Ghi chính xác hash từng nguồn và đánh dấu kết quả
là pre-merge. Không đưa commit chưa duyệt của Quân/Việt vào PR5 như thể đã tích hợp.
Chạy lại G2/G10 trên hai bản sửa; cập nhật bằng chứng thay vì xóa case từng thất bại.

**C2 — Đồng bộ nguồn chính sau review.** Khi đồng đội đã tích hợp PR18 và PR sửa G10,
fetch pa3 rồi đồng bộ vào fix/qa-integration, giữ đủ lịch sử AI-LOG/brief hai phía.
Giải quyết xung đột package bằng cách giữ đồng thời runner tuần tự và bản vá tooling QA
đã được duyệt; không hạ Vite về phiên bản cũ do chọn nhầm một phía.
Build từ lockfile cuối; kết quả cũ trên từng PR không thay thế QA nguồn tích hợp.

**C3 — Kiểm tra luồng nghiệp vụ liên hoàn trên mock mới.**

1. G1 khách chưa login xem catalogue → G2 login Linh.
2. G3 gửi Booking Request → G4 Thảo tư vấn → G5 clash Mai 08–12, thử 09:00 bị trùng,
   đề xuất makeup 13–14/chụp 14–16 tại Phòng B.
3. G6 thử nhánh từ chối riêng, rồi đề xuất mới và đồng ý; Thảo tạo GS-1024 Chờ cọc 30%.
4. G7 cọc thất bại rồi tạo phiên mới và thành công: 540.000đ; lịch/nhân sự/reminder chỉ
   xuất hiện sau cọc, không hứa giữ lịch trước cọc.
5. G8 Mai/Tuấn thấy đúng việc của mình, chuyển trạng thái và Tuấn upload preview hợp lệ;
   thử sai MIME/đuôi/rỗng/5MiB/5MiB+1 theo contract.
6. G9 chọn ảnh, thử 0/30/31, lưu/F5; trả 1.260.000đ; thiếu finalLink chưa nhận ảnh.
7. G10 Thảo gắn finalLink → Linh nhận ảnh → Hoàn thành; kiểm tra riêng đổi/hủy lịch
   và filter sau hủy trên booking phụ để không phá chuỗi GS-1024.
8. G11 superadmin tạo Admin/409 trùng email, giờ mở cửa và reminderHoursBefore;
   thử input sai và giữ giá trị khi lỗi; reset mock cho nhóm case cấu hình độc lập.

Dữ liệu biên >30 preview được chuẩn bị qua API thật đúng điều kiện nghiệp vụ, không
sửa seed hoặc import mock data vào frontend. Các role phải logout/login thật.

**C4 — Routes, modes, giao diện và lỗi.**

- Mọi route trong FRONTEND cuối, gồm alias /review, /bookings/:id, /test-payment thiếu
  phiên và paymentId hợp lệ/không hợp lệ: direct/F5/login-return/query/hash/404.
- Kiểm tra role đúng và sai; 401 xóa phiên, 403 từ chối đúng; token dùng lại sau restart.
- normal/slow/error/empty với loading rõ, Retry không reload, không GET lặp/submit đôi;
  400 map field + giữ input; 409 giữ đúng trạng thái và nêu lý do bằng chữ.
- 360/768/1280 cho các màn mới và màn ảnh hưởng; label, 1 main/1 h1, heading liên tục,
  không tràn ngang, tap >=44px, chữ >=16px, contrast >=4.5; bàn phím/focus cho luồng chính.
- Runtime không uncaught exception. Tách HTTP lỗi được chủ động mô phỏng khỏi lỗi console
  bất ngờ; không xóa log hoặc bỏ exception để báo 0 lỗi.

**C5 — Nu HTML cục bộ.** Lấy DOM sau React mount kèm doctype và lưu route/role/mode/width.
Máy hiện chưa tìm thấy Java hoặc vnu trên PATH. Chuẩn bị bản Linux chạy độc lập từ
[release Nu chính thức](https://github.com/validator/validator/releases/tag/latest), đã xác
minh có asset vnu.linux.zip. Đặt công cụ trong thư mục tạm, ghi phiên bản/checksum và
chạy checker tại máy; không thêm dependency vào app hoặc gửi HTML ra ngoài.
Mọi snapshot được nghiệm thu phải có output Nu thật 0 errors; warnings ghi riêng.
Nếu công cụ chưa chạy được thì ghi blocker cụ thể, không gán Nu G8 cũ cho HTML mới.

**C6 — Gate cuối và công bố.**

- Lệnh npm browser chính thức exit0, không skip/cancelled/treo; chạy unit và contract
  checker trên mock mới, đạt toàn bộ ví dụ/endpoint theo contract cuối.
- Lưu manifest hash nguồn/lock/build, role/mode/width, ảnh/HTML/Nu, stdout và exit code;
  log không có Bearer token hoặc mật khẩu. Ghi lỗi và owner nếu bất kỳ gate nào chưa đạt.
- Kiểm tra `git diff -- docs/api mock` và diff scope; cập nhật QA matrix/blocker/progress,
  FRONTEND phần QA, AI-LOG và prompt theo thứ tự; build client/dist cuối.
- Push PR5; chỉ chuyển ready for review khi các điều kiện thật sự đạt. Một đồng đội
  review và merge bằng Create a merge commit. Không tự merge hoặc bật auto-merge.
- Bàn giao kết quả cho Quân làm T15; chưa tự đưa vào main hoặc nộp ZIP trong T14.

### Thứ tự thực hiện và điểm dừng

A và B độc lập, có thể làm song song về công việc. Không giao agent song song trong
phiên này. C1/test harness và chuẩn bị Nu có thể làm trong lúc chờ reviewer.
C2–C6 nghiệm thu nguồn chính phụ thuộc hai bản sửa đã có trên pa3.

| Mốc | Điều kiện để sang bước sau |
|---|---|
| A xong | Lệnh browser gốc PR18 PASS và có log; peer review |
| B xong | G10 RED/GREEN và hồi quy PASS; peer review |
| Tích hợp | Đồng đội merge các PR đã review vào pa3 |
| C xong | QA tích hợp PASS, Nu mới 0 errors, không blocker; PR5 được review |

Lượt lập kế hoạch này chỉ cập nhật tài liệu trên nhánh QA. Các thay đổi mã A/B và
kết quả kiểm tra mới sẽ được ghi bằng commit/bằng chứng riêng khi triển khai.


## Kết quả triển khai ba phần — 01/12/2026

- A đã push PR18 headb852f93: serial runner, cleanup có kiểm chứng, giữ assertions;
  browser38/38, unit/Auth PASS. Không đổi dependency của T09.
- B đã push PR19 head3be2ab5: G10 filter/count cập nhật, giữ detail, xử lý filter/selection
  đổi lúc PATCH pending; test RED được lưu, GREEN10/10, toàn nhánh46/46.
- C: thêm full journeyG1–G11,14routes,21modecases/105geometry, keyboard8targets;
  pre-merge local27f7f2f đạt84/84 browser, focused15/15, unit/Auth/mock/contract PASS.
  Nu Linux cục bộ119HTML0errors/11warnings; không gửi HTML ra ngoài.
- Bằng chứng/manifest ở checks/t14-premerge; PR5 cập nhật và giữ Draft.
  Build riêng source QA PASS/dist không đổi, không ghép binary T09 vào nguồn QA cũ.
- **Chưa hoàn thành:** review/merge PR18+19 bởi đồng đội, đồng bộ pa3 mới và chạy lại
  nghiệm thu nguồn tích hợp, rồi review PR5/T15. Không tự merge bất kỳ PR nào.


## Nghiệm thu nguồn tích hợp và mở PR thay PR5 — 02/12/2026

Bảng phân công gốc vừa đọc lại: T14 yêu cầu QA G1–G11, bốn mode, direct route ở
360/768/1280, tap44px, console0, Nu0errors và contract PASS; nhánh fix/qa-integration.
PR18/19 đã merge vào pa3 7143fcc. PR5 đã đóng chưa merge nên pre-merge chưa đủ.

1. Đồng bộ pa3 bằng merge, giữ log/prompt hai phía, build đúng lock QA.
2. Chạy unit/Auth/mock/contract mới và toàn browser suite; bổ sung route alias
   /review và /bookings/:id; kiểm tra modes/direct/reload/keyboard.
3. Chụp DOM/ảnh trên nguồn tích hợp, chạy Nu Linux cục bộ0errors, ghi warning riêng,
   nguồn/hash và giới hạn thực tế của phép đo.
4. Tự review, cập nhật matrix/blockers/checklist/FRONTEND/log/prompt và dist cuối;
   push đúng nhánh, mở PR mới Ready để đồng đội review/merge. T15 thuộc Quân.

Không dùng pre-merge ngày01/12 thay cho bước2–3; không merge PR hoặc gửi HTML ra ngoài.


## Kết quả nghiệm thu02/12/2026

Đã đồng bộ pa3 7143fcc và thực hiện đủ4bước ở kế hoạch mới: mọi route/alias tại3widths,
G1–G11,4mode, keyboard, unit/auth/mock/contract, audit0, Nu cục bộ và bằng chứng nguồn thật.
Lượt đầu84/85 và thửidle83/85 lộ race interceptor; native filter +Document guard có regression riêng, GREEN86/86.
Nu125renderedHTML+dist/index0errors/11warnings. Báo cáo checks/t14-final/report.md.
Không còn blocker kỹ thuật T14; mở PR Ready để đồng đội review/merge. Không tự merge.
