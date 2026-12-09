# User Stories – Đánh giá có cần hay không (U4 admin)

## Decision

**Execute.**

## Rationale

U4 có giao diện hướng người dùng (màn đăng nhập, thiết lập 2FA, khung admin) và logic nghiệp vụ không tầm thường: hai bước xác thực, mã khôi phục dùng một lần, khóa tài khoản dùng chung một bộ đếm, phiên có hạn, giới hạn tần suất, lệnh vận hành trên VPS. Có hai ngữ cảnh người dùng (trình duyệt và VPS). Story với tiêu chí Given/When/Then cho QA và Code Generation một đầu vào kiểm chứng được, nhất là cho các luồng E2E Playwright bắt buộc. (requirements.md; team-practices.md)

## Factors considered

- Loại dự án: brownfield (đã có API, admin, hạ tầng chạy production), scope `feature`, Unit U4.
- Phạm vi hướng người dùng: có (đăng nhập, thiết lập 2FA, khung admin).
- Tín hiệu độ phức tạp: trung bình; rủi ro tập trung ở bảo mật và các trường hợp biên của khóa tài khoản và trạng thái chờ giữa các bước. (requirements.md)
- Điều kiện của stage: có tính năng hướng người dùng, nên không thuộc diện bỏ qua.

## Key areas where stories add the most value

- Các luồng đăng nhập và nhánh lỗi, để E2E bao đủ (mật khẩu, TOTP, mã khôi phục, khóa sau 5 lần sai).
- Thiết lập 2FA lần đầu và trường hợp bỏ giữa chừng.
- Lệnh seed và reset 2FA trên VPS, vì không có đường khôi phục qua web.
