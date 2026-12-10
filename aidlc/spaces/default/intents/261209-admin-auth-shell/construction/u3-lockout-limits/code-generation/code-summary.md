# Code Summary – u3-lockout-limits

## Đã xây

Khóa tài khoản sau 5 lần sai, giới hạn tần suất `admin-login`, nhật ký bảo mật `security_events`, màn L3 và Alert 429 ở admin, `seed-admin` mở khóa, `reset-admin-2fa` ghi sự kiện. Toàn bộ 25 bước của kế hoạch đã làm (Step 25 chỉ phần ghi chú tài liệu; `contract-summary.md` C2/C5/C6 để cuối Construction như kế hoạch nêu).

### Backend

- **Domain**: `AdminAccount` thêm `FailedAttempts`, `LockedUntil`, `IsLocked(now)`, `ClearLockout()`; thực thể mới `SecurityEvent` (+ `SecurityEventTypes`: `account_locked`, `admin_seeded`, `two_factor_reset`).
- **Application**: `AdminAuthSettings` thêm `MaxFailedAttempts` (mặc định 5, 1–20) và `LockDuration` (mặc định 60 phút, 1 phút–24 giờ), chỉ kiểm khi `Enabled`; `IAdminIdentity` thêm `GetLockedUntilAsync` (cổng khóa), `AccountLockedException` (cho `login`/`BeginPending`), `TwoFactorFailure.AccountLocked` + `LockedUntil` trong `SessionOutcome`/`SetupConfirmResult`/`SetupStartResult`; `ISecurityAudit`; `ErrorMap` 423 → `account_locked`.
- **Infrastructure**: `LoginAttemptGuard` (câu `UPDATE ... RETURNING` một lệnh chạy bằng `DbCommand` trên giao dịch hiện tại, vì `Database.SqlQuery` sẽ bọc truy vấn con; lần sai ở giao dịch riêng, `CancellationToken.None`, thử lại một lần khi deadlock 40P01; cập nhật `admin_account` có điều kiện đứng đầu giao dịch); `SecurityAudit` (ghi hàng trong giao dịch của người gọi, log `AdminAuthEvent` sau commit); `AdminIdentityService` (cổng khóa ở đầu `login`, cập nhật tài khoản trước `SpendTicketAsync` và trước khi kiểm mã ở `VerifyTotp`/`VerifyRecovery`/`TryCompleteSetup`, đếm lần sai sau khi giao dịch bước 2 đã đóng, `ExpiredOrLocked` để request vừa qua cổng mà vé đã bị xóa lúc khóa nhận 423 chứ không phải `session_expired`); `SeedAdminService` mở khóa và ghi `admin_seeded`; `ResetAdminTwoFactorService` cập nhật tài khoản đầu giao dịch và ghi `two_factor_reset`; EF + migration `AddLockoutAndSecurityEvents` (cộng thêm, có `Down`).
- **API**: chính sách `admin-login` (10/phút, `PerEndpoint`, `All`) trong `appsettings.json` và `RequireRateLimiting` cho năm endpoint; cổng khóa ở đầu các handler bước 2 và thiết lập; `Locked(...)` (423, `Retry-After`, `Cache-Control: no-store`, xóa `pf_pending`); OpenAPI có 423/429; `@portfolio/api-client` đã sinh lại bằng `scripts/update-contract.ps1`.

### Admin SPA

`authApi` hiểu 423 (đọc `Retry-After`) và 429; `AuthProvider` có `lockedUntil` ở trạng thái `anonymous`, mọi bước trả 423 đưa về L1; `LockedPage.tsx` (`LockedNotice` role `alert`/`aria-live`, giờ HH:mm theo trình duyệt; `RateLimitAlert`); chuỗi VI/EN mới (`login.locked`, `rateLimit.alert`, `error.account_locked`).

### Hạ tầng, script, E2E, tài liệu

`docker-compose.e2e.yml` (`...admin-login__PermitLimit: '1000'`, `AdminAuth__LockDuration: '00:01:00'`; production không đổi); 3 spec Playwright nối chuỗi (`admin-u3-lockout-password|totp|recovery`) và `tests/e2e/support/admin-lockout.ts`; `testIgnore` của `chromium` thành `/admin-u\d+-.*\.spec\.ts/`; `timeout-minutes: 45` cho job `stack` của `test.yml`; mục 1.9 trong `deploy/README.md`; ghi chú "Bổ sung bởi U3" ở U1/U2 (bản `aidlc/` và `docs/`).

