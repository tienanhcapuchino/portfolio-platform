# Contract Design – câu hỏi (trang admin U4)

Bối cảnh: lần làm trước đã có hợp đồng C4 cho `login`, `2fa/verify`, `2fa/setup`, `logout`, `session` và quy tắc hợp đồng (một Unit chủ mỗi hợp đồng, không đánh số phiên bản, thay đổi phá vỡ sửa cả hai phía trong một PR, client TypeScript sinh lại từ `packages/api-client/openapi/portfolio-api.json`). Các điểm đó được dùng lại. Domain Design đã chốt: cùng origin qua nginx `/api/`, phiên lưu PostgreSQL, trạng thái chờ 5 và 15 phút, CSRF bằng header tùy biến, mã lỗi ổn định. Chỉ hỏi hai chỗ còn mở của hợp đồng HTTP.

## Q1. [Cơ chế] Trạng thái chờ giữa các bước đi trong đâu

Sau khi đúng mật khẩu, trình duyệt cần mang "vé" chờ để gọi bước 2 hoặc thiết lập 2FA (hạn 5 hoặc 15 phút).

- A. Cookie ngắn hạn `HttpOnly`, `Secure`, `SameSite=Strict`, đường dẫn `/api/admin/auth`, do `login` cấp; trình duyệt tự gửi, JavaScript không đọc được; thiếu hoặc hết hạn trả `401 session_expired`
- B. Vé trả trong thân JSON của `login` và client gửi lại trong thân hoặc header của bước sau
- X. Other (please specify)

[Answer]: A. Cookie ngắn hạn `HttpOnly`, `Secure`, `SameSite=Strict`, đường dẫn `/api/admin/auth`, do `login` cấp; thiếu hoặc hết hạn trả `401 session_expired`

## Q2. [Mã QR] Ai sinh hình mã QR khi thiết lập 2FA

- A. API chỉ trả khóa bí mật và URI `otpauth://`; admin dựng mã QR trong trình duyệt bằng một thư viện nhỏ (khóa không rời khỏi hai đầu của kết nối cùng origin; CSP `img-src data:` đã cho phép)
- B. API sinh sẵn ảnh QR và trả dạng `data:` URI; admin chỉ hiển thị
- X. Other (please specify)

[Answer]: A. API chỉ trả khóa bí mật và URI `otpauth://`; admin dựng mã QR trong trình duyệt bằng một thư viện nhỏ

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
