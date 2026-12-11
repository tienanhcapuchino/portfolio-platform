# Logical Components – u3-contact-page

Căn cứ: `frontend-components.md`, `performance-requirements.md`, `security-requirements.md`, `tech-stack-decisions.md`.

| Thành phần | Chạy ở | Trách nhiệm | NFR |
|---|---|---|---|
| Cấu hình liên hệ | máy chủ web | "bật", site key, lỗi khởi động | NFR1.3, NFR3.1 |
| Chính sách CSP | proxy web | thêm nguồn Turnstile khi bật | NFR3.1 |
| ContactPage | máy chủ | 404, metadata, liên kết quyền riêng tư | NFR4.1 |
| ContactForm | trình duyệt | luồng gửi, trạng thái, toast | NFR1.1, NFR1.2, NFR4.2 |
| Kiểm tra hợp lệ | hàm thuần | cùng quy tắc với API | NFR6.1 |
| TurnstileField | trình duyệt | tải trễ, vòng đời token, giữ chỗ | NFR3.2, NFR5.3, NFR5.4 |

Phụ thuộc ngoài duy nhất mới ở trình duyệt là script và frame của Cloudflare. Khi nó không tới được: form vẫn nhập được, gửi bị chặn kèm thông báo và cho thử lại; phần còn lại của site không bị ảnh hưởng.

## Triển khai

Không thêm dịch vụ, không publish port. Ảnh web không đổi cách build; chỉ thêm một biến môi trường lúc chạy.

## Kiểm thử

- Vitest: bốn tổ hợp cờ/khóa, CSP, kiểm tra hợp lệ theo giá trị biên, mọi nhánh kết quả, vòng đời Turnstile với giả lập script.
- Playwright: gửi thành công, lỗi trường, thông báo lỗi, cookie, localStorage, axe sáng/tối, vị trí nút Gửi; tạo lại ảnh chuẩn của `u1`, `u2`, `u3` đã có.
- Cập nhật các test hiện có bật `FEATURE_CONTACT` để đặt thêm site key.
