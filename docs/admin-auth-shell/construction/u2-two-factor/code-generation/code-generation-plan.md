# Code Generation Plan – u2-two-factor

## Summary

- Builds: xác thực hai bước cho đăng nhập admin: vé chờ `pf_pending`, TOTP (RFC 6238, tự cài đặt), mã khôi phục, thiết lập 2FA lần đầu (E1), màn bước 2 (L2), mã hóa khóa TOTP (AES-256-GCM, `AdminAuth__EncryptionKey`), lệnh `reset-admin-2fa` và `gen-admin-key` của `release.sh`; gỡ cờ `TwoFactorRequired` và đường chỉ-mật-khẩu của U1
- Touches: `src/Portfolio.{Domain,Application,Infrastructure,Api}` (thư mục `Admin`), migration mới, `apps/admin/src/features/auth`, `packages/api-client` (sinh lại), `deploy/` (Compose, `.env.example`, README, `release.sh`, E2E), `scripts/` (compose-rules, coverage, e2e), `tests/`, và chỉnh test và tài liệu U1 bị ảnh hưởng
- Tests: khoảng 95 test: xUnit đơn vị và tích hợp (Testcontainers) cho backend, Vitest cho admin, test script PowerShell, 3 spec Playwright E2E (chạy ở Build and Test); sàn coverage 80% toàn bộ, 90% cho module đăng nhập

Phương pháp: **test-after** theo từng tầng (Domain, Application, Infrastructure, API, UI): cài đặt tầng đó rồi viết và chạy test của chính tầng đó trước khi sang tầng kế tiếp. Chiến lược kiểm thử: Standard (5–8 test mỗi thành phần). Hợp đồng kiểm thử: `aidlc engine testing-posture render`.

Tên không gian tên và đường dẫn là đề xuất từ NFR Design; giữ đúng khi cài đặt. Mọi thay đổi giữ quy ước U1: snake_case ở CSDL, Guid v7, `created_at`/`updated_at` qua interceptor (riêng câu `ExecuteUpdate` tự đặt `updated_at`), build `-warnaserror`.

## Các bước

### Bước 0. Chuẩn bị và sẵn sàng chạy test

- [x] Step 1. Xác nhận lệnh chạy test theo Unit chạy được trước test đầu tiên: `dotnet test tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj --nologo --filter "FullyQualifiedName~Portfolio.UnitTests.Admin"`, bộ lọc tích hợp tương ứng (Docker đang chạy) và `pnpm --filter ./apps/admin exec vitest run src/__tests__/auth`. Brownfield: chỉ kiểm, không dựng runner mới.

### Backend – tầng Domain

- [x] Step 2. Thực thể `TotpCredential` (`src/Portfolio.Domain/Admin/TotpCredential.cs`: `id`, `account_id`, `encrypted_secret`, `enabled_at`, `last_used_step` (long), `created_at`, `updated_at`), `RecoveryCode` (`id`, `account_id`, `code_hash`, `used_at`, `created_at`, `updated_at`), `PendingLogin` (`id`, `account_id`, `token_hash`, `purpose` verify|setup, `pending_totp_secret`, `pending_recovery_code_hashes`, `confirmed_step`, `expires_at`, `created_at`, `updated_at`; `IsValid(now)`); thêm `UsedRecoveryCode` (bool, mặc định false) cho `AdminSession`. Lý do: entities.md, BR11.1–BR11.4, BR13.5, BR14.2.
- [x] Step 3. Test đơn vị Domain (`tests/Portfolio.UnitTests/Admin/Domain/`): vé hợp lệ/hết hạn/sai mục đích, cờ `UsedRecoveryCode`, bước xác nhận.

### Backend – tầng Application

