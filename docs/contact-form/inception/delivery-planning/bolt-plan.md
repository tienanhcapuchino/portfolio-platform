# Bolt Plan – U8 Liên hệ

Đầu vào: `unit-of-work.md`, `unit-of-work-dependency.md`, `unit-of-work-story-map.md`, `contract-summary.md`, `requirements.md`, `stories.md`, `mockups.md` và [Q1]–[Q4] trong `delivery-planning-questions.md`.

**Bolt** là một lượt xây một phần của công việc, kết thúc bằng thứ chạy được và kiểm chứng được. Theo [Q2] = A, mỗi Bolt đúng bằng một Unit of Work và có checkpoint riêng; theo quyết định ở Units Generation, cả ba Bolt nằm trên một nhánh (ví dụ `unit/u8-contact`) và một Pull Request vào `main`. **Walking skeleton** là lát cắt mỏng đầu tiên chạy xuyên suốt các điểm tích hợp; ở đây là Bolt 1. Xây tuần tự, từng Bolt một.

## Thứ tự các Bolt

| Bolt | Unit | Phụ thuộc (phải xong trước) | Độ phức tạp |
|---|---|---|---|
| 1 | u1-contact-api | – | L |
| 2 | u3-contact-page | u1-contact-api | M |
| 3 | u2-admin-inbox | u1-contact-api | M |

Thứ tự là một thứ tự topo hợp lệ của đồ thị: u3 và u2 chỉ phụ thuộc u1, nên hoán đổi chúng là hợp lệ; theo [Q1] = B, u3 đứng trước u2 (xem `risk-and-sequencing-rationale.md`).

## Bolt 1 – u1-contact-api (walking skeleton)

- **Walking skeleton:** có. Chứng minh các điểm tích hợp mới của tính năng: endpoint công khai nhận tin, xác minh Turnstile phía máy chủ, giới hạn tần suất và body, lưu `ContactMessage` vào PostgreSQL qua migration, tác vụ nền xóa sau 6 tháng, và cấu hình test (nguồn IP, hạn mức, khóa test Turnstile).
- **Definition of Done:** `pwsh -File scripts/verify.ps1` xanh; hợp đồng C1, C3, C4, C5, C6, C7 khớp OpenAPI và client sinh ra; test thứ tự xử lý FR2.4a ([Q4] = A): cờ tắt, body quá lớn và JSON sai không làm tăng bộ đếm, yêu cầu hợp lệ thứ 4 trong một giờ nhận 429; test Turnstile (đạt, sai, dịch vụ không trả lời), honeypot, validation, không lưu IP thô, tác vụ xóa; coverage backend ≥ 80%; không có port nào được publish; log không chứa tên, email, nội dung hay IP.
- **Confidence hypothesis:** đường nhận tin từ yêu cầu HTTP đến dòng trong cơ sở dữ liệu hoạt động đúng thứ tự và đúng giới hạn, và hạn mức production (3/giờ/IP) tách được khỏi cấu hình test mà không đổi code.
- **Demo dự kiến:** với stack Docker Compose cục bộ và khóa test, gửi `POST /api/public/contact` bằng một yêu cầu hợp lệ thấy 202 và một dòng mới trong bảng; gửi tiếp tới khi nhận 429 kèm `Retry-After`.
- **Checkpoint skeleton:** chủ dự án duyệt sau khi `verify.ps1` xanh và demo trên chạy được; chưa deploy lên VPS.

## Bolt 2 – u3-contact-page

- **Walking skeleton:** không.
- **Definition of Done:** trang `/contact` hai ngôn ngữ trong web Next.js, theo `mockups.md`: form với honeypot, widget Turnstile Managed, thông báo toast (thành công tự ẩn sau ít nhất 8 giây, lỗi giữ nguyên), làm mới Turnstile sau mỗi lần gửi lỗi, giữ nội dung form khi lỗi; thêm `/contact` vào sitemap; CSP cho `challenges.cloudflare.com`; liên kết `/privacy`; cấu hình `docker-compose.e2e.yml` và Lighthouse (`PROXY_PUBLIC_API`, khóa test, hạn mức nâng); E2E Playwright cho luồng gửi thành công, lỗi và bị giới hạn; Lighthouse ≥ 95 gồm Accessibility; axe không lỗi nghiêm trọng; `verify.ps1` xanh; coverage UI ≥ 80%.
- **Confidence hypothesis:** trang chạy với Turnstile trong giới hạn CSP và gửi được tới API qua đường cùng nguồn gốc, dùng được bằng bàn phím và trình đọc màn hình.
- **Demo dự kiến:** mở `/contact` ở `vi` và `en`, gửi tin thấy toast thành công; gửi sai thấy lỗi và form giữ nguyên nội dung.

## Bolt 3 – u2-admin-inbox

- **Walking skeleton:** không.
- **Definition of Done:** màn Tin nhắn trong AdminApp theo `mockups.md`: danh sách 20 tin mỗi trang, mới nhất trước, mở chi tiết, đánh dấu đã đọc và chưa đọc, xóa vĩnh viễn có xác nhận, huy hiệu số chưa đọc ở thanh bên (và ở nút Sheet dưới 1024 px), hiển thị chữ thuần; các endpoint C2 sau `RequireAdmin` với header `X-Portfolio-Admin` và `Origin`; responsive từ 360 px; E2E Playwright với dữ liệu seed riêng của u2; `verify.ps1` xanh; coverage đạt ngưỡng.
- **Confidence hypothesis:** admin xem, đọc và xóa được tin an toàn (không chạy được mã trong nội dung tin) và huy hiệu luôn khớp số tin chưa đọc.
- **Demo dự kiến:** đăng nhập admin, thấy tin do Bolt 2 gửi hoặc seed, mở tin và thấy huy hiệu giảm, xóa tin và thấy biến mất.

## Kiểm chứng và thiết lập Construction

- **Lệnh kiểm chứng đề xuất cho mọi checkpoint:** `pwsh -File scripts/verify.ps1`. Lệnh này chạy test backend bằng Testcontainers nên cần Docker Desktop đang chạy; nếu Docker chưa chạy, các test tích hợp backend không chạy được.
- **Cách lặp:** unit-major, tuần tự (giá trị mặc định); không dùng swarm.
