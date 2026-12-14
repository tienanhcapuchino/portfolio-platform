# Logical Components – u6-admin-content

Đầu vào: `components.md` (PublicSite, AdminApp, Content, CacheRefresh, Media, Identity) và năm tài liệu thiết kế cùng thư mục. Đây là cầu nối sang Infrastructure Design: nơi mỗi mẫu NFR áp dụng và phạm vi hỏng hóc.

| Thành phần logic | Nơi chạy | Mẫu NFR áp dụng | Miền hỏng hóc và phạm vi ảnh hưởng |
|---|---|---|---|
| Content (Markdig, kiểm tra thành phần, làm sạch, giao dịch ghi) | Image `api` | D-P3, D-P4, D-S2, D-S7, D-C6, D-R2, D-R6 | Hỏng thì ghi nội dung và xem trước ngừng; trang công khai vẫn phục vụ từ bộ nhớ đệm |
| Bộ giới hạn tần suất và đồng thời | Image `api` (bộ nhớ) | D-S8, D-C4 | Mất khi khởi động lại; chấp nhận được (một người dùng) |
| CacheRefresh (gửi tín hiệu sau commit, thử 3 lần) | Image `api`, tiến trình nền ngắn | D-P1, D-R7, D-R8 | Mất tín hiệu thì web tự đúng lại sau 60 giây |
| Tuyến làm mới và dựng Markdown công khai (ba thành phần) | Image `web` | D-P2, D-P6, D-S2, D-S4 | Hỏng thì trang công khai lỗi; không ảnh hưởng admin |
| Middleware CSP nonce và tuyến báo cáo CSP | Image `web` | D-S4, D-O8 | Cấu hình sai làm vỡ trang web: giảm bằng E2E mọi trang chính |
| Admin (khung xem trước sandbox, bản giữ trình duyệt, danh sách phân trang) | Image `admin` (nginx tĩnh) | D-S3, D-S4, D-S9, D-P10 | Hỏng thì chủ site không sửa được; site công khai vẫn chạy |
| Cơ sở dữ liệu PostgreSQL (cột và chỉ mục mới) | Máy chủ dùng chung | D-R1, D-C3 | Dùng chung với các Unit trước; migration cộng thêm |
| Kho ảnh RustFS và chỗ dùng ảnh | Dịch vụ Compose hiện có | D-C6, D-R6 | U6 chỉ ghi dòng chỗ dùng ảnh, không đổi kho ảnh |
| Seq (nhật ký có cấu trúc) | Dịch vụ Compose hiện có | D-O1 đến D-O9 | Mất Seq không ảnh hưởng ghi nội dung |

## Tài nguyên dùng chung cần chú ý

- PostgreSQL và bộ nhớ của container `api` được dùng chung với U1 đến U5; bộ dựng Markdown là điểm tiêu thụ bộ nhớ mới, nên bị chặn bằng D-C4.
- Odoo `odoo-school` trên VPS dùng chung không bị ảnh hưởng: U6 không đổi mạng, cổng hay tài nguyên ngoài các dịch vụ của portfolio.

## Sources

- `inception/domain-design/components.md`
- `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md` (cùng thư mục)

## Assumptions & Open Questions

None.
