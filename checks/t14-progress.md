# T14 — Bàn giao phần QA đã hoàn thiện, 2026-12-01

PR #5: https://github.com/Ducquanbm2/GradStudio/pull/5 (OPEN/Draft, không auto-merge).
Đồng bộ T07/G8 đã merge bằng b6ba00b; giữ ba commit review cục bộ và cả hai phía log.

## Thay đổi reviewable

1. Vite7.3.1 →7.3.8, cùng major; changelog chính thức và engines đã kiểm tra.
2. Lock cập nhật nanoid3.3.20/postcss8.5.34/source-map-js1.3.0/esbuild0.28.2 trong
   khoảng semver dependency hiện hữu, cùng binary esbuild. Không thêm direct package/override.
3. Audit before4high+1low →after0, native npm audit exit0. Không chạy fix --force.
4. Bằng chứng/review T07 và G8, matrix/blockers/checklist theo đúng app hiện có.
5. AGENTS/brief/log ghi chỉ dẫn mới: người khác review và merge PR phần Trường.

## Validation

- Production build PASS (còn cảnh báo directive use client từ React Router như trước).
- 29/29 logic/mock tests PASS.
- G8 21 browser + keyboard/16px/focus PASS, three viewports/tap targets, modes/Retry/upload.
- T07 Auth28 PASS, 500/network/401/logout/roles, no Runtime.exceptionThrown.
- Nu6 rendered snapshots lỗi0; lần gọi Python bị reset TLS, curl retry xác minh TLS
  trả kết quả thật. Không sửa product để chữa lỗi validation service.
- docs/api/mock/checker/client/src không đổi do bản vá; dist rebuild không đổi bytes.
- Full contract check T13 121/121,33/33,exit0 trên mock mới; API source giữ nguyên.

## Còn chờ

Full G1–G11, QA các màn chưa có T08–T12, bảng route/T15 và tái kiểm tra sau đồng đội
fix/tích hợp. Không nhận T14 hoàn tất. Snapshot before audit cũ giữ làm lịch sử.

T07 PR#9 và G8 PR#4 đã merge trước chỉ dẫn mới; không tự hoàn tác lịch sử chia sẻ.
Từ chỉ dẫn mới không có merge PR cá nhân nào; PR#5 dành cho reviewer khác xử lý.
Main giữ PA#2 a8d7717. Không thay dữ liệu Google Sheets hoặc làm thay phần đồng đội.
