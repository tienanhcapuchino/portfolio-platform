# Domain Design – câu hỏi (trang admin U4)

Bối cảnh: hệ thống đã có Portfolio.Api, Application, Domain, Infrastructure, DbTools và admin (SPA tĩnh trên nginx). Chưa có user, thông tin xác thực hay phiên. Lần làm trước đã chốt ADR-005 (khôi phục 2FA bằng lệnh trên VPS) và có một component Identity; ADR-004 (khóa tăng dần) bị thay bằng khóa cố định 60 phút theo requirements. Các điểm đó được dùng lại; chỉ hỏi những chỗ còn mở (OQ1–OQ2 của requirements và hạn thiết lập 2FA).

## Q1. [Ranh giới] Admin gọi API cùng origin hay khác origin

CSP hiện tại của admin là `default-src 'self'` (không có `connect-src`), và test `container-files.test.ts` khẳng định chuỗi này. Cookie phiên `SameSite=Strict` chạy tốt nhất khi cùng origin.

- A. Cùng origin: nginx của admin chuyển tiếp `/api/` sang API trong mạng Compose; CSP giữ nguyên, không cần CORS, cookie `SameSite=Strict`
- B. Khác origin: admin gọi thẳng host API; thêm host đó vào `connect-src`, bật CORS có thông tin xác thực, cookie `SameSite=None`/`Lax`
- X. Other (please specify)

[Answer]: A. Cùng origin: nginx của admin chuyển tiếp `/api/` sang API trong mạng Compose; CSP giữ nguyên, không cần CORS, cookie `SameSite=Strict`

## Q2. [Thực thể] Cách lưu phiên

Đăng xuất phải hủy phiên phía máy chủ (FR7.3) và lệnh seed/reset 2FA hủy mọi phiên (AC7.1.5, AC7.2.4).

- A. Phiên lưu trong PostgreSQL: cookie chỉ giữ mã ngẫu nhiên, bảng lưu hash của mã, hạn idle và hạn tuyệt đối; hủy bằng cách xóa hoặc đánh dấu hàng
- B. Cookie ký không trạng thái (token tự chứa); hủy phải thêm danh sách thu hồi
- X. Other (please specify)

[Answer]: A. Phiên lưu trong PostgreSQL: cookie chỉ giữ mã ngẫu nhiên, bảng lưu hash của mã, hạn idle và hạn tuyệt đối

## Q3. [Bí mật] Khóa mã hóa TOTP và nơi lưu khóa

Container API chạy `read_only` (chỉ `/tmp` ghi được), nên key ring ghi ra đĩa không dùng được. Với phiên lưu DB (Q2 A) không cần khóa ký cookie.

- A. Một khóa mã hóa 256-bit cấp qua biến môi trường (`.env` quyền 600 hoặc GitHub Environment); mã hóa khóa TOTP trong ứng dụng bằng AES-GCM; không dùng key ring
- B. Dùng ASP.NET Data Protection với key ring lưu trong PostgreSQL, và khóa gốc từ biến môi trường
- X. Other (please specify)

[Answer]: A. Một khóa mã hóa 256-bit cấp qua biến môi trường; mã hóa khóa TOTP trong ứng dụng bằng AES-GCM; không dùng key ring

## Q4. [Tương tác] Hạn của trạng thái chờ và của thiết lập 2FA

Reviewer ở bước Refined Mockups chỉ ra: nếu thiết lập 2FA dùng chung hạn 5 phút, người dùng có thể đã lưu 10 mã rồi bị hết hạn.

- A. Đăng nhập bước 2 hạn tuyệt đối 5 phút; thiết lập 2FA có hạn riêng 15 phút tính từ lúc qua bước 1 (không gia hạn)
- B. Cả hai dùng chung hạn tuyệt đối 5 phút
- X. Other (please specify)

[Answer]: A. Đăng nhập bước 2 hạn tuyệt đối 5 phút; thiết lập 2FA có hạn riêng 15 phút tính từ lúc qua bước 1 (không gia hạn)

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
