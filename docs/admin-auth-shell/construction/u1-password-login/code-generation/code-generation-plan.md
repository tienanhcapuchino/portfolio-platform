# Code Generation Plan – u1-password-login

> **Cập nhật bởi u2-two-factor (2026-12-09):** cờ `ADMIN_TWO_FACTOR_REQUIRED` / `AdminAuth__TwoFactorRequired` và đường đăng nhập chỉ bằng mật khẩu mà tài liệu này mô tả **đã bị thay thế bởi U2**: `login` luôn chỉ cấp vé chờ (`pf_pending`), phiên chỉ do bước 2 hoặc thiết lập 2FA tạo ra. Biến mới là `ADMIN_ENCRYPTION_KEY` (bí mật). Xem `construction/u2-two-factor/` và `deploy/README.md` mục 1.8. Phần còn lại của tài liệu giữ nguyên là bản ghi của U1.

## Summary

- Builds: đăng nhập admin bằng email và mật khẩu (PBKDF2, phiên phía máy chủ, cookie `pf_session`, CSRF), lệnh `seed-admin`, màn đăng nhập song ngữ và khung admin tối thiểu, cờ `AdminAuth__Enabled` mặc định tắt
- Touches: `src/Portfolio.{Domain,Application,Infrastructure,Api}` (thư mục `Admin`), migration mới, `apps/admin/src`, `deploy/` (Compose, `release.sh`, nginx E2E), `scripts/` (coverage, bundle, e2e, compose-rules), `tests/`
- Tests: khoảng 75 test: xUnit đơn vị và tích hợp (Testcontainers) cho backend, Vitest cho admin, test script PowerShell, 1 spec Playwright E2E (chạy ở Build and Test); sàn coverage 80% toàn bộ, 90% cho module đăng nhập

Phương pháp: **test-after** theo từng tầng (Domain, Application, Infrastructure, API, UI): cài đặt tầng đó rồi viết và chạy test của chính tầng đó trước khi sang tầng kế tiếp. Chiến lược kiểm thử: Standard (5–8 test mỗi thành phần). Hợp đồng kiểm thử: `aidlc engine testing-posture render`.

Tên không gian tên và đường dẫn dưới đây là đề xuất đã ghi ở Functional Design và NFR Design; giữ đúng khi cài đặt.

## Các bước

### Bước 0. Chuẩn bị và sẵn sàng chạy test

- [x] Step 1. Xác nhận lệnh chạy test theo Unit chạy được trước khi viết test đầu tiên: `dotnet test tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj --nologo --filter "FullyQualifiedName~Portfolio.UnitTests.Admin"` (chưa có test, phải thoát 0 hoặc báo không có test khớp), `pnpm --filter ./apps/admin exec vitest run src/__tests__/auth` và Docker đang chạy cho test tích hợp. Brownfield: chỉ kiểm, không cần dựng runner mới. (AC1.1.2 trở đi cần nó)

### Backend – tầng Domain

- [x] Step 2. Thêm thực thể `AdminAccount` (`src/Portfolio.Domain/Admin/AdminAccount.cs`): `id` (Guid v7, theo `Entity`), `email` (đã chuẩn hóa chữ thường, ≤ 254), `passwordHash`, `created_at`, `updated_at` (qua `IAuditable` và interceptor hiện có); phương thức `ChangePassword` cập nhật hash. Lý do: entities.md, BR1.1–BR1.6, AC1.1.2.
- [x] Step 3. Thêm thực thể `AdminSession` (`src/Portfolio.Domain/Admin/AdminSession.cs`): `id`, `account_id`, `token_hash` (SHA-256 hex), `created_at`, `last_seen_at`, `expires_at`, `revoked_at` (null khi chưa hủy); quy tắc `IsValid(now)` = chưa hủy, `now < expires_at`, `now - last_seen_at < 8 giờ`. Lý do: entities.md, BR3.1–BR3.6, AC4.1.1–AC4.1.5.
- [x] Step 4. Test đơn vị Domain (`tests/Portfolio.UnitTests/Admin/Domain/`): hợp lệ, hết hạn tuyệt đối 7 ngày, nhàn rỗi 8 giờ, bị hủy, đổi mật khẩu cập nhật hash, chuẩn hóa email. Chạy bộ lọc `Portfolio.UnitTests.Admin`.

### Backend – tầng Application

