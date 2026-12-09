# Intent Statement – trang admin (đăng nhập và khung quản trị)

## Problem Statement

- Chủ site chưa có cách đăng nhập an toàn vào khu quản trị để sau này sửa nội dung, tải media và đọc tin nhắn. [Q1]
- Nội dung site hiện chỉ nạp được bằng lệnh chạy tay, không có công cụ quản trị. [Q2]

## Target Customer

- Người dùng là chủ site hiện tại, với một tài khoản admin. [Q2]
- Nỗi đau của họ là không có công cụ quản trị, chỉ có lệnh chạy tay. [Q2]

## Success Metrics

- Chủ site đăng nhập bằng mật khẩu và mã TOTP, vào được khung quản trị qua Cloudflare Access trên production và đăng xuất được. [Q3]
- Kiểm thử xanh và `verify.ps1` xanh. [Q3]
- Đăng nhập sai 5 lần thì tài khoản bị khóa 60 phút. [Q3]

## Initiative Trigger

- Site đã chạy production và cần màn quản trị trước khi làm form liên hệ (U8), vì form cần màn Tin nhắn để đọc thư. [Q4]

## Initial Scope Signal

- Phạm vi quy trình (workflow-selected): `feature`. [scope]
- Ranh giới sản phẩm bản đầu (người dùng xác nhận): không làm quản lý nội dung (hồ sơ, dự án, bài viết), media, form liên hệ và Turnstile, blog, thống kê; chỉ có đăng nhập, 2FA, mã khôi phục, khung giao diện admin. [Q7]

## Assumptions & Open Questions

- Việc thêm người dùng khác sau này nằm ngoài bản đầu, vì bản đầu chỉ có một tài khoản admin. [assumption]
- Quy tắc khóa "sai 5 lần, khóa 60 phút" có thể khác quyết định khóa tăng dần trong ADR-004 của tài liệu cũ; cần chốt ở các giai đoạn thiết kế. [assumption]
