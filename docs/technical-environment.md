# Technical Environment

> Đầu vào cho AI-DLC (Feasibility, Domain Design, Infrastructure Design, Operation). Chi tiết đầy đủ: `docs/01-guideline-ky-thuat.md`; runbook VPS/Cloudflare ở repo private `portfolio-runbook`.

## Ràng buộc quan trọng nhất
- **KHÔNG dùng AWS** (không S3, RDS, Lambda, CloudFormation, CDK, SSM). Hạ tầng là **1 VPS Ubuntu + Docker Compose + Cloudflare**.
- Mọi đề xuất hạ tầng phải là service trong `docker-compose.yml`, route Cloudflare Tunnel, hoặc workflow GitHub Actions.
- Máy dev: **Windows** (PowerShell 7, Docker Desktop WSL 2). Script dùng chung phải viết bằng `pwsh`; file shell/Dockerfile luôn LF.

## Stack đã chốt
| Tầng | Công nghệ |
| --- | --- |
| Public site | Next.js (fork `dillionverma/portfolio` – Magic UI, shadcn/ui, Tailwind), ISR + revalidateTag, output standalone |
| Admin | Vite + React (fork `satnaing/shadcn-admin`), TanStack Router/Query, React Hook Form + Zod, client sinh từ OpenAPI, runtime config `/config.js`, nginx-unprivileged :8080 |
| Backend | .NET 10 Minimal API, Clean Architecture rút gọn (Api/Application/Domain/Infrastructure), EF Core 10 + Npgsql, ASP.NET Core Identity (cookie + TOTP 2FA), FluentValidation, Serilog → Seq, HybridCache, Output Caching, Rate Limiting, QuestPDF, Scalar |
| Database | PostgreSQL 17 **trên host** (đang phục vụ Odoo), database và user riêng cho portfolio (Guid v7, snake_case, soft delete posts/projects) |
| Object storage | RustFS 1.0 (S3 API, `AWSSDK.S3` với ForcePathStyle, checksum WHEN_REQUIRED); backup rclone → Cloudflare R2 |
| Analytics | Umami self-hosted (PostgreSQL), event tùy chỉnh, UTM |
| Test | xUnit + Testcontainers; Vitest + RTL + MSW; Playwright (+ axe, screenshot); Lighthouse CI |
| CI/CD | GitHub Actions + GHCR. `ci.yml` tự động cho PR (dotnet build, lint, typecheck). `test.yml`, `deploy.yml`, `rollback.yml` chạy tay. Deploy SSH qua Cloudflare Access |

## Hạ tầng
- VPS Ubuntu 26.04 (`vpssieutoc`), **4 vCPU / 8 GB RAM**, Docker Compose tại `/opt/portfolio`, không service nào publish port.
- PostgreSQL 17 dùng instance host (không container `postgres` riêng); container kết nối qua Docker bridge theo runbook Bước 5–6.
- Cloudflare: DNS, Tunnel (`vps-portfolio`, đã chạy), Zero Trust Access (admin/stats/logs/storage), WAF, Turnstile, R2 (backup), Email Routing.
- UFW chỉ mở SSH (LIMIT). Trên VPS đã có Odoo (`odoo-school`) và site cũ qua Nginx host — không được làm ảnh hưởng.

## Hostname
`tienanh2709.id.vn` (web, EN ở `/`, VI ở `/vi`; dùng từ bolt đầu), `portfolio-admin.tienanh2709.id.vn` (admin). Các hostname api, stats (umami), logs (seq), cdn (rustfs bucket media), storage (rustfs console) chốt ở Inception, dự kiến dạng `portfolio-<tên>.tienanh2709.id.vn`. (`yourname.dev` trong guideline chỉ là placeholder.)

## Bảo vệ public site
Cloudflare xác minh bot (Bot Fight Mode) + rate limit theo IP trên mọi trang public; tải CV PDF có rate limit; form liên hệ có Turnstile + rate limit.

## Bảo mật
Hai lớp cho admin (Access + Identity 2FA); secrets ở GitHub Environments và `.env` quyền 600; Dependabot, CodeQL hằng tuần, Trivy; CSP/HSTS.

## Verification command
`pwsh -File scripts/verify.ps1` (dotnet build -warnaserror, dotnet test, pnpm lint/typecheck/test).
