# Reliability Requirements – u2-two-factor

Đầu vào: `functional-spec.md` và `rules.md` (U2), `requirements.md`, [Q2].

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR8.8 | Mọi chuyển trạng thái nhiều bước (bước 2 thành công, hoàn tất thiết lập, `reset-admin-2fa`) là một giao dịch: lỗi giữa chừng không để lại phiên, 2FA nửa bật hay mã đã dùng mà không có phiên (BR12.4, BR14.3, BR16.1). | Test tích hợp với lỗi chèn giữa chừng |
| NFR8.9 | Dọn phiên hết hạn của U1 chạy sau giao dịch và nuốt lỗi, không làm hỏng đăng nhập (BR11.4). | Test tích hợp |
| NFR8.10 | Khóa mã hóa sai hoặc dữ liệu hỏng: `verify` với `kind=totp`, `setup/confirm` và `setup/complete` trả 500 (còn `kind=recovery` với khóa HKDF sai cho `invalid_code`, không có tín hiệu riêng; chủ site dùng `reset-admin-2fa` khi nghi ngờ khóa) qua bộ xử lý lỗi, không đánh dấu mã đã dùng và không tạo phiên; không kiểm thêm ở `/health/ready` để việc deploy site công khai không phụ thuộc khóa admin [Q2]; README ghi cách xử lý (đặt lại khóa đúng hoặc `reset-admin-2fa`). | Test; review README |
| NFR8.11 | Mất phản hồi `confirm` hoặc bỏ dở thiết lập không để lại trạng thái hỏng: vé hết hạn mang theo khóa và mã chờ (BR14.4). | Test tích hợp |
| NFR8.12 | `reset-admin-2fa` idempotent: lần hai in `2FA was not enabled`, thoát 0 (BR16.2). | Test lệnh |
| NFR8.13 | Sao lưu CSDL hiện có đã bao các bảng mới; khóa mã hóa không nằm trong bản sao lưu nên khôi phục sang máy mới cần cấp lại cùng khóa (ghi trong README). | Review README |

## Assumptions & Open Questions

### Assumptions

- Mất khóa mã hóa được xử lý thủ công bằng `reset-admin-2fa` (chủ site có quyền VPS), không tự động. [assumption]

### Open questions

None.

## Sources

- `construction/u2-two-factor/functional-design/rules.md`
- `construction/u2-two-factor/nfr-requirements/nfr-requirements-questions.md`
