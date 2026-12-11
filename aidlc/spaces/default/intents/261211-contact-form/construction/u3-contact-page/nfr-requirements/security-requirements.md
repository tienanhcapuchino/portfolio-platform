# Security Requirements – u3-contact-page

Căn cứ: `functional-spec.md`, `requirements.md` (NFR1, NFR3, NFR4, NFR6, NFR9), `contract-summary.md` (C1, C6), `project.md`.

Unit này là trang công khai, không có đăng nhập. Mọi kiểm tra ở trình duyệt chỉ để tiện cho người dùng; `u1-contact-api` là nơi bảo vệ thật.

## Dữ liệu cá nhân và bí mật

| ID | Yêu cầu | Đo bằng |
|---|---|---|
| NFR1.1 | Web và trình duyệt không ghi tên, email, nội dung hay token vào console hoặc log | Test component theo dõi console; xem lại code |
| NFR1.2 | Form không bao giờ gửi kiểu mặc định của trình duyệt (không có dữ liệu trên URL), kể cả trước khi trang tương tác được | Test trang dựng ở máy chủ và E2E |
| NFR1.3 | Chỉ site key (công khai) tới web; secret key không bao giờ vào container web, bundle hay HTML | Kiểm Compose trong `verify.ps1`; quét secret |
| NFR9.1 | Sau khi tải trang và sau khi gõ, không có cookie nào ngoài cookie của Cloudflare Turnstile; form không dùng localStorage | E2E liệt kê cookie |

## Chính sách nội dung và lạm dụng

| ID | Yêu cầu | Đo bằng |
|---|---|---|
| NFR3.1 | Khi tính năng bật, CSP thêm đúng `https://challenges.cloudflare.com` vào `script-src` và `frame-src`; khi tắt, CSP giống hệt hiện nay; không đổi chỉ thị nào khác | Test header cho cả hai trạng thái |
| NFR3.2 | Không gửi được khi chưa có token; sau mọi lần gọi API không thành công, token được làm mới | Test component |
| NFR3.3 | Ô honeypot không hiện, không nhận focus, không được trình đọc màn hình đọc, không tự điền | Test component và axe |

Trang này không hiển thị lại nội dung người xem gõ dưới dạng HTML, và không dựng HTML từ phản hồi API.

## Trợ năng

| ID | Yêu cầu | Đo bằng |
|---|---|---|
| NFR4.1 | Lighthouse Accessibility của `/contact` ≥ 95; không lỗi axe nghiêm trọng, ở cả hai giao diện sáng và tối | Lighthouse, axe trong E2E |
| NFR4.2 | Gửi được tin chỉ bằng bàn phím; lỗi gắn với ô và không chỉ dựa vào màu; toast được đọc | Test component và E2E |

## Kiểm thử

| ID | Yêu cầu | Đo bằng |
|---|---|---|
| NFR6.1 | Độ phủ dòng của code web mới ≥ 80% | `scripts/checks/coverage.ps1` |
| NFR6.2 | E2E: gửi thành công, lỗi trường, khóa thử Turnstile, thông báo lỗi | Playwright trên `docker-compose.e2e.yml` |
