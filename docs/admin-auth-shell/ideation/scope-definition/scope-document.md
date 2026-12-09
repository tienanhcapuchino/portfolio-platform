# Scope Document – trang admin (U4)

Nguồn: `intent-statement.md` (intent-capture) và `scope-definition-questions.md`. Giai đoạn feasibility được bỏ qua nên không có `feasibility-assessment` và `constraint-register`; ràng buộc kỹ thuật lấy từ `docs/technical-environment.md`.

## Trong phạm vi (bản đầu)

- Đăng nhập admin bằng mật khẩu. (Q1)
- TOTP 2FA và 10 mã khôi phục. (Q1)
- Khóa đăng nhập sai: sai 5 lần thì khóa 60 phút (từ intent-statement). (Q1)
- Phiên đăng nhập và đăng xuất. (Q1)
- Khung giao diện admin có điều hướng trống cho các màn của Unit sau. (Q1)
- Tất cả các mục trên đều bắt buộc cho bản đầu. (Q2)

## Ngoài phạm vi (bản đầu)

- Quản lý nội dung, media, form liên hệ và Turnstile, blog, thống kê (xác nhận ở intent-statement, Q7 của intent-capture).

## Thứ tự và phụ thuộc

- Làm theo thứ tự phụ thuộc, bảo mật trước: tài khoản và mật khẩu, rồi TOTP và mã khôi phục, rồi khóa đăng nhập và phiên, rồi khung giao diện admin. (Q3)
- Hạn chót: không có hạn cứng; làm trước U8 (form liên hệ). (Q4)

## Assumptions & Open Questions

None.
