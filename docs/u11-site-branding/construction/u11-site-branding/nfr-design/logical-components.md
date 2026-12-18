# Logical Components – u11-site-branding

Đầu vào: `components.md` (Branding, PublicSite, AdminApp, Media, CacheRefresh, Identity) và năm tài liệu thiết kế cùng thư mục. Đây là cầu nối sang Infrastructure Design: nơi mỗi mẫu NFR áp dụng và phạm vi hỏng hóc.

| Thành phần logic | Nơi chạy | Mẫu NFR áp dụng | Miền hỏng hóc và phạm vi ảnh hưởng |
|---|---|---|---|
| Branding (kiểm tra, giao dịch ghi, DTO công khai, đọc kích thước ảnh) | Image `api` | D-P5, D-P6, D-S1 đến D-S4, D-S10, D-C1, D-C3, D-R9 | Hỏng thì lưu và đọc cài đặt ngừng; Public site dùng mặc định, trang Admin vẫn chạy |
| Bộ giới hạn tần suất `public-read` | Image `api` (bộ nhớ) | D-S7 | Mất khi khởi động lại; chấp nhận được |
| CacheRefresh (tín hiệu sau commit, thử 3 lần) | Image `api`, tiến trình nền ngắn | D-P1, D-R4, D-R5 | Mất tín hiệu thì web tự đúng lại sau 60 giây |
| Lớp đọc cài đặt và theme ở `<html>` (layout gốc) | Image `web` | D-P2, D-P3, D-P7, D-R1, D-R2, D-O3 | Hỏng thì Public site dùng mặc định; không ảnh hưởng admin |
| Gói token và bộ kiểm tra tương phản | Mã dùng chung `packages/design-tokens` | D-P7, D-S6, D-C4 | Kiểm tra đỏ chặn `verify.ps1`, không ảnh hưởng chạy thật |
| Admin (A7, khung, trang đăng nhập) | Image `admin` (nginx tĩnh) | D-P4, D-P9, D-R3, D-S3, D-S11 | Hỏng thì chủ site không đổi được cài đặt; site công khai vẫn chạy |
| Route 4 của Cloudflare Tunnel (`public/branding`) | Cloudflare | D-R3, D-R10 | Thiếu route thì trang đăng nhập Admin dùng mặc định; đăng nhập vẫn chạy |
| Cơ sở dữ liệu PostgreSQL (bảng `site_settings`) | Máy chủ dùng chung | D-C1, D-R6, D-R7 | Migration cộng thêm, dùng chung với các Unit trước |
| Kho ảnh RustFS và chỗ dùng ảnh | Dịch vụ Compose hiện có | D-S4, D-R7, D-R9 | U11 chỉ ghi dòng đăng ký ảnh, không đổi kho ảnh |
| Seq (nhật ký có cấu trúc) | Dịch vụ Compose hiện có | D-O1 đến D-O8 | Mất Seq không ảnh hưởng lưu cài đặt |

## Tài nguyên dùng chung cần chú ý

- Chính sách giới hạn tần suất `public-read` dùng chung với các endpoint công khai khác; endpoint mới tính vào cùng bộ đếm Shared theo địa chỉ client qua Tunnel.
- Bảng chỗ dùng ảnh dùng chung với Content; thứ tự khóa theo D-R9.

## Sources

- `components.md` (Branding, PublicSite, AdminApp); năm tài liệu thiết kế cùng thư mục

## Assumptions & Open Questions

None.