- [x] Step 5. `AdminAuthSettings` (`src/Portfolio.Application/Admin/AdminAuthSettings.cs`): nạp `AdminAuth:Enabled` (mặc định false), `AllowedOrigin`, `PasswordIterations` (sàn 210.000, trần 5.000.000), `SecureCookie` (mặc định true); `Enabled=true` mà thiếu `AllowedOrigin` ngoài Development thì lỗi khởi động; `LoadForCommand` chỉ nạp phần băm cho seed (BR1.5, NFR1.2, NFR1.7).
- [x] Step 6. `PasswordHasher` (`Admin/Identity/PasswordHasher.cs`): PBKDF2-HMAC-SHA512, chuỗi `v1.<vòng>.<salt>.<hash>`, so bằng `CryptographicOperations.FixedTimeEquals`, hash lạ hoặc số vòng ngoài khoảng coi là không khớp; băm giả cho email không tồn tại ở số vòng cấu hình (NFR1.2, NFR1.6, BR2.2).
- [x] Step 7. `SessionToken` (`Admin/Sessions/SessionToken.cs`): 32 byte ngẫu nhiên, base64url, SHA-256; `IAdminSessions` (tạo, tìm theo hash, làm mới `last_seen_at` chỉ khi quá 1 phút, hủy một phiên, hủy mọi phiên, dọn tối đa 100 hàng hết hạn sau khi tạo phiên mới) và `IAdminIdentity` (đăng nhập theo email và mật khẩu, trả `AdminAccount` hoặc lý do) (C3, C4, BR3.1–BR3.6, NFR1.3).
- [x] Step 8. Thêm mã lỗi còn thiếu vào `ErrorCodes`/`ErrorMap`: `invalid_credentials`, `session_expired`, `forbidden`, `validation_failed`, `request_too_large` (đã có) và ánh xạ trạng thái tương ứng (hợp đồng C1).
- [x] Step 9. Test đơn vị Application (`tests/Portfolio.UnitTests/Admin/Application/`): hash (vòng biên, hash hỏng, phiên bản lạ, so khớp đúng và sai), cấu hình (thiếu `AllowedOrigin` khi bật, vòng ngoài khoảng, mặc định tắt), mã phiên (độ dài, không trùng, hash ổn định), quy tắc làm mới 1 phút, dọn dẹp, email chuẩn hóa. Chạy bộ lọc `Portfolio.UnitTests.Admin`.

### Backend – tầng Infrastructure và migration

- [x] Step 10. Cấu hình EF (`src/Portfolio.Infrastructure/Admin/AdminModelConfiguration.cs`, gọi từ `PortfolioDbContext.OnModelCreating`): bảng `admin_account` (cột `id`, `singleton_key` cố định và duy nhất để ép một tài khoản theo BR1.1, `email` duy nhất, `password_hash`, `created_at`, `updated_at`) và `admin_session` (`id`, `account_id`, `token_hash` duy nhất, `created_at`, `last_seen_at`, `expires_at`, `revoked_at`; chỉ mục theo `expires_at` cho việc dọn, NFR9.4); `DbSet`. Cột `singleton_key` là cột kỹ thuật phục vụ BR1.1.
- [x] Step 11. Migration `AddAdminAuthTables` (`dotnet ef migrations add`), chỉ thêm hai bảng nên tương thích ngược (NFR8.1); cập nhật snapshot.
- [x] Step 12. Triển khai `AdminSessions` và `AdminIdentity` bằng EF (`Admin/AdminSessionStore.cs`, `Admin/AdminIdentityService.cs`), đăng ký trong `PersistenceRegistration`; `SeedAdminService` (`Admin/SeedAdminService.cs`): chèn hoặc đổi mật khẩu trong một giao dịch, bên thua khi trùng khóa đọc lại và áp BR1.2/BR1.4, đổi mật khẩu hủy mọi phiên (BR1.1–BR1.6).
- [x] Step 13. Test tích hợp Infrastructure (Testcontainers, `tests/Portfolio.IntegrationTests/Admin/Persistence/`): migration áp dụng và hoàn tác được trên PostgreSQL, khóa duy nhất ép một tài khoản, hai seed song song, tìm phiên theo hash, làm mới chỉ khi quá 1 phút, dọn phiên hết hạn, đổi mật khẩu hủy phiên. Chạy bộ lọc `Portfolio.IntegrationTests.Admin`.

### Backend – tầng API

