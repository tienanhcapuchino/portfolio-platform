# Observability Design – u2-two-factor

Đầu vào: `nfr-requirements/observability-requirements.md`, `security-design.md` (U2), `observability-design.md` (U1).

## Thiết kế

- **Log có cấu trúc, chỉ loại sự kiện** (NFR2.3): handler `2fa/*` ghi một dòng Serilog với thuộc tính `AdminAuthEvent` (`verify_succeeded`, `verify_invalid_code`, `setup_started`, `setup_confirmed`, `setup_completed`, `ticket_expired`) và mã tương quan của request; mức Information cho mọi sự kiện (không Warning để không nhiễu); `setup_started` và `setup_confirmed` là chi tiết thêm ngoài danh sách của NFR2.3. Không có mã, khóa, mã vé, email hay cookie.
- **Redact**: bộ lọc/destructuring của U1 được mở rộng để không bao giờ ghi thân request, `Cookie`, `Set-Cookie` của `/api/admin/auth/*`, kể cả `2fa/*` và `pf_pending`.
- **Lỗi hệ thống** (NFR2.4): `SecretProtectionException` ghi với loại lỗi và mã tương quan, không ghi dữ liệu giải mã; stack trace không chứa giá trị bí mật vì các giá trị không nằm trong thông điệp ngoại lệ.
- **Lệnh `reset-admin-2fa`** (NFR2.5): chỉ in một dòng hằng ra stdout; không ghi log chứa email; SecurityEvent do U3 thêm.
- **Health** (NFR2.6): `/health` và `/health/ready` không đổi, không phụ thuộc khóa mã hóa admin.
- Không có số đo, cảnh báo hay bảng điều khiển mới ở Unit này; ngưỡng cảnh báo thuộc U3.

## Assumptions & Open Questions

### Assumptions

- Đọc log trong Seq theo `AdminAuthEvent` là đủ để chẩn đoán khi cần. [assumption]

### Open questions

None.

## Sources

- `construction/u2-two-factor/nfr-requirements/observability-requirements.md`
- `construction/u1-password-login/nfr-design/observability-design.md`
