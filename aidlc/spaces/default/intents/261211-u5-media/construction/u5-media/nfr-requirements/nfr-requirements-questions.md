# Câu hỏi NFR Requirements – u5-media

Đầu vào: `functional-spec.md`, `rules.md`, `requirements.md` (NFR2, NFR6, NFR9, NFR13 đến NFR16), `contract-summary.md`, `technology-stack.md` và các ràng buộc đã chốt ở feasibility: ngân sách RAM 448 MB cho Umami và RustFS (đo thật), một người dùng quản trị, một VPS dùng chung với Odoo, chưa có sao lưu ảnh ngoài VPS (rủi ro đã chấp nhận), có lối thoát sang Garage hoặc R2. Thư viện xử lý ảnh và cơ chế dọn tệp mồ côi để NFR Design quyết. Ba câu dưới chốt các con số còn thiếu.

## Q1. [Hiệu năng] Một ảnh tải lên (đến 5 MB) phải xử lý xong trong bao lâu?

A. Không quá 5 giây cho ảnh 5 MB trên VPS (đo p95, một ảnh một lúc); ảnh vượt thì vẫn thành công nhưng ghi cảnh báo trong log
B. Không quá 10 giây
C. Không đặt mục tiêu, chỉ cần không làm sập API
X. Other (please specify)

[Answer]: A

## Q2. [An toàn bộ nhớ] Giới hạn khi giải mã một ảnh (NFR13) đặt ở đâu?

A. Tối đa 40 triệu điểm ảnh (ví dụ 8000 × 5000) và tối đa 2 ảnh xử lý cùng lúc; vượt thì từ chối `image_too_large_to_process`
B. Tối đa 25 triệu điểm ảnh và 1 ảnh xử lý một lúc (an toàn bộ nhớ hơn, chậm hơn khi tải nhiều)
C. Tối đa 100 triệu điểm ảnh, 4 ảnh cùng lúc
X. Other (please specify)

[Answer]: A

## Q3. [Độ tin cậy] Khi RustFS không chạy, trang public và admin xử lý thế nào?

A. Tải ảnh và xóa ảnh trả lỗi rõ ràng (`503`), các phần khác của API và site vẫn chạy; ảnh đã có trên trang public hiển thị nền trung tính (BR6.4); không đặt mục tiêu sẵn sàng riêng cho ảnh
B. Như A, kèm đưa RustFS vào kiểm tra `/health/ready` để deploy lỗi nếu RustFS chưa sẵn sàng
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Xử lý một ảnh 5 MB không quá 5 giây (p95); vượt thì vẫn thành công và ghi cảnh báo.
- Q2: Tối đa 40 triệu điểm ảnh mỗi ảnh và 2 ảnh xử lý cùng lúc; vượt thì từ chối `image_too_large_to_process`.
- Q3: RustFS lỗi thì chỉ tải và xóa ảnh trả 503; phần còn lại của API và site vẫn chạy; ảnh trên public hiện nền trung tính; không thêm vào `/health/ready`.

- Looks correct
- Request changes

[Answer]: Looks correct
