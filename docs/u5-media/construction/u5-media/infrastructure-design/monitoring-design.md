# Monitoring Design – u5-media

Đầu vào: `observability-design.md`, `reliability-design.md`, `scalability-design.md` (nfr-design), `infrastructure-specification.md` (cùng thư mục), `functional-spec.md` và `contract-summary.md`. Giám sát dùng Seq sẵn có và kiểm tra sức khỏe của Compose; không thêm hệ thống mới.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| Thời gian xử lý một ảnh (p95) | Log cấu trúc của `Media` tới Seq | 5 giây một ảnh; cảnh báo khi vượt trong ngày | NFR13.1 |
| Số lần tải theo mã lỗi | Log cấu trúc | Theo dõi xu hướng | Phát hiện tải sai loại, quá lớn |
| Số `media_in_use` | Log cấu trúc | Theo dõi | Hiểu hành vi xóa bị chặn |
| Lỗi kết nối RustFS | Log của `MediaStore` | 5 lỗi trong 10 phút | NFR13.6 |
| Số ảnh và tổng dung lượng | `MediaMetricsReporter` (15 phút) từ bảng `media` | 80% của 2 GB (1,6 GB) | NFR13.4 |
| RAM của `rustfs` (192m) và `api` (448m) | `docker stats` khi đo thủ công (cục bộ và VPS) | `rustfs` trong ngân sách 448 MB chung Umami | NFR9.1 |
| Tệp mồ côi được dọn | Log của `OrphanCleaner` | Theo dõi số lượng | NFR13.13 |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| RustFS lỗi liên tục | 5 lỗi kết nối trong 10 phút | Cao | Seq, thông báo cho chủ site |
| Dung lượng ảnh gần đầy | Tổng dung lượng ≥ 1,6 GB | Trung bình | Seq |
| Xử lý ảnh chậm | p95 > 5 giây trong ngày | Thấp | Seq |
| RustFS không khỏe | Kiểm tra sức khỏe container thất bại | Cao | Seq và cảnh báo hiện có của stack |

Ngưỡng đặt thấp hơn mức hỏng để còn thời gian xử lý (guardrail Operation).

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Tỷ lệ tải ảnh hợp lệ thành công | ≥ 99% các lần tải hợp lệ | 30 ngày liên tục |
| Thời gian xử lý ảnh 5 MB | p95 ≤ 5 giây | 30 ngày liên tục |
| Cập nhật ảnh bìa lên public | ≤ 10 giây sau thao tác | Mỗi lần kiểm thử Operation và smoke test |

## Logs & Tracing

- Log có cấu trúc gửi tới Seq với `traceId` khớp phản hồi lỗi; không ghi cookie, khóa RustFS hay nội dung ảnh (NFR6.7).
- Không thêm theo vết phân tán; `traceId` sẵn có đủ cho một API.
- Bảng điều khiển trong Seq: số lần tải theo kết quả, p95 xử lý, số ảnh và dung lượng, lỗi RustFS.

## Ghi chú

Chỉ số NFR13.10 đến NFR13.13 và NFR6.7 được thiết kế ở `nfr-design/observability-design.md`; ở đây chúng được hiện thực bằng các hàng log, chỉ số và cảnh báo ở trên.

## Sources

- `nfr-design/observability-design.md`, `reliability-design.md`, `scalability-design.md`
- `infrastructure-specification.md`, `functional-spec.md`, `contract-summary.md`

## Assumptions & Open Questions

None.
