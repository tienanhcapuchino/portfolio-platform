# Unit Test Instructions – u1-password-login

Phương pháp: test-after theo từng tầng. Chiến lược: Standard (5–8 test mỗi thành phần). Mọi lệnh chạy từ gốc workspace và chỉ chạy test của Unit này.

## Khung kiểm thử

| Phần | Công cụ | Ghi chú |
|---|---|---|
| Backend đơn vị | xUnit (`tests/Portfolio.UnitTests`) | Không cần Docker; thư mục `Admin/` |
| Backend tích hợp | xUnit + Testcontainers PostgreSQL (`tests/Portfolio.IntegrationTests`) | Cần Docker đang chạy; thư mục `Admin/` |
| Admin | Vitest + React Testing Library + MSW (`apps/admin`) | Thư mục `src/__tests__/auth`, `shell`, `i18n` |
| Script | PowerShell (`scripts/tests/*.tests.ps1`) | Theo mẫu `assert.ps1` hiện có |
| E2E | Playwright + axe (`tests/e2e/specs/admin-u1-password-login.spec.ts`) | Chạy trên `docker-compose.e2e.yml` ở Build and Test và `test.yml`, không thuộc lệnh theo Unit |

Runner đã có sẵn (brownfield); Step 1 của kế hoạch xác nhận các lệnh dưới đây chạy được trước test đầu tiên.

## Lệnh chạy theo Unit

```powershell
dotnet test tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj --nologo --filter "FullyQualifiedName~Portfolio.UnitTests.Admin"
```

```powershell
dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --nologo --filter "FullyQualifiedName~Portfolio.IntegrationTests.Admin"
```

```powershell
pnpm --filter ./apps/admin exec vitest run src/__tests__/auth src/__tests__/shell src/__tests__/i18n src/__tests__/u1
```

```powershell
pwsh -File scripts/tests/deployment-pipeline.tests.ps1
```

```powershell
pwsh -File scripts/tests/u1-repo-rules.tests.ps1
```

Kiểm ngưỡng coverage 90% của module đăng nhập phía admin, một lệnh riêng đặt cuối vì ngưỡng có thể làm lệnh thoát khác 0:

```powershell
pnpm --filter ./apps/admin exec vitest run --coverage src/__tests__/auth src/__tests__/shell src/__tests__/i18n
```

## Mục tiêu coverage

- Sàn **80% line coverage cho toàn bộ backend và toàn bộ UI** (web và admin) do `scripts/checks/coverage.ps1` kiểm trong `verify.ps1`; Build and Test kiểm trên bộ test đầy đủ, lệnh theo Unit không đánh giá nó.
- **90% tối thiểu cho module đăng nhập**: backend (namespace `Admin` của Domain, Application, Infrastructure, Api) qua sàn riêng trong `coverage.ps1` (Build and Test); admin (`src/features/auth/**`) qua ngưỡng Vitest ở lệnh riêng bên trên.
- Không hạ ngưỡng nào để một bước qua; thiếu thì báo khoảng trống.

## Mocking và dữ liệu test

- Đơn vị: thời gian bằng `FakeTimeProvider`; không mock `PasswordHasher` thật, dùng số vòng tối thiểu hợp lệ trong test để chạy nhanh (hash thật vẫn kiểm sàn 210.000 ở test cấu hình).
- Tích hợp: PostgreSQL thật qua Testcontainers, `WebApplicationFactory` với môi trường `E2E`, `AdminAuth__Enabled=true`, `AllowedOrigin` và `SecureCookie` đặt trong test; không mock CSDL.
- Admin: MSW giả lập `/api/admin/auth/*`; không mock `fetch` bằng tay.
- Dữ liệu: email `owner@example.test` và mật khẩu giả dùng riêng cho test, không phải giá trị thật; khóa và mật khẩu E2E là giá trị test cố định trong cấu hình test (không phải bí mật). Log không chứa mật khẩu hay mã phiên (kiểm bằng giá trị đánh dấu).

## Số lượng dự kiến

| Thành phần | Số test |
|---|---|
| Domain (`AdminAccount`, `AdminSession`) | 6 |
| `PasswordHasher`, `AdminAuthSettings`, `SessionToken`, `AdminSessions` (đơn vị) | 22 |
| Infrastructure (migration, seed, phiên; tích hợp) | 8 |
| API (đăng nhập, phiên, CSRF, giới hạn thân, `seed-admin`; tích hợp và đơn vị) | 18 |
| Admin (đăng nhập, phiên, shell, i18n) | 16 |
| Script (compose-rules, `release.sh`) | 5 |
| E2E (Build and Test) | 3 |
