## Mandated

- ALWAYS cấp khóa mã hóa TOTP, khóa ký cookie và mật khẩu admin ban đầu qua biến môi trường như mọi bí mật khác.

## Forbidden

- NEVER ghi khóa mã hóa TOTP, khóa ký cookie hoặc mật khẩu admin ban đầu vào repository, ảnh Docker hay cơ sở dữ liệu ở dạng rõ.
- NEVER ghi mật khẩu, mã TOTP, mã khôi phục, mã phiên hoặc cookie vào log, audit hay Seq.
