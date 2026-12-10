# Unit Test Instructions – u3-lockout-limits

Phương pháp: test-after theo từng tầng; chiến lược Standard. Lệnh chạy từ thư mục gốc workspace, giới hạn theo Unit.

## Chạy test của Unit

Backend đơn vị (Domain và Application của phần Admin):

```
dotnet test tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj --nologo --filter "FullyQualifiedName~Portfolio.UnitTests.Admin"
```

Backend tích hợp (Testcontainers, cần Docker đang chạy; gồm migration, song song, API, cấu hình):

```
dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --nologo --filter "FullyQualifiedName~Portfolio.IntegrationTests.Admin"
```

Admin SPA:

```
pnpm --filter ./apps/admin exec vitest run src/__tests__/auth src/__tests__/shell src/__tests__/i18n src/__tests__/u1
```

Test script PowerShell (overlay E2E):

```
pwsh -File scripts/tests/u1-repo-rules.tests.ps1
```

```
pwsh -File scripts/tests/deployment-pipeline.tests.ps1
```

E2E Playwright (ba spec khóa, chạy ở Build and Test): `pwsh -File scripts/e2e.ps1`.

## Mục tiêu độ phủ

- Sàn 80% line coverage cho toàn bộ backend và UI, và tối thiểu 90% cho module đăng nhập (gồm `LoginAttemptGuard`, `SecurityAudit`, `src/features/auth/**`). Build and Test kiểm trên toàn bộ test suite của dự án qua `scripts/checks/coverage.ps1`; lệnh theo Unit không phán ngưỡng toàn dự án. Không hạ ngưỡng nào.

## Hướng dẫn

- Mock: Vitest dùng MSW cho 423 (kèm `Retry-After`) và 429; backend dùng `FakeTimeProvider` cho khóa hết hạn, không `Thread.Sleep`.
- Dữ liệu thử: tài khoản và mật khẩu giả của `tests/e2e/support/admin-account.ts`; khóa mã hóa thử sinh ngẫu nhiên mỗi lần chạy, không có chuỗi khóa trong repo.
- Test song song dùng nhiều `DbContext` trên cùng PostgreSQL Testcontainers; test ngưỡng 429 dùng chính sách mặc định 10 yêu cầu mỗi phút.
- E2E: ba spec khóa tuần tự (`dependencies`, `serial`, timeout ≥ 180 giây); mỗi spec mở đầu bằng đăng nhập đầy đủ thành công để bộ đếm về 0.
