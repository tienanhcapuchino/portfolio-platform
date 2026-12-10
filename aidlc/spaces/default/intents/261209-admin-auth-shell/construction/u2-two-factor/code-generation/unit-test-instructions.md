# Unit Test Instructions – u2-two-factor

Phương pháp: test-after theo từng tầng. Chiến lược: Standard (5–8 test mỗi thành phần). Mọi lệnh chạy từ gốc workspace và chỉ chạy test của Unit này.

## Khung kiểm thử

| Phần | Công cụ | Ghi chú |
|---|---|---|
| Backend đơn vị | xUnit (`tests/Portfolio.UnitTests`) | Không cần Docker; thư mục `Admin/` |
| Backend tích hợp | xUnit + Testcontainers PostgreSQL (`tests/Portfolio.IntegrationTests`) | Cần Docker đang chạy; thư mục `Admin/` |
| Admin | Vitest + React Testing Library + MSW (`apps/admin`) | Thư mục `src/__tests__/auth` |
| Script | PowerShell (`scripts/tests/*.tests.ps1`) | Theo mẫu `assert.ps1` hiện có |
| E2E | Playwright + axe (`tests/e2e/specs/admin-u2-two-factor.spec.ts`) | Chạy trên `docker-compose.e2e.yml` ở Build and Test và `test.yml`, không thuộc lệnh theo Unit |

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

- Sàn **80% line coverage cho toàn bộ backend và toàn bộ UI** (web và admin) do `scripts/checks/coverage.ps1` kiểm trong `verify.ps1`; Build and Test kiểm trên bộ test đầy đủ.
- **90% tối thiểu cho module đăng nhập**: backend (namespace `Admin`, nay gồm `TwoFactor`, vé chờ, `ResetAdmin2faCommand`) qua sàn riêng trong `coverage.ps1`; admin (`src/features/auth/**`, gồm L2 và E1) qua ngưỡng Vitest.
- Không hạ ngưỡng nào để một bước qua; thiếu thì báo khoảng trống.

## Mocking và dữ liệu test

- Đơn vị: thời gian bằng `FakeTimeProvider`; không mock `TotpGenerator`, `SecretProtector` hay `RecoveryCodeHasher`, dùng khóa 32 byte cố định trong test (không phải bí mật); vector chuẩn RFC 6238 (khóa `12345678901234567890`, SHA-1) và RFC 4648.
- Tích hợp: PostgreSQL thật qua Testcontainers, `WebApplicationFactory` với môi trường `E2E`, `AdminAuth__Enabled=true`, `AllowedOrigin`, `SecureCookie` và `EncryptionKey` đặt trong test (khóa sinh ngẫu nhiên trong bộ khởi tạo test, không có chuỗi khóa trong repo); không mock CSDL; test song song dùng nhiều request đồng thời trên cùng vé.
- Admin: MSW giả lập `/api/admin/auth/*` kể cả `2fa/*`; không mock `fetch` bằng tay; thư viện QR có thể được giả ở test đơn vị (chỉ kiểm nhận `otpauthUri`).
- Dữ liệu: email `owner@example.test` và mật khẩu giả riêng cho test; khóa E2E sinh mỗi lần chạy. Log không chứa mật khẩu, mã, khóa, vé hay cookie (kiểm bằng giá trị đánh dấu).

## Số lượng dự kiến

| Thành phần | Số test |
|---|---|
| Domain (`TotpCredential`, `RecoveryCode`, `PendingLogin`, `AdminSession`) | 6 |
| `Base32`, `TotpGenerator`, `SecretProtector`, mã khôi phục, `AdminAuthSettings` (đơn vị) | 26 |
| Infrastructure (migration, song song, giao dịch, đặt lại; tích hợp) | 14 |
| API (verify, thiết lập, vé, cookie, CSRF, log, `reset-admin-2fa`; tích hợp và đơn vị) | 24 |
| Admin (L2, E1, trạng thái chờ) | 16 |
| Script (compose-rules, `release.sh` gen-admin-key và reset-admin-2fa) | 6 |
| E2E (Build and Test) | 3 |
