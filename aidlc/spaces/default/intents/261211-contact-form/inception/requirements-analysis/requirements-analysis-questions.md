# Requirements Analysis – Câu hỏi (U8 liên hệ)

Căn cứ: intent-statement, scope-document, codekb (lần quét 11/12/2026). Mỗi câu chốt một chi tiết mà requirements cần để kiểm chứng được. Chọn phương án đã dùng chung nhất của dự án nếu không có ý kiến riêng.

## Q1. [Hỏi người dùng] Giới hạn độ dài các ô của form

Không có giới hạn thì API khó kiểm tra "nội dung hợp lệ" và dễ bị nhồi dữ liệu.

- A. Tên 1–100 ký tự, email hợp lệ tối đa 254 ký tự, nội dung 10–5000 ký tự
- B. Tên 1–100 ký tự, email hợp lệ tối đa 254 ký tự, nội dung 1–2000 ký tự
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q2. [Hỏi người dùng] Giới hạn tần suất gửi tin theo mỗi địa chỉ IP

Đây là lớp thứ hai sau Turnstile (intent-statement Q7).

- A. Tối đa 3 tin mỗi giờ cho mỗi IP
- B. Tối đa 5 tin mỗi giờ và 20 tin mỗi ngày cho mỗi IP
- C. Tối đa 10 tin mỗi giờ cho mỗi IP
- D. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q3. [Hỏi người dùng] Cách băm địa chỉ IP (không lưu IP thô)

Hash IPv4 không có khóa thì dò ngược được. Codebase đã có mẫu băm có khóa cho mã khôi phục; khóa đó chỉ có khi đăng nhập admin bật.

- A. HMAC-SHA256 với một khóa riêng của form liên hệ, cấp qua biến môi trường như mọi bí mật khác
- B. SHA-256 kèm salt ngẫu nhiên cho từng tin (không so khớp được IP giữa các tin)
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Q4. [Hỏi người dùng] Cách tự xóa tin sau 6 tháng

API hiện không có tác vụ nền nào; container API chỉ đọc và tài khoản DB không có đặc quyền cao.

- A. Một tác vụ nền trong chính API chạy mỗi ngày và xóa tin quá 6 tháng kể từ ngày nhận
- B. Xóa kiểu cơ hội: mỗi lần có request gửi tin hoặc mở inbox thì dọn tin quá hạn (giống cách dọn phiên admin)
- C. Một job riêng chạy theo lịch từ bên ngoài API (cron của host hoặc container chạy một lần)
- D. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q5. [Hỏi người dùng] Cờ bật tắt tính năng liên hệ

Web đã có cờ `FEATURE_CONTACT` và mục Contact trong dock từ trước.

- A. Giữ cờ: khi tắt thì trang `/contact` và API trả 404 và mục điều hướng ẩn; mặc định bật khi triển khai U8
- B. Bỏ cờ: tính năng luôn bật sau khi U8 ra mắt
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q6. [Hỏi người dùng] Danh sách tin trong inbox admin

- A. Mới nhất lên đầu, phân trang phía máy chủ, 20 tin mỗi trang
- B. Mới nhất lên đầu, tải toàn bộ (chấp nhận vài trăm tin tối đa nhờ tự xóa 6 tháng)
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q7. [Hỏi người dùng] Xóa tin trong admin

- A. Xóa vĩnh viễn ngay (giảm dữ liệu giữ lại)
- B. Xóa mềm, tự xóa hẳn sau 30 ngày
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q8. [Hỏi người dùng] Chống bot ngoài Turnstile

- A. Thêm ô ẩn (honeypot): tin có điền ô ẩn bị từ chối âm thầm
- B. Chỉ Turnstile và giới hạn tần suất, không thêm gì
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q9. [Hỏi người dùng] Công cụ tìm kiếm với trang Liên hệ

- A. Đưa `/contact` vào sitemap và cho lập chỉ mục
- B. Không đưa vào sitemap, không cho lập chỉ mục (noindex)
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
