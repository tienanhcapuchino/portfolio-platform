# Code Generation Plan – u3-lockout-limits

## Summary

- Builds: khóa tài khoản sau 5 lần sai (bộ đếm nguyên tử `UPDATE ... RETURNING`, khóa 60 phút, 423 kèm `Retry-After`), giới hạn tần suất `admin-login` (429), bảng nhật ký bảo mật `SecurityEvent`, màn L3 "tài khoản bị khóa" và Alert 429, `seed-admin` mở khóa, `reset-admin-2fa` ghi sự kiện
- Touches: `src/Portfolio.{Domain,Application,Infrastructure,Api}` (thư mục `Admin`, `Commands`), `appsettings.json`, migration mới, `apps/admin/src/features/auth` và i18n, `packages/api-client` (sinh lại), `deploy/` (overlay E2E, README), `tests/` (xUnit, Vitest, Playwright, test script), `scripts/` và chỉnh test và tài liệu U1/U2 bị ảnh hưởng
- Tests: khoảng 70 test: xUnit đơn vị và tích hợp (Testcontainers) cho backend, Vitest cho admin, test cấu hình và script PowerShell, 3 spec Playwright E2E (chạy ở Build and Test); sàn coverage 80% toàn bộ, 90% cho module đăng nhập
- Adds: 2 phần tử dữ liệu không có yêu cầu nào đòi hỏi trực tiếp: cột `security_events.id` (khóa chính Guid v7) cùng khóa ngoại `account_id`, và `created_at`/`updated_at` của `security_events`; xem Assumptions

Phương pháp: **test-after** theo từng tầng (Domain, Application, Infrastructure, API, UI): cài đặt tầng đó rồi viết và chạy test của chính tầng đó trước khi sang tầng kế tiếp. Chiến lược kiểm thử: Standard (5–8 test mỗi thành phần). Hợp đồng kiểm thử: `aidlc engine testing-posture render`.

Tên lớp, thứ tự khóa hàng và SQL lấy từ NFR Design (`security-design.md`, `logical-components.md`); giữ đúng khi cài đặt. Quy ước giữ nguyên: snake_case ở CSDL, Guid v7, `created_at`/`updated_at` qua interceptor (riêng câu `ExecuteUpdate`/SQL thô tự đặt `updated_at`), build `-warnaserror`, `LoginAttemptGuard` và `SecurityAudit` nằm trong namespace `Portfolio.Infrastructure.Admin` để bộ lọc coverage 90% hiện có bao chúng. Không ghi mật khẩu, mã, vé, cookie hay IP vào log hay `security_events`.

## Các bước

### Bước 0. Sẵn sàng chạy test

- [x] Step 1. Xác nhận ba lệnh chạy test theo Unit chạy được trước test đầu tiên (xem `unit-test-instructions.md`): xUnit đơn vị, xUnit tích hợp (Docker đang chạy) và Vitest. Brownfield: chỉ kiểm, không dựng runner mới.

### Backend – tầng Domain

- [x] Step 2. Thêm vào `AdminAccount` (`src/Portfolio.Domain/Admin/AdminAccount.cs`) hai trường `FailedAttempts` (int, mặc định 0, tối đa 20) và `LockedUntil` (DateTimeOffset?, null), cùng `IsLocked(now)`; thực thể mới `SecurityEvent` (`SecurityEvent.cs`: `Id`, `Type` ∈ `account_locked|admin_seeded|two_factor_reset`, `OccurredAt`, `AccountId`; `Id` Guid v7 và `created_at`/`updated_at` theo quy ước bảng). Lý do: entities.md, BR20.1, BR20.2, BR24.1–BR24.4 (xem Assumptions).
- [x] Step 3. Test đơn vị Domain (`tests/Portfolio.UnitTests/Admin/Domain/`): `IsLocked` (null, tương lai, đúng ngưỡng, quá khứ), loại sự kiện hợp lệ.

