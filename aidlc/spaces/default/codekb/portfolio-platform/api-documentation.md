# API Documentation

## REST API

Source: `src/Portfolio.Api/Endpoints/` and `src/Portfolio.Api/Admin/`; contract copy `packages/api-client/openapi/portfolio-api.json` (OpenAPI generated at build time; reference page via Scalar outside production). The public surface is anonymous and GET only today; the admin surface is POST/GET under `/api/admin`.

### Public (anonymous)

| Method | Path | Operation id | Rate limit policy | Notes |
|---|---|---|---|---|
| GET | `/health` | getHealth | none | liveness, `no-store` |
| GET | `/health/ready` | getReadiness | none | 200 or 503, names checks only |
| GET | `/api/public/profile` | getPublicProfile | public-read | profile + experiences + skills |
| GET | `/api/public/projects` | listPublicProjects | public-read | `lang` query validated |
| GET | `/api/public/projects/{slug}` | getPublicProject | public-read | 404 for any non-public reason |
| GET | `/api/public/posts` | listPublicPosts | public-read | |
| GET | `/api/public/posts/{slug}` | getPublicPost | public-read | |
| GET | `/api/public/pages/{slug}` | getPublicPage | public-read | |
| GET | `/api/public/cv.pdf` | downloadCv | cv-download | `lang` exactly once; `no-store`; 404/422/429/500 |
| GET | `/api/public/cv/availability` | getCvAvailability | public-read | flags per language |

There is no public POST endpoint yet (U8 adds `POST /api/public/contact`). The tunnel routes `^/api/public/` straight to the api, so a new public route needs no web proxy change in production; e2e/Lighthouse stacks use `PROXY_PUBLIC_API=1` so the web proxies `/api/public/*`.

### Admin (`/api/admin`, mapped only while `AdminAuth__Enabled=true`, else 404 JSON `not_found`)

| Method | Path | Operation id | Auth | Rate limit |
|---|---|---|---|---|
| POST | `/api/admin/auth/login` | adminLogin | anonymous; Turnstile token in body | admin-login |
| POST | `/api/admin/auth/2fa/verify` | adminTwoFactorVerify | `pf_pending` ticket | admin-login |
| POST | `/api/admin/auth/2fa/setup/start` | adminTwoFactorSetupStart | ticket | admin-login |
| POST | `/api/admin/auth/2fa/setup/confirm` | adminTwoFactorSetupConfirm | ticket | admin-login |
| POST | `/api/admin/auth/2fa/setup/complete` | adminTwoFactorSetupComplete | ticket | admin-login |
| POST | `/api/admin/auth/logout` | adminLogout | anonymous (idempotent 204) | none |
| GET | `/api/admin/auth/session` | getAdminSession | `AdminOnly` (cookie `pf_session`) | none |

The group is built with `MapGroup("/api/admin").RequireAuthorization(AdminOnly).AddEndpointFilter<AdminRequestFilter>()`; endpoints opt out with `AllowAnonymous()`. An admin inbox endpoint for U8 would be mapped on the same group and gets cookie authentication, the CSRF signal (header `X-Portfolio-Admin: 1` AND `Origin` equal to `AdminAuth__AllowedOrigin` for non-safe methods), a 4 KB default body limit (override with `.WithMetadata(new AdminBodyLimit(n))`) and `Cache-Control: no-store`.

Rate limit policies (`appsettings.json`): `public-read` 120/min shared, trusted-proxy subjects only; `cv-download` 10/min shared, all subjects; `admin-login` 10/min per endpoint and client address. Endpoints opt in with `RequireRateLimiting(name)`; start-up fails when a named policy is not configured. Counting uses `ClientAddress.Resolve` (header `CF-Connecting-IP` believed only when the connection comes from `ClientAddress__TrustedProxies`).

## Error format (contract C10)

`application/problem+json` document (`ProblemDocument`) with a stable `code` enum from `ErrorCodes` (21 codes, asserted by tests), the request trace id and optional field errors. Codes in use by the admin login: `invalid_credentials`, `account_locked`, `invalid_code`, `session_expired`, `unauthenticated`, `forbidden`, `turnstile_failed` (403), `request_too_large` (413), `validation_failed` (422 with field errors), `bad_request` (400), `rate_limited` (429 with `Retry-After`). Framework statuses map through `ErrorMap.CodeForFrameworkStatus`. Error responses carry `Cache-Control: no-store`. Endpoints return errors through `ProblemWriter.WriteAsync` or the `AdminProblem` IResult.

## Turnstile on the server

`ITurnstileVerifier.VerifyAsync(token, remoteIp, ct)` returns `Passed | Rejected | Unavailable`; the real implementation posts to `https://challenges.cloudflare.com/turnstile/v0/siteverify` (5 s timeout, at most 20 concurrent calls, no retry, hostname check against `Turnstile__ExpectedHostname` except for published test keys). The login treats `Rejected` and `Unavailable` alike as 403 `turnstile_failed`, which counts nothing. Token max length 2048. Settings validation (`TurnstileSettings.Load`) demands keys only while the admin login is enabled; the published test keys are allowed only in the `E2E` and `Testing` environments.

## Cross-cutting HTTP behaviour

- Headers on every API response: CSP `default-src 'none'; frame-ancestors 'none'` (docs page has a looser policy outside production), HSTS, nosniff, `Referrer-Policy: no-referrer`, Permissions-Policy, `X-Frame-Options: DENY`.
- Middleware order: SecurityHeaders, RequestSummary (logs an `EventCode` set by `RequestEvent.Set`), ErrorHandling, routing, rate limiter, authentication, authorization, endpoints.
- Client address: `CF-Connecting-IP`-style header honoured only from trusted proxies (required in production). The address stays in memory and is never logged.
- No CORS configuration. Cookies exist only for the admin: `pf_session` (HttpOnly, SameSite=Strict, Path `/api/`) and `pf_pending` (Path `/api/admin/auth`).

## Internal APIs

- Web `GET /api/health`, web `POST /internal/revalidate` (signed, internal host names only), web `/robots.txt`, `/sitemap.xml`.
- api image CLI modes: `seed-sample`, `seed-cv`, `seed-admin`, `reset-admin-2fa` (never start the web host). Migrator CLI: migration bundle and `check-isolation`.
- Admin nginx: `/healthz`, `/config.js` (no-store; carries `apiUrl` and `turnstileSiteKey`), static assets, SPA fallback.

## Client library

`@portfolio/api-client` exposes `createPortfolioClient(options)` (openapi-fetch over generated `paths`) and type aliases for public responses (`components['schemas'][...]`). Admin wraps it in `createApi(config, origin)` (`apps/admin/src/lib/api.ts`) and `createAuthApi` (`features/auth/authApi.ts`), which always sends `X-Portfolio-Admin: 1`. Regeneration: build writes the OpenAPI JSON, `pnpm generate` regenerates `schema.d.ts`, and `scripts/checks/contract.ps1` compares the committed copy; new endpoints therefore need the committed `portfolio-api.json` and `schema.d.ts` refreshed (`scripts/update-contract.ps1`).