- [x] Step 4. Mật mã thuần trong `src/Portfolio.Application/Admin/TwoFactor/`: `Base32` (RFC 4648), `TotpGenerator` (HMAC-SHA1, 6 chữ số, 30 giây, `Validate(key, code, now, long? lastUsedStep)` trả bước khớp, ±1 bước, không dừng sớm, `FixedTimeEquals`, dùng `TimeProvider`), `SecretProtector` (`Protect/Unprotect(plain, accountId)`, AES-256-GCM, nonce 12 byte, AAD `totp-secret:<accountId>`, tiền tố `v1.`, `SecretProtectionException`), `RecoveryCodeGenerator` (31 ký tự, 10 ký tự, `XXXXX-XXXXX`, `RandomNumberGenerator.GetInt32`), `RecoveryCodeHasher` (chuẩn hóa BR13.2; HKDF-SHA256 info `portfolio-admin/recovery-code/v1`; HMAC-SHA256 hex), `PendingTicketCodec` (32 byte, base64url, SHA-256). Lý do: NFR1.10–NFR1.14, BR12.1, BR13.1–BR13.2, BR17.1.
- [x] Step 5. `AdminAuthSettings`: thêm `EncryptionKey` (base64, đúng 32 byte; chỉ kiểm khi `Enabled`; lỗi khởi động không chứa giá trị khóa); gỡ `TwoFactorRequired` nếu có trong mã; `LoadForCommand` cho `reset-admin-2fa` không cần khóa (BR17.2, BR19.1).
- [x] Step 6. Hợp đồng ứng dụng: mở rộng `IAdminIdentity` (`BeginPending`, `VerifySecondFactor`, `StartSetup`, `ConfirmSetup`, `CompleteSetup`, `GetSecurityStatus`, `ResetTwoFactor`) và `IAdminSessions` (`Create(accountId, usedRecoveryCode)`, tách `PurgeExpiredAsync` chạy sau commit); đổi `login` không còn trả phiên (C3, C4, BR19.1).
- [x] Step 7. Test đơn vị Application (`tests/Portfolio.UnitTests/Admin/Application/`): vector RFC 6238 và RFC 4648, cửa sổ ±1 và phát lại, `SecretProtector` (vòng khứ hồi, AAD sai, dữ liệu bị sửa, tiền tố lạ, khóa sai), mã khôi phục (bộ chữ, độ dài, không trùng, chuẩn hóa, HMAC ổn định), cấu hình khóa (thiếu, sai base64, sai độ dài, tắt thì không bắt buộc).

### Backend – tầng Infrastructure và migration

- [x] Step 8. Cấu hình EF trong `AdminModelConfiguration.cs`: bảng `totp_credentials`, `recovery_codes`, `pending_logins` (ràng buộc duy nhất `account_id` cho hai bảng đầu và `pending_logins`, `token_hash`, `code_hash`; khóa ngoại cascade về `admin_account`) và cột `admin_session.used_recovery_code` (mặc định false); `DbSet`.
- [x] Step 9. Migration `AddTwoFactor` (`dotnet ef migrations add`), additive, cập nhật snapshot (NFR8.7).
- [x] Step 10. Triển khai nghiệp vụ trong `AdminIdentityService` và `AdminSessionStore`: giao dịch dùng chung `DbContext`; cổng một-lần (xóa vé có điều kiện trước, rồi cập nhật `last_used_step < s` hoặc `used_at IS NULL`, rồi chèn phiên); `setup/start|confirm|complete` theo quy tắc BR14 với câu cập nhật có điều kiện, nhận 23505 theo tên ràng buộc; `BeginPending` thử lại một lần; dọn tối đa 100 vé hết hạn ngoài giao dịch; `ResetTwoFactor` xóa 2FA, mã, vé và hủy phiên trong một giao dịch (NFR1.15, NFR8.8–NFR8.12, BR11–BR16).
- [x] Step 11. Test tích hợp Infrastructure (Testcontainers, `tests/Portfolio.IntegrationTests/Admin/Persistence/`): migration lên/xuống, hai `verify` song song cùng mã TOTP và cùng mã khôi phục chỉ một thành công (kể cả cùng vé: bên thua `session_expired`), hai `complete` song song, `confirm` song song, hai `login` đồng thời, lỗi chèn phiên rollback, đặt lại 2FA, vé hết hạn, ràng buộc duy nhất, đếm số câu SQL của `verify` ≤ 6.

### Backend – tầng API