### Backend – tầng Application

- [x] Step 4. `AdminAuthSettings`: thêm `MaxFailedAttempts` (mặc định 5, hợp lệ 1–20) và `LockDuration` (mặc định 60 phút, hợp lệ 1 phút–24 giờ) với kiểm cận lúc khởi động chỉ khi `Enabled` (NFR1.28); lỗi khởi động không chứa giá trị nhạy cảm. Lý do: BR20.1, BR20.3.
- [x] Step 5. Hợp đồng ứng dụng: `IAdminIdentity` mở rộng (kết quả `TwoFactorFailure.AccountLocked` và lỗi `AccountLocked(retryAfter)` cho `login`; `IsLocked` cho cổng khóa), hằng `SecurityEventTypes`. Lý do: BR21.1, BR21.6, BR22.
- [x] Step 6. Test đơn vị Application (`tests/Portfolio.UnitTests/Admin/Application/`): cận hợp lệ của cấu hình (thiếu, dưới cận, trên cận, tắt thì không bắt buộc).

### Backend – tầng Infrastructure và migration

- [x] Step 7. Cấu hình EF trong `AdminModelConfiguration.cs`: cột `admin_account.failed_attempts integer NOT NULL DEFAULT 0` và `locked_until timestamptz NULL`; bảng `security_events` (`id`, `type`, `occurred_at`, `account_id` khóa ngoại cascade về `admin_account`, `created_at`, `updated_at`); `DbSet<SecurityEvent>`.
- [x] Step 8. Migration `AddLockoutAndSecurityEvents` (`dotnet ef migrations add`), cộng thêm và có `Down`, cập nhật snapshot (NFR8.14).
- [x] Step 9. `LoginAttemptGuard` (`src/Portfolio.Infrastructure/Admin/LoginAttemptGuard.cs`, [Q1] NFR Design): câu `UPDATE ... RETURNING` một lệnh (dạng CTE `WITH u AS (...) SELECT` nếu `Database.SqlQuery` bọc truy vấn con), cập nhật bộ đếm về 0 ở giao dịch bước 2, ghi lần sai ở giao dịch riêng sau khi giao dịch bước 2 đã đóng với `CancellationToken.None`, `IsDeadlock` (40P01 trực tiếp hoặc bọc), thử lại đúng một lần; `SecurityAudit` ghi `security_events` cùng giao dịch với lần khóa.
- [x] Step 10. Sửa `AdminIdentityService`: cổng khóa `AsNoTracking` đọc hàng tài khoản duy nhất ở đầu `login` và các bước 2 (423 kèm `Retry-After`, xóa `pf_pending`, không cấp vé khi khóa); đổi mọi giao dịch tạo phiên (`VerifyTotpAsync`, `VerifyRecoveryAsync`, `TryCompleteSetupAsync`) để **bắt đầu bằng cập nhật có điều kiện `admin_account` trước `SpendTicketAsync` và trước khi kiểm mã** (thứ tự khóa BR21.8); `setup/start` và `setup/confirm` giữ một cập nhật có điều kiện trên `pending_logins` (không đặt bộ đếm về 0, không tạo phiên), `confirm` gọi `LoginAttemptGuard` khi mã sai; lần khóa xóa vé đang chờ và giữ phiên (BR22); `reset-admin-2fa` thêm cập nhật tài khoản lên đầu giao dịch và chèn `two_factor_reset`.
- [x] Step 11. `SeedAdminService`: trong cùng giao dịch đặt `failed_attempts` = 0, xóa `locked_until` và chèn `admin_seeded` (BR25.3).
- [x] Step 12. Test tích hợp Infrastructure (Testcontainers, `tests/Portfolio.IntegrationTests/Admin/Persistence/`): migration lên và xuống, lần sai thứ 5 khóa và xóa vé, khóa hết hạn thì đếm lại từ 1, hai lần sai và một `verify` đúng đồng thời không deadlock (thứ tự khóa hàng) và thua thắng đúng BR11.4, mã đúng khi đang khóa 423, bộ đếm không giảm theo thời gian, `seed-admin` mở khóa, `reset-admin-2fa` ghi sự kiện, số câu SQL ghi theo endpoint (NFR9.18, NFR9.21).

