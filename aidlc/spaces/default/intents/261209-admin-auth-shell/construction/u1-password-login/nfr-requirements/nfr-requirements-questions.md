# NFR Requirements – u1-password-login – câu hỏi

Đã chốt từ trước và không hỏi lại: coverage ≥ 90% cho module đăng nhập và ≥ 80% phần còn lại (NFR4), không ghi bí mật vào log (NFR2), khóa và mật khẩu qua biến môi trường (NFR1), CSP của admin giữ nguyên (NFR6), migration tương thích ngược (NFR8), axe không lỗi nghiêm trọng và Lighthouse Accessibility ≥ 95 (NFR7), không thêm dịch vụ mới (NFR9). Quy mô là một chủ site duy nhất; tính sẵn sàng theo cùng mức của site hiện có trên VPS dùng chung, không đặt mục tiêu riêng. Mã khôi phục và khóa TOTP (SecretProtector) thuộc U2.

## Q1. [Hiệu năng] Mục tiêu độ trễ của API đăng nhập

Một lần đăng nhập tốn một lần băm PBKDF2 (khoảng 100–300 ms trên VPS), nên độ trễ chủ yếu do việc băm.

- A. p95 ≤ 500 ms tính ở phía API (không tính mạng) cho `login`, `logout` và `session`; mỗi lần đăng nhập tốn một lần băm
- B. p95 ≤ 1 giây cho `login`, còn `logout` và `session` p95 ≤ 200 ms
- X. Other (please specify)

[Answer]: A. p95 ≤ 500 ms ở phía API cho login, logout và session

## Q2. [Đo coverage 90%] Công cụ đo riêng cho module đăng nhập (OQ3)

- A. Dùng coverlet và các báo cáo Cobertura đã có, lọc theo namespace của module đăng nhập (tài khoản, phiên, lệnh seed) và thêm một sàn 90% vào `scripts/checks/coverage.ps1`; phía admin đặt ngưỡng 90% theo đường dẫn tệp đăng nhập trong cấu hình coverage của Vitest
- B. Không đo riêng; chỉ giữ sàn 80% chung và xem 90% là mục tiêu kiểm tay khi review
- X. Other (please specify)

[Answer]: A. coverlet và Cobertura đã có, lọc theo namespace, sàn 90% trong coverage.ps1; admin theo đường dẫn trong Vitest

## Q3. [Định tuyến admin] Cách chuyển màn hình trong SPA admin (hiện chưa có router)

- A. Thêm react-router (thư viện phổ biến, bảo trì tốt) cho L1, trang chủ và các route sau này
- B. Tự viết bộ định tuyến rất nhỏ theo `location.pathname` (không thêm thư viện, nhưng tự bảo trì)
- X. Other (please specify)

[Answer]: A. react-router

## Q4. [Giao diện admin] Cách dựng thành phần và kiểu dáng (hiện admin chưa có Tailwind)

- A. Tailwind 4 (như `apps/web`) cộng một số thành phần kiểu shadcn/ui, dùng `@portfolio/design-tokens`, theo `components.md`
- B. CSS thuần dùng biến `--pf-*` của `@portfolio/design-tokens`, không thêm Tailwind
- X. Other (please specify)

[Answer]: A. Tailwind 4 và thành phần kiểu shadcn/ui

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