- [x] Step 14. `AdminSessionAuthenticationHandler` (`src/Portfolio.Api/Admin/`): scheme `AdminSession` không phải mặc định; policy `AdminOnly`; thiếu cookie trả `unauthenticated`, cookie có mà phiên không hợp lệ trả `session_expired` kèm `Set-Cookie` xóa `pf_session` và `Cache-Control: no-store`, viết bằng `ProblemWriter` (NFR1.3, BR3.2, BR3.3).
- [x] Step 15. Bộ lọc của nhóm `/api/admin` (`AdminGroupFilters.cs`): CSRF (`X-Portfolio-Admin: 1` và `Origin` bằng đúng `AllowedOrigin`, phương thức an toàn GET/HEAD/OPTIONS; 403 `forbidden`), giới hạn thân 4 KB (413) và `no-store` (NFR1.5, NFR1.8, NFR1.9, BR4.1–BR4.3).
- [x] Step 16. `AdminAuthEndpoints : IEndpointModule`: `POST /api/admin/auth/login` (tự đọc thân; email ≤ 254, mật khẩu ≤ 1024 → 422; 200 `{ next: "session" }` và cookie `HttpOnly; Secure; SameSite=Strict; Path=/api/`), `POST /api/admin/auth/logout` (204 kể cả cookie hỏng), `GET /api/admin/auth/session` (hồ sơ phiên); chỉ ánh xạ khi `AdminAuth:Enabled` (BR3.7: tắt thì 404 JSON). Cookie `Secure` theo `AdminAuth:SecureCookie`.
- [x] Step 17. Lệnh `seed-admin` (`src/Portfolio.Api/Commands/SeedAdminCommand.cs`, mẫu `SeedCvCommand`, mã thoát 0/1/2/3, đầu ra không chứa bí mật) và nối vào `Program.cs`, cùng `AddAuthentication`/`AddAuthorization`, `UseAuthentication`/`UseAuthorization` sau `UseRateLimiter`, đăng ký `AdminAuthSettings` và module endpoint (BR1.1–BR1.6, NFR1.1).
- [x] Step 18. Nhật ký: `RequestSummaryMiddleware` thêm thuộc tính `EventCode` lấy từ `HttpContext.Items` (4xx là Warning); `ErrorHandlingMiddleware` đặt `no-store` cho mọi đường dẫn `/api/admin/` (BR8.1, NFR2.1).
- [x] Step 19. Hợp đồng API: cập nhật OpenAPI tài liệu cho ba endpoint, chạy `pwsh -File scripts/update-contract.ps1` để sinh lại client `@portfolio/api-client` (kiểm hợp đồng của `verify.ps1`).
- [x] Step 20. Test API tích hợp (`tests/Portfolio.IntegrationTests/Admin/Api/`): đăng nhập đúng và sai (cùng phản hồi cho email lạ và mật khẩu sai), cờ cookie, thiếu header CSRF và `Origin` sai/thiếu/`null`/có cổng đều 403, thân > 4 KB là 413, trường quá dài là 422 trước khi băm, `unauthenticated` và `session_expired` có `Set-Cookie` xóa và `no-store`, request công khai kèm cookie không truy vấn phiên, đăng xuất hủy phiên và cookie hỏng trả 204, cờ tắt trả 404, log không chứa giá trị đánh dấu (NFR5.2). Test đơn vị cho `SeedAdminCommand` (mã thoát, thiếu biến). Chạy bộ lọc `Portfolio.IntegrationTests.Admin` và `Portfolio.UnitTests.Admin`.

### Admin SPA – tầng UI

- [x] Step 21. Phụ thuộc và cấu hình: `react-router`, Tailwind 4 và thành phần theo kiểu shadcn trong `apps/admin` (khóa `pnpm-lock.yaml`), CSP giữ `default-src 'self'`; từ điển i18n viết tay `src/i18n/` (VI/EN, `localStorage` khóa `pf-admin-lang`, mặc định theo trình duyệt, BR7.1–BR7.3).
- [x] Step 22. Lớp truy cập phiên (`src/features/auth/`): gọi `/api/admin/auth/*` với header `X-Portfolio-Admin: 1`, ngữ cảnh phiên, bảo vệ route; phân biệt 401, 404 JSON ("chưa bật đăng nhập", BR6.5) và lỗi mạng/200 HTML (BR5.2, BR6.1, BR6.3).
- [x] Step 23. Màn đăng nhập L1 (`src/features/auth/LoginPage.tsx`: email, mật khẩu, lỗi chung, `data-testid`), khung admin tối thiểu (`src/features/shell/`: trang chủ có email và nút đăng xuất, chuyển ngôn ngữ), cập nhật `App.tsx` và `main.tsx` (AC5.1.1–AC5.1.6, AC6.1.1–AC6.1.3, AC7.1.1–AC7.1.6).
- [x] Step 24. Test Vitest + Testing Library + MSW (`src/__tests__/auth/`, `src/__tests__/shell/`, `src/__tests__/i18n/`): đăng nhập thành công/thất bại/khóa nút khi gửi, 401 và hết phiên về L1, màn chưa bật, lỗi kết nối kèm Thử lại, đăng xuất, đổi ngôn ngữ và lưu lựa chọn; cập nhật `src/__tests__/u1/app.test.tsx` cho `App` mới. Chạy `pnpm --filter ./apps/admin exec vitest run src/__tests__/auth src/__tests__/shell src/__tests__/i18n`. Ngưỡng Vitest 90% cho `src/features/auth/**` đặt trong `vitest.config.ts` (không hạ ngưỡng nào, NFR4.4).

