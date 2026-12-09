# Reliability Requirements – u1-password-login

Đầu vào: `functional-spec.md` và `rules.md` (U1), `requirements.md` (NFR8), `team.md` (Deployment).

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR8.1 | Migration của U1 chỉ thêm bảng `AdminAccount` và `AdminSession`; tương thích ngược để image của SHA trước vẫn chạy trên schema mới khi rollback. | Review migration; test migrator trên cơ sở dữ liệu mới và có sẵn |
| NFR8.2 | Phiên nằm trong PostgreSQL nên API khởi động lại, deploy hay rollback không làm mất phiên đang hợp lệ. | Test tích hợp: khởi động lại ứng dụng test rồi dùng lại cookie |
| NFR8.3 | Tính sẵn sàng của đăng nhập theo cùng mức của API (`/health/ready`); không đặt SLO riêng vì dùng chung một VPS cho một người dùng. | Smoke test `/health/ready` của `deploy.yml` |
| NFR8.4 | Việc dọn phiên (BR3.6) thất bại không làm lỗi đăng nhập, chỉ ghi cảnh báo không chứa bí mật. | Test với lỗi dọn được tiêm vào |
| NFR8.5 | Lệnh seed nguyên tử: đổi mật khẩu và hủy phiên cùng một giao dịch; lỗi thì hoàn tác cả hai (BR1.3); hai seed song song không tạo hai tài khoản (BR1.1); lỗi hạ tầng thoát mã 1 và không in bí mật. | Test tích hợp lệnh seed song song và lỗi giữa chừng |
| NFR8.6 | Khi API lỗi hoặc CSDL không kết nối, `login` trả lỗi 5xx chuẩn (ProblemDetails) không lộ chi tiết, và L1 hiện thông báo lỗi chung cùng nút Thử lại; không tạo phiên khi không lưu được. | Test tích hợp và test UI |
| NFR3.2 | Không phụ thuộc vào tệp trên đĩa của container: API `read_only` chạy được (xem NFR3.1). | Xem NFR3.1 |

## Assumptions & Open Questions

### Assumptions

- Không có SLO số riêng cho đăng nhập vì không có nhiều người dùng; mức chung do `/health/ready` và smoke test của quy trình deploy bảo đảm. [assumption]

### Open questions

None.

## Sources

- `construction/u1-password-login/functional-design/functional-spec.md`
- `construction/u1-password-login/functional-design/rules.md`
- `inception/requirements-analysis/requirements.md`
- `aidlc/spaces/default/memory/team.md` (Deployment)