### Backend – tầng API

- [x] Step 13. `src/Portfolio.Api/appsettings.json` thêm chính sách `admin-login` (10 yêu cầu mỗi phút, `Scope` `PerEndpoint`, `Subjects` `All`); áp cho năm endpoint đăng nhập (`login`, `2fa/verify`, `setup/start`, `setup/confirm`, `setup/complete`) bằng `RequireRateLimiting` (NFR1.25, NFR9.20); `UseRateLimiter` vẫn chạy trước bộ lọc endpoint.
- [x] Step 14. `AdminAuthEndpoints`: hàm trợ giúp `Locked(http, retryAfter)` cạnh `Expired` (đặt `Retry-After`, `Cache-Control: no-store`, `AdminPendingCookie.Clear`, rồi `AdminProblem(423, ErrorCodes.AccountLocked)`); `ErrorMap` thêm 423 → `account_locked`; gọi `LoginAttemptGuard` khi mật khẩu, TOTP, mã khôi phục hoặc `confirm` sai (BR21, BR22, BR23).
- [x] Step 15. Nhật ký: sự kiện `AdminAuthEvent` = `account_locked`, `admin_seeded`, `two_factor_reset` (kèm `AccountId`, không IP, email hay bí mật); 423 và 429 vào dòng tóm tắt request (NFR2.8–NFR2.10, NFR1.27).
- [x] Step 16. Hợp đồng API: cập nhật OpenAPI (423 và 429 cho năm endpoint) rồi chạy `pwsh -File scripts/update-contract.ps1` để sinh lại `@portfolio/api-client`.
- [x] Step 17. Test API tích hợp (`tests/Portfolio.IntegrationTests/Admin/Api/`): năm lần sai liên tiếp thì lần thứ 5 trả 423, 423 có `Retry-After` và xóa `pf_pending`, đúng mật khẩu khi đang khóa vẫn 423, 429 khi vượt 10/phút (chính sách mặc định, `Retry-After`), thứ tự middleware (429 trước 403/400/413), email lạ không đếm, log và `security_events` không chứa giá trị đánh dấu (mật khẩu, mã, vé, cookie, IP), cấu hình `ClientAddress__TrustedProxies` còn trong `deploy/docker-compose.yml` cho service `api`, API của overlay E2E đọc ra ngưỡng 1000. Cập nhật test U1/U2 bị ảnh hưởng (test seed của U1 vì `seed-admin` nay mở khóa).

### Admin SPA – tầng UI

- [x] Step 18. Lớp truy cập và trạng thái: `authApi` hiểu 423 (đọc `Retry-After`) và 429; `AuthProvider` có trạng thái khóa (L3), tải lại trang không mất thông báo khóa; chuyển về L3 khi bất kỳ bước nào trả 423.
- [x] Step 19. Màn L3 (`src/features/auth/LockedPage.tsx`: giờ mở khóa HH:mm theo giờ trình duyệt, `aria-live`, nút quay lại đăng nhập) và Alert 429 ở các màn đăng nhập; chuỗi VI/EN mới trong `src/i18n/messages.ts`; `data-testid` cho phần tử tương tác.
- [x] Step 20. Test Vitest + Testing Library + MSW (`src/__tests__/auth/`): 423 ở từng bước về L3, hiển thị giờ mở khóa, 429 hiện Alert, tải lại, quay lại đăng nhập; cập nhật test U1/U2 nếu bị ảnh hưởng. Ngưỡng 90% cho `src/features/auth/**` giữ nguyên.

### Hạ tầng, script và E2E

