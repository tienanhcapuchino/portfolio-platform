# Monitoring Design – u3-public-site

Đầu vào: `nfr-design/performance-design.md`, `security-design.md` (SD6), `logical-components.md` (LC7), `docs/vision.md` (uptime ≥ 99,5%), `infrastructure-design-questions.md` (Q3). U3 là Unit `ui`, không có `observability-design.md`; tài liệu này nêu trực tiếp cách đo.

## Metrics & KPIs

Seq chỉ nhận log từ Warning trở lên của web (SD6), nên mọi chỉ số bằng Seq dưới đây là **số đếm tuyệt đối** của sự kiện Warning/Error, không phải tỉ lệ hay phân vị. Tỉ lệ và p95 đo ngoài Seq (`measure-web.ps1`, `docker stats` khi đo, uptime ngoài VPS).

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| Số lời gọi API của web phải dùng bản cũ hoặc bị ngắt (`apiFetch` ghi Warning `outcome=fallback` / `breaker-open`) | Seq truy vấn lưu sẵn "web-api-degraded" (đếm Warning của web theo `outcome`) | ≥ 10 sự kiện trong 5 phút | Trang đang phục vụ bản cũ hoặc API ngừng (NFR3.10, NFR3.12) |
| Số lần `apiFetch` thử lại (Warning `outcome=retry`) | Seq cùng truy vấn | Chỉ xem trên dashboard, không cảnh báo | Xu hướng API chập chờn |
| Số lỗi 503 của web (log Error `status=503`) | Seq truy vấn "web-503"; uptime ngoài VPS | ≥ 1 trong 5 phút | PS20 trang 503 |
| p95 trang (phía máy khách trong mạng Compose) | `scripts/measure-web.ps1` (chạy tay hoặc `test.yml`) | ≤ 200 ms ở 50 rps | NFR1.13 |
| CPU và RAM container web và api | `docker stats` trong phép đo | web ≤ 380 MB, api đỉnh thêm ≤ 64 MB khi sinh PDF, không khởi động lại | NFR9.17, NFR9.15 |
| Lệnh làm mới thất bại (log API `RevalidationNotifier` mức Warning sau 3 lần thử) | Seq truy vấn "revalidate-failed" | ≥ 3 lần trong 10 phút | NFR3.11, nội dung có thể cũ tối đa 60 giây |
| 429 `rate_limited` của `cv-download` (API ghi Warning) | Seq truy vấn "cv-rate-limited" | > 20 mỗi giờ | Phát hiện cào tải CV |
| Lỗi 500 `internal_error` của `cv.pdf` (API ghi Error) | Seq truy vấn "cv-error" | ≥ 1 trong 5 phút | NFR1.18 |
| Lighthouse 4 hạng mục | Service `lighthouse` (5 trang, 3 lần, trung vị) | ≥ 95 mỗi hạng mục | NFR1.11 |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| Site không truy cập được | Uptime ngoài VPS: `/` hoặc `/health/ready` lỗi 2 lần liên tiếp (10 phút) | Cao | Email chủ site (UptimeRobot/Better Stack) |
| Web phục vụ bản cũ | Truy vấn "web-api-degraded" vượt ngưỡng | Trung bình | Tín hiệu email của Seq |
| Làm mới nội dung thất bại | Truy vấn "revalidate-failed" vượt ngưỡng | Trung bình | Tín hiệu email của Seq |
| Sinh CV lỗi | Truy vấn "cv-error" vượt ngưỡng | Thấp | Tín hiệu email của Seq |

Việc phát hiện web khởi động lại không có cảnh báo riêng (Seq không đọc được trạng thái Docker): được phủ bởi uptime ngoài VPS (hai lần liên tiếp lỗi) và kiểm số lần khởi động lại bằng `docker ps`/`docker stats` trong phép đo tải; cảnh báo RAM/đĩa của VPS thuộc Unit giám sát hạ tầng ở Operation.

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Khả dụng của trang chủ và `/health/ready` (đo từ ngoài VPS) | ≥ 99,5% | 30 ngày trượt |
| Nội dung mới xuất hiện sau khi lưu | ≤ 10 giây khi lệnh làm mới thành công ở lần đầu; ≤ 60 giây trong mọi trường hợp | Mỗi lần lưu (kiểm bằng test; Seq đếm lỗi làm mới) |
| p95 trang dựng từ dữ liệu có sẵn | ≤ 200 ms ở 50 rps | Mỗi lần đo tải |
| Tỉ lệ yêu cầu `cv.pdf` thành công (không tính 429) | ≥ 99% | 30 ngày trượt (đếm từ log API) |

## Logs & Tracing

- **Log.** Web ghi JSON ra console (Docker `json-file` theo `logging` hiện có) và gửi Warning trở lên tới Seq bằng `fetch` bất đồng bộ (chờ 5 giây), kèm `service: "web"`, `traceId`. Trường theo danh sách cho phép (SD6): `route`, `status`, `apiDurationMs`, `outcome`, `tagCount`; không IP, cookie, `utm_*`, chữ ký, khóa, thân yêu cầu. API giữ định dạng U1/U2 (Serilog → Seq).
- **Tracing.** Không dùng hệ thống tracing mới. `traceId` của web chuyển cho API qua header `traceparent` trong `apiFetch` để đối chiếu hai phía trong Seq.
- **Mức log:** `apiFetch` ghi Warning cho `retry`/`fallback`/`breaker-open` và không ghi gì cho `ok`; trang 503 ghi Error; API ghi Warning cho 429 và Error cho 500 của `cv.pdf`; lệnh làm mới lỗi (hết 3 lần thử) ghi Warning.
- **Truy vấn lưu sẵn trong Seq (tạo ở Operation/khi triển khai):** `web-api-degraded`, `revalidate-failed`, `web-503`, `cv-rate-limited`, `cv-error`. Cảnh báo email dùng tín hiệu của Seq; cấu hình SMTP/đích do chủ site làm một lần trên Seq.
- **Dashboard.** Dùng Seq (một dashboard "web" gồm ba truy vấn trên và p95 `apiDurationMs`) cho chủ site; không thêm Grafana.
- **Ghi chú.** Không có số đo từng yêu cầu trang phía máy chủ (Next.js không cung cấp điểm cuối phản hồi cho mã ứng dụng; xem PD2); thời lượng trang đo phía máy khách.

## Assumptions & Open Questions

### Assumptions

- Các ngưỡng cảnh báo (≥ 10 fallback trong 5 phút, ≥ 3 lần làm mới lỗi, 20 lần 429 mỗi giờ) là đề xuất của bước này; có thể chỉnh khi có dữ liệu thật ở Operation. [assumption]
- Seq trên VPS gửi được email cảnh báo (cần cấu hình SMTP của chủ site); nếu không, các cảnh báo Seq chỉ hiển thị trên dashboard. [assumption]
- `traceparent` từ web sang API được API ghi nhận bởi cấu hình Serilog/ASP.NET hiện có. [assumption]

### Open questions

- Cấu hình đích email của Seq và việc tạo ba truy vấn lưu sẵn thực hiện lúc triển khai thật ở Operation.

## Sources

- `construction/u3-public-site/nfr-design/performance-design.md`, `security-design.md`
- `construction/u3-public-site/infrastructure-design/infrastructure-design-questions.md` (Q3)
- `docs/vision.md`, `docs/01-guideline-ky-thuat.md` (mục giám sát)
