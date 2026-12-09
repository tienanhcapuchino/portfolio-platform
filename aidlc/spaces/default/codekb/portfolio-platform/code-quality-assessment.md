# Code Quality Assessment

## Test Coverage

- Backend: 2 xUnit projects (about 39 test files in total counting both), unit tests for settings, errors, network, rate limiter, content rules, CV; integration tests with Testcontainers PostgreSQL for API, persistence, migrations, DbTools. Coverage via coverlet (cobertura, migrations excluded), merged line-by-line, floor 80% enforced by `scripts/checks/coverage.ps1`.
- UI: Vitest with v8 coverage, lines threshold 80 in `apps/admin/vitest.config.ts`. Admin has 2 test files (`app.test.tsx` placeholder/config/api client; `container-files.test.ts` nginx and runtime-config script). Web has many tests under u1, u2, u3, u3-pages.
- E2E: Playwright specs (skeleton, u1, u2) against the deployable images; screenshots and axe.
- Areas an auth change touches and their current coverage: `Program.cs` pipeline and `ErrorHandlingMiddleware`/`ProblemWriter` are covered by `ErrorAndLogTests`, `RateLimitHeaderAndDocsTests`, `HealthApiTests`; `ApiSettings` by `ApiSettingsTests`; persistence conventions by `ModelConventionTests`, `MigrationTests`, `DataAccessTests`; admin App/config/api by `app.test.tsx`. There are no tests for any session, cookie or credential behaviour because none exists.

## Linting and Static Analysis

`TreatWarningsAsErrors=true` and `EnforceCodeStyleInBuild=true` in `Directory.Build.props`; every build runs `-warnaserror`; `dotnet format --verify-no-changes`; ESLint 9 flat config with react-hooks for admin; Prettier check; `tsc` typecheck; compose-rules check forbids published ports; gitleaks/secret scan.

## CI/CD

`ci.yml` on PRs to main with path filters (backend, web, admin, contract) and a single `ci-gate` required check; no tests in ci.yml by design. `test.yml` (manual or called) runs `verify.ps1`, builds images once, Trivy, E2E, axe, Lighthouse, smoke, then optional publish. `deploy.yml` manual with environment `production`; `rollback.yml` manual.

## Documentation

README, `deploy/README.md`, thorough XML/inline comments, Vietnamese docs under `docs/`. Comments reference design ids (PS, SD, C1, C10) whose definitions live in docs.

## Technical Debt and Risks for the active intent

- Admin app is a placeholder with no routing, form handling or auth state.
- No cookie, session, CORS, DataProtection or auth middleware; the API image is read-only with only `/tmp` writable, so any key ring or session store needs a deliberate choice (database or volume or environment-provided key).
- Static CSP (`default-src 'none'` on API, nginx CSP for admin) and Compose-defined environment lists mean new secrets/variables require explicit edits in Compose, `.env.example`, docs and GitHub Environments.
- DB role isolation checks (`RoleInspector`, `IsolationCheck`) and the backward-compatible migration rule constrain schema changes; migrations are excluded from coverage.
- Coverage floor 80% will include new auth code; `-warnaserror` makes any analyzer warning (nullable, CA, style) a build failure.
- Rate limit policies must be declared in `appsettings.json`; new policies for login/TOTP attempts need entries or start-up fails (by design).
- Public tunnel routes only forward `/api/public/` and `/health/ready` to the API; admin API exposure and Cloudflare Access are infra tasks outside the codebase.
