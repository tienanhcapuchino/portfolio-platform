# NFR Requirements – u3-lockout-limits – câu hỏi

Đã chốt (không hỏi lại): không thêm gói, dịch vụ hay cổng (NFR9); giới hạn tần suất theo IP nằm trong bộ nhớ của tiến trình API và dùng cơ chế chính sách hiện có (`AnchoredFixedWindowLimiter`); khóa tài khoản và SecurityEvent nằm ở PostgreSQL với migration cộng thêm, tương thích ngược (NFR8); ngưỡng 5 lần, 60 phút và 10 request/phút đọc từ cấu hình; không ghi IP, email hay bí mật vào log, CSDL hay SecurityEvent (NFR2); độ phủ ≥ 90% cho module đăng nhập (gồm khóa và SecurityAudit) và ≥ 80% phần còn lại (NFR4); E2E Playwright cho khóa sau 5 lần sai (mật khẩu, TOTP, mã khôi phục) và test API cho giới hạn tần suất (NFR5); thang đo hiệu năng, độ tin cậy và khả năng quan sát tôi tự đề xuất theo U1 và U2. Một điểm cần bạn quyết:

## Q1. [Test E2E] Giới hạn 10 request/phút trong môi trường E2E

Bộ E2E của admin đăng nhập rất nhiều lần từ cùng một IP (mỗi spec của U1 và U2 đăng nhập, nhập TOTP, thiết lập 2FA), nên giới hạn 10 request/phút cho mỗi endpoint của U3 sẽ làm các spec khác nhận 429 nếu chúng chạy sát nhau. Cấu hình ngưỡng đã đổi được (`RateLimiting__Policies__admin-login__PermitLimit`).

- A. Compose E2E đặt ngưỡng cao (ví dụ 1000 request/phút) để các spec không vấp 429; hành vi 429 thật (10/phút, `Retry-After`, tính theo IP và theo endpoint) kiểm bằng test API tích hợp dùng cấu hình mặc định, còn Alert 429 ở giao diện kiểm bằng test Vitest với MSW (không có spec E2E cho 429)
- B. Giữ ngưỡng 10 trong E2E và làm các spec đăng nhập tuần tự, có chờ giữa các spec để cửa sổ trôi; chạy đúng cấu hình production, nhưng bộ E2E chậm hơn và dễ chập chờn khi máy chạy chậm
- X. Other (please specify)

[Answer]: A. Ngưỡng cao trong E2E; 429 thật kiểm bằng test API tích hợp, Alert 429 bằng Vitest + MSW.

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
