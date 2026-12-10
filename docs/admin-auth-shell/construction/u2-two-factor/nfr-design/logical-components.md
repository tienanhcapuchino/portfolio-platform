# Logical Components – u2-two-factor

Đầu vào: `nfr-design/*` (U2), `components.md`, `logical-components.md` (U1).

## Thành phần

| Thành phần | Lớp / vị trí | Vai trò | Miền lỗi |
|---|---|---|---|
| Endpoint `2fa/*` | `Portfolio.Api.Admin` | Xác thực vé, kiểm đầu vào, gọi `IAdminIdentity`, đặt/xóa cookie | Request; lỗi trả 4xx/500, không ảnh hưởng site công khai |
| `IAdminIdentity` mở rộng | `Portfolio.Application.Admin.Identity` | `BeginPending`, `VerifySecondFactor`, `StartSetup`, `ConfirmSetup`, `CompleteSetup`, `GetSecurityStatus`, `ResetTwoFactor` (C3) | Giao dịch cơ sở dữ liệu |
| `TotpGenerator`, `Base32`, `SecretProtector`, `RecoveryCodeHasher`, `RecoveryCodeGenerator` | `Portfolio.Application.Admin.TwoFactor` | Mật mã thuần, không I/O, kiểm bằng vector | Không có (thuần túy) |
| Kho vé và 2FA | `Portfolio.Infrastructure.Admin` | EF Core: `pending_logins`, `totp_credentials`, `recovery_codes`, câu lệnh có điều kiện | PostgreSQL |
| `IAdminSessions.Create(accountId, usedRecoveryCode)` và `PurgeExpiredAsync` | `Portfolio.Application.Admin.Sessions` | Chèn phiên cùng `DbContext` nên tham gia giao dịch của `AdminIdentityService`; dọn phiên hết hạn tách riêng, gọi sau commit (C4) | PostgreSQL |
| Lệnh `reset-admin-2fa` | `Portfolio.Api.Commands` | Chạy qua `docker exec` như `seed-admin`, không cần khóa mã hóa | Tiến trình riêng, thoát có mã |
| L2, E1 | `apps/admin/src/features/auth` | Giao diện bước 2 và thiết lập; QR sinh ở trình duyệt, nạp lười | Trình duyệt |

## Phụ thuộc chia sẻ

PostgreSQL (đã có); `AdminAuth__EncryptionKey` (biến môi trường, bí mật); cấu hình `AdminAuth__*` của U1. Không thêm container, dịch vụ hay cổng.

## Blast radius

Lỗi hay cấu hình sai của U2 chỉ ảnh hưởng `/api/admin/*` và lệnh `reset-admin-2fa`; khóa mã hóa sai không chặn khởi động khi `AdminAuth__Enabled` tắt và không đi vào `/health/ready`, nên site công khai và Odoo không bị ảnh hưởng. Bảng mới độc lập với dữ liệu public.

## Ánh xạ mẫu NFR sang thành phần

Giao dịch và cổng một-lần: kho vé và 2FA; chống lộ thông tin: bộ ánh xạ lỗi ở endpoint; mã hóa: `SecretProtector` và `RecoveryCodeHasher`; log: bộ lọc redact; dọn dẹp: kho vé (ngoài giao dịch).

## Assumptions & Open Questions

### Assumptions

- Tên namespace là đề xuất, chốt ở Code Generation. [assumption]

### Open questions

None.

## Sources

- `inception/domain-design/components.md`
- `construction/u1-password-login/nfr-design/logical-components.md`
- `construction/u2-two-factor/nfr-design/security-design.md`
