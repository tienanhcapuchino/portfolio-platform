# Monitoring Design – u2-content-api

Đầu vào: `observability-design.md`, `performance-design.md`, `reliability-design.md`, `security-design.md`, `scalability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md`, `contract-summary.md`. U2 không thêm công cụ giám sát.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| p95 thời lượng mỗi đường dẫn đọc | Truy vấn log request trong Seq | ≤ 300 ms | Mục tiêu NFR1.6 |
| Tỷ lệ 5xx mỗi đường dẫn đọc | Log request trong Seq | theo dõi | Database lỗi hoặc quá hạn chót |
| Số phản hồi 429 | Log request trong Seq | theo dõi | Chỉnh hạn mức; phát hiện quét |
| Bộ nhớ container api | `docker stats` khi đo | ≤ 80% của 448 MB | Danh sách lớn không làm tràn |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| Không thêm ở U2 | Cảnh báo sẵn sàng theo U1; ngưỡng cho API đọc đặt ở Observability Setup | – | Chủ dự án |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Tỷ lệ `/health/ready` thành công | ≥ 99,5% | 30 ngày |
| p95 API đọc tại máy chủ | ≤ 300 ms | Mỗi lần đo ở checkpoint và trước merge; trên production xem theo log |

## Logs & Tracing

| Mục | Thiết kế |
|---|---|
| Thu log | Console JSON và Seq như U1; giới hạn file log của Compose như U1 |
| Truy vấn | Lọc theo đường dẫn đọc và status trong Seq; không thêm dashboard |
| Tracing | Chỉ `traceId` theo yêu cầu; không tracing phân tán |
| Lệnh nạp | Log ra console của lần `exec`; mã thoát cho script |

## Assumptions & Open Questions

### Assumptions

- Ngưỡng bộ nhớ 80% lấy từ thiết kế hiệu năng của U2. [assumption]

### Open questions

- Lỗi database do EF Core tự log có thể chứa địa chỉ máy chủ database; cách lọc quyết ở Code Generation.
