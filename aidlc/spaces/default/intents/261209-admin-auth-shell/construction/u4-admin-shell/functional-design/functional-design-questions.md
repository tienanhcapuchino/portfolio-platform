# Functional Design – u4-admin-shell – câu hỏi

Đã chốt từ các tài liệu đã duyệt (không hỏi lại): sidebar có 8 mục mờ (`aria-disabled`, chữ "Sắp có" cho trình đọc màn hình, không nằm trong thứ tự Tab) và mục Đăng xuất bấm được; khối trạng thái bảo mật chỉ hiển thị (2FA đã bật, số mã khôi phục còn lại) từ endpoint `session` của U2; cảnh báo ≤ 2 mã không đóng được ở mọi trang; nút ngôn ngữ nhớ lựa chọn và mặc định theo trình duyệt (U1); phiên hết 8 giờ không hoạt động hoặc 7 ngày; hết phiên thì về L1 kèm thông báo và sau khi đăng nhập lại vào trang chủ (AC4.1.2); ngăn kéo dưới 1024 px không cam kết kiểm thử; không thêm dịch vụ hay bảng. Bốn điểm cần bạn quyết:

## Q1. [Phạm vi hai mục Could] Có làm nút sáng/tối và nhắc "Còn N mã" không

Hai mục này là Could (AC5.1.4 và US5.2). Làm cả hai thêm khoảng một thành phần giao diện mỗi mục, có test và i18n.

- A. Làm cả hai: nút sáng/tối (mặc định theo hệ điều hành, nhớ lựa chọn) và nhắc "Còn N mã" đóng được sau khi dùng mã khôi phục, đúng mô tả của Unit
- B. Chỉ làm nhắc "Còn N mã" (liên quan bảo mật); hoãn nút sáng/tối sang Unit sau
- C. Chỉ làm nút sáng/tối; hoãn nhắc "Còn N mã"
- X. Other (please specify)

[Answer]: A. Làm cả hai: nút sáng/tối (mặc định theo hệ điều hành, nhớ lựa chọn) và nhắc "Còn N mã" đóng được.

## Q2. [Nơi nhớ trạng thái đã đóng nhắc "Còn N mã"] Lưu ở đâu để "không hiện lại trong cùng phiên" (AC5.2.2)

Chỉ áp dụng nếu Q1 có nhắc "Còn N mã". Cảnh báo ≤ 2 mã vẫn luôn hiện.

- A. Trình duyệt (`sessionStorage`): không cần thay đổi API hay CSDL; hết khi đóng tab, đúng với "trong cùng phiên" ở mức thực tế, nhưng tải lại tab vẫn nhớ
- B. Máy chủ: thêm một cột cờ vào `admin_session` (migration cộng thêm) để nhớ chính xác theo phiên và kể cả khi mở tab khác; trái với ghi chú "không thêm bảng" ở mức cột, và phải đổi API `session`
- X. Other (please specify)

[Answer]: A. Trình duyệt (sessionStorage); không đổi API hay CSDL.

## Q3. [Phát hiện phiên hết hạn] Admin biết phiên đã hết lúc nào

Hiện tại admin chỉ biết khi một lời gọi API trả `session_expired` hoặc `unauthenticated` (AC4.1.2). Trang chủ gần như không gọi API sau khi tải, nên một tab để mở lâu vẫn hiện như còn đăng nhập.

- A. Chỉ khi gọi API và khi tab được chú ý lại (sự kiện `visibilitychange` gọi lại `session` một lần): không có thăm dò nền, không tốn tài nguyên, đủ cho một người dùng
- B. Thăm dò định kỳ `session` (ví dụ mỗi 5 phút khi tab đang hiện): phát hiện hết phiên sớm hơn nhưng thêm tải đều đặn lên API và tính vào "hoạt động" của phiên (làm phiên không bao giờ hết vì không hoạt động)
- X. Other (please specify)

[Answer]: A. Chỉ khi gọi API và khi tab được chú ý lại (visibilitychange gọi lại session một lần); không thăm dò nền.

## Q4. [Nội dung cảnh báo ≤ 2 mã] Cảnh báo có hướng dẫn cách lấy lại mã không

Hiện không có màn hình tạo lại mã khôi phục trong admin (ngoài phạm vi Unit này); chỉ `reset-admin-2fa` trên VPS xóa 2FA rồi thiết lập lại và có mười mã mới.

- A. Cảnh báo nêu số mã còn lại và một câu hướng dẫn: muốn có mã mới thì chạy `reset-admin-2fa` trên VPS rồi thiết lập lại 2FA (không đưa lệnh đầy đủ vào giao diện)
- B. Cảnh báo chỉ nêu số mã còn lại, không có hướng dẫn: gọn, nhưng chủ site phải tự nhớ cách xử lý
- X. Other (please specify)

[Answer]: A. Có một câu hướng dẫn: chạy reset-admin-2fa trên VPS rồi thiết lập lại 2FA.

## Q5. [Thay đổi sau khi mở lại, cơ chế xác minh bot] Dịch vụ nào cho trang đăng nhập admin

Chủ dự án yêu cầu thêm xác minh bot chống spam cho trang đăng nhập admin (sau khi đã qua NFR Requirements).

- A. Cloudflare Turnstile
- B. Tự làm (honeypot hoặc proof-of-work)
- X. Other (please specify)

[Answer]: A. Cloudflare Turnstile.

## Q6. [Phạm vi trong luồng] Áp dụng ở đâu

- A. Chỉ bước 1 (email và mật khẩu); bước 2 và thiết lập 2FA đã cần vé hợp lệ
- B. Cả năm endpoint đăng nhập
- X. Other (please specify)

[Answer]: A. Chỉ bước 1.

## Q7. [Khi không xác minh được] Hành vi khi token sai, hết hạn hoặc Cloudflare không phản hồi

- A. Từ chối (`403 turnstile_failed`, đã có trong hợp đồng), báo lỗi dịch được và cho thử lại
- B. Cho qua khi Cloudflare không phản hồi
- X. Other (please specify)

[Answer]: A. Từ chối, báo lỗi dịch được và cho thử lại (fail-closed).

## Q8. [Đặt ở đâu] Thuộc U4 hay Unit riêng

- A. Thêm vào U4 (mở lại Functional Design)
- B. Unit mới U5 sau U4
- X. Other (please specify)

[Answer]: A. Thêm vào U4.

## Consolidated Summary Confirmation

- Looks correct
- Request changes


[Answer]: Looks correct
