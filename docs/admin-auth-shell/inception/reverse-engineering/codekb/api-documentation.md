# API Documentation

## REST API

All endpoints are GET and anonymous. Source: `src/Portfolio.Api/Endpoints/`; contract copy `packages/api-client/openapi/portfolio-api.json` (OpenAPI generated at build time; reference page via Scalar outside production).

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

Rate limit policies (`appsettings.json`): `public-read` 120/min shared, trusted-proxy subjects only; `cv-download` 10/min shared, all subjects.

## Error format (contract C10)

`application/problem+json` document (`ProblemDocument`) with a stable `code` enum from `ErrorCodes` (21 codes), the request trace id and optional field errors. Auth codes already reserved: `invalid_credentials`, `account_locked`, `invalid_code`, `session_expired`, `unauthenticated`, `forbidden`; also `rate_limited`, `validation_failed`. Framework statuses map through `ErrorMap.CodeForFrameworkStatus`. Error responses carry `Cache-Control: no-store`.

## Cross-cutting HTTP behaviour

- Headers on every response: CSP `default-src 'none'; frame-ancestors 'none'` (docs page has a looser policy outside production), HSTS, nosniff, `Referrer-Policy: no-referrer`, Permissions-Policy, `X-Frame-Options: DENY`.
- Client address: `CF-Connecting-IP`-style header honoured only from trusted proxies (`ClientAddress__TrustedProxies`, required in production).
- No CORS configuration, no authentication, no cookies, no write endpoints exist.

## Internal APIs

- Web `GET /api/health`, web `POST /internal/revalidate` (signed, internal host names only), web `/robots.txt`, `/sitemap.xml`.
- api image CLI modes: `seed-sample`, `seed-cv` (never start the web host). Migrator CLI: migration bundle and `check-isolation`.
- Admin nginx: `/healthz`, `/config.js` (no-store), static assets.

## Client library

`@portfolio/api-client` exposes `createPortfolioClient(options)` (openapi-fetch over generated `paths`) and type aliases for public responses; admin wraps it in `createApi(config, origin)`.
