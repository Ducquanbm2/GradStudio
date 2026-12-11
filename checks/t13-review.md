# T13 — Nghiệm thu G8 Staff (2026-12-01)

Nhánh feat/truong-g8-staff → pa3, PR #4. T07/PR #9 đã merge 24d5747;
contract T05 và mock T06 đều commit/merge trước frontend gọi API.

## Kết quả

- node --test client/tests/*.test.mjs mock/tests/*.test.mjs: **29/29 PASS**, không skip.
- Build production PASS; client/dist đã rebuild từ source cuối.
- **21/21 ca browser G8 + 1 ca bàn phím/typography PASS** trên Chrome profile riêng,
  Vite preview thật và mock thật; request ngoài localhost bị chặn.
- Nu HTML Checker: **0 lỗi trên 6 HTML sau React render**: list ở 360/768/1280,
  upload thành công, error và empty. JSON nguyên bản trong t13-browser/.
- Full checker strict-values trên mock normal mới: **121/121**, **33/33 endpoint**,
  fails 0, exit 0. Không đổi docs/api, mock hoặc checker gốc.
- Không tràn ngang ở ba viewport, các control/link >=44px ở 360, một h1;
  cỡ chữ visible tối thiểu 16px. Tab có focus thấy được, gồm các segment ngày native.
- Các cặp text/button tokens dùng trong G8 được tính WCAG contrast: trắng/primary
  5.17, blue-ink/blue-light 8.01, muted/trắng 7.58, red-ink/red-bg 7.30,
  green-ink/green-bg 7.29; đều >=4.5:1.

## Hành vi đã kiểm tra

- Mai/Tuấn chỉ thấy việc của mình; Customer vào /staff bị 403. Direct /staff → login →
  /staff; F5 giữ phiên. Dữ liệu jobs/date/location/customer từ API, không fixture trong screen.
- Lọc ngày bằng control date thật, API trả đúng GS-1024; mặc định xem tất cả ngày.
- Status PATCH chuyển từng bước, cập nhật response không F5; lỗi 400 được map inline,
  giữ giá trị chọn. Slow status disable fieldset trong lúc pending.
- Upload PDF, file rỗng, 5MiB+1 bị chặn ngay client, không phát sinh POST.
  PNG đúng **5242880 byte** được gửi, preview response hiển thị và GET gallery thấy ảnh mới.
- Lỗi upload 400 (fixture network CDP) map error.fields.file và giữ file để sửa/gửi lại.
  Không tự retry upload. FormData qua apiClient T07, không ép Content-Type JSON.
- Error list có Retry; chuyển mock về normal và bấm Retry khôi phục không reload,
  token demo vẫn dùng sau restart. Empty rõ ràng; slow có loading và không gửi lặp GET.
- 0 Runtime.exceptionThrown trong các ca; HTTP 400/500 mô phỏng là kết quả dự kiến,
  không coi response lỗi có chủ đích là lỗi JS chưa xử lý.

## Review năm trục và lỗi bắt được

- Correctness: contract/file boundary/role/state/form errors đã kiểm chứng cả test và browser.
- Readability: screen và các component/form tách theo trách nhiệm, không file vượt 200 dòng.
- Architecture: Auth/useAuth/apiClient T07, relative /api, react-hook-form, hook abort/stale guard.
- Security: file names/types/bytes được chặn client, server vẫn kiểm tra quyền/ownership;
  không ảnh người thật hoặc token trong report, không nhận staffId từ UI.
- Performance: một GET cho mỗi lần load/filter/Retry, disable pending, không thư viện API/cache mới.

Lỗi/điểm sửa đã ghi AI-LOG: bỏ viền thừa khi border-t/b không Preflight, bổ sung focus-within
cho date segment; test harness đầu click ngoài viewport nên sửa native CDP scroll trước click.
Mutation giới hạn > thành >= trong bản sao /tmp bị unit test bắt tại đúng biên 5 MiB;
source repo giữ nguyên. Không bỏ kiểm tra hoặc sửa contract để làm xanh.

## Dependency và giới hạn

Tailwind + Vite plugin 4.3.5 đã được người dùng chấp thuận, ghi FRONTEND.md, khóa lockfile;
không bật Preflight, dùng theme/design tokens hiện có, không CDN. npm install ignore-scripts.
Audit 4 high/1 low có từ nền tảng vẫn thuộc T14; PR này không nhận đã xử lý audit.
Đây là nghiệm thu G8/T13; các màn khác G1–G11, T14 và T15 chưa hoàn tất chỉ từ kết quả này.

Bằng chứng: t13-tests.log, t13-build.log, t13-mutation.log, t13-contract-check.json/log,
t13-mock-requests.log, t13-browser/results.json, keyboard.json, screenshots và rendered HTML/Nu.
