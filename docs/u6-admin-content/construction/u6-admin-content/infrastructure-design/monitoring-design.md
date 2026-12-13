# Monitoring Design – u6-admin-content

Đầu vào: `nfr-design/observability-design.md`, `nfr-requirements/observability-requirements.md`, `nfr-design-questions.md` ([Q2] xem tay trên Seq). Công cụ: Serilog với Seq đã có, health endpoint `/health/ready` và smoke test của `deploy.yml`; không thêm hệ thống giám sát.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| Thời gian xử lý lưu (p95, `DurationMs` của `ContentWrite`) | Seq, sự kiện `ContentWrite` | ≤ 500 ms (thân ≤ 100 KiB), ≤ 2 giây (1 MiB) | NFR17.5 |
| Thời gian xem trước (p95) | Seq, sự kiện `ContentWrite` thao tác `preview` | ≤ 300 ms | NFR17.4 |
| Số làm mới thất bại | Seq, cảnh báo của `HttpRevalidationNotifier` | Không quá 3 cảnh báo trong 10 phút | NFR2.1, NFR2.3 |
| Số 429 xem trước và 413, 422, 409 | Seq, `Outcome` | Theo dõi xu hướng, không ngưỡng cứng | NFR17.13 |
| Số vi phạm CSP | Seq, tuyến báo cáo CSP | 0 sau khi triển khai | NFR6.11 |
| Bộ nhớ container `api` | `docker stats` hoặc Seq của máy chủ | Dưới 80% của `mem_limit` | NFR18.2 |
| Mức dùng đĩa của PostgreSQL | Kiểm tra vận hành | Cảnh báo ở 80% đĩa | NFR17.11 |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| Làm mới site thất bại liên tiếp | Hơn 3 cảnh báo làm mới trong 10 phút | Medium | Chủ dự án xem tay trên Seq (không gửi tự động, [Q2]) |
| Lưu chậm | p95 lưu thân ≤ 100 KiB vượt 500 ms (hoặc thân 1 MiB vượt 2 giây) trong 15 phút liên tục; ngưỡng cảnh báo bằng đúng ngưỡng mục tiêu, vì không có dư địa nhắn tin riêng | Medium | Xem tay trên Seq |
| Bộ nhớ `api` cao | Trên 80% của `mem_limit` 640m khi kiểm tra tay hằng tuần hoặc sau Build and Test | Medium | Xem tay (`docker stats`) |
| Vi phạm CSP | Có bất kỳ vi phạm sau deploy | Medium | Xem tay trên Seq |
| Smoke test deploy | `/health/ready` hoặc trang chủ lỗi | High | Workflow `deploy.yml` hiện có, rollback theo SHA |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Tỷ lệ thao tác ghi thành công (không tính 4xx do người dùng) | ≥ 99% | 30 ngày liên tục |
| Độ trễ từ lưu thành công đến trang công khai đúng | ≤ 10 giây ở 99% lần kiểm tra E2E; tối đa 60 giây khi mất tín hiệu | Mỗi lần chạy `test.yml` và 30 ngày với kiểm tra tay |
| Thời gian xem trước p95 | ≤ 300 ms | 7 ngày |

Các SLO là mục tiêu thiết kế, không có cam kết ngoài; cảnh báo đặt dưới ngưỡng vi phạm theo `phases/operation.md`.

## Logs & Tracing

- Một sự kiện `ContentWrite` cho mỗi thao tác với các thuộc tính ContentKind, ContentId, Operation, VersionBefore, VersionAfter, Outcome, DurationMs, TraceId; không có nội dung văn bản.
- Hai tìm kiếm đã lưu trong Seq: `Outcome <> 'ok' and Operation = 'refresh'` và `p95(DurationMs) by Operation`; hai biểu đồ tương ứng. Cấu hình ghi trong runbook, thiết lập thủ công bằng giao diện Seq.
- Không truy vết phân tán: một tiến trình API; `TraceId` đủ tương quan.
- Dashboard: một trang Seq cho U6 với biểu đồ p95 lưu, số làm mới thất bại, số 4xx theo `Outcome` và số vi phạm CSP.

## Sources

- `nfr-design/observability-design.md`, `nfr-requirements/observability-requirements.md`
- `nfr-design-questions.md` ([Q2])
- `aidlc/spaces/default/memory/phases/operation.md`

## Assumptions & Open Questions

None.
