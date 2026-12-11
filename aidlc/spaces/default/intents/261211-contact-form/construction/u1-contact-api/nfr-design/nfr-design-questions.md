# NFR Design – Câu hỏi (u1-contact-api)

Căn cứ: các tài liệu NFR Requirements của u1 (NFR5.4–NFR5.7, NFR8.2–NFR8.4, NFR10.4), `rules.md`, `contract-summary.md` và codekb. Hầu hết thiết kế đã bị ràng buộc bởi yêu cầu; chỉ hỏi hai điểm còn mở.

## Q1. [Hỏi người dùng] Thử lại khi gọi Turnstile lỗi

Lần gọi Turnstile có thời gian chờ 5 giây (BR5.2). Người dùng thật đang chờ phản hồi.

- A. Không thử lại ở máy chủ: lỗi hoặc hết giờ thì trả ngay 503 để người dùng bấm gửi lại (đơn giản, thời gian chờ tối đa 5 giây)
- B. Thử lại một lần sau lỗi mạng tức thời (không thử lại khi hết giờ), tổng thời gian chờ tối đa khoảng 6 giây
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q2. [Hỏi người dùng] Cảnh báo khi có sự cố của Unit này

Dự án chưa có hệ cảnh báo riêng; log có cấu trúc đẩy về Seq (NFR1.6, NFR1.7).

- A. Không cảnh báo tự động; chủ site xem Seq khi cần (đúng quy mô một site cá nhân)
- B. Thêm tín hiệu cảnh báo vào Seq (ví dụ khi tỉ lệ 503 cao); thiết lập thông báo ở giai đoạn Operation
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct?

- Looks correct
- Request changes

[Answer]: Looks correct
