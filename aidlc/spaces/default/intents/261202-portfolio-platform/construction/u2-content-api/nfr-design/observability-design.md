# Observability Design – u2-content-api

Đầu vào: `observability-requirements.md`, `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md`.

## Log (NFR10.9, NFR10.10)

- Sáu đường dẫn đi qua middleware log request của U1: phương thức, đường dẫn, status, thời lượng, `traceId`, cho cả 200, 304, 404, 429 và 500. Thứ tự middleware giữ nguyên để 429 cũng được ghi.
- Lỗi 500, gồm quá hạn chót, được ghi một lần ở bộ xử lý lỗi của U1 kèm ngoại lệ và cùng `traceId`. Quá hạn chót của api phải được phân biệt với việc người gọi bỏ đi: quá hạn là 500 và có log lỗi.
- Không log thân nội dung, chuỗi kết nối hay địa chỉ khách (NFR7.1).

## Lệnh nạp dữ liệu mẫu (NFR10.11)

Ghi số bản ghi tạo mới và bỏ qua theo từng loại; khi từ chối hoặc thất bại ghi lý do; mã thoát 0 khi thành công, khác 0 khi không.

## Chỉ số và SLO

| Chỉ số | Nguồn | Mục tiêu |
|---|---|---|
| p95 thời lượng theo đường dẫn đọc | Log trong Seq | ≤ 300 ms |
| Tỷ lệ phản hồi 5xx theo đường dẫn đọc | Log trong Seq | theo dõi; ngưỡng cảnh báo đặt ở Observability Setup |
| Số phản hồi 429 | Log trong Seq | theo dõi để chỉnh hạn mức |
| Sẵn sàng của api | `/health/ready` của U1 | ≥ 99,5% trên 30 ngày |

U2 không thêm health check, cảnh báo, dashboard hay tracing phân tán.

## Assumptions & Open Questions

### Assumptions

- Hai chỉ số tỷ lệ 5xx và số 429 là đề xuất của bước này. [assumption]

### Open questions

None.
