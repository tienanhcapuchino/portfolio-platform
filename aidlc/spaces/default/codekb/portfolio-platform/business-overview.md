# Business Overview

## Business Context

portfolio-platform is the personal portfolio of a senior backend developer, in production at `https://tienanh2709.id.vn` since 2026-12-08 on a shared VPS (Docker Compose behind a Cloudflare Tunnel). It doubles as a showcase: the site presents itself as a "production system" case study. Detailed vision and decisions live in `docs/vision.md`, `docs/technical-environment.md` and `docs/01-guideline-ky-thuat.md` (pointers only). The admin console (`portfolio-admin` host, behind Cloudflare Access) has a working login and shell since U1-U4 (deployed).

## Business Transactions

- **Visitor reads the portfolio**: the public site (`apps/web`) renders profile, experience, skills, projects (case studies) and static pages in English and Vietnamese from the read-only public API.
- **Visitor downloads a CV**: PDF generated on demand (QuestPDF) in a chosen language; availability flags decide whether the button shows; a download event is published after a complete response.
- **Owner publishes content** (today only through seed commands `SeedSampleCommand` / `SeedCvCommand`; no content write API or admin content UI exists yet).
- **Owner signs in to the admin** (built, intent `admin-auth-shell`): email + password with Cloudflare Turnstile, TOTP or recovery code (second step, mandatory setup on first login), lockout after repeated failures, session cookie, logout, and a shell with a home page (greeting, recovery-code reminder, security summary) and a sidebar of eight dimmed future pages.
- **Content change notification**: the API tells the web which cache tags changed (signed message) so pages revalidate.
- **Visitor contacts the owner (U8, not built, intent `contact-form`)**: today the site only carries unfinished hooks: a `FEATURE_CONTACT` flag, a Contact entry in the dock and a "Contact me" hero button that link to a `/contact` page that does not exist yet, and a dimmed "Messages" item in the admin sidebar.

## Business Dictionary

- **Unit (U1..U8)**: AI-DLC unit of work: U1 skeleton, U2 content API/home, U3 public pages/CV, U4 auth + admin shell (done), U8 contact (this intent).
- **Public content**: profile, experiences, skills, projects, posts, site pages that are published (status + schedule) and not soft-deleted.
- **C1 / C10 / C11**: contract numbers for the public content API, the error format and the CV downloaded event.
- **PS** / **SD** / **BR** / **NFR**: requirement ids of the public-site, security and admin-auth designs referenced in code comments.
- **Turnstile**: Cloudflare's bot check used by the admin login.

## Component Level Business Descriptions

- **Portfolio.Api**: exposes read-only public HTTP endpoints, the admin auth endpoints (when enabled), security headers, rate limits, one error format, CLI commands (seed-sample, seed-cv, seed-admin, reset-admin-2fa).
- **Portfolio.Application**: rules, settings validation and ports (content, CV, health, revalidation, admin identity/sessions/audit, Turnstile); no I/O.
- **Portfolio.Domain**: content model with validation and the admin model (account, session, pending login, TOTP, recovery codes, security events).
- **Portfolio.Infrastructure**: PostgreSQL storage, CV rendering, logging, revalidation call, admin identity/session/audit services, the real Turnstile call.
- **Portfolio.DbTools**: applies database migrations at deploy time and verifies database isolation from other apps.
- **web**: the public site. **admin**: the owner console (login, shell; feature pages come in later units).

## Constraints that shape the business

Single production environment, manual deploys, no AWS services, shared VPS with Odoo that must not be disturbed, no published ports, secrets only in GitHub Environments or `.env` (mode 600), no secrets, passwords, codes, cookies or addresses in logs.
