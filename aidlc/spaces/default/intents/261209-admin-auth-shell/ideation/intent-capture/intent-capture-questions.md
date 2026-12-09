# Intent Capture – câu hỏi

## Sources

- [desc] Initial description: "chuyển sang làm admin page (U4 u4-auth-admin-shell: đăng nhập admin, TOTP 2FA, khung quản trị) cho portfolio-platform; work mới scope feature"
- [scope] Workflow-selected scope: `feature`.

## Q1. [Sản phẩm] Vấn đề kinh doanh cần giải quyết là gì?
Ngữ cảnh: site portfolio đã chạy production (08/12/2026), nội dung hiện chỉ nạp được bằng lệnh `seed-cv` chạy tay trên VPS.

- A. Chủ site chưa có cách đăng nhập an toàn vào khu quản trị để sau này sửa nội dung, tải media, đọc tin nhắn
- B. Chủ site cần một khung quản trị trước, các màn quản lý cụ thể tính sau
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Chủ site chưa có cách đăng nhập an toàn vào khu quản trị để sau này sửa nội dung, tải media, đọc tin nhắn

## Q2. [Sản phẩm] Ai là người dùng và nỗi đau của họ?
- A. Chỉ chủ site (một tài khoản admin); nỗi đau là không có công cụ quản trị, chỉ có lệnh tay
- B. Có thêm người khác (nêu rõ)
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Chỉ chủ site hiện tại (một tài khoản admin); nỗi đau là không có công cụ quản trị, chỉ có lệnh tay. Sau này có thể thêm người khác vào

## Q3. [Sản phẩm] Thành công trông như thế nào, đo bằng gì?
- A. Chủ site đăng nhập bằng mật khẩu và mã TOTP, vào được khung quản trị qua Cloudflare Access trên production, đăng xuất được; kiểm thử xanh, `verify.ps1` xanh
- B. Như A, kèm mức bảo mật cụ thể phải đạt (nêu rõ, ví dụ khóa đăng nhập sau số lần sai)
- C. Not yet defined
- X. Other (please specify)

[Answer]: B. Như A, kèm mức bảo mật: đăng nhập sai 5 lần thì khóa 60 phút

## Q4. [Sản phẩm] Vì sao làm bây giờ?
- A. Site đã live và cần màn quản trị trước khi làm form liên hệ (U8), vì form cần màn Tin nhắn để đọc thư
- B. Lý do khác (nêu rõ)
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Site live và cần màn quản trị trước khi làm form liên hệ (U8), vì form cần màn Tin nhắn để đọc thư

## Q5. [Dự án] Ai quyết định phạm vi và ưu tiên, ai chỉ tác động?
- A. Chủ dự án quyết định tất cả; không có bên nào khác
- B. Có người tác động khác (nêu rõ)
- C. Not identified
- X. Other (please specify)

[Answer]: A. Chủ dự án quyết định tất cả; không có bên nào khác

## Q6. [Dự án] Có yêu cầu báo cáo hay trao đổi định kỳ không?
- A. Không; chủ dự án duyệt tại từng cổng của quy trình
- B. Có (nêu rõ tần suất và với ai)
- C. Not applicable
- X. Other (please specify)

[Answer]: A. Không; chủ dự án duyệt tại từng cổng của quy trình

## Q7. [Sản phẩm] Bản đầu tiên không làm gì?
Ngữ cảnh: phạm vi quy trình `feature` đã được chọn; câu này chỉ hỏi sản phẩm bản đầu không làm gì.

- A. Không làm quản lý nội dung (hồ sơ, dự án, bài viết), media, form liên hệ và Turnstile, blog, thống kê; chỉ có đăng nhập, 2FA, mã khôi phục, khung giao diện admin
- B. Danh sách loại trừ khác (nêu rõ)
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Không làm quản lý nội dung (hồ sơ, dự án, bài viết), media, form liên hệ và Turnstile, blog, thống kê; chỉ có đăng nhập, 2FA, mã khôi phục, khung giao diện admin

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct

## Assumption Confirmation

Các giả định đang ghi trong hai tài liệu:

- Việc thêm người dùng khác sau này nằm ngoài bản đầu, vì bản đầu chỉ có một tài khoản admin. [assumption]
- Quy tắc khóa "sai 5 lần, khóa 60 phút" có thể khác quyết định khóa tăng dần trong ADR-004 của tài liệu cũ; cần chốt ở các giai đoạn thiết kế. [assumption]
- Người dùng khác có thể được thêm sau này nhưng chưa được xác định vai trò hay quyền. [assumption]

- A. Accept assumptions
- B. Convert to follow-up questions

[Answer]: A. Accept assumptions
