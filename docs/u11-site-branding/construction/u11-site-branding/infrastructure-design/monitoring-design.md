# Monitoring Design – u11-site-branding

Đầu vào: `nfr-design/observability-design.md`, `nfr-requirements/observability-requirements.md`, `infrastructure-design-questions.md` ([Q3]). Công cụ: Serilog với Seq đã có, health endpoint `/health/ready` và smoke test của `deploy.yml`; không thêm hệ thống giám sát và không có kênh nhắn tin tự động, nên cảnh báo là xem tay trên Seq.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| Thời gian xử lý lưu cài đặt (p95, `durationMs`, `operation = 'save'`) | Seq, sự kiện lưu cài đặt | ≤ 500 ms | NFR22.4 |
| Thời gian đọc công khai (p95) | Seq, sự kiện đọc của API | ≤ 50 ms | NFR22.3 |
| Số lần Public site dùng mặc định (`operation = 'public-read-fallback'`) | Seq, cảnh báo của web (tối đa một dòng mỗi phút kèm `suppressedCount`) | Không quá 3 lần liên tiếp trong 10 phút | NFR22.14, NFR22.1 |
| Số làm mới thất bại (thẻ `branding`) | Seq, cảnh báo của `HttpRevalidationNotifier` | Không quá 3 cảnh báo trong 10 phút | NFR2.9, NFR2.11 |
| Số 409, 413, 422 của endpoint ghi và 429 của endpoint công khai | Seq, `outcome` | Theo dõi xu hướng, không ngưỡng cứng | NFR22.15 |
| Bộ nhớ container `api` | `docker stats` | Dưới 80% của `mem_limit` 640m | NFR22.6 |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| Public site dùng mặc định liên tiếp | Hơn 3 lần dùng mặc định liên tiếp trong 10 phút | Medium | Chủ dự án xem tay trên Seq (không gửi tự động) |
| Làm mới site thất bại liên tiếp | Hơn 3 cảnh báo làm mới (thẻ `branding`) trong 10 phút | Medium | Xem tay trên Seq |
| Lưu cài đặt chậm | p95 lưu vượt 500 ms trong 15 phút liên tục | Medium | Xem tay trên Seq |
| Smoke test deploy | `/health/ready` hoặc trang chủ lỗi | High | Workflow `deploy.yml` hiện có, rollback theo SHA |
| Trang đăng nhập Admin nhận HTML thay vì JSON | Kiểm tra tay sau deploy: `/api/public/branding` trên host admin không phải JSON | High | Mở rộng route 4 của Tunnel (xem `infrastructure-specification.md`) |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Tỷ lệ lưu cài đặt thành công (không tính 4xx do người dùng) | ≥ 99% | 30 ngày liên tục |
| Độ trễ từ lưu thành công đến Public site hiện giá trị mới | ≤ 10 giây ở 99% lần kiểm tra E2E; tối đa 60 giây khi mất tín hiệu | Mỗi lần chạy `test.yml` và 30 ngày với kiểm tra tay |
| Tỷ lệ yêu cầu Public site phải dùng mặc định | ≤ 1% | 7 ngày |

Các SLO là mục tiêu thiết kế, không có cam kết ngoài; cảnh báo đặt dưới ngưỡng vi phạm theo `phases/operation.md`.

## Logs & Tracing

- Một sự kiện có cấu trúc cho mỗi lần lưu: `operation`, `versionBefore`, `versionAfter`, `outcome`, `groupsChanged`, `durationMs`, `TraceId`; không có chữ tên site hay bản quyền.
- Hai tìm kiếm đã lưu trong Seq [Q3]: `operation = 'public-read-fallback'` (đếm theo giờ, cộng `suppressedCount`) và `outcome <> 'ok' and (operation = 'save' or operation = 'revalidate')` (theo thẻ `branding`); cài tay theo runbook; vì README chưa có mô tả các tìm kiếm của U6, mục runbook của U11 ghi đầy đủ truy vấn (xem `infrastructure-specification.md`).
- Không truy vết phân tán: một tiến trình API; `TraceId` đủ tương quan.
- Dashboard: dùng lại trang Seq của U6, thêm biểu đồ số lần dùng mặc định.

## Sources

- `nfr-design/observability-design.md`, `nfr-requirements/observability-requirements.md`
- `infrastructure-design-questions.md` ([Q3]); `aidlc/spaces/default/memory/phases/operation.md`

## Assumptions & Open Questions

None.
