# Performance Requirements – u2-content-api

Đầu vào: `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` và [Q1]–[Q2] trong `nfr-requirements-questions.md`. Các mục tiêu của U1 (NFR1.2–NFR1.5, NFR9.1–NFR9.2) vẫn áp dụng.

## Mục tiêu

| ID | Yêu cầu | Cách đo |
|---|---|---|
| NFR1.6 | Sáu thao tác đọc của C1 đạt p95 ≤ 300 ms đo tại máy chủ, ở tải đỉnh khoảng 50 request/giây (NFR1.2, NFR9.3 của U1) với dữ liệu ở quy mô NFR9.10 [Q2] | Script đo chạy trên stack Docker Compose, nạp bộ dữ liệu quy mô, đọc thời lượng từ log có cấu trúc. Test tải đầy đủ ở Performance Validation |
| NFR1.7 | Số truy vấn database của một yêu cầu danh sách không tăng theo số mục | Test tích hợp: cùng số truy vấn với 1 mục và với nhiều mục |
| NFR1.8 | Yêu cầu danh sách không tải nội dung thân bài từ database về ứng dụng, kể cả khi cần biết bản ngôn ngữ nào có thân bài (BR2.1) | Test tích hợp kiểm truy vấn sinh ra |
| NFR2.1 | API không giữ cache nội dung: thay đổi đã ghi vào database có trong phản hồi của yêu cầu kế tiếp, và mục tới giờ đặt lịch hiện ngay (BR1.3), để phần việc của API không chiếm ngân sách 10 giây của NFR2 | Test tích hợp: sửa dữ liệu rồi đọc lại; đồng hồ giả cho mục đặt lịch |
| NFR1.9 | Phản hồi thành công có `ETag` và yêu cầu bên đọc kiểm tra lại trước khi dùng bản đã lưu; yêu cầu kèm đúng `ETag` nhận 304 không có thân (BR4.5) | Test hợp đồng |

## Ngân sách thời gian

Web chờ API tối đa 2 giây (NFR3.6 của U1), nên đuôi chậm của API phải nằm dưới mức này ở quy mô thiết kế. U2 không thêm service nên ngân sách RAM và CPU của U1 không đổi.

## Assumptions & Open Questions

### Assumptions

- Đo p95 bằng script trên stack Compose, không đưa vào `verify.ps1` vì số đo thời gian phụ thuộc máy; đây là đề xuất của bước này theo mặc định đã xác nhận. [assumption]
- NFR1.7 và NFR1.8 là đề xuất của bước này để giữ được NFR1.6 khi dữ liệu tăng. [assumption]

### Open questions

- Chỉ mục database và cách viết truy vấn chốt ở NFR Design.
