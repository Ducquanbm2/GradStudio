# T14 — Blocker và kết quả nền 2026-11-29

Source được build/test proxy: da1715c, đã có T04/T06 merge từ pa3 597ba56.
Chưa có thay đổi client/mock/contract ở nhánh QA. PR #5 vẫn draft.

| ID | Sự kiện kiểm chứng | Việc cần làm / owner theo bảng | Trạng thái |
|---|---|---|---|
| QA-01 | Fetch origin không có feat/quan-core-auth; client/src không có AuthContext/useAuth/apiClient/ProtectedRoute/Layout | Quân/T07 hoàn thiện core và stack Tailwind/react-hook-form; sau đó Trường triển khai T13/G8 | Blocked integration |
| QA-02 | client/src/main.jsx vẫn hash routes PA#2 /, /advice, /review; chưa có G1–G11 với API/roles; FRONTEND.md mới có Demo accounts | T07–T13 và bảng routes T15 tích hợp rồi thực hiện toàn ma trận | Chưa có UI để nghiệm thu PA#3 |
| QA-03 | npm audit exit 1, metadata 4 high + 1 low (5 package findings), có fixAvailable | Core/tooling owner Quân review patch và lockfile, chạy lại build/browser/audit trước T07 merge hoặc 2026-11-30 | Open; chưa nâng version |

## Đã chạy và phạm vi

Build đầu lỗi vite not found vì node_modules chưa có. Chạy npm --prefix client ci
--ignore-scripts theo lock, rồi npm --prefix client run build thành công. Không đổi
package.json/package-lock.json; dist build ra trùng Git. Không thêm package/framework.

Vite preview loopback 4173, mock normal mới 3001: /api/catalogue và imageUrl từ response
đều 200 qua proxy /api; asset đúng image/webp. Server đã dừng sau test. Đây là HTTP smoke,
không phải kết quả browser/UI, không kiểm tra console/Nu/viewport hoặc ngoài mạng browser.
Gate 2 API: giữ bằng chứng T06 121/121 strict examples và 33/33 endpoint, 24/24 HTTP tests;
so sánh source sau merge không có thay đổi nên không chạy lại checker trên code không đổi.

## Triage dependency (chưa đóng QA-03)

Nguồn dữ liệu gốc: t14-npm-audit.json. Số high/low là phân loại của npm ở lượt audit;
không suy ra mọi advisory đều khai thác được qua bundle React hiện tại.

- Vite 7.3.1: dev tooling/server, không nằm trong runtime React bundle. Có advisory
  [optimized deps map traversal](https://github.com/advisories/GHSA-4w7w-66w2-5vf9)
  và nhiều advisory khác trong JSON; dev server là đường cần review. Lượt này chỉ chạy
  build/preview loopback rồi tắt, chưa chứng minh toàn bộ advisory không reachable.
  Audit đề xuất Vite 7.3.8 (patch); cần đọc release notes và tái kiểm chứng trước nâng pin.
- PostCSS: build CSS qua Vite; [advisory sourceMappingURL](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp)
  cần CSS/map chịu ảnh hưởng attacker và điều kiện from. Source hiện có không cung cấp
  dịch vụ xử lý CSS upload; đây là nhận định phạm vi hiện tại, không đóng finding của lock.
- nanoid: transitive build tooling, client/src không import custom generators;
  [advisory size zero](https://github.com/advisories/GHSA-2v37-7h3g-55p8)
  yêu cầu size chịu ảnh hưởng attacker. Chưa có đường input đó trong app hiện tại.
- source-map-js: transitive xử lý sourcemap; [indexed offset DoS](https://github.com/advisories/GHSA-68fv-2mgg-jv7q)
  liên quan map không tin cậy. App hiện không nhận sourcemap từ người dùng; vẫn cần cập nhật lock.
- esbuild: [advisory dev server Windows](https://github.com/advisories/GHSA-g7r4-m6w7-qqqr)
  không phù hợp môi trường Linux/build/preview hiện tại; không coi lock đã sạch.

Không auto audit fix/force hoặc sửa pin nền tảng trong PR bằng chứng QA khi chưa có app
để kiểm chứng hồi quy. Core owner cần xử lý/duyệt bản vá trước tích hợp T07; kiểm tra lại
trước merge T07 hoặc ngày 2026-11-30, mốc nào đến trước. QA-03 không liên quan mock T06
vì mock không npm install và chỉ import Node built-in. Không tuyên bố T14/release đạt.
