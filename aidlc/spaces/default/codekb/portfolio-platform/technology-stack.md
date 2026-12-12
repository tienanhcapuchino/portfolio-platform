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

ASP.NET Core Minimal API 10.0.x (image `dotnet/aspnet:10.0-alpine`, musl), EF Core 10.0.15 with Npgsql 10.0.4 and EFCore.NamingConventions 10.0.1, PostgreSQL 17 (host), Serilog.AspNetCore 10.0.0 + Seq sink 9.2.0 + compact formatter, System.Threading.RateLimiting 10.0.15, Microsoft.AspNetCore.OpenApi 10.0.15, Scalar.AspNetCore 3.4.1, QuestPDF 2026.9.2 (`Directory.Packages.props` line 18; Geist fonts, OFL). Package versions are central (`Directory.Packages.props`) with lock files (`packages.lock.json` per project, restore `--locked-mode` in CI).

Not present (U5 gaps): no S3 client (`AWSSDK.S3` or other) and no image library (ImageSharp, SkiaSharp, NetVips, Magick) in `Directory.Packages.props`. Both must be added with a licence check (SixLabors ImageSharp has a conditional commercial licence) and Alpine/musl compatibility for any native library (WebP encoding and EXIF removal need such a library or a native one); lock files of every project that references them must be regenerated. Using an S3 client against RustFS does not conflict with the "no AWS services" rule (it is only the protocol), but the choice of package should be recorded as a decision.

Security building blocks are implemented with the BCL, not packages: PBKDF2 password hashing (`PasswordHasher`), AES-GCM secret protection (`SecretProtector`), HKDF-derived HMAC for recovery codes (`RecoveryCodeHasher`), RFC 6238 TOTP (`TotpGenerator`), SHA-256 of session tokens (`SessionToken`), and a custom authentication scheme (`AdminSessionAuthenticationHandler`) with cookie `pf_session`. Turnstile is verified with a plain `HttpClient` call to `siteverify`. There is no scheduler library and no hosted service in `src/`.

## Frontend

- web: Next.js 16.4.6 (`output: standalone`), React 19.3.1, Tailwind 4.3.5, react-markdown 10.1.0 + remark-gfm, lucide-react, geist; own i18n dictionaries (`lib/i18n/en.ts`, `vi.ts`), feature flags via env (`FEATURE_BLOG`, `FEATURE_CONTACT`, `FEATURE_RSS`). Plain `<img>`, no `next/image`.
- admin: React 19.3.1, Vite 8.3.8, `@vitejs/plugin-react` 6.3.0, react-router 8.5.3, Tailwind 4.3.5 (`@tailwindcss/vite`), clsx, tailwind-merge, qrcode-generator; hand-written vi/en messages; no form or state library (React context + hooks).
- Shared: openapi-fetch 0.17.0, openapi-typescript 7.13.0 (`@portfolio/api-client`).
- Cloudflare Turnstile: widget script `challenges.cloudflare.com/turnstile/v0/api.js?render=explicit` loaded by the admin SPA.

## Testing

xUnit 2.9.3, Microsoft.NET.Test.Sdk 18.12.0, Testcontainers.PostgreSql 4.17.0 (no RustFS container; guideline line 404 asks for the production tag of the RustFS image in tests), Mvc.Testing 10.0.15, TimeProvider.Testing, coverlet.collector 10.0.1 (`tests/coverlet.runsettings`); Vitest 5.1.2, Testing Library (react 16.3.3, jest-dom 8.0.0, user-event 14.6.13), jsdom 31, MSW 3.0.8 (admin and web); Playwright with axe and screenshots (e2e); Lighthouse CI; Pester for `scripts/tests/*.tests.ps1`.

## Infrastructure

Docker Compose (project `portfolio`, fixed subnet 172.30.0.0/24; memory limits per service, reserve for Umami and RustFS), nginx-unprivileged (admin), cloudflared 2026.11.2, Seq 2025.2, GHCR images tagged by commit SHA, GitHub Actions (actions pinned by SHA), Cloudflare Tunnel and Access, Ubuntu VPS shared with Odoo. Object storage planned: RustFS (S3 compatible; bucket `media` with anonymous read, a dedicated S3 user for the api, `.env.rustfs` secret file, guideline lines 383-386); fallback options in the brief: Garage or Cloudflare R2. Linting/format: ESLint 9, Prettier 3.10, `dotnet format`, `.editorconfig`.
