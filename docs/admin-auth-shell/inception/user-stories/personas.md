# Personas – Đăng nhập admin và khung admin (U4)

Nguồn: `requirements.md` (FR1–FR11), `business-overview.md`, `component-inventory.md`, và quyết định [Q1] trong `user-stories-questions.md` (hai persona).

## Xếp hạng ưu tiên

- P1 Chủ site (trình duyệt): người dùng chính của U4; mọi story về đăng nhập, 2FA, phiên và khung admin phục vụ họ.
- P2 Người vận hành VPS: cùng một người nhưng ở ngữ cảnh dòng lệnh; phục vụ lệnh seed và reset 2FA, là đường duy nhất khôi phục khi mất mọi thứ.

## P1 – Chủ site ("Tiến Anh", trên trình duyệt)

- **Vai trò**: admin duy nhất của portfolio; cập nhật nội dung qua admin.
- **Mục tiêu**: đăng nhập nhanh và an toàn, biết mình còn bao nhiêu mã khôi phục, không bị khóa ngoài ý muốn, dùng được bằng tiếng Việt hoặc tiếng Anh.
- **Nỗi đau**: lo mất thiết bị 2FA và hết mã khôi phục; bị khóa mà không biết khi nào mở; phiên hết hạn đột ngột.
- **Ngữ cảnh**: laptop, ưu tiên desktop; làm việc dưới 5 giờ mỗi tuần nên không muốn quy trình rườm rà.

## P2 – Người vận hành VPS ("Tiến Anh", trên VPS)

- **Vai trò**: cùng một người, chạy lệnh trên VPS Ubuntu dùng chung với Odoo `odoo-school`.
- **Mục tiêu**: tạo tài khoản admin lần đầu, đổi mật khẩu, và đặt lại 2FA khi mất thiết bị, bằng một lệnh rõ ràng và không ảnh hưởng dịch vụ khác.
- **Nỗi đau**: lệnh làm lộ bí mật vào log hoặc lịch sử shell; lệnh chạy nhầm làm hỏng dữ liệu hay dịch vụ khác.
- **Ngữ cảnh**: SSH qua Cloudflare Access, Docker Compose tại `/opt/portfolio`, bí mật nằm trong `.env` quyền 600.
