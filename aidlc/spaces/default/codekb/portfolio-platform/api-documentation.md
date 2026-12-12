# API Documentation

## REST API

Source: `src/Portfolio.Api/Endpoints/` and `src/Portfolio.Api/Admin/`; contract copy `packages/api-client/openapi/portfolio-api.json` (OpenAPI generated at build time; reference page via Scalar outside production). The public surface is anonymous (GET, plus the contact submit from U8); the admin surface is under `/api/admin`.

### Public (anonymous)

| Method | Path | Operation id | Rate limit policy | Notes |
|---|---|---|---|---|
| GET | `/health` | getHealth | none | liveness, `no-store` |
| GET | `/health/ready` | getReadiness | none | 200 or 503, names checks only |
| GET | `/api/public/profile` | getPublicProfile | public-read | profile + experiences + skills; avatar currently null |
| GET | `/api/public/projects` | listPublicProjects | public-read | `lang` query validated; each item has `cover` (null today) |
| GET | `/api/public/projects/{slug}` | getPublicProject | public-read | 404 for any non-public reason; `cover` null today |
| GET | `/api/public/posts` | listPublicPosts | public-read | `cover` null today |
| GET | `/api/public/posts/{slug}` | getPublicPost | public-read | |
| GET | `/api/public/pages/{slug}` | getPublicPage | public-read | |
| GET | `/api/public/cv.pdf` | downloadCv | cv-download | `lang` exactly once; `no-store`; 404/422/429/500 |
| GET | `/api/public/cv/availability` | getCvAvailability | public-read | flags per language |
| POST | contact submit in `ContactEndpoints.cs` | (see file) | contact policy | U8; not re-read in detail in this run |

Public JSON goes through `PublicJson.Respond` (ETag from content). The six content reads sit in one group with `.RequireRateLimiting("public-read")`. `ImageResponse(string PublicPath, Localized Alt)` (`Content/PublicResponses.cs` line 12) is the public image shape; it is already used by `ProjectSummary`/`ProjectDetail` and `PostSummary`/`PostDetail` as `ImageResponse? Cover`, so U5 changes values and not the contract (the committed OpenAPI lists `cover` around line 2188). There is NO endpoint that serves image bytes: the guideline plans `https://cdn.<domain>/media/<key>` through the tunnel straight to RustFS (`docs/01-guideline-ky-thuat.md` line 386). The tunnel routes `^/api/public/` straight to the api, and e2e/Lighthouse stacks use `PROXY_PUBLIC_API=1` so the web proxies `/api/public/*`.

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
| (6 endpoints) | `/api/admin/messages*` in `Endpoints/InboxEndpoints.cs` | inbox operations | `AdminOnly` | per file |

There is no `/api/admin/projects` (project writes are U6) and no `/api/admin/media` yet.

#### Admin endpoint template (what U5 must follow)

`endpoints.MapAdminGroup()` (`Admin/AdminGroupFilters.cs`) = `MapGroup("/api/admin")` + `RequireAuthorization("AdminOnly")` (`AdminSessionAuthenticationHandler.PolicyName`) + `AdminRequestFilter`. The filter: sets `Cache-Control: no-store`; for non-safe methods demands header `X-Portfolio-Admin: 1` and `Origin` equal to `AdminAuth__AllowedOrigin` (403 `csrf_rejected` otherwise); enforces a body limit of `DefaultMaxBodyBytes = 4096` bytes unless the endpoint carries `.WithMetadata(new AdminBodyLimit(bytes))`. The Kestrel limit and the body-read loop use the same `MaxBodyBytesOf`, so a multipart image upload must declare `AdminBodyLimit` or it is cut at 4 KB with 413 `request_too_large`. Endpoints list `.Produces(...)` for 401/403/404/413/500/503 (helper `Change(...)`); operation ids are camelCase. A new module is registered with `builder.Services.AddSingleton<IEndpointModule, MediaEndpoints>()` inside the `if (generatingDocument || adminAuth.Enabled)` block of `Program.cs`, and its services with an `AddPortfolioXxx(...)` call (pattern `AddPortfolioContact`, `AddPortfolioCv`).

Rate limit policies (`appsettings.json`): `public-read` 120/min shared, trusted-proxy subjects only; `cv-download` 10/min shared, all subjects; `admin-login` 10/min per endpoint and client address; plus the contact policy from U8. Endpoints opt in with `RequireRateLimiting(name)`; start-up fails when a named policy is not configured. Counting uses `ClientAddress.Resolve` (header `CF-Connecting-IP` believed only when the connection comes from `ClientAddress__TrustedProxies`).

#### Proposed U5 surface (from the scan, not decided)

