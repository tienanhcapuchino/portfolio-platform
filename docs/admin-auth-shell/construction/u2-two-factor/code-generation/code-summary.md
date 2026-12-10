# Code Summary – u2-two-factor

**Collaborator:** developer-agent

Phương pháp: test-after theo từng tầng, chiến lược Standard. Kế hoạch 23 bước đã làm xong và tích hết. Danh sách tệp đầy đủ ở `source-manifest.json`; truy vết AC/BR tới mã và test ở `traceability.json`.

## Đã xây

- **Domain**: `TotpCredential`, `RecoveryCode`, `PendingLogin` (mục đích Verify/Setup, hạn 5 và 15 phút), `AdminSession.UsedRecoveryCode`.
- **Application**: `Base32`, `TotpGenerator` (RFC 6238, cửa sổ ±1, `FixedTimeEquals`), `SecretProtector` (AES-256-GCM, AAD `totp-secret:<accountId>`), `RecoveryCodeGenerator` / `RecoveryCodeHasher` (HKDF rồi HMAC-SHA256), `PendingTicketCodec`, `OtpauthUri`; `AdminAuthSettings.EncryptionKey` (kiểm khi bật, lỗi không nêu giá trị); `IAdminIdentity` viết lại; `IAdminSessions` tách `CreateAsync` / `PurgeExpiredAsync`.
- **Infrastructure**: 3 bảng `totp_credentials`, `recovery_codes`, `pending_logins` và cột `used_recovery_code` (migration `20261209104402_AddTwoFactor`, cộng thêm, `Down` chạy được); `AdminIdentityService` (xóa vé trước, rồi `UPDATE` có điều kiện, rồi chèn phiên, trong một giao dịch; `BeginPending` thử lại tối đa 8 lần khi 23505) và `ResetAdminTwoFactorService`.
- **API**: `login` chỉ cấp vé `pf_pending`; `2fa/verify`, `2fa/setup/start|confirm|complete`; `session` trả trạng thái 2FA thật; `logout` xóa cả hai cookie; lệnh `reset-admin-2fa` (mã thoát 0/1/2/3, chỉ cần chuỗi kết nối); `ErrorHandlingMiddleware` ghi `SecretProtectionException` bằng thông điệp cố định, không kèm exception. Gỡ cờ `TwoFactorRequired` và đường chỉ-mật-khẩu. OpenAPI và `@portfolio/api-client` đã sinh lại.
- **Admin UI**: `TwoFactorPage` (L2, mã ứng dụng hoặc mã khôi phục), `SetupTwoFactorPage` (E1: khóa nhập tay, QR, xác nhận, mười mã khôi phục, cảnh báo `beforeunload`), `QrCode` (SVG nội tuyến, nạp lười, `qrcode-generator@2.0.4`), `AuthProvider` (trạng thái `pending`, vé hết hạn), `LoginPage` tách wrapper và `LoginForm` (mật khẩu bị gỡ khỏi bộ nhớ khi sang L2/E1), VI và EN.
- **Triển khai**: `docker-compose.yml` thêm `ADMIN_ENCRYPTION_KEY` (chỉ `api`, là bí mật trong `compose-rules.ps1`), gỡ `ADMIN_TWO_FACTOR_REQUIRED`; `.env.example` và `deploy/README.md` mục 1.8 (tạo, sao lưu, đọc lại, mất khóa, đặt lại 2FA, `verify` trả 500, cấm rollback về SHA của U1); `release.sh` thêm `gen-admin-key` (umask 077, chỉ ghi khi chưa có, in một lần, không nhận tham số) và `reset-admin-2fa`, `preflight` cảnh báo khi cờ bật mà khóa trống.
- **E2E (viết, typecheck, lint xanh; chưa chạy)**: `docker-compose.e2e.yml` dùng `${ADMIN_ENCRYPTION_KEY:?}`; `scripts/e2e.ps1`, `scripts/lighthouse.ps1` và `test.yml` sinh khóa ngẫu nhiên mỗi lần chạy (không có chuỗi khóa trong repo); `e2e.ps1` chạy `reset-admin-2fa` sau `seed-admin`; spec `admin-u2-setup` (thiết lập qua giao diện, axe cho E1), `admin-u2-two-factor` (TOTP, mã sai, mã khôi phục dùng một lần, vé hết hạn, axe cho L2 sáng và tối); `admin-u1-password-login` đi qua bước 2; `playwright.config.ts` chia project theo chuỗi `admin-setup`, `admin-login`, `admin-two-factor` vì dùng chung một tài khoản và mỗi mã chỉ dùng một lần.
- **Sàn chất lượng**: mẫu 90% của `scripts/lib/coverage.ps1` đã phủ `TwoFactor`, vé chờ, `Portfolio.Api.Admin`; thêm `ResetAdmin2faCommand`; thêm test cho mẫu. Không hạ ngưỡng nào. `ci.yml` không cần đổi.
- **Tài liệu U1**: ghi chú "thay thế bởi U2" ở 9 tệp, cả bản `aidlc/` và `docs/` (functional-spec, rules, infrastructure-specification, code-generation-plan, code-summary của U1, unit-of-work và hai tệp cùng thư mục, bolt-plan). `contract-summary.md` C2/C5/C6 chưa sửa (đến lúc kết thúc Construction).

## Test

