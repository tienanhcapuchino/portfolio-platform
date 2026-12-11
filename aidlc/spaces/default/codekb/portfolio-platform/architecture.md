# Architecture

## Architecture Analysis

### System Overview

A small monorepo with four deployable images (web, admin, api, migrator) plus supporting containers (Seq log store, cloudflared edge, on-demand tools) in one Docker Compose project `portfolio`. PostgreSQL runs on the VPS host and is reached via `host.docker.internal`. Internet traffic enters only through Cloudflare Tunnel; no service publishes a port. The admin host is additionally protected by Cloudflare Access, and its `/api/admin/` path is routed to the api before the nginx route.

### Architectural Style

Modular monolith API with simplified Clean Architecture (Api -> Application <- Infrastructure, Domain at the centre), Minimal API endpoint modules, and two separate front ends (Next.js SSR site and static Vite SPA served by nginx). Evidence: project references in `src/Portfolio.Api/Portfolio.Api.csproj`, `IEndpointModule` registration in `Program.cs`, `deploy/docker-compose.yml`.

### Component Relationships

```mermaid
flowchart LR
  V[Visitor browser] --> CF[Cloudflare Tunnel]
  O[Owner browser] --> ACC[Cloudflare Access] --> CF
  CF -->|apex /| WEB[web Next.js :3000]
  CF -->|apex /api/public/, /health/ready| API[api ASP.NET :8080]
  CF -->|admin host /api/admin/| API
  CF -->|admin host other| ADM[admin nginx SPA :8080]
  WEB -->|server side fetch API_INTERNAL_URL| API
  API --> DB[(PostgreSQL on host)]
  MIG[migrator] --> DB
  API -->|signed revalidate| WEB
  API -->|siteverify| TS[Cloudflare Turnstile]
  API --> SEQ[Seq]
  WEB --> SEQ
```

Text fallback: visitors reach web and the api (public paths) through the tunnel; the owner reaches the admin SPA and `/api/admin/` through Access and the tunnel; web reads the api over the internal network; api and migrator use the host PostgreSQL; the api calls Cloudflare siteverify for the admin login; api notifies web to revalidate; api, web and migrator log to Seq. In the e2e stack there is no tunnel: web proxies `/api/public/*` (PROXY_PUBLIC_API=1) and the admin nginx proxies `/api/` to the api.

### Data Flow

Request pipeline of the API (`Program.cs`): SecurityHeadersMiddleware -> RequestSummaryMiddleware -> ErrorHandlingMiddleware -> routing -> rate limiter -> authentication (default scheme "Nobody", authenticates no one) -> authorization -> endpoint. Admin endpoints add the `AdminOnly` policy (scheme `AdminSession`, reads the `pf_session` cookie, looks the SHA-256 of the token up in `admin_session`) and `AdminRequestFilter` (CSRF signal, body limit, no-store). Reads go through `IPublicContentReader` (scoped, EF Core, read retry policy, 2 second budget from the web). Errors leave only as `application/problem+json` documents with stable codes. Settings are loaded and validated once at start-up (`ApiSettings.Load`, `AdminAuthSettings.Load`, `TurnstileSettings.Load`), throwing `ConfigurationException` naming variables, never values.

### Key Design Decisions

