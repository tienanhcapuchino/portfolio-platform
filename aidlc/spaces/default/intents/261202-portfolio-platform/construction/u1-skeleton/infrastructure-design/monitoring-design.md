# Monitoring Design – u1-skeleton

Đầu vào: `observability-design.md`, `performance-design.md`, `reliability-design.md`, `scalability-design.md`, `security-design.md`, `logical-components.md`, `components.md`, `functional-spec.md`, `contract-summary.md`.

U1 dựng healthcheck, log và smoke. Giám sát ngoài và cảnh báo được thiết kế ở đây và bật ở Observability Setup, trừ giám sát uptime được bật khi chuyển apex.

## Healthcheck

| Service | Kiểm tra | Chu kỳ |
|---|---|---|
| api | `/health` trong container | 30 giây |
| web | `/api/health` | 30 giây |
| admin | `/healthz` | 30 giây |
| seq | endpoint health của Seq | 30 giây |
| cloudflared | trạng thái tunnel trên dashboard Cloudflare | liên tục |

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| Uptime trang chủ và `/health/ready` | Giám sát ngoài VPS, mỗi 5 phút | ≥ 99,5% / 30 ngày | SLO của site |
| p95 thời lượng request đọc | Log trong Seq | ≤ 300 ms | NFR1.2 |
| Thời lượng kiểm tra readiness thật | Log trong Seq | p95 ≤ 300 ms | NFR1.3 |
| Số phản hồi 5xx | Log trong Seq | > 0 kéo dài 5 phút | Lỗi ứng dụng |
| Dung lượng `seqdata` | Lệnh Docker trên host | 1,6 GB (trần 2 GB) | NFR9.7 |
| Đĩa và RAM của VPS | Host | 85% | Dùng chung với Odoo |
| Số lần khởi động lại container | Docker | > 3 trong 10 phút | Vòng lặp lỗi hoặc chạm trần RAM |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| Site không truy cập được | 2 lần kiểm tra uptime liên tiếp thất bại | Cao | Email chủ dự án |
| Chưa sẵn sàng | `/health/ready` khác 200 trong 2 lần liên tiếp | Cao | Email chủ dự án |
| Lỗi 5xx | Vượt ngưỡng ở bảng trên | Vừa | Truy vấn lưu sẵn trong Seq; kênh gửi tự động do Observability Setup chọn |
| Vòng lặp khởi động lại | > 3 lần trong 10 phút | Cao | Email chủ dự án (kịch bản kiểm trên host, Observability Setup) |
| Tunnel `portfolio` mất kết nối | Cloudflare báo tunnel không healthy | Cao | Thông báo email của Cloudflare |
| Đĩa log | `seqdata` ≥ 1,6 GB | Vừa | Email chủ dự án |
| Tài nguyên host | Đĩa hoặc RAM ≥ 85% | Vừa | Email chủ dự án |

Khi cảnh báo: xem trạng thái container, log Seq theo `traceId`, rồi rollback nếu lỗi bắt đầu từ lần deploy. Nếu Odoo bị ảnh hưởng, dừng stack portfolio trước rồi mới điều tra. Người nhận và leo thang: chủ dự án.

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Tỷ lệ kiểm tra uptime thành công | ≥ 99,5% | 30 ngày |
| p95 thời lượng request đọc | ≤ 300 ms | 7 ngày (bằng thời gian giữ log) |

## Logs & Tracing

| Nguồn | Đường đi | Giữ |
|---|---|---|
| api, migrator | console và Seq qua mạng Compose | Seq 7 ngày |
| web, admin, cloudflared | console | Driver `json-file`, `max-size 10m`, `max-file 3` |
| Mọi container | cùng giới hạn driver | như trên |

Liên kết request bằng `traceId`; không có tracing phân tán. Dashboard: truy vấn lưu sẵn trong Seq cho 5xx, p95 request đọc và readiness thất bại.

## Assumptions & Open Questions

### Assumptions

- Dịch vụ uptime là gói miễn phí (ví dụ UptimeRobot); chu kỳ, ngưỡng và mức độ là đề xuất của bước này. [assumption]

### Open questions

- Cách đo dung lượng và gửi cảnh báo trên host, và heartbeat tác vụ định kỳ, chốt ở Observability Setup.
- Volume Docker không có hạn mức cứng; trần 2 GB được giữ bằng retention và cảnh báo.
