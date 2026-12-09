# Architecture

## Architecture Analysis

### System Overview

A small monorepo with four deployable images (web, admin, api, migrator) plus supporting containers (Seq log store, cloudflared edge, on-demand tools) in one Docker Compose project `portfolio`. PostgreSQL runs on the VPS host and is reached via `host.docker.internal`. Internet traffic enters only through Cloudflare Tunnel; no service publishes a port.

### Architectural Style

Modular monolith API with simplified Clean Architecture (Api -> Application <- Infrastructure, Domain at the centre), Minimal API endpoint modules, and two separate front ends (Next.js SSR site and static Vite SPA served by nginx). Evidence: project references in `src/Portfolio.Api/Portfolio.Api.csproj`, `IEndpointModule` registration in `Program.cs`, `deploy/docker-compose.yml`.

### Component Relationships

```mermaid
flowchart LR
  V[Visitor browser] --> CF[Cloudflare Tunnel / Access]
  CF -->|apex /| WEB[web Next.js :3000]
  CF -->|/api/public/, /health/ready| API[api ASP.NET :8080]
  CF -->|portfolio-admin host, Access| ADM[admin nginx SPA :8080]
  WEB -->|server side fetch API_INTERNAL_URL| API
  ADM -. runtime config apiUrl "/" .-> API
  API --> DB[(PostgreSQL on host)]
  MIG[migrator] --> DB
  API -->|signed revalidate| WEB
  API --> SEQ[Seq]
  WEB --> SEQ
```

Text fallback: visitors reach web, api and admin through Cloudflare; web reads the api over the internal network; api and migrator use the host PostgreSQL; api notifies web to revalidate; api, web and migrator log to Seq. The admin route and how its API calls reach the api is configured outside the repository (runbook); today the admin SPA makes no API calls.

### Data Flow

Request pipeline of the API (`Program.cs`): SecurityHeadersMiddleware -> RequestSummaryMiddleware -> ErrorHandlingMiddleware -> routing -> rate limiter -> endpoint. Reads go through `IPublicContentReader` (scoped, EF Core, read retry policy, 2 second budget from the web). Errors leave only as `application/problem+json` documents with stable codes. Settings are loaded and validated once at start-up (`ApiSettings.Load`), throwing `ConfigurationException` naming variables, never values.

### Key Design Decisions

- Application-assigned GUID v7 keys (`Entity`), snake_case naming, `created_at`/`updated_at` via `AuditingInterceptor`, soft delete via query filter (posts, projects).
- Database role must be unprivileged (`RoleInspector`); connection pool limits forced in code (`PortfolioConnectionString`).
- OpenAPI document generated at build time, committed copy compared by `scripts/checks/contract.ps1`; TS client generated from it.
- Rate limiting via named, config-driven policies; start-up fails if an endpoint names an unconfigured policy.
- Runtime config for the SPA written at container start into `/tmp/config.js` (read-only image).
- Security headers defined in exactly one place per tier (API middleware, admin nginx, web proxy).

### Improvement Opportunities

- No authentication/authorization layer exists; adding it touches `Program.cs` pipeline, `ErrorHandlingMiddleware` mapping, CSP/headers, rate limit config, DB migrations and the admin SPA.
- The read-only API container has no persistent key store (relevant for ASP.NET Core DataProtection or cookie keys).
- Admin SPA has no routing/state structure yet.

## Interaction Diagrams

### Public site reads content

```mermaid
sequenceDiagram
  participant B as Browser
  participant W as web (Next.js)
  participant A as api
  participant D as PostgreSQL
  B->>W: GET /projects/x
  W->>A: GET /api/public/projects/x (internal URL)
  A->>A: SecurityHeaders, RequestSummary, ErrorHandling, RateLimiter(public-read)
  A->>D: query published, not deleted
  D-->>A: rows
  A-->>W: 200 JSON + ETag
  W-->>B: HTML (cached, tagged for revalidation)
```

Text fallback: browser asks web; web fetches the api over the Compose network; api applies middleware and the `public-read` limit, queries PostgreSQL for public rows and returns JSON with an ETag; web renders and caches the page.

### CV download

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as api
  B->>A: GET /api/public/cv.pdf?lang=en (tunnel route)
  A->>A: rate limit cv-download (10/min)
  A->>A: CvAvailability.Build, ICvPdfService
  A-->>B: 200 application/pdf (no-store)
  A->>A: OnCompleted publish CvDownloaded
```

### Admin application calling the API (current state)

```mermaid
sequenceDiagram
  participant B as Browser
  participant N as admin nginx
  B->>N: GET /
  N-->>B: index.html + /config.js (window.__CONFIG__.apiUrl)
  Note over B: App renders a placeholder; no API call is made
```

Text fallback: the browser loads the static SPA and the runtime config; the only wiring available for later calls is `createApi(config)` in `apps/admin/src/lib/api.ts`, which builds an openapi-fetch client against `apiUrl` (default `/`, same origin).

### Content change revalidation

api (`HttpRevalidationNotifier`) POSTs a signed message (HMAC secret `REVALIDATE_SECRET`) to `web:3000/internal/revalidate`; web proxy only lets internal host names reach `/internal/*`.
