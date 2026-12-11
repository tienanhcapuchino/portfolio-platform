# Build Instructions – U8 (261211-contact-form)

Chạy từ thư mục gốc dự án, PowerShell 7, trên máy Windows.

## Chuẩn bị

- .NET SDK theo `global.json`, Node theo `.nvmrc`, pnpm theo `package.json`.
- Docker đang chạy (Testcontainers, E2E, Lighthouse).
- `pnpm install --frozen-lockfile`

## Build và kiểm tra build

```powershell
pwsh -File scripts/verify.ps1
```

Lệnh này kiểm tra Compose, quét secret, build `-warnaserror`, hợp đồng API, test backend, test script, lint, format, typecheck, test UI có độ phủ, sàn độ phủ và dung lượng bundle. Build đạt khi in `verify passed` và mã thoát 0.

Image Docker được dựng khi chạy `scripts/e2e.ps1` (không có `-NoBuild`).

## Cấu hình

Biến môi trường theo `deploy/.env.example`. U8 dùng `FEATURE_CONTACT`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `CONTACT_TURNSTILE_HOSTNAME`. Không commit secret.

## Sự cố thường gặp

- `scripts/e2e.ps1` nạp dữ liệu mẫu và chạy `reset-admin-2fa` trên database trong env file. Không trỏ vào database dev đang dùng; dùng PostgreSQL tạm và `-EnvFile`.
- Migrator từ chối tài khoản database có quyền superuser: tạo một role thường làm chủ database.
- Chạy `verify.ps1` từ PowerShell mà `bash` trỏ sang WSL có thể làm test script đỏ; chạy từ Git Bash.
