# Infrastructure Design – u4-admin-shell – câu hỏi

Đã chốt (không hỏi lại): không thêm dịch vụ, cổng hay container; admin và API giữ vai trò hiện có; CSP chỉ nới cho `challenges.cloudflare.com`; khóa bí mật chỉ qua biến môi trường (`shared/.env` quyền 600 hoặc GitHub Environment); API từ chối khởi động ở production khi thiếu khóa Turnstile; E2E dùng khóa test của Cloudflare gọi `siteverify` thật; dịch vụ `lighthouse` vào cùng mạng Compose với `admin`. Hai điểm hạ tầng cần bạn quyết:

## Q1. [Nơi đặt khóa Turnstile cho production] Khóa bí mật và khóa site đến VPS bằng cách nào

- A. Bạn tự điền vào `/opt/portfolio/shared/.env` (quyền 600) trên VPS như đã làm với `ADMIN_ENCRYPTION_KEY`; `deploy.yml` không đụng tới khóa, `release.sh` chỉ kiểm có đủ trước khi chạy: khóa không đi qua GitHub, đúng quy tắc bí mật hiện có
- B. Lưu trong GitHub Environment `production` (secret `TURNSTILE_SECRET_KEY`, biến `TURNSTILE_SITE_KEY`) và `deploy.yml` ghi vào `.env` trên VPS mỗi lần deploy: tự động hơn nhưng thêm một đường đưa bí mật qua CI và đổi cách làm hiện tại
- X. Other (please specify)

[Answer]: A. Tu dien shared/.env tren VPS; deploy.yml khong dung toi khoa, release.sh chi kiem du.

## Q2. [Kiểu widget Turnstile] Widget hiển thị thế nào ở trang đăng nhập admin

- A. Managed (khuyên dùng): Cloudflare tự chọn không cần thao tác hoặc hiện ô tick khi nghi ngờ; hợp với trang đăng nhập, ít cản chủ site
- B. Non-interactive: luôn chạy ngầm có thanh hiện trạng, không bao giờ hỏi người dùng; bot khó bị chặn hơn khi Cloudflare nghi ngờ
- C. Invisible: không hiện gì; không có chỗ cho trình đọc màn hình báo trạng thái và khó gỡ lỗi
- X. Other (please specify)

[Answer]: A. Managed.

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
