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

Text fallback: Api uses Application and Infrastructure; Infrastructure uses Application and Domain; DbTools uses Infrastructure; the tests reference the projects they exercise (details not read deeply); web and admin both use api-client and design-tokens. Application and Domain reference no other project.

## External (runtime)

- PostgreSQL 17 on the host, role must be unprivileged; reached via `host.docker.internal:host-gateway`.
- Seq (compose service) for logs; optional via `Seq__Url`.
- Cloudflare Tunnel (cloudflared) and Cloudflare Access (admin, logs, SSH); Turnstile planned for U8.
- GHCR for images; GitHub Environments for secrets.
- Umami analytics (optional, web).

## External (libraries)

See `technology-stack.md`. Dependency updates: Dependabot for NuGet, npm, Docker and Actions. Vulnerability scanning: Trivy on images, gitleaks secret scan, CodeQL workflow referenced by team practices.

## Configuration surface (environment)

`ConnectionStrings__Portfolio`, `Seq__Url`, `Seq__ApiKey`, `ClientAddress__TrustedProxies`, `WEB_REVALIDATE_URL`, `REVALIDATE_SECRET` (32+ chars, required), `RateLimiting__Policies__*`, `ASPNETCORE_ENVIRONMENT`; admin `API_URL`; web `API_INTERNAL_URL`, `SITE_URL`, `INTERNAL_HOSTS`, feature flags. Every variable a service receives is named in `deploy/docker-compose.yml`; examples in `deploy/.env.example`.
