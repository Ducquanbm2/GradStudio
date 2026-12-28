# PA#5 Brief — Harness and AI dossier
Hãy đọc trực tiếp codebase thực tế trong `client/` (`client/package.json`, `client/vite.config.*`, cấu trúc `client/src/` và `client/tests/`) trước khi làm — linh động tinh chỉnh cấu hình theo đúng phiên bản React/Vite/Node và style hiện có trong repo, KHÔNG đoán cứng.

Nhiệm vụ duy nhất ở bước này (dựng gate Prettier ở trạng thái RED):
1. Cài `prettier` (pure-JS, không có install script) vào `devDependencies` của `client/package.json` và cập nhật `client/package-lock.json`.
2. Tạo `client/.prettierrc.json` (chọn rule tự nhiên, sát với style hiện tại của dự án) và `client/.prettierignore` (bỏ qua `dist/`, `node_modules/`, `package-lock.json` và thư mục build nếu có).
3. Thêm script `"format:check"` (ví dụ `prettier --check .`) và `"format"` (`prettier --write .`) vào `client/package.json`. Giữ nguyên tên script `"format:check"`, `"test"`, `"build"`.
4. Chạy thử `npm --prefix client run format:check` và in ra danh sách file bị báo lỗi (RED thật).

Ràng buộc bắt buộc:
- KHÔNG chạy `prettier --write` hay sửa bất kỳ file nào trong `client/src/` ở bước này (ta cần commit trạng thái RED trước).
- KHÔNG đụng vào `server/`, `AGENTS.md`, hay các file ngoài `client/`.

## Prompt 2 — H02 (Bước 2 — Prettier GREEN): Chuẩn hóa định dạng `client/` và kiểm chứng

Chạy `npm --prefix client run format` để chuẩn hóa định dạng mã nguồn trong `client/`.
Sau đó chạy kiểm tra:
- `npm --prefix client run format:check` (phải PASS)
- `npm --prefix client test` và `npm --prefix client run build` (đảm bảo format không làm hỏng test hay build).

Ràng buộc:
- Chỉ thay đổi định dạng, KHÔNG thay đổi logic nghiệp vụ hay nội dung test.
- KHÔNG sửa file ngoài `client/` (có thể sửa AI-LOG và brief)

## Prompt 3 — H02 (Bước 3 — ESLint RED): Thiết lập ESLint flat config và kiểm chứng gate `lint` fail thật trên `client/`

Hãy đọc trực tiếp `client/package.json` và cấu trúc thực tế trong `client/src/` và `client/tests/` (`.js`, `.jsx`, `.mjs`) để thiết lập ESLint linh động theo đúng codebase hiện tại.

Nhiệm vụ duy nhất ở bước này (dựng gate ESLint ở trạng thái RED):
1. Cài các gói pure-JS vào `devDependencies` của `client/package.json` (cập nhật `client/package-lock.json`): `eslint`, `@eslint/js`, `globals`, `eslint-plugin-react`, `eslint-plugin-react-hooks` (chọn phiên bản tương thích với ESLint flat config và không có install script).
2. Tạo `client/eslint.config.mjs` (flat config) phù hợp với codebase React/Vite thực tế:
   - Bỏ qua `dist/`, `node_modules/`.
   - Bật các rule thực sự có giá trị (`no-unused-vars`, `no-undef`, `eqeqeq`, `react-hooks/rules-of-hooks`, `react-hooks/exhaustive-deps`, cấu hình React JSX phù hợp React 17+ / Vite).
   - Khai báo đúng `globals` (`globals.browser` cho `src/`, `globals.node` cho file config và file test chạy bằng Node).
3. Thêm script `"lint"` (ví dụ `eslint .`) vào `client/package.json` — giữ đúng tên script `"lint"`.
4. Chạy `npm --prefix client run lint` và báo lại toàn bộ lỗi lint bắt được trên codebase hiện tại (RED thật).

Ràng buộc bắt buộc:
- KHÔNG sửa code trong `client/src/` ở bước này (ta cần commit trạng thái RED trước).
- Đảm bảo `rm -rf client/node_modules && npm --prefix client ci --ignore-scripts` chạy PASS.
- KHÔNG đụng vào `server/` hay file ngoài `client/`.

## Prompt 4 — H02 (Bước 4 — ESLint GREEN): Sửa sạch toàn bộ lỗi lint, gộp `authRouting.test.js` vào `test` và kiểm chứng 5 lệnh gate

Dựa trên kết quả `npm --prefix client run lint` ở bước trước, hãy sửa sạch toàn bộ lỗi lint trong `client/` mà vẫn giữ nguyên hành vi ứng dụng.

Đồng thời kiểm tra script `"test"` trong `client/package.json`: nếu `src/utils/authRouting.test.js` chưa được chạy trong `npm --prefix client test`, hãy gộp nó vào script `"test"` để toàn bộ unit test của client chạy gọn trong duy nhất 1 lệnh `npm --prefix client test` (phục vụ đồng bộ CI và `HARNESS.md`).

Yêu cầu bắt buộc:
- KHÔNG dùng `eslint-disable` hay tắt rule để né lỗi; nếu có trường hợp thật sự bất khả kháng, phải báo rõ lý do cho tôi trước.
- KHÔNG xóa, skip hoặc làm yếu bất kỳ test nào trong `client/`.
- Sau khi sửa xong, chạy kiểm tra đủ 5 lệnh sau và báo kết quả chi tiết (kèm danh sách lỗi lint đã bắt được & cách sửa):
  1. `rm -rf client/node_modules && npm --prefix client ci --ignore-scripts`
  2. `npm --prefix client run format:check` (chạy lại format nếu bước sửa lint làm lệch format)
  3. `npm --prefix client run lint`
  4. `npm --prefix client test`
  5. `npm --prefix client run build`