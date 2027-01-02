# Technical Environment

> Đầu vào cho AI-DLC (Feasibility, Domain Design, Infrastructure Design, Operation). Chi tiết đầy đủ: `docs/01-guideline-ky-thuat.md`; runbook VPS/Cloudflare ở repo private `portfolio-runbook`.

## Ràng buộc quan trọng nhất
- **KHÔNG dùng AWS** (không S3, RDS, Lambda, CloudFormation, CDK, SSM). Hạ tầng là **1 VPS Ubuntu + Docker Compose + Cloudflare**.
- Mọi đề xuất hạ tầng phải là service trong `docker-compose.yml`, route Cloudflare Tunnel, hoặc workflow GitHub Actions.
- Máy dev: **Windows** (PowerShell 7, Docker Desktop WSL 2). Script dùng chung phải viết bằng `pwsh`; file shell/Dockerfile luôn LF.

## Stack đã chốt
| Tầng | Công nghệ |
| --- | --- |
| Public site | Next.js 16 (khởi từ `dillionverma/portfolio`, đã thiết kế lại), Tailwind, cache theo tag + revalidateTag, output standalone |
| Admin | Vite + React, React Router, Tailwind, component tự viết, PDF.js (xem trước CV, U12), client sinh từ OpenAPI, runtime config `/config.js`, nginx-unprivileged :8080 |
| Backend | .NET 10 Minimal API, Clean Architecture rút gọn (Api/Application/Domain/Infrastructure), EF Core 10 + Npgsql, đăng nhập tự viết (cookie phiên + TOTP 2FA), Serilog → Seq, Rate Limiting, QuestPDF, Markdig, SkiaSharp, Scalar |
| Database | PostgreSQL 17 **trên host** (đang phục vụ Odoo), database và user riêng cho portfolio (Guid v7, snake_case, soft delete) |
| Object storage | RustFS 1.1 (S3 API, `AWSSDK.S3` với ForcePathStyle, checksum WHEN_REQUIRED); backup sang Cloudflare R2 bằng restic đã có code, chưa deploy (ADR-0049) |
| Analytics | Chưa làm (U9); dự kiến Umami self-hosted |
| Test | xUnit + Testcontainers; Vitest + RTL + MSW; Playwright (+ axe, screenshot); Lighthouse (`scripts/lighthouse.ps1`) |
| CI/CD | GitHub Actions + GHCR. `ci.yml` tự động cho PR (build, format, lint, typecheck, test, contract, quét secret). `test.yml`, `deploy.yml`, `rollback.yml` chạy tay; `nightly.yml` chạy hằng đêm, `backup-check.yml` và `external-probe.yml` chạy hằng tuần (ADR-0049). Deploy SSH qua Cloudflare Access |

## Hạ tầng
- VPS Ubuntu 26.04 (`vpssieutoc`), **4 vCPU / 8 GB RAM**, Docker Compose tại `/opt/portfolio`, không service nào publish port.
- PostgreSQL 17 dùng instance host (không container `postgres` riêng); container kết nối qua Docker bridge theo runbook Bước 5–6.
- Cloudflare: DNS, Tunnel (`vps-portfolio`, đã chạy), Zero Trust Access (admin), WAF, Turnstile, Email Routing; R2 cho backup: chưa tạo.
- UFW chỉ mở SSH (LIMIT). Trên VPS đã có Odoo (`odoo-school`) và site cũ qua Nginx host — không được làm ảnh hưởng.

## Hostname
`tienanh2709.id.vn` (web, EN ở `/`, VI ở `/vi`; dùng từ bolt đầu), `portfolio-admin.tienanh2709.id.vn` (admin). Ảnh và API đi qua đường dẫn `/api/...`; RustFS không có hostname riêng. Route cụ thể ở repo private `portfolio-runbook`.

## Bảo vệ public site
Cloudflare xác minh bot (Bot Fight Mode) + rate limit theo IP trên mọi trang public; tải CV PDF có rate limit; form liên hệ có Turnstile + rate limit.

## Bảo mật
Hai lớp cho admin (Access + Identity 2FA); secrets ở GitHub Environments và `.env` quyền 600; Dependabot, CodeQL (default setup của GitHub), Trivy; CSP/HSTS.

## Verification command
`pwsh -File scripts/verify.ps1` (build `-warnaserror`, format, lint, typecheck, test, coverage, contract, quét secret, kích thước bundle).
