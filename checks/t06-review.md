# T06 — Review và bằng chứng hoàn thiện

Ngày 2026-11-29, nhánh feat/truong-mock-server, PR #3 vào pa3.
T04 đã merge PR #6 (320b0b9), tích hợp vào T06 bằng merge commit 911cc52.

## Kết quả hiện tại

- node --test mock/tests/*.test.mjs: **24/24 PASS**, 0 fail/skip.
- Mock normal mới, delay mặc định 150 ms; checker gốc qua tools/contract-check.mjs
  --strict-values: **121/121 ví dụ PASS**, **33/33 endpoint**, **fails 0 / exit 0**.
- Modes normal/slow (thời gian thực mặc định), error (trừ login), empty (nested arrays),
  token demo qua restart và state reset đều có HTTP test.
- Test quyền/ownership, ngày thật, thời gian/giờ mở cửa/resource IDs, clash suggestions,
  proposal accept/reject, booking tạo đúng bước, gallery chọn ảnh/URL/receive,
  Admin không trả password, email case-insensitive, reminder pending vs sent.
- Upload 5 MiB/+1 byte, body 8 MiB, MIME/extension mismatch, path filename,
  nhiều file, điều kiện shoot completed; fetch URL preview HTTP 200.
- Mutation trên bản sao /tmp: đảo điều kiện payable khiến test cancellation bắt 200
  thay vì 409. Source repo không thay đổi do mutation.
- git diff origin/pa3 -- docs/api tool/contract-check.mjs client không có thay đổi.
  Không cài package, không sửa endpoint table hoặc bỏ test để làm xanh.

## Review năm trục

- Correctness: contract/schema, state transition, số tiền, seed và đủ các ví dụ strict.
  Sau hủy, payment session pending cũ không thể hồi sinh booking.
- Readability: handler chia theo resource; validation/time/conflict dùng chung.
- Architecture: Node built-in, seed RAM, contract trước mock; FE chưa tích hợp.
- Security: role/owner checks ở từng tài nguyên, JSON/multipart có giới hạn,
  static asset allowlist, không server-fetch finalLink, không ghi credentials vào log.
  Token demo tĩnh và password giả trong RAM là phạm vi mock theo contract.
- Performance: dữ liệu demo nhỏ, body bounded, không npm dependency; delay có chủ đích theo mode.

## Lỗi AI được kiểm tra bắt và sửa

1. Gợi ý lịch đầu 12:00 lệch fixture 13:00 do loại nhầm interval bookingId undefined;
   test schedule bắt, sửa điều kiện interval khi excludeBookingId không có.
2. Strict checker bắt error.fields.message chat và error.message gallery lệch văn bản;
   sửa mock theo contract, không sửa docs để khớp code.
3. Test hồi quy bắt xác nhận payment sau hủy trả 200 thay 409 và hồi sinh booking;
   kiểm tra lại booking state trước confirm.
4. Review proxy phát hiện /mock-assets không được Vite proxy; đổi URL thành
   /api/mock-assets và fetch ảnh upload đã PASS.

Các lỗi và kết quả cũ ngày 28/11 (13/33, 58 ví dụ, exit 1) vẫn truy vết bằng Git;
bằng chứng hiện tại thay thế báo cáo partial đó, không nhận partial là full PASS.

## Bằng chứng

- t06-contract-check.json: JSON nguyên bản checker; base loopback ngẫu nhiên để tránh tranh cổng.
- t06-contract-check.log và t06-mock-requests.log: output/checker và log mock cùng lượt.
- t06-mutation.log: test bắt mutation trong bản sao /tmp.

## Giới hạn nghiệm thu

T06/Gate 2 đủ điều kiện. Đây không phải QA UI PA#3: không tuyên bố build/browser,
G1–G11, viewport, console hay Nu HTML PASS. T13 cần T07 Auth/Router/API chưa có trên remote;
T14 cần toàn bộ màn tích hợp. Main vẫn giữ PA#2, mọi PR vào pa3 và merge commit.
