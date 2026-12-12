# Code Quality Assessment

## Test Coverage

- Backend: 2 xUnit projects. Unit tests (`Admin`, `Configuration`, `Contact`, `Content`, `Errors`, `Health`, `Inbox`, `Network`) for settings, errors, network, rate limiter, content rules, CV, crypto helpers, domain rules. Integration tests (`Admin`, `Api`, `Contact`, `Content`, `DbTools`, `Inbox`, `Persistence`, `PublicSite`, `Support`) with Testcontainers PostgreSQL; `Admin/Api/AdminApiHost.cs` is the host pattern for authenticated admin endpoints. Coverage via coverlet (`tests/coverlet.runsettings`, migrations excluded), merged line-by-line, floor 80% enforced by `scripts/checks/coverage.ps1`; login modules target 90%. (Only the directory layout of `tests/` was seen in this run.)
- UI: Vitest with v8 coverage, lines threshold 80. Admin tests: `auth`, `components`, `i18n` (including a key-parity test), `inbox`, `lib`, `shell` (`shell.test.tsx` must change when `nav.media` gets a path), `support/{media.ts,render.tsx,server.ts,fakeTurnstile.ts}` (`media.ts` is a matchMedia helper, not an image helper). Web: `__tests__/{u1,u2,u3-pages}` including `u1/media-placeholder.test.tsx`, `u2/project-card.test.tsx`, `u3-pages/projects-pages.test.tsx`. `packages/design-tokens/src/__tests__`.
- E2E: Playwright specs for skeleton, public u1-u3 and admin u1-u4 against the deployable images (`docker-compose.e2e.yml`, seed data without images, no RustFS service); screenshots and axe. Turnstile in E2E uses Cloudflare's published always-pass keys.
- Script tests: Pester `scripts/tests/*.tests.ps1` with compose samples `scripts/tests/samples/compose-{passing,violating}.yml`; they pin the memory-budget and variable rules that U5 changes.
- Gaps for U5: nothing tests an upload, an image decode, an S3 adapter, a media table, a reference-count delete block, a project cover endpoint, the public cover value, CSP `img-src` for a media origin or a RustFS container.

## Linting and Static Analysis

`TreatWarningsAsErrors=true` and `EnforceCodeStyleInBuild=true` in `Directory.Build.props`; every build runs `-warnaserror`; `dotnet format --verify-no-changes`; ESLint 9 flat config (`eslint.config.mjs`, `eslint.base.mjs`, one per package) with react-hooks for admin and web; Prettier check; `tsc` typecheck; `lint-rules.test.ts` checks the admin lint rules; compose-rules check forbids published ports; gitleaks/secret scan.

## CI/CD

`ci.yml` on PRs to main with path filters (backend, web, admin, contract) and a single `ci-gate` required check; no tests in ci.yml by design. `test.yml` (manual or called) runs `verify.ps1`, builds images once, Trivy, E2E, axe, Lighthouse, smoke, then optional publish. `deploy.yml` manual with environment `production`; `rollback.yml` manual. (Workflows referenced from docs; not opened in this run.) `scripts/verify.ps1` is the common gate.

## Documentation

README, `deploy/README.md` (admin login variables, tunnel route table, Turnstile), thorough XML/inline comments citing design ids (PS, SD, C1, C10, BR, NFR) whose definitions live in docs, Vietnamese docs under `docs/`.

## Technical Debt and Risks for the active intent (U5 media)

Placeholders left for U5 (replace, do not redesign):

