# RAID Log – U5 Media

Nguồn đầu vào: `ideation/intent-capture/intent-statement.md` và `feasibility-questions.md`.

## Risks

| ID | Rủi ro | Khả năng | Ảnh hưởng | Xử lý | Nguồn |
| --- | --- | --- | --- | --- | --- |
| R1 | Mất ảnh thật nếu ổ đĩa VPS hỏng, vì chưa có bản sao ngoài VPS | Thấp | Cao | Đã chấp nhận đến khi làm sao lưu ở Operation; chủ site giữ bản gốc ở máy riêng | Q1 |
| R2 | RustFS dùng quá RAM, ảnh hưởng Odoo | Trung bình | Cao | Giữ ngân sách 448 MB, đặt giới hạn container, đo thật trước khi mở | Q3 |
| R3 | RustFS 1.0 còn mới, có lỗi nặng | Trung bình | Trung bình | Đổi sang Garage hoặc R2 bằng cách đổi endpoint | Q4 |

## Assumptions

| ID | Giả định | Ghi chú |
| --- | --- | --- |
| A1 | Phần chọn ảnh bìa dự án đủ nhỏ để làm trong U5 | Cần xác nhận ở Requirements Analysis [assumption] |

## Issues

| ID | Vấn đề | Xử lý |
| --- | --- | --- |
| I1 | Route hostname media chưa có | Chủ site tạo khi deploy (Q2) |

## Dependencies

| ID | Phụ thuộc | Ghi chú |
| --- | --- | --- |
| D1 | U4 (chính sách `RequireAdmin`) đã xong | Mọi endpoint quản trị của U5 dùng chính sách này |
| D2 | U2 (nội dung dự án và `CoverMediaId`) đã xong | Nơi ảnh bìa được gắn vào |
| D3 | Route tunnel cho hostname media | Làm khi deploy (Q2) |

## Assumptions & Open Questions

- Mức độ của R3 (khả năng lỗi nặng của RustFS) là ước lượng, chưa có số liệu đo. [assumption]