- [x] Step 12. Endpoint trong `AdminAuthEndpoints`: sửa `login` (trả `{ next: verify|setup }`, đặt cookie `pf_pending`, không phiên); thêm `POST /api/admin/auth/2fa/verify`, `2fa/setup/start`, `2fa/setup/confirm`, `2fa/setup/complete` (`AllowAnonymous`, xác thực bằng vé, kiểm `kind` và `code` ≤ 64 trước truy cập CSDL, bộ ánh xạ lỗi duy nhất `invalid_code`/`session_expired`/`validation_failed`); `session` trả `twoFactorEnabled`, `recoveryCodesRemaining`, `usedRecoveryCodeThisSession`; `logout` xóa cả `pf_pending`; cookie `pf_pending` (`HttpOnly`, `SameSite=Strict`, `Path=/api/admin/auth`, `Secure` theo `AdminAuth__SecureCookie`) (BR11–BR15, BR19.1).
- [x] Step 13. Lệnh `reset-admin-2fa` (`src/Portfolio.Api/Commands/ResetAdmin2faCommand.cs`, mẫu `SeedAdminCommand`: mã thoát 0/1/2/3, đầu ra một dòng cố định, không cần khóa) nối vào `Program.cs`; nhật ký: sự kiện `AdminAuthEvent`, redact thân và cookie của `2fa/*` và `pf_pending`, `SecretProtectionException` ghi không chứa dữ liệu (BR16, NFR2.2–NFR2.5).
- [x] Step 14. Hợp đồng API: cập nhật OpenAPI cho các endpoint mới và thay đổi của `login`/`session`, chạy `pwsh -File scripts/update-contract.ps1` để sinh lại `@portfolio/api-client`.
- [x] Step 15. Test API tích hợp (`tests/Portfolio.IntegrationTests/Admin/Api/`): luồng verify TOTP và mã khôi phục (cờ cookie phiên và `pf_pending`, mã sai/đã dùng/phát lại cùng thân `invalid_code`), vé thiếu/hết hạn/sai mục đích `session_expired` và xóa cookie, thiết lập đủ ba bước (mười mã một lần, `confirm` lần hai 422, `complete` thiếu `acknowledged`), `login` không bao giờ cấp phiên, `session` có trường 2FA, CSRF của `2fa/*`, 413 và 422, đăng xuất xóa vé, log không chứa giá trị đánh dấu (khóa, mã, vé), khóa sai cho 500 ở `verify` TOTP. Cập nhật test của U1 vì `login` không cấp phiên: các test cần phiên dùng helper thiết lập 2FA. Test đơn vị `ResetAdmin2faCommand` (mã thoát, idempotent).

### Admin SPA – tầng UI

- [x] Step 16. Lớp truy cập: `authApi.login` chấp nhận `verify` và `setup`; thêm `verify`, `setupStart`, `setupConfirm`, `setupComplete`; `AuthProvider` có trạng thái chờ (bước 2, thiết lập) và chuyển màn theo `next`; tải lại trang trong trạng thái chờ về L1 (BR18.1, BR18.5).
- [x] Step 17. Màn L2 (`src/features/auth/TwoFactorPage.tsx`: ô mã tự focus, đổi mã ứng dụng và mã khôi phục kèm `aria-live`, Enter gửi, khóa nút khi gửi, Quay lại gọi `logout`, thông báo `invalid_code` chung và xóa ô) và E1 (`SetupTwoFactorPage.tsx`: ba bước, QR dựng ở trình duyệt từ `otpauthUri` bằng thư viện nhỏ nạp lười (chọn bản qua tài liệu thư viện ở bước này, khớp CSP và ngân sách bundle), khóa nhập tay chọn được, mười mã khôi phục với nút chép/tải, ô tick và nút Hoàn tất bị khóa tới khi tick, cảnh báo khi rời trang); chuỗi VI/EN mới; thông báo "hết thời gian xác minh" ở L1 (BR18.1–BR18.6).
- [x] Step 18. Test Vitest + Testing Library + MSW (`src/__tests__/auth/`): đúng mã, sai mã, đổi chế độ mã khôi phục, vé hết hạn về L1, Quay lại, thiết lập đủ ba bước, cổng tick, cảnh báo rời trang, lỗi mạng kèm Thử lại; cập nhật test của U1 cho luồng `next`. Ngưỡng 90% cho `src/features/auth/**` giữ nguyên.

### Hạ tầng, script và E2E

