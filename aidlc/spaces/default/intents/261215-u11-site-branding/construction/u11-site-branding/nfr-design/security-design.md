# Security Design – u11-site-branding

Đầu vào: `nfr-requirements/security-requirements.md`, `tech-stack-decisions.md`, `functional-design/rules.md`, `contract-summary.md`; mã hiện có (`RateLimitingRegistration`, CSP của web và admin: `img-src 'self' data:`); `project.md` (các điều NEVER).

## Quyết định thiết kế

| ID | Giải pháp | Đáp ứng | Lý do |
|---|---|---|---|
| D-S1 | Nhóm endpoint `/api/admin/branding` dùng chính sách RequireAdmin và bộ lọc yêu cầu admin hiện có (header `X-Portfolio-Admin` và Origin); thiếu quyền 401, header hoặc Origin sai 403 | NFR23.2 | Dùng lại cơ chế của U2 đến U6, không thêm đường xác thực |
| D-S2 | Đọc công khai trả một DTO riêng dựng từ cài đặt (chiếu thủ công từng trường hiển thị), không tuần tự hóa thực thể; kiểm thử hợp đồng so khớp lược đồ và khẳng định không có trường ngoài lược đồ | NFR23.3 | Thêm cột nội bộ sau này không tự lộ ra ngoài |
| D-S3 | Văn bản thuần: web và admin hiển thị tên site và bản quyền như nút văn bản của React (thoát mặc định), không dùng cơ chế chèn HTML thô; máy chủ từ chối ký tự điều khiển; test E2E với chuỗi tấn công | NFR23.4 | Chặn XSS lưu trữ từ gốc |
| D-S4 | Cài đặt chỉ lưu mã ảnh; đường dẫn công khai do máy chủ dựng từ Media (`/api/public/media/{id}.webp`); không có trường nhận địa chỉ ảnh; Media đã từ chối SVG | NFR23.5 | Không gọi bên thứ ba, không script qua ảnh |
| D-S5 | Không đổi CSP của hai site; logo và favicon cùng nguồn gốc (`'self'`); thêm test tiêu đề CSP | NFR23.6 | Không nới lỏng bảo mật |
| D-S6 | Theme là enum đóng ở backend (kiểm tra `invalid_theme`) và là hằng trong gói token ở frontend; CSS chỉ sinh từ hằng, không từ dữ liệu người dùng | NFR23.7 | Không đường nào để chèn CSS |
| D-S7 | Dùng chính sách `public-read` hiện có (Shared, `TrustedProxyOnly`, 120 mỗi phút mỗi địa chỉ qua cloudflared). Hạn mức chỉ áp cho lượt qua Tunnel (trang đăng nhập Admin); lời gọi nội bộ của Public site không bị giới hạn nhưng được bảo vệ bằng cache và thời hạn chờ. Test hạn mức dùng proxy tin cậy giả | NFR23.8 | Không thêm chính sách; nêu đúng phạm vi bảo vệ |
| D-S8 | Lưu cần `If-Match`; biểu mẫu vô hiệu nút Lưu khi đang lưu và gửi đúng một yêu cầu | NFR23.9 | Chống ghi đè và ghi lặp |
| D-S9 | Không có bí mật trong cài đặt; sự kiện log chỉ có thao tác, version, kết quả, nhóm đổi; không log nội dung chuỗi người dùng; quét log trong E2E | NFR23.10, NFR6.3 | Theo project.md |
| D-S10 | Lỗi trả `application/problem+json` qua bộ ghi lỗi hiện có; không lộ chi tiết nội bộ | NFR23.11 | Nhất quán với các Unit trước |
| D-S11 | Trang đăng nhập Admin gọi C11 bằng `fetch(..., { credentials: 'omit' })` và test khẳng định không có header `Cookie` | NFR23.12 | Trang chưa đăng nhập không mang thông tin phiên |

## Bảng mối đe dọa đối chiếu

| Mối đe dọa | Biện pháp thiết kế |
|---|---|
| XSS lưu trữ qua tên site, bản quyền | D-S3 |
| Ảnh ngoài hoặc SVG chứa script | D-S4, D-S5 |
| CSRF ghi cài đặt | D-S1 |
| Quá tải qua endpoint công khai | D-S7 (đường Tunnel); cache và thời hạn chờ (đường nội bộ) |
| Ghi đè bản cũ | D-S8 |
| Lộ dữ liệu nội bộ qua phản hồi công khai | D-S2 |
| CSS tùy ý qua theme | D-S6 |

## Sources

- `nfr-requirements/security-requirements.md`; `functional-design/rules.md` (BR21.1, BR21.2, BR22.6, BR24.1, BR24.4, BR25.4, BR26.5); `contract-summary.md`
- `aidlc/spaces/default/memory/project.md` (các điều NEVER)

## Assumptions & Open Questions

None.
