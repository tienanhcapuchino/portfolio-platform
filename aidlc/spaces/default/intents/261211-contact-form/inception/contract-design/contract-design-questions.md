# Contract Design – Câu hỏi (U8 liên hệ)

Căn cứ: `unit-of-work.md`, `unit-of-work-dependency.md`, `requirements.md` và hợp đồng đã duyệt C2, C7, C10, C14 ở `docs/inception/contract-design/contract-summary.md` (lỗi chuẩn RFC 9457, không đánh số phiên bản trên đường dẫn, cùng nguồn gốc cho từng ứng dụng). Chỉ hỏi những điểm U8 phải chốt thêm.

## Q1. [Hỏi người dùng] Phản hồi khi nhận tin thành công

Hợp đồng C2 cũ ghi HTTP 202 không có nội dung.

- A. Giữ 202, không trả nội dung (không lộ mã tin cho người gửi)
- B. Đổi sang 201 và trả mã tin
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q2. [Hỏi người dùng] Phân trang danh sách tin ở admin

- A. Theo số trang: `page` (từ 1) và kích thước cố định 20; phản hồi có `total`
- B. Theo con trỏ: `cursor`; phản hồi có `nextCursor`
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q3. [Hỏi người dùng] Số tin chưa đọc cho huy hiệu ở thanh bên

- A. Endpoint riêng `GET /api/admin/messages/unread-count` (huy hiệu gọi nhẹ mà không tải danh sách)
- B. Gộp vào phản hồi danh sách (`unreadCount`) và huy hiệu dùng lại dữ liệu đó
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