- Application-assigned GUID v7 keys (`Entity`), snake_case naming, `created_at`/`updated_at` via `AuditingInterceptor`, soft delete via query filter (posts, projects).
- Database role must be unprivileged (`RoleInspector`); connection pool limits forced in code (`PortfolioConnectionString`); migrations must be backward compatible.
- OpenAPI document generated at build time, committed copy compared by `scripts/checks/contract.ps1`; TS client generated from it. The admin endpoints are always listed in the document even when disabled at runtime.
- Rate limiting via named, config-driven policies; start-up fails if an endpoint names an unconfigured policy.
- Admin login is off by default (`AdminAuth__Enabled`); when off, `/api/admin` is a plain 404. Admin sessions are server-side rows keyed by a hashed random token; the encryption key (32 bytes, env only) protects TOTP secrets and keys recovery-code HMACs.
- Bot check (Turnstile) sits after input validation and before the lock gate and password hashing; a refusal counts as nothing and writes no security event.
- Security trail rows hold no free text; logs never carry passwords, codes, tickets, cookies, emails or addresses.
- Runtime config for the SPA written at container start into `/tmp/config.js` (read-only image).
- Security headers defined in exactly one place per tier (API middleware, admin nginx, web proxy). Only the admin CSP currently allows Turnstile.
- Feature gating of public pages by env flag (`FEATURE_CONTACT` etc.) read at call time in web.

### Improvement Opportunities

- No background execution exists (no hosted service); retention and other periodic work have no home yet. The read-only api container makes a hosted service in the api process the least invasive option, but this is a design decision for the intent.
- Public write path is new: needs its own input validation, Origin/CSRF decision, body limit and abuse controls (the admin filter does not apply).
- Admin SPA has routing and a shell but no list/detail page pattern, pagination or data-fetch hook; later units add pages inside `AdminShell`.
- The web does not yet load Turnstile; its CSP and proxy are the single place to change.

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

Text fallback: the browser calls the api directly through the tunnel route; the api applies the `cv-download` limit, builds the PDF, answers with no-store and publishes a CvDownloaded event after completion.

### Admin login with Turnstile (the only existing Turnstile flow)

```mermaid
sequenceDiagram
  participant B as Admin SPA
  participant CFW as Turnstile widget (Cloudflare)
  participant A as api /api/admin
  participant T as Cloudflare siteverify
  participant D as PostgreSQL
  B->>CFW: render widget (site key from /config.js)
  CFW-->>B: token
  B->>A: POST /auth/login {email,password,turnstileToken} + X-Portfolio-Admin + Origin
  A->>A: rate limit admin-login, CSRF filter, body limit, validate input
  A->>T: POST secret, token, remoteip (5 s timeout)
  T-->>A: success / error-codes
  A->>D: lock gate, verify password, create pending ticket
  A-->>B: 200 {next} + pf_pending cookie
```

Text fallback: the SPA gets a token from the widget and posts it with the credentials; the api rate-limits, checks the CSRF signal and the input, asks Cloudflare to verify the token, then checks the lock gate and the password and sets a short-lived ticket cookie; a failed bot check is 403 `turnstile_failed`.

### Admin shell and navigation

```mermaid
flowchart TD
  M[main.tsx] --> APP[App routes]
  APP --> LG[/login LoginPage/]
  APP --> RS[RequireSession]
  RS --> SH[AdminShell: header, Sidebar, Drawer]
  SH --> HP[HomePage]
  SH -. later units .-> PG[new pages inside the shell]
  SB[Sidebar SIDEBAR_ITEMS: 8 dimmed incl. nav.messages] --> SH
```

Text fallback: `App.tsx` routes `/login` and `/` (inside `RequireSession` and `AdminShell`); the sidebar lists eight dimmed future pages, one of which is Messages; new pages are added as routes inside the shell.

### Web contact entry points (current, unfinished)

```mermaid
flowchart LR
  F[FEATURE_CONTACT env] --> FT[features().contact]
  FT --> NV[SiteHeader.navItems adds Contact]
  FT --> HC[HomeSections hero button to /contact]
  NV --> DK[DockNav]
  HC --> NF[/contact: no page yet -> not found/]
  DK --> NF
```

Text fallback: when the flag is on, the dock and the hero link to `/contact`, which has no route yet; `sitemapEntries` does not list it.

### Content change revalidation

api (`HttpRevalidationNotifier`) POSTs a signed message (HMAC secret `REVALIDATE_SECRET`) to `web:3000/internal/revalidate`; web proxy only lets internal host names reach `/internal/*`.
