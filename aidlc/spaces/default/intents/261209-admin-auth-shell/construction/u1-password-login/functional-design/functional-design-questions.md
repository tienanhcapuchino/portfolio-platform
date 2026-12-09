# Functional Design – u1-password-login – câu hỏi

Phạm vi U1 (walking skeleton): lệnh seed tài khoản, đăng nhập bằng mật khẩu (cờ `TwoFactorRequired` tắt nên đúng mật khẩu tạo phiên ngay), phiên trong PostgreSQL, đăng xuất, màn L1, trang chủ tối thiểu, cơ chế song ngữ VI/EN. Phần đã chốt ở các bước trước không hỏi lại: phiên 8 giờ idle và 7 ngày tối đa, mã phiên ngẫu nhiên chỉ lưu hash, cookie `pf_session` `HttpOnly`/`Secure`/`SameSite=Strict`, CSRF bằng header `X-Portfolio-Admin` và kiểm tra `Origin`, email không phân biệt hoa thường, lỗi chung `invalid_credentials` (băm giả khi email không tồn tại), seed từ chối email thứ hai. Định dạng mã khôi phục thuộc U2 nên chốt ở Functional Design của U2.

## Q1. [Băm mật khẩu] Dùng thuật toán băm nào

- A. PBKDF2-HMAC-SHA512 có sẵn trong .NET, salt ngẫu nhiên 16 byte, ít nhất 210.000 vòng (khuyến nghị của OWASP), số vòng đặt trong cấu hình và lưu kèm hash để nâng được sau này; không thêm thư viện
- B. Argon2id qua một gói NuGet bên thứ ba (mạnh hơn trước phần cứng chuyên dụng, nhưng thêm một phụ thuộc cần theo dõi bản vá)
- X. Other (please specify)

[Answer]: A. PBKDF2-HMAC-SHA512 có sẵn trong .NET, salt 16 byte, ít nhất 210.000 vòng, số vòng lưu kèm hash

## Q2. [Chính sách mật khẩu của lệnh seed] Mật khẩu khởi tạo phải đạt gì

- A. Tối thiểu 12 ký tự, không có luật thành phần; ngắn hơn thì lệnh dừng với mã thoát 2 và không ghi gì
- B. Tối thiểu 16 ký tự, không có luật thành phần
- C. Chỉ cần không rỗng (chủ site tự chịu trách nhiệm độ mạnh)
- X. Other (please specify)

[Answer]: C. Chỉ cần không rỗng (chủ site tự chịu trách nhiệm độ mạnh)

## Q3. [Song ngữ VI/EN] Cơ chế dịch trong admin

- A. Từ điển tự viết rất nhỏ (hai tệp khóa → chữ, một hook), không thêm thư viện; đủ cho hai ngôn ngữ và thông báo theo mã lỗi
- B. Thư viện i18next + react-i18next (có sẵn số nhiều, nội suy, tách tệp), thêm phụ thuộc và dung lượng bundle
- X. Other (please specify)

[Answer]: A. Từ điển tự viết rất nhỏ, không thêm thư viện

## Q4. [Nhiều phiên] Một tài khoản có bao nhiêu phiên cùng lúc

- A. Cho phép nhiều phiên đồng thời (máy tính và điện thoại cùng đăng nhập); đăng xuất chỉ hủy phiên hiện tại
- B. Chỉ một phiên: đăng nhập mới hủy mọi phiên cũ
- X. Other (please specify)

[Answer]: A. Cho phép nhiều phiên đồng thời; đăng xuất chỉ hủy phiên hiện tại

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
