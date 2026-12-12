# Security Requirements – u5-media

Đầu vào: `functional-spec.md`, `rules.md` (BR1.1, BR1.7), `requirements.md` (NFR6, NFR15), `contract-summary.md`, `technology-stack.md` và dự án rules trong `project.md`.

| ID | Yêu cầu | Nguồn |
|---|---|---|
| NFR6.1 | Mọi endpoint tải, xóa, đặt và gỡ ảnh bìa, sửa alt chỉ dành cho quản trị đã đăng nhập; thao tác ghi yêu cầu `X-Portfolio-Admin: 1` và `Origin` đúng; người khác bị từ chối và không có thay đổi | BR1.7, contract-summary |
| NFR6.2 | Loại ảnh xác định bằng nội dung file; SVG và loại khác bị từ chối; không phục vụ tệp gốc | BR1.1, BR1.5 |
| NFR6.3 | Khóa truy cập RustFS cấp qua biến môi trường, file `.env` quyền 600 hoặc GitHub Environments; không ghi vào repo, ảnh Docker hay log | project.md (Forbidden, Mandated) |
| NFR6.4 | RustFS không publish port; chỉ truy cập qua mạng nội bộ Compose và hostname media qua Cloudflare Tunnel; console quản trị của RustFS không để lộ ra ngoài | project.md |
| NFR6.5 | Xóa mọi thông tin ẩn (EXIF, gồm vị trí chụp) khỏi ảnh khi xử lý | BR1.4 |
| NFR6.6 | Tên file gốc được làm sạch trước khi lưu và hiển thị; khóa lưu trữ không lộ ra giao diện; log không chứa cookie, khóa hay nội dung ảnh | BR1.5 |
| NFR15.1 | CSP `img-src` của web cho phép đúng nguồn ảnh media (hostname hoặc cùng origin), không nới nguồn thừa | NFR15, C16 |

## Mối đe dọa chính

| Mối đe dọa | Biện pháp |
|---|---|
| Tệp độc hại giả dạng ảnh, SVG chứa script | Kiểm tra nội dung, chỉ phục vụ WebP đã mã hóa lại |
| Ảnh phình bộ nhớ (zip-bomb ảnh) | Giới hạn điểm ảnh và số ảnh đồng thời (NFR13.2) |
| Lộ vị trí qua EXIF | NFR6.5 |
| Lạm dụng tải lên | Chỉ quản trị, giới hạn 5 MB |

## Sources

- `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md`, `technology-stack.md`

## Assumptions & Open Questions

None.
