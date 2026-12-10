# Functional Design – u2-two-factor – câu hỏi

Đã chốt từ trước (không hỏi lại): TOTP 6 số, chu kỳ 30 giây, lệch ±1 chu kỳ, chống phát lại (FR3.1–FR3.2); thiết lập 3 bước với 10 mã khôi phục dạng hash, hiện rõ một lần (FR4, FR5.1); trạng thái chờ `PendingLogin` 5 phút (bước 2) và 15 phút (thiết lập), một vé mỗi tài khoản, cookie `pf_pending` (FR6.9, C1); khóa TOTP mã hóa bằng khóa 256-bit từ `AdminAuth__EncryptionKey` (FR4.3, C6); lệnh `reset-admin-2fa` (C5); U1 đã có cookie `pf_session`, CSRF, `AdminAuth__Enabled` mặc định tắt. Các chi tiết còn lại của TOTP (SHA-1 cho tương thích mọi ứng dụng xác thực, tên nhà phát hành và nhãn tài khoản trong `otpauth`, so sánh mã theo bước thời gian lớn hơn `lastUsedStep` bằng một câu UPDATE có điều kiện) tôi tự quyết trong thiết kế. Ba điểm sau là quyết định của bạn.

## Q1. [Cờ TwoFactorRequired] Sau U2, đường đăng nhập chỉ bằng mật khẩu (`next=session`) còn hay bỏ

U1 có cờ `AdminAuth__TwoFactorRequired` (mặc định tắt) để đăng nhập đúng mật khẩu tạo phiên ngay. Tài liệu Unit nói U2 "bật cờ mặc định, production từ chối khởi động nếu cờ tắt" nhưng cũng nói "xóa hẳn đường chỉ-mật-khẩu".

- A. Bỏ hẳn cờ và đường chỉ-mật-khẩu: `login` luôn trả `verify` hoặc `setup`, không còn `next=session`; test và E2E của U1 chuyển sang đi qua bước 2. Mọi môi trường đều bắt buộc 2FA, không thể tắt bằng cấu hình
- B. Giữ cờ, mặc định bật, chỉ production từ chối khởi động khi cờ tắt: môi trường Development và E2E vẫn tắt được để chạy nhanh
- X. Other (please specify)

[Answer]: A. Bỏ hẳn cờ và đường chỉ-mật-khẩu: login luôn trả verify hoặc setup, mọi môi trường bắt buộc 2FA, test và E2E của U1 chuyển sang đi qua bước 2

## Q2. [Định dạng mã khôi phục] (câu hỏi mở OQ0 của requirements) Mã khôi phục trông thế nào

- A. 10 ký tự gồm chữ in hoa và số bỏ các ký tự dễ nhầm (không có 0/O, 1/I/L), chia hai nhóm 5 ký tự, ví dụ `K7M4Q-XR2TD` (khoảng 50 bit ngẫu nhiên); khi nhập không phân biệt hoa thường và bỏ qua dấu gạch hoặc khoảng trắng; lưu SHA-256
- B. 16 ký tự hex chia bốn nhóm 4 ký tự, ví dụ `3f9a-01bc-77d2-e480` (64 bit); khi nhập bỏ qua dấu gạch; lưu SHA-256
- X. Other (please specify)

[Answer]: A. 10 ký tự, hai nhóm 5, bỏ ký tự dễ nhầm; nhập không phân biệt hoa thường và bỏ dấu gạch hoặc khoảng trắng; lưu SHA-256

## Q3. [E2E cho TOTP] Test E2E lấy khóa TOTP cố định bằng cách nào

Team practices yêu cầu E2E dùng khóa TOTP cố định trong môi trường test. Thiết lập 2FA bình thường sinh khóa ngẫu nhiên mới mỗi lần.

- A. E2E tự thiết lập 2FA qua giao diện thật: đọc khóa nhập tay hiện trên màn thiết lập, tính mã bằng một hàm TOTP nhỏ trong mã test, lưu lại khóa vào thư mục test để các test sau đăng nhập. Không thêm đường nào vào backend chỉ để phục vụ test
- B. Thêm biến `ADMIN_SEED_TOTP_SECRET` cho lệnh `seed-admin` chỉ có tác dụng ở môi trường E2E (production từ chối), để tài khoản E2E có 2FA với khóa cố định ngay từ đầu; thêm đường vào backend dành riêng cho test
- X. Other (please specify)

[Answer]: A. E2E tự thiết lập 2FA qua giao diện thật và tự tính mã TOTP; không thêm đường backend cho test

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
