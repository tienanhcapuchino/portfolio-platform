# Performance Design – u3-contact-page

Căn cứ: `performance-requirements.md`, `security-requirements.md`, `functional-spec.md`, `tech-stack-decisions.md`, `contract-summary.md`.

## Bundle (NFR5.2)

- Chỉ `ContactForm` và các thành phần con chạy ở trình duyệt; tiêu đề, mô tả, ghi chú quyền riêng tư dựng ở máy chủ.
- Chuỗi đã dịch được truyền vào form qua props, không đưa cả từ điển vào bundle.
- Từ `@portfolio/api-client` chỉ nhập kiểu (`import type`); gọi bằng `fetch`.
- Không thêm phụ thuộc. `check-bundle-size.ps1` trong `verify.ps1` là cổng.

## Tải Turnstile (NFR5.3)

Chèn thẻ script một lần cho mỗi lần cần, từ `https://challenges.cloudflare.com/turnstile/v0/api.js` ở chế độ render tường minh, khi giá trị một ô thay đổi lần đầu hoặc khi bấm Gửi mà chưa tải.

## Không xê dịch bố cục (NFR5.4)

Khung của widget luôn có chiều cao tối thiểu 65px, kể cả khi rỗng hoặc hỏng. Lighthouse không gõ vào form nên không thấy widget; kiểm bằng E2E: vị trí nút Gửi trước và sau khi widget xuất hiện chênh không quá 1px.

## Đo (NFR5.1)

Thêm `http://localhost:3000/contact` và `http://localhost:3000/vi/contact` vào `LIGHTHOUSE_URLS` (tiếng Anh không có tiền tố; `/en/contact` bị chuyển hướng). Stack Lighthouse dùng `docker-compose.e2e.yml`, nơi tính năng được bật.
