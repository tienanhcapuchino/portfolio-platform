# Unit Test Instructions – u4-admin-shell

Phương pháp: test-after theo từng tầng; chiến lược Standard (5–8 test mỗi thành phần). Lệnh chạy từ thư mục gốc workspace, giới hạn theo Unit.

## Chạy test của Unit

Backend đơn vị (Application và Infrastructure của phần Admin, gồm `TurnstileSettings` và `TurnstileVerifier`):

```
dotnet test tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj --nologo --filter "FullyQualifiedName~Portfolio.UnitTests.Admin"
```

Backend tích hợp (Testcontainers, cần Docker đang chạy; gồm `login` với Turnstile, giới hạn thân, khởi động Production, các test `login` hiện có):

```
dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --nologo --filter "FullyQualifiedName~Portfolio.IntegrationTests.Admin"
```

Admin SPA (khung, theme, toast, widget, `AuthProvider`, i18n, lib, cấu hình container):

```
pnpm --filter ./apps/admin exec vitest run src/__tests__/auth src/__tests__/shell src/__tests__/theme src/__tests__/components src/__tests__/lib src/__tests__/i18n src/__tests__/u1
```

Test script PowerShell (Compose, `compose-rules`, preflight `release.sh`, pipeline triển khai):

```
pwsh -File scripts/tests/u1-repo-rules.tests.ps1
```

```
pwsh -File scripts/tests/deployment-pipeline.tests.ps1
```

Test script Node (Lighthouse theo URL, smoke):

```
node --test scripts/tests/u1/lighthouse.test.mjs scripts/tests/u1/smoke.test.mjs
```

E2E Playwright (các spec `admin-u4-*` và spec U1 đến U3 đã chỉnh theo token, chạy ở Build and Test): `pwsh -File scripts/e2e.ps1`.

## Mục tiêu độ phủ

- Sàn 80% line coverage cho toàn bộ backend và UI, và tối thiểu 90% cho module đăng nhập (gồm `TurnstileVerifier`, `TurnstileSettings`, `src/features/auth/**`). Build and Test kiểm trên toàn bộ test suite của dự án qua `scripts/checks/coverage.ps1`; lệnh theo Unit không phán ngưỡng toàn dự án. Không hạ ngưỡng nào, kể cả ngưỡng Lighthouse (Accessibility ≥ 95) và giới hạn bundle admin ≤ 250 KB gzip.

## Hướng dẫn

- Mock: backend dùng `HttpMessageHandler` giả cho `siteverify` (không gọi Cloudflare thật) và `FakeTurnstileVerifier` ở `AdminApiHost`; Vitest dùng MSW cho `login` (403 `turnstile_failed`) và `session`, bộ widget giả cho `api.js`, đồng hồ giả của Vitest cho mốc 30 giây và toast 6 giây; không `setInterval`.
- Dữ liệu thử: tài khoản và mật khẩu giả của `tests/e2e/support/admin-account.ts`; khóa mã hóa thử sinh ngẫu nhiên mỗi lần chạy; khóa Turnstile test là khóa công khai của Cloudflare (không phải bí mật), không dùng khóa thật ở bất kỳ test nào; token và mật khẩu giả dùng giá trị đánh dấu để khẳng định không rò vào log hay `console`.
- E2E: widget Turnstile chạy qua `siteverify` thật với khóa test nên cần mạng ra `challenges.cloudflare.com` (đầu job có bước kiểm kết nối); nhánh `turnstile_failed` không thể sinh ở E2E nên được phủ bằng test API và Vitest.
