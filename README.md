# portfolio-platform

The source of [tienanh2709.id.vn](https://tienanh2709.id.vn): a bilingual (English / Vietnamese) portfolio of a back-end engineer, with a .NET API, an admin console to manage all content, and a production-style delivery pipeline. The site is the product, and the system behind it is a second case study.

> Tiếng Việt: [README.vi.md](README.vi.md)

## What it is

- A public site (CV, projects, policy pages, contact form) rendered on the server, with a CV PDF generated from the same data as the CV page; the owner can give the PDF its own layout.
- An admin console behind Cloudflare Access and its own login (password, TOTP, recovery codes, lockout) to edit profile, experience, skills, projects, media, site branding, lay out the CV PDF (template, sections, colours, live preview) and read contact messages.
- A .NET 10 API that serves both, with an OpenAPI contract and a generated TypeScript client.
- Running in production since 08/12/2026 on a single shared VPS. The CV layout screen and the off-server backup are merged and not deployed yet.

## Architecture

```mermaid
flowchart LR
    visitor["Visitor"] --> cf["Cloudflare<br/>WAF · bot protection · rate limit"]
    owner["Owner"] --> access["Cloudflare Access"] --> cf
    cf --> tunnel["Cloudflare Tunnel"]
    subgraph vps["VPS · Docker Compose · no published ports"]
        tunnel --> web["web<br/>Next.js"]
        tunnel --> admin["admin<br/>Vite + React"]
        tunnel --> api["api<br/>.NET 10 Minimal API"]
        web --> api
        admin --> api
        api --> pg[("PostgreSQL 17")]
        api --> media["Media store"]
        api --> seq["Seq logs"]
    end
```

The API follows a slim Clean Architecture: `Portfolio.Domain` has no package dependencies, `Portfolio.Application` depends only on Domain, `Portfolio.Infrastructure` implements the ports, and `Portfolio.Api` is the composition root.

| Layer       | Technology                                                                         |
| ----------- | ---------------------------------------------------------------------------------- |
| Public site | Next.js, Tailwind, started from a Magic UI template ([notice](apps/web/NOTICE.md)) |
| Admin       | Vite, React, React Router, Tailwind                                                             |
| Back end    | .NET 10, EF Core, Npgsql, Serilog                                                  |
| Data        | PostgreSQL 17, self-hosted object storage for media                                |
| Delivery    | GitHub Actions, GHCR, Docker Compose, Cloudflare Tunnel and Access                 |

## What to look at

1. **Admin authentication.** PBKDF2 passwords, TOTP with recovery codes, an atomic lockout counter, server-side sessions that store only a token hash, CSRF protection, Turnstile on the login step. See [LoginAttemptGuard.cs](src/Portfolio.Infrastructure/Admin/LoginAttemptGuard.cs), [AdminIdentityService.cs](src/Portfolio.Infrastructure/Admin/AdminIdentityService.cs), [SecretProtector.cs](src/Portfolio.Application/Admin/TwoFactor/SecretProtector.cs).
2. **Domain model and consistency.** Private setters and factories, soft delete, optimistic concurrency on content, and image-usage tracking that blocks deleting an image that is still referenced ([decision log](docs/adr/README.md): ADR-0006, ADR-0009, ADR-0027).
3. **Web security.** A per-request nonce and security headers set in a proxy, with tests: [apps/web/src/proxy.ts](apps/web/src/proxy.ts).
4. **Supply chain and release.** Actions pinned by commit SHA, images pinned by digest, secret scanning, Trivy with expiring waivers, one build promoted by digest through a manually approved production environment, backward-compatible migrations, and a rollback workflow. See [.github/workflows/](.github/workflows/) and [docs/operation/README.md](docs/operation/README.md).
5. **API contract.** The OpenAPI document is generated at build time, the TypeScript client is generated from it, and a check fails if they drift: [scripts/checks/contract.ps1](scripts/checks/contract.ps1).

## Decisions

Every architecture decision has a record with context, consequences and rejected alternatives. The English index with stable numbers is [docs/adr/README.md](docs/adr/README.md); the full records are in Vietnamese next to the work that produced them.

## Scope and trade-offs

This is a one-person showcase, deliberately built with more engineering than a portfolio needs: two-factor login, a bot-protected contact form, structured logging, a media store and a gated release pipeline. The point is to show how I design, secure and ship a system, not to minimise effort.

If this were a product with a small team, I would cut or defer:

- the self-hosted log server and object store, in favour of managed services;
- the eight-workflow pipeline, down to one build, test and deploy workflow with environment protection;
- the modular split into eight logical components, down to fewer modules until a second team needs a boundary.

Known gaps, stated plainly:

- Off-server backups with a weekly restore check and probes from outside are built ([ADR-0049](docs/adr/0049-backup-implementation.md), carrying out ADR-0010 and ADR-0011) but not switched on yet, so production has no automated backup or alerting today. Metrics and tracing are not built.
- The PostgreSQL instance is shared with an unrelated service on the same VPS.
- Pull requests run build, format, lint, type-check, secret scan and the unit, integration and UI tests; the slow stack tests (end to end, accessibility) run in a separate workflow before each deploy and every night. Lighthouse runs there as a job of its own (median performance 99–100 on seven pages in the release of 1 January 2027); its red does not block a release yet.

## How this was built

I build this platform alone, with Claude Code as an AI pair, under a process I designed: a lean version of the AI-Driven Development Life Cycle (AI-DLC). Since 21 December 2026 every feature goes through the same loop: the AI writes a plan into [docs/work/](docs/work/), I approve it, the AI writes the code and tests, **I run the verification and end-to-end suites myself**, then I review the diff, commit and ship. I chose the stack, wrote or approved every [decision record](docs/adr/README.md), defined the security model and the quality gates, and reviewed every change. The AI does not commit or push on its own: it does so only when I tell it to, and such a commit carries a `Co-Authored-By` trailer.

The project started on the full 33-stage AI-DLC and shipped eight units with it; I then measured its overhead and cut it down to the parts that paid off. The process, its gates and the before-and-after numbers: **[docs/workflow.md](docs/workflow.md)**.

## Run it locally (Windows)

Requires PowerShell 7, the .NET SDK in `global.json`, Node.js from `.nvmrc`, pnpm, and Docker Desktop.

```powershell
pwsh -File scripts/verify.ps1
```

This is the quality gate: build with warnings as errors, format, lint, type check, back-end and UI tests with a coverage floor, contract check, secret scan and bundle size limits.

```powershell
pwsh -File scripts/skeleton-check.ps1
```

This starts the whole stack with Docker Compose and checks it end to end. To work on the UI:

```powershell
pnpm --filter ./apps/web dev
```

```powershell
pnpm --filter ./apps/admin dev
```

Database preparation and deployment settings: [deploy/README.md](deploy/README.md).

Security: see [SECURITY.md](SECURITY.md).

## Repository layout

| Path                       | Contents                                                             |
| -------------------------- | -------------------------------------------------------------------- |
| `src/`                     | API: Domain, Application, Infrastructure, Api, DbTools               |
| `apps/web/`, `apps/admin/` | Public site and admin console                                        |
| `packages/`                | Design tokens, the generated API client and the flow simulation      |
| `tests/`                   | Unit, integration (Testcontainers) and end-to-end (Playwright) tests |
| `deploy/`, `scripts/`      | Dockerfiles, Compose, smoke and load checks, PowerShell tooling      |
| `docs/`                    | Approved documents and the [decision log](docs/adr/README.md)        |
| `docs/work/`               | One work file per feature: plan, decisions, verification results     |

## License

[MIT](LICENSE)
