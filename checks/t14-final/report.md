# T14 — nghiệm thu nguồn tích hợp, 02/12/2026

**Phần triển khai và kiểm tra T14 đã hoàn thành, sẵn sàng để đồng đội review PR mới.**
PR5 đã đóng chưa merge. [PR #20](https://github.com/Ducquanbm2/GradStudio/pull/20) đang OPEN/Ready, từ `fix/qa-integration` vào `pa3`, chờ đồng đội review.
Không có thao tác merge PR, auto-merge hoặc push vào pa3/main trong lượt này.

## Tiêu chí và nguồn kiểm tra

[Bảng phân công gốc](https://docs.google.com/spreadsheets/d/1yDb5uvPRxbvovV8vPHEQdtYlg53WhhGhvAQGVrS2eJo/edit?gid=1323763214),
dòng T14: QA liên hoàn G1–G11 qua build/preview, chặn mạng ngoài, bốn MOCK_MODE,
Retry không reload, mọi route ở360/768/1280, tap>=44px, Nu0errors và contract PASS.
Đối chiếu thêm rubric ở `docs/PA#3/PA3-rubric-react-front-end.pdf`.

- Base pa3: `7143fcc17f67d57e99d34df694a29facbd599e3d`, đã có PR18/T09 và PR19/G10.
- Đồng bộ vào QA bằng merge `a887878`, giữ AI-LOG/brief cả hai phía; không rewrite Git.
- Source ứng dụng `client/src/`, contract, mock và checker **khớp pa3**.
- Giữ bản vá tooling QA đã có: Vite7.3.8 và lockfile; build/dist được tạo từ đúng nguồn.
- Commit source/test và SHA256 từng file trong [manifest.json](manifest.json).
  Đây là nghiệm thu nguồn sau tích hợp, thay thế gate pre-merge của báo cáo01/12.

## Kết quả

| Kiểm tra | Kết quả / bằng chứng |
|---|---|
| Build và browser command nguyên gốc | **86/86 TAP nodes PASS**,0fail/skip/cancelled, tự thoát; `browser.log` |
| Unit client | 5/5 file PASS; `unit.log` |
| Auth routing | 1/1 file PASS; `auth.log` |
| Mock regression | 24/24 PASS; `mock.log` |
| Checker trên mock normal mới | 121/121 ví dụ,33/33 endpoint entries,0FAIL; `contract.log`, `contract.json` |
| Audit lockfile QA mới | exit0,total0; `npm-audit.json` |
| Direct URL và F5 | 16 URL đại diện đủ mọi route trong FRONTEND, gồm2alias, ở360/768/1280: 48 lượt |
| Responsive/semantics | 111 phép đo:48normal +63 từ21ca mode; `routes-states.json` |
| Alias query/hash | /review→/my-bookings, /bookings/GS-1023→gallery; giữ query/hash sau F5,2ca |
| Quyền truy cập | Bốn role,4forbidden cases, NotFound,401hết phiên và logout hồi quy |
| Bàn phím | 2focus targets G10/G11;8targets G7/payment/gallery bằng Tab/Enter/Space/Arrow; `keyboard/results.json` |
| HTML sau React render | 125 snapshots, 51PNG; `headings.json` |
| Nu Linux cục bộ26.11.28 | **0errors**, 11warnings,exit0; kiểm tra126file gồm125renderedHTML +dist/index.html |

TAP nodes gồm test cha; không cộng các lượt chạy lặp thành số ca riêng.

## Luồng và trạng thái đã xác minh

Một mock normal sạch chạy liên hoàn: G1catalogue→Linh gửi yêu cầu→Thảo trả lời,
clash Mai08–12 và đề xuất13–14/14–16→Linh đồng ý→tạoGS-1024 Chờ cọc30%→cọc
thất bại rồi thành công540.000đ→nhắc lịch từ mốc make-up13:00→Mai/Tuấn làm việc,
Tuấn uploadPNG→chọn ảnh→trả1.260.000đ→Thảo gắn finalLink→Linh nhận ảnh/Hoàn thành
→Superadmin tạoAdmin demo và sửa giờ mở cửa/nhắc lịch. Chỉ GET hậu kiểm qua API;
việc tạo/sửa nghiệp vụ trong luồng mới đi qua UI.

Các ca riêng giữ kiểm tra chat double-submit,4filter inbox, từ chối proposal,
clash/409,30/31ảnh, upload đúng/sai loại và biên5MiB, lỗi400/401/403/404/409/500/mạng,
giữ input/file, token cũ qua restart và Retry tại chỗ. Các màn Home/Login và payment
được kiểm tra mode trong suite riêng; ma trận route-state dùng mock restart thật
cho7màn fetch chính,21ca slow/error/empty.

G2 đã tái kiểm tra Staff deep-link→logout→Linh về /my-bookings, không403.
G10 đã tái kiểm tra hủy khỏi filter Đã đặt lịch, count giảm, giữ detail; Tất cả/Đã hủy,
last-item empty và đổi filter/booking khi PATCH đang chờ đều qua.
Không còn chờ Quân/Việt sửa hai lỗi này cho T14.

Mỗi phép đo kiểm tra1h1/1main, header/footer, heading không nhảy cấp, ảnh cóalt,
control cólabel/font>=16px, chữ hiển thị enabled>=16px và contrast>=4.5:1,
không bỏ đo contrast, không tràn ngang; nút/link main ở360cao>=44px.
Route suite ghi0runtime exception/console error/request ngoài; journey và keyboard
cũng ghi0exception/console error. Các lỗi HTTP cố ý gây trong ca âm tính được kiểm
tra riêng, không coi là lỗi chưa xử lý của luồng normal.

## Lỗi bộ QA đã bắt và xử lý

Lượt đầu85nodes có84PASS/1FAIL ở assertion cuối suite do DevTools
`Invalid InterceptionId.` khi F5 hủy request còn đang được interceptor xử lý.
15ca con của suite đều PASS; không có runtime/console lỗi ứng dụng.
Giữ `browser-before-idle.log` và `routes-before-idle.json`. Thử đợi networkidle chưa
đủ: lượt tiếp theo83/85, hai test cha gặp cùng lỗi (giữ browser-idle-attempt.log).
Thay interception mọi request bằng Network.setBlockedURLs native cho subresources
và guard Fetch chỉ cho Document. Có legacy urls=['*'] để Chrome cũ fail-closed nếu
chưa hỗ trợ urlPatterns. Không bắt/bỏ qua Invalid InterceptionId hoặc đổi assertion.

Ca network-boundary mới dùng hai server loopback: app origin tải được, ảnh origin
khác bị native block với blockedReason=inspector; điều hướng khác bị Document guard
chặn, server bị cấm nhận0request. Lượt đầu của riêng gate này bắt được native filter
không chặn top-level navigation; bổ sung Document guard rồi kiểm tra lại đạt. Không
gửi probe hoặc HTML ra ngoài mạng. Schema chính thức: [Chrome DevTools Network](https://chromedevtools.github.io/devtools-protocol/tot/Network/#method-setBlockedURLs).
Bộ ghi network mới cũng bắt lỗi đọc biếnurl trước khai báo khi nhận request nội bộ
Chrome: lượt71PASS/14FAIL/1cancelled trong86nodes, phần lớn do test cha kết thúc
sớm. Giữ browser-callback-red.log/routes-callback-red.json; sửa khai báo URL trước
khi dùng và chỉ tính HTTP(S) ngoài origin, không tính data/chrome-internal là mạng
ngoài. Không bỏ qua lỗi request thực tế. Chạy lại toàn lệnh, đạt86/86.

Công cụ keyboard tự tìm project root theo đường dẫn script, chạy được từ client/;
output mặc định đổi sang t14-final để không ghi đè bằng chứng pre-merge.
Giữ Nu chạy cục bộ; archive/version/hash trong manifest, không cài dependency app.

## Cảnh báo và giới hạn

Nu0errors nhưng còn11warnings lặp qua snapshot:4aria-invalid trênradio và7role=list
dư trênul. Giữ nguyên nội dung trong `nu-output.json`; đây không phải0warnings
hay chứng nhận fullWCAG. Ngoài11warnings, Nu có3ghi chú định dạng dấu / trên
void element của dist/index.html; toàn bộ14messageinfo được giữ trongJSON. Build có2warning use-client của React Router đã có sẵn.

Kiểm tra là mọi mẫu route với ID fixture hợp lệ và các case âm tính đã liệt kê;
không phải mọi ID/role/input có thể có, audit screen-reader đầy đủ hoặc thanh toán/
email thật. Contrast đo text enabled trong main; không nhận placeholder/ảnh/disabled
đã được audit toàn diện. Môi trường Node/Chrome thực tế được ghi trong manifest. Bộ lọc QA dùng urlPatterns
CDP đã kiểm chứng trên Chrome155; trình duyệt cũ không hỗ trợ được thiết kế fail-closed
và gate network-boundary sẽ phát hiện, chưa nhận tương thích mọi phiên bản Chrome.
Không gửi HTML/dữ liệu demo ra validator ngoài mạng.

## Bàn giao

Bộ chặn mạng mới đã được kiểm chứng qua regression trước khi dùng cho nghiệm thu.
T14 đã đủ tiêu chí kỹ thuật để mở PR Ready. Việc còn lại là đồng đội review/merge
PR này; chưa coi task đã được nhóm chấp nhận trước review. T15 thuộc Quân: dùng
nguồn sau review để hoàn thiện7mục FRONTEND, self-assessment và zip nộp cuối.

Lệnh tái lập từ root: npm --prefix client ci --ignore-scripts;
QA_ARTIFACT_DIR=... QA_SOURCE_COMMIT=... npm --prefix client run test:browser;
npm --prefix client test; node --test client/src/utils/authRouting.test.js;
node --test mock/tests/*.test.mjs; node checks/keyboard-journey.mjs.
Contract checker phải chạy trên mock mới riêng; Nu dùng các renderedHTML đã chụp.
