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
```

Text fallback: Api uses Application and Infrastructure; Infrastructure uses Application and Domain; DbTools uses Infrastructure; the tests reference the projects they exercise; web and admin both use api-client and design-tokens. Application and Domain reference no other project. A new public contact feature follows the same direction: port in Application, adapter in Infrastructure, entity in Domain, endpoint module in Api.

## External (runtime)

- PostgreSQL 17 on the host, role must be unprivileged; reached via `host.docker.internal:host-gateway`.
- Seq (compose service) for logs; optional via `Seq__Url`.
- Cloudflare Tunnel (cloudflared), Cloudflare Access (admin, logs, SSH) and Cloudflare Turnstile (`siteverify`, called by the api over the internet; used by the admin login today, planned for the contact form).
- GHCR for images; GitHub Environments for secrets.
- Umami analytics (optional, web).
- No SMTP/email provider is referenced anywhere in the scanned paths.

## External (libraries)

See `technology-stack.md`. Dependency updates: Dependabot for NuGet, npm, Docker and Actions. Vulnerability scanning: Trivy on images, gitleaks secret scan.

## Configuration surface (environment)

`ConnectionStrings__Portfolio`, `Seq__Url`, `Seq__ApiKey`, `ClientAddress__TrustedProxies`, `WEB_REVALIDATE_URL`, `REVALIDATE_SECRET` (32+ chars, required), `RateLimiting__Policies__*`, `ASPNETCORE_ENVIRONMENT`; admin login: `AdminAuth__Enabled`, `AdminAuth__AllowedOrigin`, `AdminAuth__EncryptionKey` (base64, 32 bytes, secret), `AdminAuth__PasswordIterations`, `AdminAuth__SecureCookie`, `AdminAuth__MaxFailedAttempts`, `AdminAuth__LockDuration`; Turnstile: `Turnstile__Enabled`, `Turnstile__SecretKey` (secret), `Turnstile__SiteKey`, `Turnstile__ExpectedHostname`; admin container `API_URL`, `TURNSTILE_SITE_KEY`; web `API_INTERNAL_URL`, `SITE_URL`, `INTERNAL_HOSTS`, `PROXY_PUBLIC_API` (e2e only), `FEATURE_BLOG`, `FEATURE_CONTACT`, `FEATURE_RSS`, Umami variables. Every variable a service receives is named in `deploy/docker-compose.yml`; examples in `deploy/.env.example`; compose variables use the `TURNSTILE_*` / `ADMIN_*` naming mapped to `__` keys.
