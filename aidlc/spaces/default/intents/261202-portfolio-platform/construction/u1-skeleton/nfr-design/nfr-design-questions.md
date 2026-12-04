# Câu hỏi NFR Design – u1-skeleton

Đầu vào: các tài liệu NFR Requirements của u1-skeleton, `functional-spec.md` và `contract-summary.md`.

## Q1. [Developer] Kiểm chứng user portfolio không vào được database Odoo

NFR6.13 hiện chỉ thử kết nối tới database `postgres` và không nói thử từ đâu. PostgreSQL chọn quy tắc xác thực theo database và địa chỉ nguồn, nên phép thử này có thể đạt trong khi từ mạng container vẫn vào được database Odoo.

A. Từ một container trong mạng portfolio, thử đăng nhập bằng user portfolio vào mọi database khác trên instance, kể cả Odoo (chỉ thử kết nối, không chạy truy vấn); tất cả phải bị từ chối
B. Chỉ thử database `postgres` và một database mồi tạo riêng, từ cùng mạng container; không bao giờ thử vào Odoo, thay vào đó rà bằng mắt các dòng xác thực của host trong checklist deploy
X. Other (please specify)

[Answer]: A

## Q2. [Developer] Mức áp dụng Content-Security-Policy cho trang public

Danh sách header bảo mật được giao cho bước này.

A. Bật CSP chặn thật ngay từ U1, cùng HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` và chống nhúng khung
B. U1 bật các header còn lại, CSP chạy ở chế độ chỉ báo cáo; chuyển sang chặn trước khi ra mắt
X. Other (please specify)

[Answer]: A

## Q3. [Developer] Cách chịu lỗi khi database chập chờn

Hệ thống chạy một instance trên một VPS.

A. Chỉ dùng thời gian chờ, thử lại ngắn cho lỗi kết nối tạm thời của lệnh đọc, và readiness báo trạng thái; không có circuit breaker
B. Thêm circuit breaker cho database: lỗi liên tiếp thì từ chối nhanh trong một khoảng rồi thử lại
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Cách ly Odoo: từ một container trong mạng portfolio, thử đăng nhập bằng user portfolio vào mọi database khác trên instance, kể cả Odoo (chỉ thử kết nối, không chạy truy vấn); tất cả phải bị từ chối.
- CSP: bật chế độ chặn thật ngay từ U1, cùng HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` và chống nhúng khung.
- Chịu lỗi database: dùng thời gian chờ, thử lại ngắn cho lỗi kết nối tạm thời của lệnh đọc, readiness báo trạng thái; không có circuit breaker.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