- `src/Portfolio.Domain/Content/Project.cs`: `CoverMediaId` (`Guid?`, `private set`, "there is no foreign key yet"); `ProjectDraft.CoverMediaId`; same type on `Profile.AvatarMediaId` and `Post.CoverMediaId`. No method changes the cover.
- `src/Portfolio.Infrastructure/Content/ContentModelConfiguration.cs` lines 36, 93, 107: plain columns without `HasOne`; they come from migration `20261205033800_AddContentTables`. A `media` table does not exist. The new migration must be backward compatible (adding a table and nullable FK is; any old non-null `CoverMediaId` garbage must be checked first, and seed data sets no covers). FK `ON DELETE RESTRICT` is the proposed safety net.
- `src/Portfolio.Application/Content/PublicContentMapper.cs` lines 140-141: `NoImage => null`. `PublicResponses.cs` line 12 `ImageResponse(string PublicPath, Localized Alt)`. The public contract keeps its shape.
- `src/Portfolio.Infrastructure/Content/PublicContentReader.cs` lines 50 and 68: reads `CoverMediaId` without a join; once a table exists the reader must join for `public_path` and alt while keeping the read retry and the 2 second budget.

Other risks and constraints:

- No endpoint writes a project, so a cover endpoint must stand on its own and `RevalidationTags.ForProjectChange(slug)` must be emitted; there is no revalidation tag for media or for the avatar on the home page.
- Delete protection: three referencing columns (`profiles.AvatarMediaId`, `projects.CoverMediaId`, `posts.CoverMediaId`); soft delete (`ModelConventions` query filter) means counting references needs `IgnoreQueryFilters()` if trashed rows count; this is open decision ADR-009.
- Upload limits: `AdminRequestFilter.DefaultMaxBodyBytes = 4096`; use `AdminBodyLimit`; nginx admin `client_max_body_size` (not fully read) and Cloudflare's 100 MB free-plan limit must agree with the endpoint's limit; image content must be checked by magic bytes; decoding must be bounded by size and pixel count because the api container has `mem_limit` 448m, `read_only` and a tmpfs `/tmp`.
- Memory budget: `compose-rules.ps1` lines 20-21 and 213-229: `ReservedMemoryMb = 448`, `StackMemoryLimitMb = 2560`, current services sum to 2240 MB (448 reserve + api 448 + web 448 + admin 64 + seq 704 + seq-init 64 + cloudflared 64), leaving 320 MB; RustFS with `mem_limit` X needs X <= 320 MB unless the reserve is lowered (edit rules and the Pester tests/samples), and Umami still needs room afterwards. Real RAM use must be measured.
- Compose rule edits needed with a `rustfs` service: `LongRunningWithHealthCheck`, `SecretVariables` (S3 access and secret keys for `api` and `rustfs`), `PlainVariables` (endpoint, bucket, public base URL), no `ports`, healthcheck interval >= 30 s; also add RustFS to `docker-compose.e2e.yml` or use a fake storage for Playwright/Lighthouse.
- CSP: `img-src 'self' data:` in `apps/web/src/lib/security-headers.ts` line 44 (with its `headers.test.ts`), `deploy/admin/nginx.conf` and `nginx.e2e.conf`, and `SecurityHeadersMiddleware.cs` line 11. A media host on another origin needs exactly that origin added in web and admin; same-origin serving needs a Tunnel route `/media/*`. Decision belongs to the site owner (the route is created at deploy).
- Abstraction: add `IMediaStorage` in Application and the S3 adapter in Infrastructure so unit tests do not need RustFS and the exit to Garage or R2 stays open.
- Bucket bootstrap: no script creates the `media` bucket, the anonymous-read policy or the api's S3 user; a job like `seq-init` (`deploy/seq/init-retention.mjs`) is the pattern; the api must not use the root key.
- Admin UI: `ui/` has no shared dialog; `DeleteMessageDialog` is the pattern; an i18n key set for Media in vi and en is required (parity test); `ApiResult` pattern in `messagesApi.ts` should be reused; multipart typing with openapi-fetch needs checking.
- Legacy risks still valid: migrations excluded from coverage; the DB role isolation checks (`RoleInspector`, `IsolationCheck`); coverage floor 80% for new code; `-warnaserror`; `ErrorCodes.All` and the committed OpenAPI/`schema.d.ts` are test/CI-checked contracts; no background execution exists if a purge of orphan objects is ever wanted.
- Log hygiene: logs and audit rows must not hold secrets; object keys and file names should not carry user text into logs.
