# Business Overview

## Business Context

portfolio-platform is the personal portfolio of a senior backend developer, in production at `https://tienanh2709.id.vn` since 2026-12-08 on a shared VPS (Docker Compose behind a Cloudflare Tunnel). It doubles as a showcase: the site presents itself as a "production system" case study. Detailed vision and decisions live in `docs/vision.md`, `docs/technical-environment.md` and `docs/01-guideline-ky-thuat.md` (pointers only). The admin console (`portfolio-admin` host, behind Cloudflare Access) has a working login and shell since U1-U4 and, since U8, an inbox for contact messages (deployed).

## Business Transactions

- **Visitor reads the portfolio**: the public site (`apps/web`) renders profile, experience, skills, projects (case studies) and static pages in English and Vietnamese from the read-only public API. Every `cover` / `avatar` image field in the public responses is `null` today; the web already knows how to draw an image when one arrives (see "Media today" below).
- **Visitor downloads a CV**: PDF generated on demand (QuestPDF) in a chosen language; availability flags decide whether the button shows; a download event is published after a complete response.
- **Owner publishes content** (today only through seed commands `SeedSampleCommand` / `SeedCvCommand`; no content write API (no `/api/admin/projects`) and no admin content UI exists yet; that belongs to a later unit, U6).
- **Owner signs in to the admin** (built, intent `admin-auth-shell`): email + password with Cloudflare Turnstile, TOTP or recovery code (second step, mandatory setup on first login), lockout after repeated failures, session cookie, logout, and a shell with a home page and a sidebar of dimmed future pages.
- **Content change notification**: the API tells the web which cache tags changed (signed message) so pages revalidate (`RevalidationTags`).
- **Visitor contacts the owner and the owner reads the inbox (U8, built, intent `contact-form`)**: a contact endpoint (`ContactEndpoints.cs`), six admin endpoints `/api/admin/messages*` (`InboxEndpoints.cs`), tables from migrations `AddContactMessages` and `AddContactMessageUnreadIndex`, and an admin `Messages` page (`features/messages/`, route `/messages`). The web contact page itself was not re-read in this run.
- **Owner manages media (U5, NOT built, this intent)**: the target is upload of an image in the admin, conversion to WebP with EXIF removed, storage in RustFS (S3 compatible), a media list, attaching an image as a project cover, and refusing to delete an image that is in use. Nothing of this exists in code yet, only placeholders (below).

## Media today (U5 starting point, evidence from the code)

- The domain already names the references: `Project.CoverMediaId`, `Post.CoverMediaId`, `Profile.AvatarMediaId` (all `Guid?`, no foreign key, comment says "refers to a media asset of a later Unit").
- The public contract already has the shape: `ImageResponse(string PublicPath, Localized Alt)` and `ImageResponse? Cover` on project and post responses, but `PublicContentMapper` returns `NoImage => null` for all of them.
- The public site already renders a cover when present (`MediaPlaceholder`, `ProjectCard`, project detail page); the admin sidebar already has a dimmed `nav.media` item.
- Missing: a `media` table, any storage service (no `rustfs` in Compose), any S3 or image-processing library, any media endpoint, any endpoint that sets a project cover.

## Business Dictionary

- **Unit (U1..U8)**: AI-DLC unit of work: U1 skeleton, U2 content API/home, U3 public pages/CV, U4 auth + admin shell (done), U8 contact (done), U5 media (this intent), U6 admin content management (later).
- **Public content**: profile, experiences, skills, projects, posts, site pages that are published (status + schedule) and not soft-deleted.
- **Media asset**: an uploaded image stored as WebP in object storage and described by a `media` row (to be created by U5); referenced by cover/avatar ids.
- **C1 / C10 / C11**: contract numbers for the public content API, the error format and the CV downloaded event.
- **PS** / **SD** / **BR** / **NFR**: requirement ids of the public-site, security and admin-auth designs referenced in code comments.
- **Turnstile**: Cloudflare's bot check used by the admin login and the contact form.

## Component Level Business Descriptions

- **Portfolio.Api**: exposes read-only public HTTP endpoints, the contact endpoint, the admin auth and inbox endpoints (when admin is enabled), security headers, rate limits, one error format, CLI commands (seed-sample, seed-cv, seed-admin, reset-admin-2fa).
- **Portfolio.Application**: rules, settings validation and ports (content, CV, health, revalidation, admin identity/sessions/audit, Turnstile, contact); no I/O. Holds the public response records (`PublicResponses.cs`) and the mapper that decides what `cover` is.
- **Portfolio.Domain**: content model with validation (incl. the unlinked media ids) and the admin model (account, session, pending login, TOTP, recovery codes, security events), contact message.
- **Portfolio.Infrastructure**: PostgreSQL storage, CV rendering, logging, revalidation call, admin identity/session/audit services, the real Turnstile call, contact storage; the natural home of an S3 storage adapter and image processing.
- **Portfolio.DbTools**: applies database migrations at deploy time and verifies database isolation from other apps.
- **web**: the public site. **admin**: the owner console (login, shell, messages inbox; media page is for U5).

## Constraints that shape the business

Single production environment, manual deploys, no AWS services, shared VPS with Odoo that must not be disturbed, no published ports, secrets only in GitHub Environments or `.env` (mode 600), no secrets, passwords, codes, cookies or addresses in logs. For U5 specifically: a fixed stack memory budget (2240 of 2560 MB used, 448 MB of it reserved for Umami and RustFS), backward-compatible migrations (rollback to an older SHA must still run), and a Content-Security-Policy that today allows images only from the page origin.