- [x] Step 19. `deploy/docker-compose.yml`: thêm `ADMIN_ENCRYPTION_KEY` (`${ADMIN_ENCRYPTION_KEY:-}`, chỉ service `api`), gỡ `ADMIN_TWO_FACTOR_REQUIRED`; `scripts/lib/compose-rules.ps1` thêm biến vào `SecretVariables` (service `api`) và gỡ biến khỏi `PlainVariables`, kèm test của luật; `deploy/.env.example` và `deploy/README.md` (khóa mã hóa: tạo, sao lưu, đọc lại, mất khóa; đặt lại 2FA; `verify` trả 500; cấm rollback về SHA U1 sau khi bật 2FA).
- [x] Step 20. `deploy/remote/release.sh`: lệnh con `gen-admin-key` (`umask 077`, ghi vào `$ROOT/shared/.env` chỉ khi chưa có giá trị, giữ quyền 600, in khóa một lần, không đổi khi đã có) và `reset-admin-2fa` (`docker exec portfolio-api-1 dotnet Portfolio.Api.dll reset-admin-2fa`, chuyển mã thoát); `cmd_preflight` cảnh báo khi `ADMIN_AUTH_ENABLED=true` mà khóa trống; cập nhật `scripts/tests/deployment-pipeline.tests.ps1` (danh sách lệnh con, LF, không nhận khóa qua tham số).
- [x] Step 21. E2E: `deploy/docker-compose.e2e.yml` dùng `${ADMIN_ENCRYPTION_KEY:?}`; `scripts/e2e.ps1` và `test.yml` sinh khóa ngẫu nhiên mỗi lần chạy rồi xuất vào môi trường (không có chuỗi khóa trong repo); helper Playwright thiết lập 2FA qua giao diện (đọc khóa nhập tay, tự tính TOTP); spec `tests/e2e/specs/admin-u2-two-factor.spec.ts` (thiết lập 2FA rồi đăng nhập bằng TOTP, đăng nhập bằng mã khôi phục và mã đó không dùng lại, vé hết hạn) kèm axe cho L2 và E1; cập nhật `admin-u1-password-login.spec.ts` và `tests/e2e/support/admin-account.ts` đi qua bước 2. Chạy ở Build and Test.
- [x] Step 22. Sàn chất lượng: mở rộng bộ lọc 90% của `scripts/checks/coverage.ps1` và `scripts/lib/coverage.ps1` sang `TwoFactor`, vé chờ, `ResetAdmin2faCommand` (đã gần như phủ bởi mẫu `Admin`); ngân sách bundle admin giữ (QR nạp lười); `ci.yml` đổi nếu bộ lọc đường dẫn cần. Không hạ ngưỡng nào.
- [x] Step 23. Tài liệu U1 bị ảnh hưởng: gỡ `ADMIN_TWO_FACTOR_REQUIRED`, BR2.1 và mô tả `next = session` ở bản `aidlc/` và bản sao `docs/` của U1 (infrastructure-specification, functional-spec, rules, nfr-design) bằng ghi chú "thay thế bởi U2"; cập nhật `contract-summary.md` C2/C5/C6 khi kết thúc Construction (không thuộc stage này).

## Truy vết từ AC và quy tắc tới bước

| Mã | Bước |
|---|---|
| AC1.1.1, AC2.1.1, BR11.1, BR18.1 | 10, 12, 16 |
| AC1.1.5, AC1.1.6, BR11.2–BR11.4 | 10, 12, 15 |
| AC1.2.1–AC1.2.3, BR12.1–BR12.4 | 4, 10, 12, 15 |
| AC1.2.4, AC1.2.5, BR11.5, BR18.2–BR18.4 | 12, 17 |
| AC1.3.1–AC1.3.3, BR13.1–BR13.5, BR15.1 | 4, 10, 12, 15 |
| AC2.1.2–AC2.1.6, BR14.1–BR14.4, BR17.1, BR18.5, BR18.6 | 4, 10, 12, 17 |
| AC7.2.1–AC7.2.5, BR16.1–BR16.3 | 10, 13, 20 |
| BR17.2, BR17.3 | 5, 10 |
| BR19.1 | 5, 6, 12, 15, 19, 21, 23 |
| NFR8.7, NFR1.10–NFR1.20, NFR2.2–NFR2.5, NFR3.2 | 4, 8, 9, 10, 19, 20 |

## Assumptions & Open Questions

### Assumptions

- Thư viện sinh QR và phiên bản cụ thể được chọn ở Step 17 qua tài liệu của thư viện; nếu không có thư viện phù hợp CSP và ngân sách bundle thì dừng và hỏi lại. [assumption]
- Sửa test và tài liệu của U1 (Step 15, 21, 23) là hệ quả trực tiếp của [Q1] Functional Design (gỡ đường chỉ-mật-khẩu). [assumption]
- Ước lượng 95 test là xấp xỉ theo chiến lược Standard. [assumption]

