# Tech Stack Decisions – u3-contact-page

Căn cứ: `technology-stack.md` (codekb), `functional-spec.md`, `requirements.md`.

| Việc | Chọn | Lý do | Đã loại |
|---|---|---|---|
| Trang | Next.js App Router, dựng ở máy chủ; riêng form là thành phần phía trình duyệt | Theo mẫu web hiện có; phần JavaScript tăng ít nhất | Trang tĩnh (cờ đọc lúc chạy) |
| Turnstile | Tự chèn script chính thức của Cloudflare và gọi API render của nó | Cần tải trễ theo thao tác nhập; không tăng bundle | Thư viện React bọc ngoài (thêm phụ thuộc, tăng KB) |
| Gọi API | `fetch` cùng nguồn gốc, kiểu lấy từ `@portfolio/api-client` | Giữ hợp đồng được kiểm bằng typecheck mà không thêm runtime | Server Action (token và IP người xem phải đi từ trình duyệt tới API qua tunnel) |
| Kiểm tra hợp lệ | Hàm thuần trong web, chép đúng quy tắc của u1, có test cùng giá trị biên | Nhỏ, không thêm thư viện | Thư viện schema |
| Toast | Thành phần nhỏ trong web | Web chưa có; nhu cầu chỉ một vùng thông báo | Thư viện toast |
| Test | Vitest, React Testing Library, Playwright, axe, Lighthouse CI | Sẵn có | Không có |

Không thêm phụ thuộc mới, không thêm dịch vụ, không publish port.
