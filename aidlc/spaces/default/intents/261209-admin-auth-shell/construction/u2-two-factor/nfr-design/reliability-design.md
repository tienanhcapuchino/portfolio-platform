# Reliability Design – u2-two-factor

Đầu vào: `nfr-requirements/reliability-requirements.md`, `security-design.md` (U2), `reliability-design.md` (U1).

## Thiết kế

- **Tính nguyên tử** (NFR8.8): các giao dịch ở `security-design.md` mục 2; lỗi bất kỳ trong giao dịch thì rollback, không để lại phiên hay trạng thái 2FA nửa vời. Test tích hợp chèn lỗi giữa chừng (lỗi chèn phiên) và kiểm `lastUsedStep`/`usedAt` không đổi.
- **Dọn dẹp ngoài giao dịch** (NFR8.9): dọn phiên hết hạn và vé hết hạn bắt mọi ngoại lệ, ghi log mức Warning không chứa bí mật, không làm hỏng đăng nhập.
- **Khóa mã hóa sai** (NFR8.10) [Q2 của NFR Requirements]: `SecretProtectionException` ở `verify` với TOTP, `setup/confirm`, `setup/complete` đi tới bộ xử lý lỗi hiện có thành `500` (không `invalid_code`), giao dịch rollback nên mã không bị đánh dấu đã dùng. Không kiểm ở `/health/ready`. Với `kind=recovery`, khóa HKDF sai cho `invalid_code`; README ghi hai triệu chứng và cách xử lý (đặt lại khóa đúng, hoặc `reset-admin-2fa` rồi thiết lập lại).
- **Thiết lập bỏ dở** (NFR8.11): trạng thái chờ chỉ ở `PendingLogin`; hết hạn mang đi, không có dọn dẹp thủ công.
- **`reset-admin-2fa` idempotent** (NFR8.12): đọc `TotpCredential` trước; không có thì in `2FA was not enabled` và thoát 0 không ghi gì.
- **Sao lưu và khôi phục** (NFR8.13): các bảng mới nằm trong cơ sở dữ liệu đã được sao lưu; khóa mã hóa không có trong bản sao lưu, README ghi: khôi phục sang máy mới phải cấp lại cùng `AdminAuth__EncryptionKey`.
- **Rollback phiên bản** (NFR8.7): migration additive; rollback về SHA U1 chạy được về mặt kỹ thuật nhưng khôi phục đường chỉ-mật-khẩu, nên bị cấm trên môi trường có dữ liệu thật (README).
- Retry duy nhất: `login` thử lại tối đa 8 lần khi đụng khóa duy nhất của vé (BR11.1). Không dùng circuit breaker hay retry khác: không có phụ thuộc ngoài ngoài PostgreSQL.

## Assumptions & Open Questions

### Assumptions

- Mất khóa mã hóa là sự cố thủ công hiếm, chủ site tự xử lý bằng lệnh trên VPS. [assumption]

### Open questions

None.

## Sources

- `construction/u2-two-factor/nfr-requirements/reliability-requirements.md`
- `construction/u2-two-factor/nfr-design/security-design.md`
- `construction/u1-password-login/nfr-design/reliability-design.md`
