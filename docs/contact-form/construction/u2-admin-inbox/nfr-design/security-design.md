# Security Design – u2-admin-inbox

Đầu vào: `security-requirements.md`, `functional-spec.md`, `contract-summary.md` C2.

| Quyết định | Thiết kế | Yêu cầu |
|---|---|---|
| Bảo vệ endpoint | Đặt các endpoint inbox trong nhóm admin hiện có, nên nhận cùng chính sách `RequireAdmin`, bộ lọc chống CSRF và giới hạn body 4 KB. Thao tác đánh dấu và xóa không nhận body | NFR1.2, NFR1.3 |
| Hình dạng phản hồi | Chỉ chiếu ra các trường của hợp đồng C2; truy vấn không đọc hash IP và salt | NFR1.4 |
| Chống XSS | Màn hình đưa tên, email, nội dung vào cây giao diện dưới dạng chuỗi; không dùng chèn HTML thô hay trình dựng markdown; giữ xuống dòng bằng kiểu hiển thị | NFR1.5 |
| Dữ liệu ở trình duyệt | Chỉ giữ trong bộ nhớ của trang; không ghi vào kho bền; URL chỉ có số trang và mã tin | NFR1.6 |
| Log | Không đưa đối tượng tin hay trường của nó vào log; lỗi chỉ ghi loại lỗi và SQLSTATE | NFR1.1, NFR1.8 |
| Dữ liệu mẫu E2E | Mở rộng lệnh `seed-sample` hiện có để tạo tin giả. Lệnh này đã từ chối chạy ngoài `Development`, `Testing`, `E2E`; không thêm endpoint hay cờ cấu hình mới | NFR1.7 |

Diễn giải NFR1.7: lệnh `seed-sample` có trong image (E2E chạy trên chính image sẽ deploy) nhưng từ chối chạy ở production; yêu cầu "không có cờ seed" được hiểu là không có cách nào tạo tin mẫu ở production. Cần một test chứng minh lệnh bị từ chối ở production.

## Phiên hết hạn

Lớp gọi API của màn Tin nhắn cần một lối công khai của khung xác thực để kết thúc phiên khi nhận 401, thay vì chỉ kiểm tra lại có thể bị bỏ qua do giãn cách. Unit này thêm lối đó vào khung xác thực hiện có; lỗi 5xx không được dùng lối này.

## Sources

- `security-requirements.md`; mã nhóm admin và lệnh `seed-sample` hiện có.

## Assumptions & Open Questions

None.
