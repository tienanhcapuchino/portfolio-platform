# NFR Design – u2-two-factor – câu hỏi

Đã chốt (không hỏi lại): TOTP tự cài đặt; khóa AES-256-GCM và HMAC bằng HKDF từ `AdminAuth__EncryptionKey`; cập nhật có điều kiện trong một giao dịch; khóa sai chỉ lộ ở `verify`; không thêm dịch vụ; cách tổ chức mã (lớp `SecretProtector`, `TotpGenerator`, `Base32`, kho vé) tôi tự quyết ở thiết kế. Hai điểm cần bạn quyết:

## Q1. [Mã QR] Dựng mã QR ở trình duyệt bằng cách nào

NFR9.17 để lại việc chọn cho bước này. Mã QR chỉ để tiện quét; khóa nhập tay luôn có sẵn.

- A. Dùng một thư viện sinh QR nhỏ, không phụ thuộc (ví dụ `qrcode-generator`, khoảng 20 KB, chạy hoàn toàn ở trình duyệt, không cần nới CSP); chọn bản cụ thể ở Code Generation qua tài liệu của thư viện
- B. Tự viết bộ mã hóa QR (khoảng 300 dòng cộng test): không thêm phụ thuộc nhưng tự bảo trì thuật toán Reed-Solomon và chọn mặt nạ, dễ sai
- X. Other (please specify)

[Answer]: A. Thư viện sinh QR nhỏ chạy ở trình duyệt (ví dụ qrcode-generator), chọn bản ở Code Generation.

## Q2. [Thử mã sai] Giới hạn số lần thử mã trong một vé trước khi có U3

Theo thiết kế chức năng, mã sai không hủy vé, nên trong 5 phút (vé bước 2) có thể thử mã không giới hạn; khóa tài khoản và giới hạn tần suất của U3 sẽ xử lý, và production đã bị chặn tới U3.

- A. Giữ đúng thiết kế chức năng: không đếm ở U2, để U3 làm khóa tài khoản và giới hạn tần suất một lần cho gọn; môi trường nào bật `AdminAuth__Enabled` trước U3 chấp nhận rủi ro
- B. Thêm bộ đếm tạm trên vé: sau 5 lần `invalid_code` vé bị xóa (phải nhập lại mật khẩu), rồi U3 thay bằng khóa tài khoản; thêm một cột `failedAttempts` vào `PendingLogin` và một quy tắc mới, sửa lại thiết kế chức năng đã duyệt
- X. Other (please specify)

[Answer]: A. Giữ thiết kế chức năng: không đếm ở U2, để U3 làm khóa tài khoản và giới hạn tần suất.

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
