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

ASP.NET Core Minimal API 10.0.x, EF Core 10.0.15 with Npgsql 10.0.4 and EFCore.NamingConventions 10.0.1, PostgreSQL 17 (host), Serilog.AspNetCore 10.0.0 + Seq sink 9.2.0 + compact formatter, System.Threading.RateLimiting 10.0.15, Microsoft.AspNetCore.OpenApi 10.0.15, Scalar.AspNetCore 3.4.1, QuestPDF 2026.9.2 (Geist fonts, OFL). Package versions are central (`Directory.Packages.props`) with lock files (`packages.lock.json`, restore `--locked-mode` in CI).

Security building blocks are implemented with the BCL, not packages: PBKDF2 password hashing (`PasswordHasher`), AES-GCM secret protection (`SecretProtector`), HKDF-derived HMAC for recovery codes (`RecoveryCodeHasher`), RFC 6238 TOTP (`TotpGenerator`), SHA-256 of session tokens (`SessionToken`), and a custom authentication scheme (`AdminSessionAuthenticationHandler`) with cookie `pf_session`. Turnstile is verified with a plain `HttpClient` call to `siteverify`. There is no email/SMTP library, no scheduler library and no hosted service in `src/`.

## Frontend

- web: Next.js 16.4.6, React 19.3.1, Tailwind 4.3.5, react-markdown 10.1.0 + remark-gfm, lucide-react, geist; own i18n dictionaries (`lib/i18n/en.ts`, `vi.ts`), feature flags via env (`FEATURE_BLOG`, `FEATURE_CONTACT`, `FEATURE_RSS`).
- admin: React 19.3.1, Vite 8.3.8, `@vitejs/plugin-react` 6.3.0, react-router 8.5.3, Tailwind 4 (`@tailwindcss/vite`), clsx, tailwind-merge, qrcode-generator; hand-written vi/en messages; no form or state library (React context + hooks).
- Shared: openapi-fetch 0.17.0, openapi-typescript 7.13.0.
- Cloudflare Turnstile: widget script `challenges.cloudflare.com/turnstile/v0/api.js?render=explicit` loaded by the admin SPA only; the web site does not load it yet.

## Testing

xUnit 2.9.3, Microsoft.NET.Test.Sdk 18.12.0, Testcontainers.PostgreSql 4.17.0, Mvc.Testing 10.0.15, TimeProvider.Testing, coverlet.collector 10.0.1; Vitest 5.1.2, Testing Library (react 16.3.3, jest-dom 8.0.0, user-event 14.6.13), jsdom 31, MSW 3.0.8 (admin and web); Playwright with axe and screenshots (e2e); Lighthouse CI.

## Infrastructure

Docker Compose (project `portfolio`, fixed subnet 172.30.0.0/24), nginx-unprivileged (admin), cloudflared 2026.11.2, Seq 2025.2, GHCR images tagged by commit SHA, GitHub Actions (actions pinned by SHA), Cloudflare Tunnel and Access, Ubuntu VPS shared with Odoo. Linting/format: ESLint 9, Prettier 3.10, `dotnet format`, `.editorconfig`.
