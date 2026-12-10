# Infrastructure Design – u3-lockout-limits – câu hỏi

Đã chốt (không hỏi lại): không thêm dịch vụ, cổng hay container; U3 thêm một bảng (`security_events`) và hai cột bằng migrator, migration cộng thêm tương thích ngược; không biến bí mật mới; `ClientAddress__TrustedProxies` ở production giữ 172.30.0.10 (cloudflared) và có test cấu hình; Compose E2E đặt ngưỡng `RateLimiting__Policies__admin-login__PermitLimit` cao (NFR5.8), `docker-compose.yml` production không đặt giá trị này; Playwright thêm ba dự án khóa nối chuỗi sau `admin-two-factor` (NFR5.7), overlay E2E đặt `AdminAuth__LockDuration` `'00:01:00'` để khóa tự hết (container E2E không có docker nên không gọi `seed-admin`); `LoginAttemptGuard` và `SecurityAudit` nằm trong namespace `Portfolio.Infrastructure.Admin` nên bộ lọc `coverage.ps1` hiện có đã bao; hợp đồng OpenAPI sinh lại (423 và 429); `deploy/README.md` ghi cách mở khóa bằng `seed-admin`, cách tra SecurityEvent và cảnh báo rollback; việc bật `AdminAuth__Enabled` ở production vẫn thuộc giai đoạn Operation. Hai điểm cần bạn quyết:

## Q1. [Cấu hình production] Ngưỡng khóa và giới hạn tần suất có lộ ra Compose không

Mặc định 5 lần, 60 phút và 10 request/phút nằm trong image (`appsettings.json` và mặc định của `AdminAuthSettings`). Compose hiện có tiền lệ: `AdminAuth__PasswordIterations: ${ADMIN_PASSWORD_ITERATIONS:-210000}` cho phép đổi mà không dựng lại image.

- A. Chỉ mặc định trong image: ngưỡng đổi bằng cách sửa mã hoặc cấu hình rồi dựng lại và deploy; production luôn chạy đúng giá trị đã duyệt, không có biến nào để ai đó vô tình đặt `MaxFailedAttempts` rất cao trong `.env`
- B. Lộ ba biến có mặc định trong `docker-compose.yml` (`ADMIN_MAX_FAILED_ATTEMPTS`, `ADMIN_LOCK_MINUTES`, `ADMIN_LOGIN_RATE_LIMIT`) theo tiền lệ `ADMIN_PASSWORD_ITERATIONS`: chỉnh được bằng `.env` trên VPS khi cần siết hơn, nhưng thêm ba biến phải ghi README và kiểm trong `compose-rules.ps1`, và có thể đặt nhầm giá trị yếu
- X. Other (please specify)

[Answer]: A. Chỉ mặc định trong image; không biến mới trong Compose.

## Q2. [Chặn bật sớm và rollback] Có chặn cứng việc bật đăng nhập admin khi image chưa có khóa tài khoản không

Image trước U3 (U1, U2) không có khóa và giới hạn tần suất. Nếu `AdminAuth__Enabled=true` mà API chạy image cũ (bật sớm hoặc rollback về SHA cũ), production bị đoán mật khẩu không giới hạn.

- A. Chỉ ghi vào `deploy/README.md` (không rollback về trước U3 khi đã bật đăng nhập, bật chỉ sau khi U3 triển khai): đơn giản, dựa vào kỷ luật của chủ site
- B. Chặn cứng: `api.Dockerfile` gắn nhãn image `portfolio.admin-lockout=1`, và `release.sh preflight` từ chối `up` khi `ADMIN_AUTH_ENABLED=true` mà image `api` của release không có nhãn đó; rollback về SHA cũ khi đã bật bị từ chối với thông báo rõ; thêm một nhãn, một đoạn kiểm trong `release.sh` và test script cho nó
- X. Other (please specify)

[Answer]: A. Chỉ ghi vào deploy/README.md; không chặn cứng.

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
