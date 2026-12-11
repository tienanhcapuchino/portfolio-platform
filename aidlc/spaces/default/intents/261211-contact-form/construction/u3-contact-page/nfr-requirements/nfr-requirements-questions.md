# NFR Requirements – Câu hỏi (u3-contact-page)

Căn cứ: `functional-spec.md`, `requirements.md` (NFR1, NFR3–NFR6, NFR9), `contract-summary.md` (C1, C6), `team.md`. Mọi ngưỡng cần cho Unit này đã được chốt ở các bước trước, nên không có câu hỏi mới.

## Consolidated Summary Confirmation

- Hiệu năng: Lighthouse Performance của `/contact` ≥ 95; JavaScript của mỗi trang web ≤ 150 KB gzip (các trang hiện đã khoảng 139 KB, nên phần form phải gọn); script Turnstile chỉ tải khi bắt đầu nhập.
- Trợ năng: Lighthouse Accessibility ≥ 95, không lỗi axe nghiêm trọng, dùng được trọn vẹn bằng bàn phím.
- Bảo mật: CSP chỉ thêm `https://challenges.cloudflare.com` cho script và frame khi tính năng bật; chỉ site key công khai tới web; không ghi tên, email, nội dung hay token vào log; không cookie nào ngoài của Turnstile.
- Kiểm thử: độ phủ code mới ≥ 80%; E2E cho gửi thành công, lỗi trường, khóa thử Turnstile và thông báo lỗi.
- Công nghệ: dùng stack web sẵn có (Next.js, TypeScript, client sinh từ hợp đồng), không thêm thư viện mới; widget Turnstile gọi trực tiếp script của Cloudflare.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
