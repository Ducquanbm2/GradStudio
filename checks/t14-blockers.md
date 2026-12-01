# T14 — blocker sau triển khai ba phần (01/12/2026)

Nguồn `pa3` vẫn187c9b5, `main` vẫn a8d7717. Không có PR nào được tự merge.
Kết quả đầy đủ: [t14-premerge/report.md](t14-premerge/report.md).

| ID | Trạng thái mới nhất | Bước còn lại |
|---|---|---|
| QA-01 | T07/T08/T10/T11/T12/T13 đã có trên pa3 | Không chờ bàn giao các màn này |
| QA-02 | PR18b852f93: runner tuần tự +cleanup; lệnh gốc38/38PASS, tự thoát; T09/G7/G9 đạt pre-merge | Đồng đội review/merge PR18 vào pa3 |
| QA-03 | Tooling Vite7.3.8 và audit0 nằm trên PR5; build nguồn QA PASS | Review PR5; không tách/chép nhầm lock sang T09 |
| QA-04 | Logout Staff →Linh không403 đã GREEN trên PR18 và bản ghép | Chưa đóng lỗi ở pa3; kiểm tra lại sau PR18 tích hợp |
| QA-05 | Bản ghép G1–G11 browser84/84; route focused15/15; Nu119HTML0errors/11warnings cục bộ | Còn gate nghiệm thu commit pa3 thực tế, rồi peer review PR5 |
| QA-06 | PR19 3be2ab5 sửa filter G10; regression10/10 và toàn nhánh46/46PASS | Đồng đội review/merge PR19; tái kiểm tra pa3 |
| QA-07 | Nu warnings không chặn gate0errors: aria-invalid radio (4), ul role=list dư (7) qua snapshot | Ghi nhận để chủ màn cân nhắc, không báo0warnings hoặc fullWCAG |

Không còn chờ code sửa A/B: đang chờ người khác review/tích hợp. PR5 vẫn Draft và
các test T09 mới chưa PASS trên nguồn QA cũ khi thiếu hai PR; không hạ assertion/skip.
Bản ghép local27f7f2f không được push vào pa3 hoặc nhánh QA. T15/bàn giao cuối của
Quân còn phụ thuộc nghiệm thu tích hợp. Các báo cáo FAIL trước đây được giữ làm lịch sử.
