# Hướng dẫn build – admin-auth-shell (U1–U4)

Đầu vào: `code-generation-plan.md`, `unit-test-instructions.md` và `code-summary.md` của bốn Unit `u1-password-login`, `u2-two-factor`, `u3-lockout-limits`, `u4-admin-shell`. Mọi lệnh chạy từ thư mục gốc workspace, bằng PowerShell 7 (`pwsh`).

## Điều kiện cần

| Thành phần | Yêu cầu |
|---|---|
| .NET SDK | 10 (target `net10.0`) |
| Node và pnpm | Theo `package.json` và `pnpm-lock.yaml` của workspace |
| Docker | Đang chạy: test tích hợp backend dùng Testcontainers, E2E và Lighthouse chạy trong Compose |
| PowerShell | 7 trở lên (`pwsh`) |
| Mạng | Ra `challenges.cloudflare.com` cho E2E (widget Turnstile chạy `siteverify` thật với khóa thử công bố của Cloudflare) |

## Cài phụ thuộc

```
pnpm install --frozen-lockfile
dotnet restore
```

## Biến môi trường và cấu hình

- Test và E2E không cần bí mật thật. `scripts/e2e.ps1` và `scripts/lighthouse.ps1` tự đặt hằng số thử cho `REVALIDATE_SECRET` và khóa mã hóa admin khi shell chưa có (`scripts/lib/test-secret.ps1`).
- Turnstile ở E2E dùng khóa thử Cloudflare công bố (không phải bí mật), chỉ được phép ở môi trường `E2E`/`Testing` của api. Không dùng khóa thật ở bất kỳ test nào.
- Không đặt `ASPNETCORE_ENVIRONMENT=Production` và không bật profile `edge` trên máy chạy test: `Assert-PortfolioStackGuard` chặn các script e2e/lighthouse nếu thấy dấu hiệu production hoặc `cloudflared`.

## Build

Một lệnh làm tất cả (kiểm Compose, quét secret, build `-warnaserror`, hợp đồng API, test backend, test script, lint, format, typecheck, test UI có coverage, sàn coverage, giới hạn bundle):

```
pwsh -File scripts/verify.ps1
```

Từng phần khi cần chẩn đoán:

```
dotnet build --nologo -warnaserror
pnpm -r run build
```

## Kiểm tra sau build

- `verify.ps1` kết thúc bằng dòng `verify passed`.
- Bundle admin ≤ 250 KB gzip và mỗi trang web ≤ 150 KB (bước `bundle size` của `verify.ps1`).
- Ảnh Docker dựng bằng workflow `test.yml` (api, web, admin, tools, migrator); mỗi ảnh được Trivy quét.

## Lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| Test tích hợp báo không kết nối được Docker | Bật Docker Desktop rồi chạy lại |
| `verify FAILED at step 'format'` | Chạy `pnpm exec prettier --write <tệp>` cho tệp được nêu, rồi chạy lại |
| E2E không tới được `challenges.cloudflare.com` | Bước kiểm kết nối của `scripts/e2e.ps1` dừng sớm; kiểm tra mạng/proxy |
| Lighthouse tụt `best-practices` còn 78 trên mọi trang web | Đo qua tên dịch vụ (`http://web:3000`) bị Lighthouse coi là HTTP thường; phải đo qua `http://localhost:3000` với `network_mode: service:web` (đã khôi phục) |
| Axe báo `aria-prohibited-attr` ở khung widget | Khung chứa phải có `role="group"` khi có `aria-label` (đã sửa ở `TurnstileWidget.tsx`) |
