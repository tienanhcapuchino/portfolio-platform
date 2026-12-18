# Scalability Requirements – u11-site-branding

Đầu vào: `functional-design/entities.md` và `rules.md`, `requirements.md` (NFR21 đến NFR23), `nfr-requirements-questions.md` ([Q3], [Q4]). U11 chạy trên một VPS dùng chung, một bản API, một quản trị viên; khối lượng đáng kể duy nhất là lượt đọc công khai.

| ID | Yêu cầu | Mục tiêu | Cách kiểm tra | Nguồn |
|---|---|---|---|---|
| NFR22.5 | Quy mô dữ liệu thiết kế cho | Đúng 1 bản ghi `SiteSettings`, tối đa 7 ảnh logo cộng 1 favicon cùng lúc, tối đa 8 dòng đăng ký chỗ dùng ảnh của cài đặt | Test ràng buộc một bản ghi | BR21.1, BR22.5 |
| NFR22.6 | Khối lượng đọc công khai | Mỗi trang Public site chưa cache và mỗi lần xem trang đăng nhập Admin gọi endpoint một lần; với bộ nhớ đệm 5 phút của web và `max-age=60` của API, số lượt chạm cơ sở dữ liệu nhỏ hơn nhiều số lượt xem trang | Đếm lượt gọi API trong test tải nhẹ | [Q3] |
| NFR22.7 | Đồng thời khi ghi | Một quản trị viên; hai tab ghi song song bị chặn bằng khóa phiên bản, lần sau nhận 409 | Test hai yêu cầu song song | BR21.1 |
| NFR22.8 | Số theme | Năm theme cố định trong mã; thêm theme là thay đổi mã và danh sách, không phải dữ liệu | Test danh sách theme và kiểm tra tương phản | BR24.1 |

## Cách tăng khi vượt quy mô

- Lượt đọc công khai tăng mạnh: tăng `max-age` của API; không để Cloudflare cache phản hồi C11 trừ khi có purge theo lần lưu, vì sẽ phá bảo đảm 10 giây; ngoài U11.
- Nhiều quản trị viên hoặc nhiều site: thuộc thiết kế khác; U11 giữ đúng một bản ghi.

## Sources

- `inception/requirements-analysis/requirements.md` (NFR21 đến NFR23)
- `functional-design/entities.md`, `rules.md` (BR21.1, BR22.5, BR24.1)
- `nfr-requirements-questions.md` ([Q3], [Q4])

## Assumptions & Open Questions

None.