## Cách chạy test của Unit

Xem `unit-test-instructions.md`. Kết quả lần chạy này:

| Lệnh | Kết quả |
|---|---|
| `dotnet test tests/Portfolio.UnitTests ... --filter "FullyQualifiedName~Portfolio.UnitTests.Admin"` | 149 test mới/cũ đạt (toàn bộ dự án 379 đạt) |
| `dotnet test tests/Portfolio.IntegrationTests ... --filter "FullyQualifiedName~Portfolio.IntegrationTests.Admin"` | 137 đạt (Testcontainers) |
| `pnpm --filter ./apps/admin exec vitest run src/__tests__/auth src/__tests__/shell src/__tests__/i18n src/__tests__/u1` | 104 đạt |
| `pwsh -File scripts/tests/u1-repo-rules.tests.ps1` | 46 chạy, 0 lỗi |
| `pwsh -File scripts/tests/deployment-pipeline.tests.ps1` | 37 chạy, 0 lỗi |
| `dotnet build -warnaserror`, `dotnet format --verify-no-changes`, `tsc --noEmit`, ESLint, Prettier (admin, e2e, packages) | sạch |

Playwright E2E (ba spec khóa) đã viết, typecheck và lint sạch, chạy ở Build and Test (`pwsh -File scripts/e2e.ps1`). `verify.ps1` và coverage toàn dự án chưa chạy ở stage này (chủ dự án chạy trên GitHub Actions).

## Chênh lệch so với kế hoạch và thiết kế (xem báo cáo của stage)

- Email lạ **có** đếm vào bộ đếm chung khi đã có tài khoản (BR21.2, functional-spec W5); chỉ khi chưa có tài khoản thì không có gì để đếm. Test API ghi đúng điều này.
- L3 là trạng thái của thẻ L1 (BR24.1: form luôn hiển thị, đăng nhập đúng bị từ chối ngay trên L3) nên không có nút "quay lại đăng nhập" riêng; giờ mở khóa không được lưu qua lần tải lại (BR24.1), thông báo hiện lại ở lần 423 kế tiếp.
- `SecurityEventTypes` đặt ở Domain (Domain không tham chiếu Application), không ở Application.
- Hai lệnh vận hành dùng `SecurityAudit` với logger rỗng để stdout giữ đúng một dòng cố định như U1/U2; dòng log `AdminAuthEvent` chỉ có ở API (khóa).
- Thứ tự kiểm (BR21.1): bảo vệ chung gồm đọc thân và kiểm đầu vào (400, 422) chạy **trước** cổng khóa, rồi mới kiểm vé. Cả `login`, `verify`, `setup/confirm`, `setup/complete` đã thống nhất theo đó (`setup/start` không có thân nên cổng khóa chạy đầu). Test U2 "ticket is checked first" đổi: thân sai không vé nay là 422, thân đúng không vé vẫn 401.
- `reset-admin-2fa` với tài khoản chưa bật 2FA vẫn ghi `two_factor_reset` (BR25.2) nhưng không thu hồi phiên, trả `NotEnabled` (thoát 0).
- `setup/confirm` với mã đúng nhưng vé vừa bị lần khóa xóa trả 423 (không phải 422).
- Hai tệp đã sửa từ trước U3 nhưng đi cùng U3, có trong `source-manifest.json`: `deploy/lighthouse/run.mjs` và `scripts/tests/u1/lighthouse.test.mjs` (RUNS 3 thành 5).
- Test thêm sau review: `login` mật khẩu đúng song song với lần khóa (không còn vé), `setup/complete` khi khóa (423, không phiên), confirm đúng sau khi lần khóa xóa vé. Sau sửa: xUnit đơn vị Admin 149 đạt, tích hợp Admin 140 đạt.
- Test cũ phải sửa vì hành vi mới: `ContentSchemaTests` (thêm bảng `security_events`), `AdminApiHost` (mặc định nới `admin-login` lên 1000 và `MaxFailedAttempts` lên 20 cho các test của Unit trước; test của U3 tự gỡ).
