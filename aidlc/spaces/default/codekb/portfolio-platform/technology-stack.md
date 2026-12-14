# Technology Stack

## Languages and Runtimes

| Item | Version | Source |
|---|---|---|
| C# / .NET | net10.0, SDK 10.0.404 (rollForward latestFeature) | `global.json`, `Directory.Build.props` |
| TypeScript | 5.9.3 | `package.json` |
| Node.js | 24.23.0 (engines >=24.15.0) | `.nvmrc` |
| pnpm | 12.23.0 | `package.json` |
| PowerShell | 7 | scripts `#Requires -Version 7` |

## Backend

ASP.NET Core Minimal API 10.0.x (image `dotnet/aspnet:10.0-alpine`, musl), EF Core 10.0.15 với Npgsql 10.0.4 và EFCore.NamingConventions 10.0.1, PostgreSQL 17 (host), Serilog.AspNetCore 10.0.0 + sink Seq 9.2.0 + compact formatter, System.Threading.RateLimiting 10.0.15, Microsoft.AspNetCore.OpenApi 10.0.15, Scalar.AspNetCore 3.4.1, QuestPDF 2026.9.2 (font Geist, OFL). Từ U5: `AWSSDK.S3` 4.1.4.3 (chỉ dùng giao thức S3 với RustFS, không dùng dịch vụ AWS) và `SkiaSharp` 4.159.0 + `SkiaSharp.NativeAssets.Linux.NoDependencies` 4.159.0 (giải mã ảnh, mã hóa WebP, bỏ metadata). Phiên bản đặt tập trung ở `Directory.Packages.props` (bật `ManagePackageVersionsCentrally`), có `packages.lock.json` cho từng project (restore `--locked-mode` trong CI).

Khối xây dựng bảo mật dùng BCL thay vì gói ngoài: PBKDF2 băm mật khẩu (`PasswordHasher`), AES-GCM bảo vệ bí mật (`SecretProtector`), HMAC dẫn xuất HKDF cho mã khôi phục, TOTP RFC 6238, SHA-256 cho token phiên, scheme xác thực riêng `AdminSessionAuthenticationHandler`. Turnstile xác minh bằng `HttpClient` thường. Không có thư viện lập lịch; công việc nền dùng `BackgroundService` trong tiến trình api (media, contact). Không có thư viện validate hay mapper: validate nằm trong domain (`ContentRules`), ánh xạ viết tay (`PublicContentMapper`).

## Frontend

- web: Next.js 16.4.6 (`output: standalone`), React 19.3.1, Tailwind 4.3.5, react-markdown 10.1.0 + remark-gfm, lucide-react, geist; i18n riêng (`lib/i18n/en.ts`, `vi.ts`), cờ tính năng qua env; dùng `<img>` thường. (Theo bản quét trước, không đọc lại.)
- admin: React 19.3.1, Vite 8.3.8, `@vitejs/plugin-react` 6.3.0, react-router 8.5.3, Tailwind 4.3.5 (`@tailwindcss/vite`), clsx 2.1.1, tailwind-merge 3.7.1, qrcode-generator 2.0.4; từ điển vi/en viết tay; không có thư viện form, bảng, markdown, hay quản lý state (React context + hooks). Admin không có react-markdown nên xem trước markdown cần thêm phụ thuộc (hoặc dùng chung với web, vì web đã có).
- Dùng chung: openapi-fetch, openapi-typescript (`@portfolio/api-client`).
- Widget Cloudflare Turnstile tải từ `challenges.cloudflare.com` bởi SPA admin.

## Testing

xUnit 2.9.3, Microsoft.NET.Test.Sdk 18.12.0, Testcontainers.PostgreSql 4.17.0 (có `RustFsFixture` cho test media), Mvc.Testing 10.0.15, TimeProvider.Testing 10.11.1 (đồng hồ giả của `ContentDb`), coverlet.collector 10.0.1 (`tests/coverlet.runsettings`); admin: Vitest 5.1.2, Testing Library (react 16.3.3, jest-dom 8.0.0, user-event 14.6.13), jsdom 31.0.1, MSW 3.0.8, `@vitest/coverage-v8` 5.1.2 (ngưỡng dòng 80, `src/features/auth/**` 90); Playwright với axe và ảnh chụp (e2e); Lighthouse CI; Pester cho `scripts/tests/*.tests.ps1`.

## Infrastructure

Docker Compose (project `portfolio`, subnet cố định 172.30.0.0/24, giới hạn bộ nhớ theo dịch vụ), nginx-unprivileged (admin), cloudflared, Seq, RustFS 1.0.7 pin theo digest (S3 tương thích, volume `mediadata`, console tắt), image GHCR gắn tag theo SHA commit, GitHub Actions (pin theo SHA), Cloudflare Tunnel và Access, VPS Ubuntu dùng chung với Odoo. Lint/format: ESLint 9, Prettier, `dotnet format`, `.editorconfig`.
