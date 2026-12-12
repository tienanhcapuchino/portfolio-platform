# Architecture

## Architecture Analysis

### System Overview

A small monorepo with four deployable images (web, admin, api, migrator) plus supporting containers (Seq log store, cloudflared edge, on-demand tools) in one Docker Compose project `portfolio`. PostgreSQL runs on the VPS host and is reached via `host.docker.internal`. Internet traffic enters only through Cloudflare Tunnel; no service publishes a port. The admin host is additionally protected by Cloudflare Access, and its `/api/admin/` path is routed to the api before the nginx route. There is no object storage service yet: `deploy/docker-compose.yml` has no `rustfs` service (long-running services today: api 448m, web 448m, admin 64m, seq 704m, seq-init 64m, cloudflared 64m; migrator 256m runs once).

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
  API -.->|U5 planned: S3 PutObject, DeleteObject| RFS[(rustfs - not in compose yet)]
  CF -.->|U5 planned: media host or /media/*| RFS
```

Text fallback: visitors reach web and the api (public paths) through the tunnel; the owner reaches the admin SPA and `/api/admin/` through Access and the tunnel; web reads the api over the internal network; api and migrator use the host PostgreSQL; the api calls Cloudflare siteverify for login and contact; api notifies web to revalidate; api, web and migrator log to Seq. Dashed edges are U5 targets that do not exist yet: the api would write images to a RustFS container over the Compose network, and the tunnel would serve images straight from RustFS (guideline `docs/01-guideline-ky-thuat.md` line 386 expects `https://cdn.<domain>/media/<key>`), not through the api. In the e2e stack there is no tunnel: web proxies `/api/public/*` (PROXY_PUBLIC_API=1) and the admin nginx proxies `/api/` to the api.

### Data Flow

Request pipeline of the API (`Program.cs`): SecurityHeadersMiddleware -> RequestSummaryMiddleware -> ErrorHandlingMiddleware -> routing -> rate limiter -> authentication (default scheme "Nobody", authenticates no one) -> authorization -> endpoint. Admin endpoints are built with `endpoints.MapAdminGroup()` (`Admin/AdminGroupFilters.cs`), which attaches `RequireAuthorization("AdminOnly")` (scheme `AdminSession`, reads the `pf_session` cookie, looks the SHA-256 of the token up in `admin_session`) and `AdminRequestFilter` (CSRF signal `X-Portfolio-Admin: 1` plus `Origin` equal to `AdminAuth__AllowedOrigin` for writes, `Cache-Control: no-store`, body limit). The body limit defaults to `AdminRequestFilter.DefaultMaxBodyBytes = 4096` and is raised per endpoint with the metadata `AdminBodyLimit(int Bytes)`; the Kestrel limit and the body-read loop both read it through `MaxBodyBytesOf`. Admin modules are mapped only inside `if (generatingDocument || adminAuth.Enabled)` in `Program.cs`. Reads go through `IPublicContentReader` (scoped, EF Core, read retry policy and timeout via `ReadAsync`, 2 second budget from the web); the reader projects `CoverMediaId` for lists but never joins a media table. `PublicContentMapper` turns rows into `PublicResponses` records and returns `NoImage => null` for every `Cover`/`Avatar`. Errors leave only as `application/problem+json` documents with stable codes (`ProblemWriter`, `ErrorCodes`). Settings are loaded and validated once at start-up (`ApiSettings.Load`, `AdminAuthSettings.Load`, `TurnstileSettings.Load`, `ContactSettings.Load`), throwing `ConfigurationException` naming variables, never values.

### Key Design Decisions

- Application-assigned GUID v7 keys (`Entity`), snake_case naming, `created_at`/`updated_at` via `AuditingInterceptor`, soft delete via query filter (posts, projects; `ModelConventions`). A count of references that must include soft-deleted rows needs `IgnoreQueryFilters()`.
- Database role must be unprivileged (`RoleInspector`); connection pool limits forced in code (`PortfolioConnectionString`); migrations must be backward compatible (rollback does not downgrade the schema, so an older image must still run on the newer schema).
- OpenAPI document generated at build time (branch `generatingDocument`, assembly `GetDocument.Insider`), committed copy compared by `scripts/checks/contract.ps1`; TS client generated from it. The admin endpoints are always listed in the document even when disabled at runtime.
- Rate limiting via named, config-driven policies; start-up fails if an endpoint names an unconfigured policy.
- Admin login is off by default (`AdminAuth__Enabled`); when off, `/api/admin` is a plain 404. Admin sessions are server-side rows keyed by a hashed random token; the encryption key (32 bytes, env only) protects TOTP secrets and keys recovery-code HMACs.
- Bot check (Turnstile) sits after input validation and before the lock gate and password hashing; a refusal counts as nothing and writes no security event.
- Security trail rows hold no free text; logs never carry passwords, codes, tickets, cookies, emails or addresses.
- Runtime config for the SPA written at container start into `/tmp/config.js` (read-only image).
- Security headers defined in exactly one place per tier (API middleware `SecurityHeadersMiddleware.cs`, admin nginx `deploy/admin/nginx.conf` and `nginx.e2e.conf`, web `apps/web/src/lib/security-headers.ts`). All three currently carry `img-src 'self' data:`.
- Feature gating of public pages by env flag (`FEATURE_CONTACT` etc.) read at call time in web.
- Compose is policed by `scripts/lib/compose-rules.ps1`: no `ports`, `mem_limit`, `logging`, `read_only`, healthcheck interval >= 30 s for services in `LongRunningWithHealthCheck`, every variable classified in `SecretVariables` or `PlainVariables`, and a total memory budget `StackMemoryLimitMb = 2560` with `ReservedMemoryMb = 448` "kept free for Umami and RustFS of later Units". Current sum is 448 + 448 + 448 + 64 + 704 + 64 + 64 = 2240 MB, so 320 MB are free before the reserve is touched.

### Improvement Opportunities

- No background execution exists (no hosted service); retention and other periodic work have no home yet. The read-only api container makes a hosted service in the api process the least invasive option, but this is a design decision for the intent that needs it.
- Media is the next boundary to draw (U5): a storage port in Application (`IMediaStorage`) with an S3 adapter in Infrastructure keeps unit tests independent of RustFS and keeps the exit to Garage or R2 open; a `media` table with foreign keys from the three reference columns; an upload endpoint with an explicit `AdminBodyLimit`; image decoding bounded by size and pixel count because the api container has 448 MB, is `read_only` and has a tmpfs `/tmp`.
- No endpoint writes a project (no `/api/admin/projects`, U6). Setting or clearing a cover therefore needs its own endpoint and a domain method on `Project` (`CoverMediaId` has a private setter and only `Create(ProjectDraft)` exists); it must emit `RevalidationTags.ForProjectChange(slug)`. The boundary should be drawn so U6 does not redo it.
- The memory reserve and the CSP are two cross-cutting limits that U5 must change deliberately (RustFS must fit in 320 MB or the reserve must be lowered with matching script tests; the CSP must allow exactly one media origin or the media must be served from the page origin).
- Admin SPA has a list/detail pattern in `features/messages/` but no shared dialog component and no multipart upload helper yet.
- The web does not load Turnstile on every page; its CSP and proxy are the single place to change.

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
  A->>D: query published, not deleted (selects CoverMediaId, no media join)
  D-->>A: rows
  A->>A: PublicContentMapper (Cover = NoImage = null)
  A-->>W: 200 JSON + ETag
  W-->>B: HTML (cached, tagged for revalidation)
```

Text fallback: browser asks web; web fetches the api over the Compose network; api applies middleware and the `public-read` limit, queries PostgreSQL for public rows (the cover id is read as a plain column) and returns JSON with an ETag in which `cover` is null; web renders and caches the page.

### Project cover image, current and U5 target

```mermaid
flowchart TD
  subgraph Today
    P1[projects.cover_media_id plain Guid] --> M1[PublicContentMapper NoImage null]
    M1 --> R1[ImageResponse cover null]
    R1 --> W1[ProjectCard and project page draw MediaPlaceholder]
  end
  subgraph U5_target
    A1[admin Media page upload] --> E1[POST /api/admin/media AdminBodyLimit]
    E1 --> IP[validate magic bytes, limit pixels, strip EXIF, encode WebP]
    IP --> ST[IMediaStorage S3 adapter] --> RF[(rustfs bucket media)]
    IP --> MT[(media table)]
    A1 --> E2[PUT or DELETE /api/admin/projects/id/cover]
    E2 --> DM[Project domain method set or clear cover] --> RV[RevalidationTags.ForProjectChange slug]
    MT --> RD[PublicContentReader joins media for public_path and alt]
    RD --> MP[PublicContentMapper builds ImageResponse]
    MP --> W2[web draws img from public base URL]
  end
```

Text fallback: today `projects.cover_media_id` is a plain nullable Guid, the mapper returns `null` for the cover and the web draws a placeholder. In the U5 target the admin uploads an image to a new admin media endpoint; the api checks the file by content, bounds its pixels, removes EXIF, encodes WebP, stores it through a storage port in RustFS and records a `media` row; a separate endpoint sets or clears the project cover through a new domain method and emits the project revalidation tag; the public reader joins `media` so the mapper can return an `ImageResponse` and the web draws the image (needs CSP and public URL decided). Names of new endpoints are proposals from the scan, not decided.

### Delete protection of an image

```mermaid
flowchart LR
  DEL[DELETE /api/admin/media/id] --> CNT[count references: profiles.avatar_media_id, projects.cover_media_id, posts.cover_media_id]
  CNT -->|IgnoreQueryFilters to include soft deleted rows| DEC{in use?}
  DEC -->|yes| CONF[409 style problem, image kept]
  DEC -->|no| RM[delete row and object]
  FK[FK ON DELETE RESTRICT] -.safety net.-> DEC
```

Text fallback: deletion counts the three reference columns (soft-deleted projects and posts included only if the intent decides they still count, which needs `IgnoreQueryFilters()`), refuses with a readable problem document when the image is used, otherwise removes the row and the object; a `RESTRICT` foreign key is the last safety net. Whether trashed projects count as "in use" is an open decision (ADR-009 in the intent).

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

### Admin login with Turnstile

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
  SH --> MS[/messages Messages inbox, U8/]
  SH -. U5 adds .-> MD[/media MediaScreen/]
  SB[Sidebar SIDEBAR_ITEMS: nav.messages has to, nav.media has no to yet] --> SH
```

Text fallback: `App.tsx` routes `/login` and the pages inside `RequireSession` and `AdminShell` (home and `/messages`); the sidebar item `nav.media` exists but has no `to`, so it renders dimmed (`role="link" aria-disabled`, "Coming soon"); U5 adds `to: '/media'`, a route in the same group, adjusts the render loop that separates items with and without a path, and the shell test.

### Admin API client pattern (messages, to copy for media)

```mermaid
sequenceDiagram
  participant UI as features/messages UI
  participant API as messagesApi.ts call()
  participant C as lib/api.ts createPortfolioClient
  participant S as api /api/admin/messages
  UI->>API: list, get, mark read, delete
  API->>C: request with ADMIN_HEADERS (X-Portfolio-Admin)
  C->>S: fetch with cookie
  S-->>C: 2xx or problem+json
  C-->>API: raw result
  API-->>UI: ApiResult ok, unauthenticated, not-found or failed (never throws)
```

Text fallback: the messages feature wraps the typed client in `call(...)`, which always returns a discriminated `ApiResult` and never throws; U5 should follow it, with the caveat that `multipart/form-data` upload needs a check of the generated schema and possibly a `bodySerializer`.

### Content change revalidation

api (`HttpRevalidationNotifier`) POSTs a signed message (HMAC secret `REVALIDATE_SECRET`) to `web:3000/internal/revalidate`; web proxy only lets internal host names reach `/internal/*`. Cached data uses tags `projects` and `project:<slug>`. Changing a cover must call the notifier like any content change; the "within a few seconds" expectation of the intent equals this revalidation delay. There is no tag for media or for the profile avatar on the home page yet.
