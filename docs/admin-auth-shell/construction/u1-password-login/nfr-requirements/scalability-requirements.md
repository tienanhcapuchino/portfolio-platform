# Scalability Requirements – u1-password-login

Đầu vào: `entities.md`, `functional-spec.md` (U1), `requirements.md`, `contract-summary.md`.

Quy mô là một chủ site duy nhất trên một VPS dùng chung; không có mục tiêu mở rộng ngang. Yêu cầu chỉ nhằm tránh làm hại các dịch vụ khác trên VPS.

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR9.3 | Tải thiết kế: một tài khoản, vài phiên cùng lúc, vài chục request đăng nhập mỗi ngày; không cần thêm replica, cache hay hàng đợi. | Không cần test tải riêng; kiểm bằng test tích hợp của NFR9.2 |
| NFR9.4 | Bảng `AdminSession` không tăng vô hạn: mỗi lần tạo phiên xóa tối đa 100 phiên hết hạn, idle quá 8 giờ hoặc đã hủy (BR3.6); số hàng ổn định ở mức một chủ site. | Test dọn phiên |
| NFR9.5 | Chi phí CPU của một lần băm PBKDF2 không làm nghẽn API: hai đăng nhập đồng thời vẫn trong p95 của NFR9.2; request không đăng nhập không bị chặn bởi việc băm. | Test hai đăng nhập đồng thời |
| NFR9.6 | U1 không thêm dịch vụ, cổng hay container mới; dùng lại ảnh `api` và `admin` và PostgreSQL hiện có (NFR9). | Kiểm `docker-compose.yml` và `verify.ps1` |

## Assumptions & Open Questions

### Assumptions

- Tải ở mức một chủ site; nếu sau này có thêm người dùng, thiết kế một tài khoản duy nhất phải được xem lại. [assumption]

### Open questions

None.

## Sources

- `construction/u1-password-login/functional-design/entities.md`
- `construction/u1-password-login/functional-design/functional-spec.md`
- `inception/requirements-analysis/requirements.md`
- `inception/contract-design/contract-summary.md`
