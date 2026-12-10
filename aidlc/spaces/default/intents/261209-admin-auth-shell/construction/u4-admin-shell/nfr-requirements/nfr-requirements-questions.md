# NFR Requirements – u4-admin-shell – câu hỏi

Đã chốt (không hỏi lại): stack hiện có (React 19, Vite, Tailwind, Vitest + MSW, Playwright, axe); không thêm bảng, endpoint hay dịch vụ; CSP của admin chỉ được nới cho Turnstile (`script-src` và `frame-src` cho `challenges.cloudflare.com`), đã được chủ dự án duyệt ngày 2026-12-10; coverage ≥ 90% cho module đăng nhập và ≥ 80% toàn UI; Lighthouse Accessibility ≥ 95 cho trang đăng nhập; không lỗi axe nghiêm trọng ở khung từ 1024 px; `verify.ps1` xanh. Bốn điểm cần bạn quyết:

## Q1. [Thư viện giao diện] Toast, ngăn kéo và bẫy tiêu điểm tự viết hay dùng thư viện

U4 cần ba thành phần mới: toast, ngăn kéo (focus trap, Escape, `inert`) và nút sáng/tối. Admin hiện chỉ có `clsx`, `tailwind-merge` và ba thành phần nhỏ tự viết.

- A. Tự viết, không thêm gói nào: ít bề mặt phụ thuộc, bundle nhỏ; phải tự test kỹ focus trap và Escape
- B. Dùng thư viện headless (ví dụ Radix Dialog và Toast): xử lý sẵn tiêu điểm và trợ năng, nhưng thêm gói, tăng bundle và cần kiểm CSP, giấy phép
- X. Other (please specify)

[Answer]: A. Tu viet, khong them goi nao.

## Q2. [Kiểm trợ năng] Phạm vi axe và Lighthouse

- A. axe trong Playwright trên ảnh Docker thật cho L1 và khung (trang chủ) ở cả hai theme và ở 1024 px; Lighthouse Accessibility ≥ 95 giữ cho trang đăng nhập như đã cam kết; tương phản đo ở Playwright
- B. Như A nhưng thêm Lighthouse cho cả trang chủ sau đăng nhập (cần phiên đăng nhập trong Lighthouse CI, thêm cấu hình và thời gian chạy `test.yml`)
- X. Other (please specify)

[Answer]: A. axe E2E ca hai theme va 1024 px; Lighthouse >= 95 cho trang dang nhap.

## Q3. [Kiểm thử hết phiên bằng E2E] Làm cho phiên hết hạn trong Playwright bằng cách nào

Chờ 8 giờ là không thể. Hai cách không đổi mã sản phẩm ngoài cấu hình:

- A. Hủy phiên phía máy chủ: một request thứ hai mang cùng cookie gọi `logout`, rồi tab thứ nhất chuyển ẩn sang hiện để `session` trả `unauthenticated`; không thêm cấu hình hay mã chỉ dùng cho test
- B. Đặt thời hạn không hoạt động rất ngắn (ví dụ 5 giây) trong Compose E2E bằng biến cấu hình rồi chờ; sát thực tế hơn nhưng chậm và dễ chập chờn
- X. Other (please specify)

[Answer]: A. Huy phien bang request thu hai (logout cung cookie) roi chuyen tab an sang hien.

## Q4. [Ngân sách bundle] Giới hạn kích thước gói admin

`verify.ps1` đã có giới hạn dung lượng bundle. U4 thêm mã giao diện (khung, toast, ngăn kéo, theme).

- A. Giữ giới hạn hiện có, không nâng; nếu vượt thì tối ưu mã (nạp lười nếu cần) trước khi bàn đổi ngưỡng
- B. Cho phép nâng giới hạn một mức nhỏ ngay từ đầu để chừa chỗ (ngưỡng mới ghi trong tài liệu)
- X. Other (please specify)

[Answer]: A. Giu gioi han hien co.

## Q5. [Lighthouse với widget Turnstile] Đo trang đăng nhập thế nào khi có iframe của Cloudflare

Sau khi thêm Turnstile (Functional Design BR32), L1 nạp một iframe và script của Cloudflare; chúng có thể kéo điểm Lighthouse Accessibility hoặc Best Practices của trang đăng nhập.

- A. Chạy Lighthouse với widget thật (khóa test), giữ ngưỡng Accessibility ≥ 95; nếu điểm tụt do iframe thì xử lý ở bước sau
- B. Chạy Lighthouse với các URL `challenges.cloudflare.com` bị chặn trong phép đo, để đo trang của ta; trợ năng của widget được phủ bằng axe E2E (loại iframe), ngưỡng ≥ 95 giữ nguyên
- X. Other (please specify)

[Answer]: B. Chan challenges.cloudflare.com trong phep do; tro nang widget phu bang axe E2E.

## Q6. [Phụ thuộc Cloudflare trong E2E] E2E đăng nhập có gọi `siteverify` thật không

Khóa test của Cloudflare cần `siteverify` thật (API container và trình duyệt ra internet); nếu Cloudflare chập chờn thì E2E đăng nhập chập chờn theo.

- A. Dùng khóa test và `siteverify` thật trong E2E, đúng đường chạy production; test tích hợp và Vitest dùng bộ xác minh giả
- B. Thêm cấu hình `Turnstile__VerifyUrl` chỉ cho môi trường E2E trỏ tới một dịch vụ giả trong Compose: E2E không phụ thuộc mạng, nhưng thêm một container và một cấu hình, và không kiểm đường thật
- X. Other (please specify)

[Answer]: A. Goi that voi khoa test; test tich hop va Vitest dung bo xac minh gia.

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