- Upload, list, delete under `/api/admin/media*` (multipart upload with explicit `AdminBodyLimit`; matching `client_max_body_size` in `deploy/admin/nginx.conf` and Cloudflare's request limit, 100 MB on the free plan).
- Set and clear a project cover as its own endpoints (for example `PUT` and `DELETE /api/admin/projects/{id}/cover`), because no project write API exists; the handler calls a new domain method and the revalidation notifier (`RevalidationTags.ForProjectChange(slug)`).
- OpenAPI change is mostly the new admin group; the public `cover` field keeps its schema. The committed `portfolio-api.json` and `schema.d.ts` must be refreshed with `scripts/update-contract.ps1`, and the generated type for `multipart/form-data` needs checking (a `bodySerializer` in `openapi-fetch` may be needed).

## Error format (contract C10)

`application/problem+json` document (`ProblemDocument`) with a stable `code` enum from `ErrorCodes` (21 codes, asserted by tests), the request trace id and optional field errors. Codes in use: `invalid_credentials`, `account_locked`, `invalid_code`, `session_expired`, `unauthenticated`, `forbidden`, `csrf_rejected`, `turnstile_failed` (403), `request_too_large` (413), `validation_failed` (422 with field errors), `not_found`, `bad_request` (400), `rate_limited` (429 with `Retry-After`). Framework statuses map through `ErrorMap.CodeForFrameworkStatus`. Error responses carry `Cache-Control: no-store`. Endpoints return errors through `ProblemWriter.WriteAsync` or the `AdminProblem` IResult. A new code (for example "media in use") means editing `ErrorCodes` and the test that asserts the list.

## Turnstile on the server

`ITurnstileVerifier.VerifyAsync(token, remoteIp, ct)` returns `Passed | Rejected | Unavailable`; the real implementation posts to `https://challenges.cloudflare.com/turnstile/v0/siteverify` (5 s timeout, at most 20 concurrent calls, no retry, hostname check against `Turnstile__ExpectedHostname` except for published test keys). The login treats `Rejected` and `Unavailable` alike as 403 `turnstile_failed`, which counts nothing. Token max length 2048. Not used by U5.

## Cross-cutting HTTP behaviour

- Headers on every API response: CSP `default-src 'none'; frame-ancestors 'none'` plus an `img-src 'self' data:` allowance in `SecurityHeadersMiddleware.cs` (line 11; the docs page has a looser policy outside production), HSTS, nosniff, `Referrer-Policy: no-referrer`, Permissions-Policy, `X-Frame-Options: DENY`.
- Middleware order: SecurityHeaders, RequestSummary (logs an `EventCode` set by `RequestEvent.Set`), ErrorHandling, routing, rate limiter, authentication, authorization, endpoints.
- Client address: `CF-Connecting-IP`-style header honoured only from trusted proxies (required in production). The address stays in memory and is never logged.
- No CORS configuration. Cookies exist only for the admin: `pf_session` (HttpOnly, SameSite=Strict, Path `/api/`) and `pf_pending` (Path `/api/admin/auth`).
- Image origin policy today: web CSP (`apps/web/src/lib/security-headers.ts` line 44), admin nginx (`deploy/admin/nginx.conf`, `nginx.e2e.conf`) and API middleware all say `img-src 'self' data:`; an image from another origin (`cdn.<domain>`) is blocked until exactly that origin is added in the web and admin tiers, or the media is served from the page origin by a tunnel route `/media/*`.

## Internal APIs

- Web `GET /api/health`, web `POST /internal/revalidate` (signed, internal host names only), web `/robots.txt`, `/sitemap.xml`.
- api image CLI modes: `seed-sample`, `seed-cv`, `seed-admin`, `reset-admin-2fa` (never start the web host). Seed data (`SampleContent.cs`) sets no covers. Migrator CLI: migration bundle and `check-isolation`.
- Admin nginx: `/healthz`, `/config.js` (no-store; carries `apiUrl` and `turnstileSiteKey`), static assets, SPA fallback, proxy of `/api` to the api in e2e (`client_max_body_size` not fully read in this run).

## Client library

`@portfolio/api-client` exposes `createPortfolioClient(options)` (openapi-fetch over generated `paths`) and type aliases for public responses (`components['schemas'][...]`). Admin wraps it in `createApi(config, origin)` (`apps/admin/src/lib/api.ts`), `createAuthApi` (`features/auth/authApi.ts`) and `messagesApi.ts` (`ApiResult<T>`: `ok | unauthenticated | not-found | failed`; `call(...)` never throws; `ADMIN_HEADERS` sends `X-Portfolio-Admin: 1`). Regeneration: build writes the OpenAPI JSON, `pnpm --filter @portfolio/api-client generate` (openapi-typescript) regenerates `schema.d.ts`, and `scripts/checks/contract.ps1` compares the committed copy; new endpoints therefore need the committed `portfolio-api.json` and `schema.d.ts` refreshed (`scripts/update-contract.ps1`).
