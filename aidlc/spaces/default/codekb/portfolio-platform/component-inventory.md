# Component Inventory

Each heading is a component name used in the Scope of Analysis block.

### Portfolio.Api
- Responsibility: HTTP host, endpoint modules (Health, Content, Cv, Contact, Inbox, `AdminAuthEndpoints`), middleware (`SecurityHeadersMiddleware` with `img-src 'self' data:`), rate-limit registration, OpenAPI/Scalar, admin session authentication (`AdminSessionAuthenticationHandler`, `AdminRequestFilter`, `AdminBodyLimit`, cookies), seed/reset CLI commands.
- Depends on: Portfolio.Application, Portfolio.Infrastructure.
- Extension point: new feature = new `IEndpointModule` registered as a singleton in `Program.cs` (admin modules inside the `generatingDocument || adminAuth.Enabled` block); pipeline order fixed there. U5: `MediaEndpoints` plus an endpoint pair for the project cover; no media endpoint exists yet.

### Portfolio.Application
- Responsibility: `ApiSettings`, `AdminAuthSettings`, `TurnstileSettings` + `ITurnstileVerifier`, contact settings and ports, error model and codes, trusted proxies and client address, rate-limit limiter, ports for content (`IPublicContentReader`), CV, health, revalidation (`IRevalidationNotifier`, `RevalidationTags`), admin identity/sessions/audit, crypto helpers (PasswordHasher, SecretProtector, RecoveryCodeHasher, TotpGenerator, SessionToken), public response records (`PublicResponses`, `ImageResponse`) and `PublicContentMapper` (`NoImage => null`).
- Depends on: nothing internal.
- Extension point: U5 adds `IMediaStorage` (port) and media rules here; there is no storage abstraction yet.

### Portfolio.Domain
- Responsibility: entities and rules for profile, experience, skill, project, post, site page; admin entities (AdminAccount, AdminSession, PendingLogin, TotpCredential, RecoveryCode, SecurityEvent); base `Entity` (GUID v7), `IAuditable`, `ISoftDeletable`. `Project.CoverMediaId`, `Post.CoverMediaId` and `Profile.AvatarMediaId` are `Guid?` without a foreign key; `Project` has `Create(ProjectDraft)` and no method to change the cover.
- Depends on: nothing. No media entity yet.

### Portfolio.Infrastructure
- Responsibility: `PortfolioDbContext`, migrations (7: InitialBaseline, AddContentTables, AddAdminAuthTables, AddTwoFactor, AddLockoutAndSecurityEvents, AddContactMessages, AddContactMessageUnreadIndex), `ModelConventions` (GUID v7, snake_case, soft-delete filter), auditing interceptor, role inspector, read retry, content reader (`PublicContentReader`: reads `CoverMediaId` at lines 50 and 68, no media join) and seeding, `ContentModelConfiguration` (media columns at lines 36, 93, 107, no `HasOne`), CV PDF (QuestPDF), logging (Serilog/Seq), HTTP revalidation notifier, admin services (`AdminIdentityService`, `AdminSessionStore`, `LoginAttemptGuard`, `SecurityAudit`, `SeedAdminService`, `TurnstileVerifier`) and `AdminModelConfiguration`, contact storage (`ContactModelConfiguration`, `ContactRegistration`).
- Depends on: Portfolio.Application, Portfolio.Domain, Npgsql, EF Core.
- Extension point: U5 adds `MediaModelConfiguration`, a migration for the `media` table and foreign keys, an S3 storage adapter and image processing; neither an S3 client nor an image library is referenced today.

### Portfolio.DbTools
- Responsibility: migrator console (EF migration bundle runner) and `check-isolation`; `DesignTimeDbContextFactory` is the entry for `dotnet ef`.
- Depends on: Portfolio.Infrastructure.

### web
- Responsibility: public bilingual Next.js site (home, projects, project detail, CV, privacy, catch-all pages), SEO/sitemap, security headers/nonce proxy (`proxy.ts`, `security-headers.ts`), revalidation endpoint, CV button, floating dock nav, footer, feature flags (`lib/config.ts`). Images: `MediaPlaceholder` (draws `<img>` 640x360 when `image` has `publicPath` and `alt`, otherwise a placeholder), `ProjectCard` and `projects/[slug]/page.tsx` already pass `cover`; `next.config.mjs` has no `images.remotePatterns` and no `next/image` is used.
- Depends on: @portfolio/api-client, @portfolio/design-tokens.
- U5 effect: small; verify rendering and change the CSP `img-src`.

### admin
- Responsibility: React SPA with router: `/login`, and inside `RequireSession` + `AdminShell` the home page and `/messages` (feature `messages`: Provider, List, Detail, `DeleteMessageDialog`, `messagesApi.ts`); auth (`AuthProvider`, `authApi`, login, two-factor, setup, locked, `TurnstileWidget`), shell (header, `Sidebar` where `nav.messages` links and `nav.media` has no `to` so it is dimmed, `Drawer`, home page, recovery alerts, security summary), `I18nProvider` (vi/en, `nav.media` key exists), theme, toasts, ui primitives (button, input, label only).
- Depends on: @portfolio/api-client, @portfolio/design-tokens, react, react-dom, react-router.
- Extension point: `features/media/` with `/media` route (copy the messages feature); a new dialog for picking a cover and deleting an image has to be built.

### @portfolio/api-client
- Responsibility: generated OpenAPI types and openapi-fetch client factory.
- Depends on: openapi-fetch; regenerated by `scripts/update-contract.ps1`.

### @portfolio/design-tokens
- Responsibility: design tokens, contrast checks, generated CSS.

### Deployment stack
- Responsibility: `deploy/` Compose files, Dockerfiles (api, web, admin, migrator, tools, e2e, lighthouse), admin nginx and runtime config, smoke/load tools, VPS `release.sh`. Prod compose services today: api, web, admin, seq, seq-init, cloudflared, migrator (one-shot), db-isolation-check; no `rustfs` and no bucket-initialisation job (a `seq-init` style job would be the pattern).

### Quality gate and CI
- Responsibility: `scripts/` PowerShell checks and `scripts/verify.ps1`; `scripts/lib/compose-rules.ps1` enforces ports, memory budget (`ReservedMemoryMb = 448`, `StackMemoryLimitMb = 2560`), variable classification (`SecretVariables`, `PlainVariables`), `LongRunningWithHealthCheck`, `HostPathServices`; `.github/workflows` ci, test, deploy, rollback; Dependabot, gitleaks, Trivy. (Workflows referenced; not opened in this run.)

### Test suites
- Responsibility: `tests/Portfolio.UnitTests` (admin application/domain, settings, errors, network, rate limiting, content, contact, inbox, CV), `tests/Portfolio.IntegrationTests` (Admin/Api with `AdminApiHost` + `FakeTurnstileVerifier`, Admin/Persistence, Api, Contact, Content, Inbox, Persistence, DbTools, PublicSite; `ApiFactory`, `PostgresFixture` under `Support/`), `tests/e2e` (Playwright specs admin-u1..u4 and public u1-u3), UI tests under `apps/*/src/__tests__`. Only the directory layout was listed in this run; no RustFS fixture exists.
