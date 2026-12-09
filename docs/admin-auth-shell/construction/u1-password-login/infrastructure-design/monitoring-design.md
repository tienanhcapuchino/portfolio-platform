# Monitoring Design – u1-password-login

Đầu vào: `observability-design.md`, `reliability-design.md`, `infrastructure-specification.md` (cùng Unit), và hạ tầng giám sát hiện có (Seq, `/health/ready`, smoke test của `deploy.yml`). U1 không thêm công cụ giám sát.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| Sức khỏe API (`/health/ready`) | API, smoke test của `deploy.yml` | Trả thành công sau deploy | Đăng nhập dùng cùng API và CSDL |
| Số `login_invalid_credentials` mỗi giờ | Seq, thuộc tính `EventCode` | Không đặt ngưỡng ở U1; xem bằng truy vấn khi cần | Dấu hiệu dò mật khẩu; ngưỡng cảnh báo cùng khóa tài khoản ở U3 |
| Số `login_success` và `logout` | Seq, `EventCode` | Không | Bằng chứng việc chủ site đăng nhập |
| `session_expired` và `unauthenticated` | Seq, `EventCode` | Không | Chẩn đoán lỗi cookie hay route Tunnel |
| Thời gian xử lý `login` | Seq, `ElapsedMs` của bản ghi request | p95 ≤ 500 ms (NFR9.2); đo tay khi smoke đầu tiên | Chi phí một lần băm PBKDF2 |
| Số hàng `AdminSession` | Truy vấn SQL thủ công khi cần | Vài hàng | Việc dọn phiên hoạt động đúng |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| Không có cảnh báo tự động ở U1 | — | — | — |

Lý do: một chủ site và Cloudflare Access đứng trước; cảnh báo lỗi đăng nhập đi cùng khóa tài khoản và SecurityEvent ở U3. Lỗi triển khai bắt bằng smoke test của `deploy.yml` (API không khởi động, `/health/ready` lỗi) và dẫn tới rollback theo quy trình hiện có.

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Không có SLO riêng cho đăng nhập | Theo mức chung của site (`/health/ready`) | Theo smoke test mỗi lần deploy |

## Logs & Tracing

- Log có cấu trúc qua Serilog và Seq hiện có; bản ghi request của `RequestSummaryMiddleware` thêm thuộc tính `EventCode` (xem `observability-design.md`). Không thân, cookie hay mật khẩu trong log (NFR2.1).
- Lệnh `seed-admin` ghi log bằng cùng cấu hình Serilog như `seed-cv`; script `seed-admin.sh` không ghi gì ra tệp.
- Không có tracing phân tán; `traceId` có trong log và ProblemDetails.
- Dashboard: một truy vấn Seq đã lưu theo `EventCode` cho `/api/admin/auth/*`, tạo thủ công khi cần (không tự động hóa ở U1).
- Sau khi bật `ADMIN_AUTH_ENABLED`, kiểm một lần bằng smoke thủ công: `POST /api/admin/auth/login` qua Tunnel trả 401 `invalid_credentials` với thông tin sai (chứng tỏ route 4 hoạt động) và 404 khi cờ tắt.

## Assumptions & Open Questions

### Assumptions

- Truy vấn Seq đã lưu được tạo thủ công. [assumption]

### Open questions

None.

## Sources

- `construction/u1-password-login/nfr-design/observability-design.md`
- `construction/u1-password-login/nfr-design/reliability-design.md`
- `construction/u1-password-login/infrastructure-design/infrastructure-specification.md`
