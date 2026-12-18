# Scalability Design – u11-site-branding

Đầu vào: `nfr-requirements/scalability-requirements.md`, `functional-design/entities.md` và `rules.md`. U11 chạy trên một VPS dùng chung, một bản API, một quản trị viên; mở rộng ở đây nghĩa là chịu được lượt đọc công khai.

## Quyết định thiết kế

| ID | Giải pháp | Đáp ứng | Lý do |
|---|---|---|---|
| D-C1 | Một bản ghi `SiteSettings` với khóa chính cố định và ràng buộc kiểm tra ở cơ sở dữ liệu để không thể có bản ghi thứ hai; tối đa 8 dòng đăng ký ảnh | NFR22.5 | Quy mô cố định, không cần chỉ mục thêm |
| D-C2 | Giảm lượt chạm cơ sở dữ liệu bằng hai lớp cache: dữ liệu web 60 giây theo thẻ (lưới an toàn tối đa 5 phút) và `max-age=60` cho lượt qua Tunnel | NFR22.6 | Số lượt chạm nhỏ hơn nhiều số lượt xem trang |
| D-C3 | Hai tab ghi song song được tuần tự hóa bằng khóa phiên bản; lần sau nhận 409 | NFR22.7 | Không cần khóa phân tán |
| D-C4 | Năm theme là hằng trong mã; thêm theme là thay đổi mã kèm kiểm tra tương phản | NFR22.8 | Theme không phải dữ liệu |

## Cách tăng khi vượt quy mô

- Lượt đọc công khai tăng mạnh: tăng `max-age` của API; không để Cloudflare cache C11 nếu không có purge theo lần lưu; ngoài U11.
- Nhiều quản trị viên hoặc nhiều site: thuộc thiết kế khác.

## Sources

- `nfr-requirements/scalability-requirements.md`; `functional-design/entities.md`, `rules.md` (BR21.1, BR22.5, BR24.1)

## Assumptions & Open Questions

None.
