# Infrastructure Design – u2-two-factor – câu hỏi

Đã chốt (không hỏi lại): không thêm dịch vụ, cổng hay container; U2 thêm ba bảng và một cột bằng migrator; biến `ADMIN_ENCRYPTION_KEY` (bí mật, base64 của 32 byte) vào `SecretVariables` của `compose-rules.ps1` và vào `docker-compose.yml` cho service `api`; Compose E2E đặt một khóa thử cố định (không phải bí mật thật); lệnh `reset-admin-2fa` làm lệnh con mới của `release.sh` giống `seed-admin` (không nhận tham số bí mật, thoát mã 0/1/2/3); gỡ `ADMIN_TWO_FACTOR_REQUIRED` khỏi Compose, `.env.example`, README; `AdminAuth__Enabled` giữ tắt ở production tới khi U3 xong. Một điểm cần bạn quyết (OQ2 của Requirements):

## Q1. [Khóa mã hóa] Khóa `ADMIN_ENCRYPTION_KEY` được tạo và lưu ở đâu trên production

Khóa bảo vệ khóa TOTP và mã khôi phục lưu trong CSDL; mất khóa thì mọi 2FA đã bật vô hiệu (phải `reset-admin-2fa` rồi thiết lập lại), lộ khóa cùng bản sao CSDL thì bẻ được mã khôi phục. Container `api` chỉ đọc nên khóa phải đến từ biến môi trường.

- A. Tạo một lần ngay trên VPS bằng lệnh con mới `release.sh gen-admin-key` (sinh 32 byte ngẫu nhiên, ghi vào `/opt/portfolio/.env` quyền 600 nếu chưa có, không in ra màn hình); khóa chỉ nằm trên VPS, không vào GitHub, không đi qua CI; bạn tự sao lưu một bản (trình quản lý mật khẩu) theo hướng dẫn README
- B. Tạo ở máy bạn, lưu thành secret `ADMIN_ENCRYPTION_KEY` của GitHub Environment `production`, và `deploy.yml` ghi vào `.env` ở mỗi lần deploy: tự khôi phục khi dựng lại VPS và có một chỗ lưu chuẩn, đổi lại khóa đi qua CI (log của Actions che giá trị) và gói deploy/`release.env` phải mang thêm một bí mật, phải sửa `invoke-release.ps1` và test của gói deploy
- X. Other (please specify)

[Answer]: A. Tạo một lần trên VPS bằng release.sh gen-admin-key, ghi vào .env quyền 600; không vào GitHub; chủ site tự sao lưu một bản.

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
