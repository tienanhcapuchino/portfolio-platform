# Unit of Work – Story Map

> **Cập nhật bởi u2-two-factor (2026-12-09):** cờ `ADMIN_TWO_FACTOR_REQUIRED` / `AdminAuth__TwoFactorRequired` và đường đăng nhập chỉ bằng mật khẩu mà tài liệu này mô tả **đã bị thay thế bởi U2**: `login` luôn chỉ cấp vé chờ (`pf_pending`), phiên chỉ do bước 2 hoặc thiết lập 2FA tạo ra. Biến mới là `ADMIN_ENCRYPTION_KEY` (bí mật). Xem `construction/u2-two-factor/` và `deploy/README.md` mục 1.8. Phần còn lại của tài liệu giữ nguyên là bản ghi của U1.

Đầu vào: `unit-of-work.md`, `unit-of-work-dependency.md`, `stories.md`, `mockups.md`.

## Story map

| Story | Units | Directory | Ghi chú |
|---|---|---|---|
| US1.1 | U1; U2 | u1-password-login; u2-two-factor | U1: bước 1 và lỗi chung; U2: chuyển bước 2 và hạn trạng thái chờ (AC1.1.5, AC1.1.6) |
| US1.2 | U2 | u2-two-factor | |
| US1.3 | U2 | u2-two-factor | |
| US2.1 | U2 | u2-two-factor | |
| US3.1 | U3 | u3-lockout-limits | |
| US4.1 | U1; U4 | u1-password-login; u4-admin-shell | U1: phiên, đăng xuất, cookie, CSRF; U4: toast và luồng về L1 khi hết phiên |
| US5.1 | U1; U4 | u1-password-login; u4-admin-shell | U1: khung tối thiểu; U4: khung đầy đủ |
| US5.2 | U4 | u4-admin-shell | |
| US6.1 | U1; U4 | u1-password-login; u4-admin-shell | U1: cơ chế và L1; U4: hoàn thiện mọi màn |
| US7.1 | U1 | u1-password-login | |
| US7.2 | U2 | u2-two-factor | |
| US8.1 | U3 | u3-lockout-limits | |

## Màn hình, kiểm soát và lệnh theo Unit

| Mục trong mockup | Unit |
|---|---|
| L1 đăng nhập bước 1 | U1 |
| L2 bước 2 TOTP và mã khôi phục | U2 |
| L3 bị khóa; Alert 429 | U3 |
| E1 thiết lập 2FA (3 bước) | U2 |
| H1 khung admin: bản tối thiểu / đầy đủ | U1 / U4 |
| Toast hết phiên và đăng xuất | U4 (đăng xuất cơ bản ở U1) |
| Nút `[VI|EN]` | U1 (cơ chế), U4 (hoàn thiện) |
| Nút sáng/tối (Could) | U4 |
| Lệnh seed | U1 |
| Lệnh đặt lại 2FA | U2 |

## Implementation order within each unit

- U1: migration tài khoản và phiên → AdminIdentity (băm mật khẩu) và AdminSessions → endpoint đăng nhập, đăng xuất, phiên → lệnh seed → nginx `/api/` và proxy tin cậy → màn L1 và trang chủ tối thiểu → E2E.
- U2: SecretProtector → PendingLogin, TOTP, mã khôi phục → endpoint bước 2 và thiết lập → lệnh đặt lại 2FA → màn L2 và E1 → bật `TwoFactorRequired` → E2E.
- U3: SecurityAudit → bộ đếm nguyên tử và khóa → giới hạn tần suất → mã 423 và 429 → màn L3 → E2E.
- U4: AdminShell và SidebarItem → trạng thái bảo mật và cảnh báo mã → toast và luồng hết phiên → sáng/tối → axe và Lighthouse.

## Coverage verification

- Mọi story (12) đều được gán ít nhất một Unit; mỗi Unit (4) có ít nhất một story.
- Không có story nào chỉ nằm ở Unit `library`, `spec` hay `packaging`.

## Assumptions & Open Questions

### Assumptions

- Các story chia sẻ giữa hai Unit (US1.1, US4.1, US5.1, US6.1) được Functional Design của từng Unit chia các tiêu chí chấp nhận theo phần mà Unit đó làm. [assumption]

### Open questions

None.

## Sources

- `inception/units-generation/unit-of-work.md`
- `inception/units-generation/unit-of-work-dependency.md`
- `inception/user-stories/stories.md`
- `inception/refined-mockups/mockups.md`
