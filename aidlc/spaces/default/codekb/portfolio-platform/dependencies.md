# Dependencies

## Internal

```mermaid
flowchart LR
  Api --> Application
  Api --> Infrastructure
  Infrastructure --> Application
  Infrastructure --> Domain
  DbTools --> Infrastructure
  UnitTests --> Application
  UnitTests --> Domain
  IntegrationTests --> Api
  IntegrationTests --> Infrastructure
  web --> apiclient[api-client]
  web --> tokens[design-tokens]
  admin --> apiclient
  admin --> tokens
  Api -.->|build time OpenAPI| spec[portfolio-api.json]
  spec -.->|openapi-typescript| apiclient
```

Text fallback: Api uses Application and Infrastructure; Infrastructure uses Application and Domain; DbTools uses Infrastructure; the tests reference the projects they exercise; web and admin both use api-client and design-tokens; the api build writes the OpenAPI JSON from which api-client types are generated, so a new endpoint changes the contract file and the generated types. Application and Domain reference no other project. A media feature follows the same direction: `IMediaStorage` port and media rules in Application, S3 adapter and image processing in Infrastructure, entity in Domain, endpoint module in Api.

## External (runtime)

- PostgreSQL 17 on the host, role must be unprivileged; reached via `host.docker.internal:host-gateway`.
- Seq (compose service) for logs; optional via `Seq__Url`.
- Cloudflare Tunnel (cloudflared), Cloudflare Access (admin, logs, SSH) and Cloudflare Turnstile (`siteverify`, called by the api over the internet).
- GHCR for images; GitHub Environments for secrets.
- Umami analytics (optional, web), which shares the 448 MB memory reserve with RustFS.
- U5 will add: RustFS container (S3 API on the Compose network, reached by the api; data volume, no published port, memory limit within the free 320 MB or a deliberately lowered reserve), a Cloudflare Tunnel route for the media hostname created by the site owner at deploy time, and an initialisation job for the bucket, its anonymous-read policy and the api's S3 user.
- No SMTP/email provider is referenced anywhere in the scanned paths.

## External (libraries)

See `technology-stack.md`. Dependency updates: Dependabot for NuGet, npm, Docker, docker-compose and Actions. Vulnerability scanning: Trivy on images, gitleaks secret scan. Missing for U5: S3 client package, image processing package (licence and musl check), Testcontainers support for RustFS.

## Configuration surface (environment)

`ConnectionStrings__Portfolio`, `Seq__Url`, `Seq__ApiKey`, `ClientAddress__TrustedProxies`, `WEB_REVALIDATE_URL`, `REVALIDATE_SECRET` (32+ chars, required), `RateLimiting__Policies__*`, `ASPNETCORE_ENVIRONMENT`; admin login: `AdminAuth__Enabled`, `AdminAuth__AllowedOrigin`, `AdminAuth__EncryptionKey` (base64, 32 bytes, secret), `AdminAuth__PasswordIterations`, `AdminAuth__SecureCookie`, `AdminAuth__MaxFailedAttempts`, `AdminAuth__LockDuration`; Turnstile: `Turnstile__Enabled`, `Turnstile__SecretKey` (secret), `Turnstile__SiteKey`, `Turnstile__ExpectedHostname`; admin container `API_URL`, `TURNSTILE_SITE_KEY`; web `API_INTERNAL_URL`, `SITE_URL`, `INTERNAL_HOSTS`, `PROXY_PUBLIC_API` (e2e only), `FEATURE_BLOG`, `FEATURE_CONTACT`, `FEATURE_RSS`, Umami variables.

Rules for variables (`scripts/lib/compose-rules.ps1`, `Test-ServiceVariables`): every variable a service receives is named in `deploy/docker-compose.yml`; required ones are `${NAME:?set NAME}`, optional `${NAME:-}`; examples in `deploy/.env.example`; real values in `deploy/.env` (local) or `/opt/portfolio/shared/.env` (VPS, mode 600); a variable not classified in `SecretVariables` or `PlainVariables` is an error; literal secrets are forbidden (narrow exception for Turnstile test keys); per-service secret files follow `deploy/.env.cloudflared.example` (guideline line 383 plans `.env.rustfs`). For U5 new variables are needed: S3 access key and secret for `api` and `rustfs` (secret), endpoint, bucket name and public base URL (plain). Settings follow the fail-fast `Load(...)` pattern with a `Disabled` form for OpenAPI generation. The e2e, load and baseline compose files go through the same rules.
