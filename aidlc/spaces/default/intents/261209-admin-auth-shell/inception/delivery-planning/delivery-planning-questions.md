# Delivery Planning – câu hỏi (trang admin U4)

Bối cảnh: một **Bolt** là một lượt xây một phần của công việc, kết thúc bằng thứ chạy được và kiểm chứng được. Intent này có 4 Unit xếp tuyến tính (u1-password-login → u2-two-factor → u3-lockout-limits → u4-admin-shell), nên đồ thị phụ thuộc đã cố định thứ tự; không còn chỗ để chọn thứ tự theo giá trị. Đã chốt từ trước: làm tuần tự, mỗi Unit một nhánh `unit/<tên>` và một Pull Request, không deploy production trước khi U3 xong, walking skeleton (lát cắt mỏng đầu tiên chạy xuyên suốt) là U1.

## Q1. [Kích thước Bolt và chấm điểm] Một Bolt gồm gì, có cần chấm điểm không

- A. Mỗi Bolt đúng một Unit (4 Bolt), làm tuần tự; không dùng mô hình chấm điểm (WSJF) vì chuỗi phụ thuộc không cho chọn thứ tự
- B. Gộp U3 và U4 thành một Bolt (cùng một PR), vì U4 chủ yếu là giao diện; còn lại như A
- X. Other (please specify)

[Answer]: A. Mỗi Bolt đúng một Unit (4 Bolt), làm tuần tự; không dùng mô hình chấm điểm (WSJF)

## Q2. [Rủi ro] Điều bạn lo nhất ở lần xây này, để làm sớm

- A. Đúng của khóa tài khoản, phiên và TOTP (bảo mật): làm kỹ trong U2 và U3, E2E đầy đủ
- B. Đường nginx `/api/` và IP thật sau Cloudflare (hạ tầng): kiểm ngay ở U1
- C. Đo coverage 90% cho module đăng nhập (công cụ chưa chốt): giải quyết ở U1
- X. Other (please specify)

[Answer]: A. Đúng của khóa tài khoản, phiên và TOTP (bảo mật): làm kỹ trong U2 và U3, E2E đầy đủ

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
