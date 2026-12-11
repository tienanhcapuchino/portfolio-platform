# Integration Test Instructions – U8 (261211-contact-form)

## Ranh giới cần kiểm

| Ranh giới | Test |
|---|---|
| API liên hệ với PostgreSQL, cổng tần suất, Turnstile giả (u1) | `Portfolio.IntegrationTests/Contact` |
| API hộp thư với phiên admin và PostgreSQL (u2) | `Portfolio.IntegrationTests/Inbox` |
| Trang liên hệ tới API, rồi tin hiện trong hộp thư admin (u3, u1, u2) | `tests/e2e/specs/u8-contact.spec.ts`, `admin-u5-inbox.spec.ts` |

## Cách chạy

Test tích hợp backend nằm trong `pwsh -File scripts/verify.ps1` (cần Docker; Testcontainers tự dựng database).

E2E và Lighthouse chạy trên PostgreSQL tạm. Env file nằm trong `test-results/` (git bỏ qua), có `ASPNETCORE_ENVIRONMENT=E2E` và `PORTFOLIO_CONNECTION_STRING` trỏ tới database tạm qua `host.docker.internal`:

```powershell
pwsh -File scripts/e2e.ps1 -EnvFile test-results/e2e-local/e2e.env
```

```powershell
pwsh -File scripts/lighthouse.ps1 -EnvFile test-results/e2e-local/e2e.env
```

Cần mạng tới `challenges.cloudflare.com` (khóa thử Turnstile công khai).

## Độ phủ

Sàn 80% dòng cho backend, web, admin; 90% cho module đăng nhập. Đo trong `verify.ps1`.