- Unit backend Admin: 125 (69 cũ, 56 mới). Toàn bộ UnitTests: 355 qua.
- Integration backend: 264 trong toàn bộ project (103 thuộc Admin); `ContentSchemaTests` được cập nhật cho ba bảng mới.
- Vitest admin: 92 test ở auth/shell/i18n/u1 (gồm `two-factor`, `setup`, `setup-qr-failure`).
- Test script PowerShell: `deployment-pipeline` 37 (trên Windows bỏ qua các test cần quyền 600 và symlink, chạy trên Linux), `u1-repo-rules` 45.
- Playwright: 2 spec mới và 1 spec sửa, chưa chạy (chạy ở Build and Test qua `scripts/e2e.ps1`).

## Verify

`pwsh -File scripts/verify.ps1` **xanh** ("verify passed") ở lần chạy cuối, sau khi sửa các lỗi dưới đây. Sàn coverage: backend 94,32% (sàn 80%), backend đăng nhập admin 94,68% (sàn 90%), web 98,21%, admin 96,07% (sàn 80%); ngân sách bundle: admin 106,6 KB trên 250 KB, 8 trang web dưới 150 KB. Các lần chạy trước đó đỏ vì: (a) `lint` bắt `react-hooks/refs` ở `SetupTwoFactorPage` (đã sửa bằng component `Feedback` và `focusTick`); (b) `format` ở hai tệp (đã `prettier --write`); (c) `ContentSchemaTests` chưa liệt kê ba bảng mới (đã cập nhật); (d) test log dùng dấu hiệu bốn chữ số `8841` có thể trùng chuỗi hex ngẫu nhiên của trace id (test của U1, nay đổi thành `zqxj`; cùng sửa cho test mới dùng `9917`).

## Lệch so với kế hoạch và thiết kế

1. Kiểm tra cấu hình ném `ConfigurationException` (mẫu của U1), không phải `OptionsValidationException`.
2. `IResetAdminTwoFactor` / `ResetAdminTwoFactorService` tách khỏi `IAdminIdentity` để lệnh không cần khóa mã hóa.
3. Thêm `CancelPendingAsync` vào `IAdminIdentity` (cần cho BR11.5).
4. `IAdminSessions.CreateAsync(accountId, usedRecoveryCode, ct)` giữ hậu tố `Async` thay vì `Create`.
5. `PendingLogin.Purpose` lưu dạng chuỗi "Verify"/"Setup".
6. Phương thức miền `StartSetup`/`Confirm` có, nhưng lưu trữ dùng `ExecuteUpdate` có điều kiện (cần cho tranh chấp).
7. Che dữ liệu nhạy cảm trong log do bản tóm tắt yêu cầu theo danh sách cho phép đã có sẵn; không thêm bộ lọc mới.
8. Thư viện QR chọn không qua Context7 (khóa API không hợp lệ): dựa trên metadata npm, README và `.d.ts` đã cài. `pnpm install` in "1 deprecated package is still installed", chưa xác định gói nào.
9. Nút tải mã khôi phục dùng blob URL qua thẻ `a`, không thuộc `default-src 'self'`.
10. Bộ test `SetupTwoFactorPage` đổi cách lấy tiêu điểm ô mã sang `focusTick` để qua luật `react-hooks/refs`.
11. `scripts/lighthouse.ps1` cũng nhận khóa ngẫu nhiên mỗi lần chạy vì dùng chung `docker-compose.e2e.yml`.

## Khoảng trống đã biết

- E2E chưa chạy; trình tự TOTP có thể phải chờ tới 30 giây giữa hai lần đăng nhập vì mỗi bước thời gian chỉ dùng một lần.
- Chưa có quy trình đổi khóa mã hóa (ghi trong README: mất hoặc đổi khóa thì đặt lại 2FA).
- Test cần quyền 600 của `release.sh` (`gen-admin-key`, `preflight`) chỉ chạy được trên Linux; đã kiểm bằng tay trong container Linux (khóa 32 byte, ghi một lần, quyền 600, cảnh báo đúng).
- Test tích hợp `A_database_that_is_down_answers_500...` (Content, không thuộc U2) lỗi một lần trong một lần chạy verify (`Can't close, connection is in state Connecting`), chạy lại riêng 3 lần đều qua và qua trong lần verify cuối; coi là không ổn định, chưa sửa.
- Một lần chạy verify bị treo khi container PostgreSQL của test ở trạng thái paused (test "database down"); đã dừng và chạy lại.

## Assumptions & Open Questions

### Assumptions

- Thư viện QR `qrcode-generator@2.0.4` phù hợp CSP và ngân sách bundle. [assumption]

### Open questions

None.

## Sources

- `construction/u2-two-factor/code-generation/code-generation-plan.md`
- `construction/u2-two-factor/code-generation/unit-test-instructions.md`

## Sửa sau checkpoint

- `VerifyTotpAsync` (`AdminIdentityService`): xóa vé có điều kiện trước, rồi mới đọc credential và kiểm mã, vì test song song `Two_verifications_at_once_with_the_same_ticket_and_code_open_exactly_one_session` đỏ trên CI (request đến muộn nhận `invalid_code` thay vì `session_expired`, BR11.4). `security-design.md` mục 2 đã cập nhật. Sửa này chưa qua reviewer lần hai.
- `apps/admin/vitest.config.ts`: `testTimeout` 20 giây và test QR chờ tới 10 giây vì hai test UI của E1 hết giờ khi máy bận; không đổi ngưỡng coverage nào.
- `BeginPendingAsync`: tăng số lần thử lại từ 1 lên 8 vì CI (2 vCPU) làm test `Two_logins_at_once_end_with_one_ticket_and_no_error` (4 login đồng thời) đỏ với lỗi 23505 ở lần thử thứ hai; reviewer đã nêu rủi ro này ở Minor 1. Chưa qua reviewer lần hai.
