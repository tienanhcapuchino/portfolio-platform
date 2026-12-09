# NFR Design – u1-password-login – câu hỏi

Phần lớn thiết kế đã được quyết định bởi các bước trước và bởi mã hiện có (module endpoint `IEndpointModule`, lệnh `SeedCvCommand`, Serilog và Seq, `TimeProvider`, container API `read_only`), nên chỉ còn ba lựa chọn kiến trúc cần bạn quyết. Không hỏi lại: PBKDF2, session trong PostgreSQL, cookie và CSRF theo header cộng Origin, p95 ≤ 500 ms, react-router, Tailwind.

## Q1. [Kiểm tra phiên] Gắn kiểm tra phiên vào API thế nào

- A. Một scheme xác thực riêng của ASP.NET Core (đọc cookie `pf_session`, gọi AdminSessions) cộng một policy ủy quyền; endpoint admin dùng `RequireAuthorization`. Đúng chuẩn của framework, `HttpContext.User` có sẵn cho các Unit sau
- B. Một endpoint filter tự viết chạy trước các endpoint admin, tự trả 401; ít khái niệm hơn nhưng tự bảo trì và không dùng cơ chế ủy quyền chuẩn
- X. Other (please specify)

[Answer]: A. Scheme xác thực riêng của ASP.NET Core cộng policy ủy quyền

## Q2. [Một tài khoản duy nhất] Cách bảo đảm seed song song không tạo hai tài khoản

- A. Khóa duy nhất cố định của bảng cộng giao dịch thường: bên thua gặp lỗi trùng khóa, đọc lại tài khoản của bên thắng và xử lý theo BR1.2 hoặc BR1.4; không dùng khóa tư vấn của PostgreSQL
- B. Khóa tư vấn (advisory lock) của PostgreSQL bao quanh lệnh seed, cộng khóa duy nhất cố định làm lưới an toàn
- X. Other (please specify)

[Answer]: A. Khóa duy nhất cố định của bảng cộng giao dịch thường, không dùng khóa tư vấn

## Q3. [Lớp bảo vệ chung] Đặt CSRF, `Cache-Control: no-store` và kiểm tra phiên ở đâu

- A. Một nhóm route `/api/admin` trong module endpoint, gắn bộ lọc CSRF và `no-store` cho cả nhóm; phạm vi nằm đúng ở nơi khai báo route
- B. Một middleware toàn cục chạy theo tiền tố đường dẫn `/api/admin`
- X. Other (please specify)

[Answer]: A. Nhóm route /api/admin gắn bộ lọc CSRF và no-store

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
