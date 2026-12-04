# Scalability Design – u1-skeleton

Đầu vào: `scalability-requirements.md`, `performance-requirements.md`, `security-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md`.

## Mô hình

Một instance cho mỗi service trên một VPS (NFR9.4); không load balancer, không tự scale. Tải thiết kế NFR9.3 (đỉnh khoảng 50 request HTTP mỗi giây) nằm trong khả năng một instance; kiểm chứng ở Performance Validation.

## Bảo vệ tài nguyên dùng chung

| NFR | Thiết kế |
|---|---|
| NFR9.5 | Pool của api tối đa 20 kết nối; chờ lấy kết nối hoặc mở kết nối tối đa 3 giây, hết giờ trả lỗi C10 `internal_error`; migrator tối đa 2 kết nối và chạy trước api |
| NFR9.9 | Cache readiness 3,5 giây và kiểm tra tối đa 1,5 giây, một lần kiểm tra tại một thời điểm (xem `performance-design.md`) |
| NFR9.6 | Bộ giới hạn loại phân vùng không còn dùng sau khi cửa sổ hết |
| NFR9.7 | Retention 7 ngày; mức log production là information, log của framework từ warning; hàng đợi gửi log có trần |

Request đọc phía public được cache ở web (ISR, từ U3) nên tải lên database không tăng tuyến tính theo lượt xem; U1 chưa có nội dung để cache.

## Ngưỡng cần xem lại

Khi p95 vượt NFR1.2, pool hết kết nối lặp lại, hoặc RAM chạm trần của bảng ở `performance-design.md`, xem lại phân bổ tài nguyên trước khi thêm instance.

## Assumptions & Open Questions

### Assumptions

- Mức log mặc định và trần hàng đợi log là đề xuất của bước này. [assumption]

### Open questions

- Cách thực thi trần đĩa 2 GB của Seq và trần kết nối phía PostgreSQL của user portfolio chốt ở Infrastructure Design.
