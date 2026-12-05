# Logical Components – u2-content-api

Đầu vào: `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md`.

## Thành phần

| Thành phần | Lớp | Trách nhiệm | NFR |
|---|---|---|---|
| Mô hình Content | Domain | Thực thể, giá trị song ngữ, chuẩn hóa chuỗi trống, kiểm tra slug và đường dẫn ngoài, quy tắc công khai và ngày xuất bản | NFR6.17, NFR6.23 |
| Đọc nội dung public | Application | Giao diện truy vấn, kiểu phản hồi public | NFR6.18 |
| Truy cập dữ liệu Content | Infrastructure | Cấu hình bảng, migration, truy vấn đọc một chỗ cho điều kiện công khai, hạn chót và thử lại | NFR1.7, NFR1.8, NFR3.8, NFR12.9 |
| Endpoint public | Api | Sáu đường dẫn GET, kiểm tra đầu vào, `ETag` và 304 | NFR1.9, NFR6.16, NFR6.19 |
| Khung giới hạn tần suất (mở rộng) | Api | Phạm vi đếm chung và chỉ đếm qua proxy tin cậy | NFR6.20, NFR6.21, NFR9.13 |
| Lệnh nạp dữ liệu mẫu | Api (chế độ lệnh), Infrastructure | Chốt môi trường, dữ liệu mẫu và dữ liệu quy mô, một giao dịch | NFR6.24, NFR12.10, NFR10.11 |
| Phép đo tải đọc | `scripts`, container sinh tải và PostgreSQL tạm | Đo p95, kích thước phản hồi, bộ nhớ | NFR1.6, NFR9.10, NFR9.11 |

## Miền lỗi và phạm vi ảnh hưởng

- api và PostgreSQL của host là một miền lỗi chung cho API đọc.
- Lỗi ở endpoint đọc không ảnh hưởng `/health`; hạn chót ngắn giữ kết nối không bị chiếm lâu, bảo vệ readiness và các Unit sau dùng chung pool.
- Portfolio vẫn cách ly với Odoo theo thiết kế của U1; U2 không thêm đường mạng, service hay quyền database.

## Điểm nối cho Unit sau

- U3: gọi sáu đường dẫn từ web phía máy chủ qua mạng Compose.
- U5: thêm thao tác đọc đường dẫn và mô tả ảnh để điền `cover`, `avatar`.
- U6, U7: dùng mô hình Content và quy tắc công khai cho thao tác ghi và tác vụ đặt lịch; tác vụ bỏ qua mục trong thùng rác.

## Assumptions & Open Questions

### Assumptions

- Cách chia thành phần theo bốn lớp của U1 là đề xuất của bước này. [assumption]

### Open questions

- Tên container sinh tải và công cụ bên trong chốt ở Code Generation.