- [x] Step 21. `deploy/docker-compose.e2e.yml`: thêm cho `api` `RateLimiting__Policies__admin-login__PermitLimit: '1000'` và `AdminAuth__LockDuration: '00:01:00'` (có nháy). `deploy/docker-compose.yml` production không đổi. Test script PowerShell kiểm hai biến chỉ nằm ở overlay E2E (`scripts/tests/`).
- [x] Step 22. E2E Playwright: ba dự án nối chuỗi `admin-lockout-password`, `admin-lockout-totp`, `admin-lockout-recovery` (`dependencies` sau `admin-two-factor`), sửa `testIgnore` của `chromium` thành `/admin-u\d+-.*\.spec\.ts/`; ba spec `tests/e2e/specs/admin-u3-lockout-<password|totp|recovery>.spec.ts` (mỗi spec `test.describe.configure({ mode: 'serial' })`, `test.setTimeout` ≥ 180 giây, mở đầu bằng đăng nhập đầy đủ thành công rồi đăng xuất để bộ đếm về 0, khóa sau 5 lần sai, kiểm L3 và giờ mở khóa, đăng nhập đúng bị từ chối khi khóa, chờ khóa hết rồi đăng nhập đúng một lần); thêm `timeout-minutes` cho job `stack` của `.github/workflows/test.yml`. Chạy ở Build and Test.
- [x] Step 23. Sàn chất lượng: kiểm bộ lọc 90% của `scripts/lib/coverage.ps1` bao `LoginAttemptGuard` và `SecurityAudit` (đã bao qua namespace `Portfolio.Infrastructure.Admin`); không hạ ngưỡng nào; ngân sách bundle admin giữ.
- [x] Step 24. `deploy/README.md` thêm mục "Khóa tài khoản và giới hạn tần suất (u3-lockout-limits)": mở khóa bằng `release.sh seed-admin`, tra `security_events` bằng `sudo -u postgres psql -d portfolio -c ...` và Seq, cảnh báo không rollback về trước U3 khi đã bật đăng nhập và không bật `ADMIN_AUTH_ENABLED` trước khi U3 triển khai ([Q2]).
- [x] Step 25. Tài liệu U1/U2 bị ảnh hưởng: ghi chú "bổ sung bởi U3" ở `aidlc/` và bản sao `docs/` (thứ tự khóa của giao dịch bước 2, hành vi `seed-admin`); cập nhật `contract-summary.md` C2/C5/C6 khi kết thúc Construction (không thuộc stage này).

## Truy vết từ AC và quy tắc tới bước

| Mã | Bước |
|---|---|
| AC3.1.1–AC3.1.6, BR20.1–BR20.8 | 2, 4, 9, 10, 12, 17 |
| AC1.1.6, BR21.1–BR21.8 | 9, 10, 12, 14, 17 |
| BR22.1–BR22.4 | 10, 12, 17 |
| BR23.1–BR23.4 | 9, 12, 14, 17, 18, 20 |
| AC8.1.1–AC8.1.3, BR24.1–BR24.4 | 2, 7, 9, 11, 15 |
| AC7.2.3, BR25.1–BR25.3 | 10, 11, 12, 24 |
| NFR1.21–NFR1.28 | 4, 9, 10, 13, 17 |
| NFR5.7, NFR5.8 | 21, 22 |
| NFR8.14–NFR8.20 | 8, 9, 10, 12 |
| NFR9.18–NFR9.23 | 9, 12, 13, 17 |

## Assumptions

- `security_events.id`, `created_at` và `updated_at` là cột kỹ thuật của bảng mới theo quy ước dự án (khóa chính Guid v7 và interceptor thời gian), thêm ở Step 7; entities.md chỉ nêu `type`, `occurredAt` và `accountId`.
- Dạng CTE cho câu bộ đếm chỉ dùng khi `Database.SqlQuery` bọc truy vấn con; nếu không thì dùng nguyên câu `UPDATE ... RETURNING` (Step 9).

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