### Open questions

None.

## Sources

- `construction/u2-two-factor/functional-design/{functional-spec,rules,entities}.md`
- `construction/u2-two-factor/nfr-requirements/*.md`
- `construction/u2-two-factor/nfr-design/*.md`
- `construction/u2-two-factor/infrastructure-design/*.md`
- `construction/u1-password-login/code-generation/code-generation-plan.md`

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "Với mỗi tầng có thể test (Domain, Application, API của backend; logic và component của UI), chúng tôi cài đặt tầng đó trước, rồi viết và chạy test của chính tầng đó trước khi chuyển sang tầng kế tiếp.",
  "scope": "feature",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: Chủ dự án chọn Q4 = A (\"Viết code xong mới viết test cho từng lớp (test-after) – mặc định của framework\"); khớp với `scripts/verify.ps1` chạy test sau build và với mặc định của org.md. Lịch sử git và cây test hiện tại (test xUnit/Vitest đi cùng từng Unit) không mâu thuẫn với lựa chọn này.\n- **Ordering**: Với mỗi tầng có thể test (Domain, Application, API của backend; logic và component của UI), chúng tôi cài đặt tầng đó trước, rồi viết và chạy test của chính tầng đó trước khi chuyển sang tầng kế tiếp.\n- Độ phủ: sàn **80% line coverage cho toàn bộ backend và toàn bộ UI** (web + admin), và **tối thiểu 90% cho các module đăng nhập** (tài khoản, TOTP, mã khôi phục, khóa tài khoản sau lần sai, phiên). Các ngưỡng này không được hạ ở bước Build and Test để cho một bước qua; `scripts/checks/coverage.ps1` kiểm tra sàn 80% trong `verify.ps1`.\n- Cho công việc đăng nhập admin: E2E Playwright cho các luồng đăng nhập (mật khẩu, TOTP, mã khôi phục, khóa tài khoản sau 5 lần sai) là **bắt buộc**, dùng khóa bí mật (seed) TOTP cố định trong môi trường test (môi trường test không có Cloudflare Access); kèm test bảo mật ở mức API (khóa tài khoản, giới hạn tốc độ, cờ của cookie).\n- Trước khi đề nghị duyệt bất kỳ thay đổi nào: `pwsh -File scripts/verify.ps1` phải xanh. Nó gồm: kiểm tra Compose, quét secret, build `-warnaserror`, kiểm tra hợp đồng API, test backend, test script PowerShell, `pnpm lint`, kiểm tra format (`dotnet format`, Prettier), `typecheck`, test UI có coverage, sàn coverage, và giới hạn dung lượng bundle.\n- Trước khi merge PR của mỗi Unit: chạy workflow `test.yml` (chạy tay hoặc được gọi; test đầy đủ, E2E, Trivy, Lighthouse, smoke) và nó phải xanh.\n- `ci.yml` chạy tự động trên mỗi PR vào `main`, không chạy test: gồm kiểm tra Compose và quét secret trên các commit của PR, cùng build/format/lint/typecheck theo bộ lọc đường dẫn (backend, web, admin, contract); lỗi thì chặn merge qua check `ci-gate`.\n- Công cụ: backend xUnit + Testcontainers (cần Docker đang chạy); UI Vitest + React Testing Library + MSW; E2E Playwright (+ `@axe-core/playwright`, `toHaveScreenshot()`); contract test bằng sinh lại client từ OpenAPI rồi `git diff`/`tsc`; Lighthouse CI.\n- E2E chạy trên chính Docker image sẽ deploy (`docker-compose.e2e.yml`), dữ liệu seed cố định, Turnstile test key, tài khoản admin seed + `storageState`; môi trường test không có Cloudflare Access.\n- Ngưỡng chất lượng khác: Lighthouse ≥ 95 (gồm Accessibility ≥ 95); không có lỗi a11y nghiêm trọng (axe)."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:0e02bc979432411a20d779e8206a7228018e3fee93c841bae9a63279a5d52db0",
  "contract_sha256": "sha256:275eb501ba03310507850714c39b0d58d03947d25165c766b095ba547b5c6b75"
}
```
