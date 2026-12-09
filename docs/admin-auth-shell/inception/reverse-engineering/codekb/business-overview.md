# Business Overview

## Business Context

portfolio-platform is the personal portfolio of a senior backend developer, in production at `https://tienanh2709.id.vn` since 2026-12-08 on a shared VPS (Docker Compose behind a Cloudflare Tunnel). It doubles as a showcase: the site presents itself as a "production system" case study. Detailed vision and decisions live in `docs/vision.md`, `docs/technical-environment.md` and `docs/01-guideline-ky-thuat.md` (pointers only).

## Business Transactions

- **Visitor reads the portfolio**: the public site (`apps/web`) renders profile, experience, skills, projects (case studies), blog posts and static pages in English and Vietnamese from the read-only public API.
- **Visitor downloads a CV**: PDF generated on demand (QuestPDF) in a chosen language; availability flags decide whether the button shows; a download event is published after a complete response.
- **Owner publishes content** (today only through seed commands `SeedSampleCommand` / `SeedCvCommand`; no write API or admin UI exists yet).
- **Owner administers the site** (intent `admin-auth-shell`, not built): login with password, TOTP, recovery codes, lockout, session/logout and an empty shell. Today `apps/admin` is a placeholder page.
- **Content change notification**: the API tells the web which cache tags changed (signed message) so pages revalidate.

## Business Dictionary

- **Unit (U1..U8)**: AI-DLC unit of work: U1 skeleton, U2 content API/home, U3 public pages/CV, U4 auth + admin shell (this intent), U8 contact.
- **Public content**: profile, experiences, skills, projects, posts, site pages that are published (status + schedule) and not soft-deleted.
- **C1 / C10**: contract numbers for the public content API and the error format.
- **PS** / **SD**: requirement ids of the public-site and security designs referenced in code comments.

## Component Level Business Descriptions

- **Portfolio.Api**: exposes read-only HTTP endpoints, security headers, rate limits, one error format.
- **Portfolio.Application**: rules, settings validation and ports; no I/O.
- **Portfolio.Domain**: content model with validation (bilingual text, slugs, publication state).
- **Portfolio.Infrastructure**: PostgreSQL storage, CV rendering, logging, revalidation call.
- **Portfolio.DbTools**: applies database migrations at deploy time and verifies database isolation from other apps.
- **web**: the public site. **admin**: the (future) owner console.

## Constraints that shape the business

Single production environment, manual deploys, no AWS services, shared VPS with Odoo that must not be disturbed, no published ports, secrets only in GitHub Environments or `.env` (mode 600).
