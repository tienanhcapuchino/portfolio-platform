# Units Generation – câu hỏi (trang admin U4)

Bối cảnh: Domain Design chốt 7 component (AdminIdentity, AdminSessions, SecretProtector, SecurityAudit, AdminAuthApi, AdminOpsCommands, AdminApp). Backlog gốc của intent có 4 mục theo thứ tự phụ thuộc: (1) tài khoản và đăng nhập mật khẩu, (2) TOTP và mã khôi phục, (3) khóa đăng nhập và phiên, (4) khung admin. Quy tắc nhóm hiện có: mỗi Unit làm trên một nhánh `unit/<tên>`, merge vào `main` qua PR, `ci.yml` xanh và `test.yml` xanh trước khi merge. Scope `feature` bật walking skeleton: Unit đầu phải là lát cắt mỏng chạy được xuyên suốt. Tên Unit dạng `u{n}-{mô-tả}`, thư mục construction nằm trong bản ghi của intent này nên không trùng `u1-skeleton`… của lần trước.

## Q1. [Ranh giới] Chia thành bao nhiêu Unit

- A. Một Unit `u1-admin-auth-shell` cho toàn bộ (7 component, 12 story); độ phức tạp XL; một nhánh, một PR
- B. Bốn Unit theo lát cắt dọc của backlog: `u1-password-login` (seed, đăng nhập mật khẩu, phiên, đăng xuất, màn L1 và khung admin tối thiểu, nginx `/api/`), `u2-two-factor` (TOTP, mã khôi phục, thiết lập 2FA, màn L2 và E1, lệnh đặt lại 2FA), `u3-lockout-limits` (khóa, giới hạn tần suất, SecurityAudit, màn L3), `u4-admin-shell` (khung đầy đủ, 8 mục mờ, song ngữ, sáng/tối, nhắc mã khôi phục, hết phiên)
- C. Hai Unit theo lớp: `u1-auth-backend` (toàn bộ API, lệnh VPS, nginx) và `u2-admin-ui` (toàn bộ màn hình)
- X. Other (please specify)

[Answer]: B. Bốn Unit theo lát cắt dọc của backlog: `u1-password-login`, `u2-two-factor`, `u3-lockout-limits`, `u4-admin-shell`

## Q2. [Quy trình] Nhánh và PR cho các Unit

Nhánh `unit/u4-auth-admin-shell` hiện chứa tài liệu của giai đoạn Ideation và Inception (đã push, chưa có PR).

- A. Mở PR tài liệu của nhánh này vào `main` ngay khi Inception xong; mỗi Unit sau đó có nhánh `unit/<tên>` riêng từ `main` và PR riêng
- B. Giữ nhánh này cho cả intent, cộng dồn commit của mọi Unit, mở một PR duy nhất ở cuối
- X. Other (please specify)

[Answer]: A. Mở PR tài liệu của nhánh này vào `main` ngay khi Inception xong; mỗi Unit sau đó có nhánh `unit/<tên>` riêng từ `main` và PR riêng

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
