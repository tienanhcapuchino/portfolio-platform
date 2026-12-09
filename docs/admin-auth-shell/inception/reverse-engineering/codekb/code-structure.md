# Code Structure

## Repository Layout

| Path | Purpose |
|---|---|
| `src/Portfolio.Api` | HTTP host: `Program.cs`, `Endpoints/` (Health, Content, Cv, `IEndpointModule`), `Http/` (middleware, ProblemWriter, PublicJson, RequestTrace, DatabaseFailure), `RateLimiting/`, `Documentation/`, `Commands/` (seed CLIs run via the api image) |
| `src/Portfolio.Application` | `Configuration/ApiSettings`, `Errors/` (ErrorCodes, ErrorMap, ProblemDocument), `Network/` (ClientAddress, TrustedProxies), `RateLimiting/`, `Health/`, `Content/` (reader port, mapper, responses), `Cv/`, `Revalidation/` |
| `src/Portfolio.Domain` | `Common/` (Entity, IAuditable, ISoftDeletable), `Content/` (Profile, Experience, Skill, Project, Post, SitePage, LocalizedText, rules) |
| `src/Portfolio.Infrastructure` | `Persistence/` (DbContext, migrations, interceptor, connection string, role inspector, retry), `Content/` (model config, reader, seeding), `Cv/`, `Logging/`, `Revalidation/` |
| `src/Portfolio.DbTools` | migrator: `BundleRunner`, `DbToolsApp`, `IsolationCheck`, design-time factory |
| `apps/web` | Next.js 16 App Router: `src/app/[locale]/...`, `components/`, `lib/` (api, i18n, seo, config, security headers), `proxy.ts` |
| `apps/admin` | Vite React SPA: `src/main.tsx`, `App.tsx`, `lib/api.ts`, `lib/config.ts`, `styles.css`, `__tests__/u1` |
| `packages/api-client` | generated `schema.d.ts` from `openapi/portfolio-api.json`, `createPortfolioClient` |
| `packages/design-tokens` | tokens, contrast helper, CSS generator |
| `deploy/` | Dockerfiles, Compose files (prod, e2e, load, baselines), `admin/nginx.conf`, runtime config script, smoke/lighthouse/load/seq helpers, remote `release.sh` |
| `scripts/` | PowerShell 7 quality gate (`verify.ps1`), checks, deploy and db helpers, script tests |
| `tests/` | `Portfolio.UnitTests`, `Portfolio.IntegrationTests`, `e2e` (Playwright), `coverlet.runsettings` |
| `.github/` | workflows (ci, test, deploy, rollback), dependabot, CODEOWNERS, cloudflared install action |
| `extras/odoo-school` | unrelated Odoo CI file kept for reference |

## File Classification

- Endpoint modules: `Endpoints/*.cs`. Middleware: `Http/*Middleware.cs`. Ports: `I*.cs` in Application. Adapters: Infrastructure. Entities: Domain. Migrations: `Persistence/Migrations/` (excluded from coverage).
- UI tests live under `src/__tests__/<unit>/` and are named by Unit (u1, u2, u3, u3-pages).

## Code Patterns

- Endpoint module pattern: `IEndpointModule.Map(IEndpointRouteBuilder)`, registered as singletons and mapped in a loop.
- One error writer (`ProblemWriter`) and one error handler middleware.
- Start-up validation records returning problems that name variables only.
- Domain entities with private setters, `Create(draft)` factories and validation exceptions.
- Static security header sets per tier.
- Comments explain "why" in sentences; files use file-scoped namespaces and `.editorconfig` style enforced in build.