### Hạ tầng, script và E2E

- [x] Step 25. `deploy/docker-compose.yml`: thêm `ADMIN_AUTH_ENABLED` (mặc định false), `ADMIN_TWO_FACTOR_REQUIRED` (false), `ADMIN_ALLOWED_ORIGIN`, `ADMIN_PASSWORD_ITERATIONS`, `ADMIN_SECURE_COOKIE` cho service `api` bằng cú pháp `:-`; thêm năm biến vào `PlainVariables` của `scripts/lib/compose-rules.ps1` và test của luật; `deploy/.env.example` ghi chú các biến này.
- [x] Step 26. `deploy/remote/release.sh`: lệnh con `seed-admin` (hỏi email và mật khẩu bằng `read -s`, chỉ truyền tên biến cho `docker exec -e`, chuyển mã thoát), cập nhật `scripts/tests/deployment-pipeline.tests.ps1` (danh sách lệnh con, LF, mật khẩu không nằm trong tham số) và `deploy/README.md` (mục seed admin, bật `ADMIN_AUTH_ENABLED`, route Tunnel 4 và 5, cách quay lui).
- [x] Step 27. E2E: `deploy/admin/nginx.e2e.conf` (giống `nginx.conf` thêm `location /api/` chuyển tiếp sang `http://api:8080`, nhánh `~^/api/ ""` trong map `Cache-Control`), `deploy/docker-compose.e2e.yml` mount nó và đặt `ADMIN_AUTH_ENABLED=true`, `ADMIN_ALLOWED_ORIGIN`, `ADMIN_SECURE_COOKIE=false`; `scripts/e2e.ps1` thêm bước `seed-admin` với thông tin test cố định (theo mẫu `seed-sample`, `docker compose exec -e`); spec Playwright `tests/e2e/specs/admin-u1-password-login.spec.ts` (seed → đăng nhập → trang chủ → đăng xuất; sai mật khẩu; hết phiên) kèm kiểm axe cho màn đăng nhập. Chạy ở Build and Test.
- [x] Step 28. Sàn chất lượng: `scripts/checks/coverage.ps1` và `scripts/lib/coverage.ps1` thêm sàn 90% cho module đăng nhập backend (namespace `Portfolio.*.Admin*`) bên cạnh sàn 80% hiện có; `scripts/lib/bundle-size.mjs` và `scripts/check-bundle-size.ps1` thêm ngân sách bundle `apps/admin` (đề xuất 250 KB gzip); cập nhật `ci.yml` nếu bộ lọc đường dẫn cần (`apps/admin`, `deploy/admin`). Không hạ ngưỡng nào.
- [x] Step 29. Tài liệu: ghi chú inline cho ba endpoint (OpenAPI), cập nhật `docs`/`README` liên quan chỉ ở những chỗ plan này nêu (`deploy/README.md`); cập nhật `contract-summary.md` C2, C5, C6 theo Infrastructure Design khi kết thúc Construction (không thuộc stage này).

## Truy vết từ AC và quy tắc tới bước

| Mã | Bước |
|---|---|
| AC1.1.2, BR1.1–BR1.6 | 2, 12, 17, 20 |
| AC1.1.1, AC1.1.5, AC1.1.6 | giao cho `u2-two-factor` |
| AC1.1.3, AC1.1.4 | 6, 7, 16, 20 |
| AC4.1.1–AC4.1.5, BR3.1–BR3.7 | 3, 7, 12, 14, 16, 20 |
| AC5.1.1, AC5.1.5, AC5.1.6, BR5.x | 22, 23, 24 |
| AC5.1.2–AC5.1.4 | giao cho `u4-admin-shell` |
| AC6.1.1–AC6.1.3, BR6.x | 22, 23, 24 |
| AC7.1.1–AC7.1.6, BR7.x | 21, 23, 24 |
| NFR1.x (bảo mật), NFR2.1 | 5, 6, 7, 14–18, 20 |
| NFR4.x, NFR9.10 | 24, 28 |
| NFR8.1 | 11, 13 |
| NFR5.x (kiểm thử, E2E) | 20, 27 |

## Sources

- `construction/u1-password-login/functional-design/{functional-spec,rules,entities}.md`
- `construction/u1-password-login/nfr-design/{security-design,performance-design,logical-components}.md`
- `construction/u1-password-login/infrastructure-design/{infrastructure-specification,cicd-pipeline}.md`
- `inception/contract-design/contract-summary.md`, `inception/units-generation/unit-of-work.md`, `inception/requirements-analysis/requirements.md`
- Mã hiện có: `src/Portfolio.Api/Program.cs`, `PortfolioDbContext.cs`, `SeedCvCommand.cs`, `apps/admin/src/App.tsx`, `scripts/checks/*`, `scripts/lib/*`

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
