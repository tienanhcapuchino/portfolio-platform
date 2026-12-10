# NFR Requirements – u2-two-factor – câu hỏi

Đã chốt từ trước (không hỏi lại): stack .NET 10, EF Core, PostgreSQL, Vite + React, Docker Compose; mã hóa khóa TOTP AES-256-GCM với khóa 32 byte từ `AdminAuth__EncryptionKey`; không thêm dịch vụ hay cổng; coverage 80% toàn bộ và 90% cho module đăng nhập (kể cả TOTP, mã khôi phục); axe và Lighthouse; E2E tự thiết lập 2FA qua giao diện; production chặn bởi cổng deploy tới U3. Các mục tiêu số còn lại tôi tự đặt theo U1: `verify`, `setup/start`, `setup/confirm`, `setup/complete` p95 ≤ 300 ms (không có băm chậm), hai thao tác điều kiện (`lastUsedStep`, `usedAt`) tránh khóa, không tải bất thường (một người dùng). Hai điểm sau cần bạn quyết.

## Q1. [TOTP] Dùng gói bên ngoài hay tự cài đặt RFC 6238

NFR6.7 yêu cầu dùng thư viện chuẩn của nền tảng cho mật mã. TOTP gồm HMAC-SHA1 (có sẵn trong .NET), cắt 31 bit và mã hóa Base32 cho khóa nhập tay (.NET không có Base32).

- A. Tự cài đặt phần TOTP (khoảng 40 dòng: HMAC-SHA1 của .NET, cắt động, Base32 tự viết) và kiểm bằng các vector chuẩn của RFC 6238 và RFC 4648; không thêm gói nào, giống cách U1 không thêm gói mật mã
- B. Dùng một gói TOTP đã phổ biến (ví dụ Otp.NET): ít mã tự viết hơn nhưng thêm một phụ thuộc cho phần xác thực và phải theo dõi cập nhật bảo mật của nó
- X. Other (please specify)

[Answer]: A. Tự cài đặt TOTP (HMAC-SHA1 của .NET, cắt động, Base32 tự viết), kiểm bằng vector RFC 6238/4648; không thêm gói.

## Q2. [Khóa mã hóa sai] Phát hiện khóa `AdminAuth__EncryptionKey` không khớp khi nào

Nếu bạn đổi hoặc mất khóa mã hóa, khóa TOTP đã lưu không giải mã được (BR17.3: lỗi 500, không tính là mã sai). API chỉ kiểm khóa có đúng 32 byte lúc khởi động (BR17.2).

- A. Không kiểm thêm lúc khởi động: lỗi chỉ lộ ra ở lần `verify` đầu tiên (500, có log lỗi hệ thống không chứa khóa), và README ghi cách xử lý (đặt lại khóa đúng hoặc chạy `reset-admin-2fa` rồi thiết lập lại). Không ràng buộc việc deploy của site công khai vào khóa admin
- B. Thêm một kiểm tra readiness: khi đã có `TotpCredential`, `/health/ready` thử giải mã khóa đã lưu; khóa sai thì readiness lỗi nên smoke test của deploy bắt được ngay và quay lui; đổi lại một cấu hình admin sai có thể chặn cả lần deploy của site công khai
- X. Other (please specify)

[Answer]: A. Chỉ lộ ra ở verify (500 có log, README ghi cách xử lý); không kiểm thêm ở readiness.

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
