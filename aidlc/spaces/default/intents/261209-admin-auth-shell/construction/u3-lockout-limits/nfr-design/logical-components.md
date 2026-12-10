# Logical Components – u3-lockout-limits

Đầu vào: `nfr-design/*` (U3), `components.md`, `logical-components.md` của U1 và U2.

## Thành phần

| Thành phần | Lớp / vị trí | Vai trò | Miền lỗi |
|---|---|---|---|
| Chính sách `admin-login` | `RateLimiting:Policies` (cấu hình) và `RateLimitingRegistration` hiện có | Giới hạn 10 request/phút/IP cho mỗi endpoint trong năm endpoint đăng nhập; 429 kèm `Retry-After` | Bộ nhớ tiến trình; đặt lại khi khởi động lại |
| Endpoint đăng nhập | `Portfolio.Api.Admin.AdminAuthEndpoints` | Thêm `RequireRateLimiting`, cổng khóa ở đầu handler, ánh xạ kết quả khóa sang `423` kèm `Retry-After` và xóa `pf_pending` | Request; lỗi 4xx hoặc 500, không ảnh hưởng site công khai |
| `IAdminIdentity` mở rộng | `Portfolio.Application.Admin.Identity` | Kết quả của `LoginAsync`, `BeginPendingAsync`, `VerifySecondFactorAsync`, `ConfirmSetupAsync`, `CompleteSetupAsync` có thêm trạng thái "đang khóa" kèm thời điểm mở khóa (`TwoFactorFailure.AccountLocked`, thời điểm mở khóa trong kết quả) | Giao dịch cơ sở dữ liệu |
| Bộ đếm lỗi và khóa (`LoginAttemptGuard`, [Q1]) | Lớp riêng trong `Portfolio.Infrastructure.Admin`, dùng chung `DbContext` có phạm vi request với `AdminIdentityService` (giao dịch bước 2 do `AdminIdentityService` mở và bắt đầu bằng cập nhật `admin_account` do lớp này cung cấp; giao dịch của lần sai luôn do lớp này mở riêng, sau khi giao dịch bước 2 đã đóng) | Câu lệnh bộ đếm `UPDATE ... RETURNING` ([Q2]), giao dịch khóa, cập nhật cổng khóa, thứ tự khóa hàng, thử lại deadlock; `AdminIdentityService` chỉ gọi lớp này | PostgreSQL |
| `SecurityAudit` | `Portfolio.Application.Admin.Audit` (giao diện) và `Portfolio.Infrastructure.Admin` (EF Core) | Chèn `SecurityEvent` trong giao dịch của người gọi và ghi log sau commit | PostgreSQL, Seq |
| `AdminAuthSettings` | `Portfolio.Application.Admin` | Thêm `MaxFailedAttempts`, `LockDuration` và kiểm cận lúc khởi động | Khởi động |
| Lệnh `seed-admin`, `reset-admin-2fa` | `Portfolio.Api.Commands`, dịch vụ `SeedAdminService`, `ResetAdminTwoFactorService` | Ghi SecurityEvent; `seed-admin` mở khóa; `reset-admin-2fa` xếp hàng bằng cập nhật tài khoản | Tiến trình riêng, thoát có mã |
| `ErrorMap` | `Portfolio.Application.Errors` | Ánh xạ 423 sang `account_locked` | Không có (thuần túy) |
| L3 và Alert 429 | `apps/admin/src/features/auth`, từ điển `i18n/messages.ts` | Hiện thông báo khóa kèm giờ mở khóa HH:mm từ `Retry-After`, Alert 429; 423 ở bước 2 về L1 | Trình duyệt |

## Phụ thuộc chia sẻ

PostgreSQL (đã có), Seq (đã có), `TimeProvider`. Không thêm container, dịch vụ, cổng hay gói.

## Blast radius

Lỗi hay cấu hình sai của U3 chỉ ảnh hưởng năm endpoint đăng nhập và hai lệnh vận hành; giới hạn `admin-login` không áp dụng cho API công khai. Bảng và cột mới độc lập với dữ liệu public và Odoo. Cấu hình `MaxFailedAttempts` hoặc `LockDuration` sai làm API không khởi động khi bật đăng nhập admin, trước khi nhận request.

## Ánh xạ mẫu NFR sang thành phần

Chống đoán: chính sách `admin-login` và bộ đếm lỗi; nguyên tử và thứ tự khóa hàng: bộ đếm lỗi và khóa; không lộ trạng thái: endpoint và `ErrorMap`; truy vết: `SecurityAudit`; vận hành: hai lệnh; hiển thị: L3 và Alert 429.

## Assumptions & Open Questions

### Assumptions

- Tên lớp và namespace là đề xuất, chốt ở Code Generation. [assumption]

### Open questions

None.

## Sources

- `construction/u3-lockout-limits/nfr-design/security-design.md`
- `construction/u2-two-factor/nfr-design/logical-components.md`
- `inception/domain-design/components.md`
- `construction/u3-lockout-limits/nfr-design/nfr-design-questions.md` ([Q1], [Q2])
