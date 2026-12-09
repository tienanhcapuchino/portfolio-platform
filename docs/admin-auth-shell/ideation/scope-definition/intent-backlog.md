# Intent Backlog – trang admin (U4)

Nguồn: `intent-statement.md` và `scope-document.md`. Tất cả mục đều Must (Q2). Thứ tự theo phụ thuộc, bảo mật trước (Q3). Không dùng WSJF vì mọi mục bắt buộc và có một người quyết định.

| # | Mục (proto-Unit) | Ưu tiên | Phụ thuộc |
| --- | --- | --- | --- |
| 1 | Tài khoản admin và đăng nhập bằng mật khẩu (seed bằng biến môi trường) | Must | – |
| 2 | TOTP 2FA và 10 mã khôi phục | Must | 1 |
| 3 | Khóa đăng nhập sai (5 lần, 60 phút) và phiên, đăng xuất | Must | 1, 2 |
| 4 | Khung giao diện admin có điều hướng trống | Must | 3 |

## Value stream (rút gọn)

Chủ site mở trang admin (qua Cloudflare Access) → nhập mật khẩu → nhập mã TOTP → vào khung quản trị → đăng xuất.

## Assumptions & Open Questions

None.
