# Architecture Decision Log

One log for every architecture decision in this project, with **stable global numbers**. The full records (context, consequences, alternatives rejected) are written in Vietnamese and live next to the work that produced them; this page gives the English summary, the current status, and a link to each source.

Why a separate log: each AI-DLC intent numbered its ADRs from 001 again, and U6 and U11 added prefixes to avoid clashes. The global ID below never changes. Cite `ADR-0016`, not "ADR-002 of the admin intent".

**New decisions** (from ADR-0043): the full record is `docs/adr/NNNN-<slug>.md`, numbered after the last ID on this page, and gets a row here in the same pull request.

**Status values:** Accepted · Superseded (replaced by a later ADR, kept for history) · Amended (still in force, behaviour changed by a later ADR).

## Program (intent `261202-portfolio-platform`)

Source: [docs/inception/domain-design/decisions.md](../inception/domain-design/decisions.md)

| ID | Decision | Key trade-off | Status |
| --- | --- | --- | --- |
| ADR-0001 | Eight components: PublicSite, AdminApp, and six backend components (Content, Identity, Media, Contact, Analytics, LaunchReadiness); the call graph has no cycles. | Clear ownership per unit of work, at the cost of more pieces to build and test; Identity becomes a shared dependency. | Accepted |
| ADR-0002 | Use the host's PostgreSQL 17 with a dedicated database and a least-privilege role. | No extra RAM on a small shared VPS, but the engine is shared, so a heavy workload or upgrade on one side can affect the other. | Accepted |
| ADR-0003 | Page views come from Umami; CV downloads are recorded by the API itself. | Downloads are counted even when a visitor blocks analytics; the dashboard has two data sources. | Accepted |
| ADR-0004 | Admin lockout escalates: 15 minutes after 5 failures, doubling up to 24 hours. | Strong brute-force slowdown, but an attacker could lock the owner out for a day. | **Superseded by [ADR-0015](#adr-0015)** |
| ADR-0005 | 2FA recovery is a command run on the VPS by someone with SSH access; there is no web path. | No back door for a stranger who knows the password; the owner needs VPS access to recover. | **Amended by [ADR-0020](#adr-0020)** |
| ADR-0006 | Optimistic concurrency: every content record carries a version number; a stale save is rejected. | No silent overwrites and no stuck locks; adds a conflict flow to the admin. | Accepted |
| ADR-0007 | Allow publishing with one language, with a warning; the launch checklist still requires both. | Fast to publish, but pages may exist with a missing translation for a while. | Accepted |
| ADR-0008 | Slugs are unique per content type and include items in the trash. | Restore always succeeds and public URLs are never reassigned; a deleted item keeps its slug. | Accepted |
| ADR-0009 | Deleting an image that is in use is blocked. Media owns usage tracking; Content registers and unregisters usages. | No broken images; the owner must detach an image before deleting it. | Accepted |
| ADR-0010 | Keep database backups for 7 days; deleted contact messages can persist in backups for up to 7 more days. | Deleted personal data disappears quickly, with only 7 restore points. | Accepted (implemented by ADR-0049, not yet deployed) |
| ADR-0011 | Backup failures are detected with an external heartbeat monitor. | Catches both a failed job and a dead VPS; adds a dependency on an external service. | Accepted (implemented by ADR-0049, not yet deployed) |
| ADR-0012 | Privacy policy covers the contact form, cookieless analytics and Cloudflare/Turnstile; no cookie banner. | No banner, but the policy must be revisited if tracking is ever added. | Accepted |
| ADR-0013 | The CV PDF is generated from the same data as the CV page; a download emits an event to Analytics. | Page and PDF cannot drift; PDF generation costs CPU on the shared VPS. | Amended by ADR-0048 |

## Admin login and shell (intent `261209-admin-auth-shell`)

Source: [docs/admin-auth-shell/inception/domain-design/decisions.md](../admin-auth-shell/inception/domain-design/decisions.md)

| ID | Decision | Key trade-off | Status |
| --- | --- | --- | --- |
| <a id="adr-0014"></a>ADR-0014 | Seven components for admin login (identity, sessions, secret protection, security audit, auth API, ops commands, admin app). | Testable in isolation, which helps the 90% coverage floor; more pieces for one account. | Accepted |
| <a id="adr-0015"></a>ADR-0015 | Fixed 60-minute lockout after 5 failures, one shared counter for password and second step; locked state is visible. | Simple and easy to test, but someone past Cloudflare Access can lock the owner out for 60 minutes. | Accepted. Supersedes ADR-0004 |
| ADR-0016 | The admin calls the API on the same origin through its nginx, with `SameSite=Strict` cookies and a custom header plus Origin check against CSRF. | Keeps a strict CSP and avoids credentialed CORS; one more route and a trusted-proxy requirement. | Accepted |
| ADR-0017 | Sessions are stored in PostgreSQL; the cookie holds only a random token whose hash is stored. | Instant revocation and no signing key to manage; every admin request reads the database. | Accepted |
| ADR-0018 | TOTP secrets are encrypted with AES-GCM using a key from the environment, bound to the account id as associated data. | Works on a read-only container with no key ring; key rotation is manual. | Accepted |
| ADR-0019 | Pending-login state has an absolute lifetime: 5 minutes for the second step, 15 minutes for 2FA setup. | Enough time to scan the QR code and save recovery codes; a slightly longer window for setup. | Accepted |
| <a id="adr-0020"></a>ADR-0020 | Seeding the admin and resetting 2FA are VPS commands, not web endpoints; a reset deletes the key and codes and forces setup at next login. | Recovery power equals VPS access; no web attack surface. | Accepted. Amends ADR-0005 |

## Public site redesign (intent `261207-public-site-redesign`)

Source: [docs/public-site-redesign/inception/domain-design/decisions.md](../public-site-redesign/inception/domain-design/decisions.md)

| ID | Decision | Key trade-off | Status |
| --- | --- | --- | --- |
| ADR-0021 | The floating dock is a server component; a tiny nonce-based script only toggles auto-hide. | Navigation works without JavaScript; one extra small block. | Accepted |
| ADR-0022 | The blur-fade effect is CSS only. | No extra JavaScript; visual tests must run with reduced motion. | Accepted |
| ADR-0023 | Site colours live in a web-only theme layer that overrides the shared design tokens. | The admin is untouched; the overrides must stay in sync in three places. | Accepted |
| ADR-0024 | One shared media placeholder for avatars and project covers. | One place to fix; the component has two modes. | Accepted |
| ADR-0025 | Three distinct error and 404 shapes; the root 404 has no dock. | A deliberate exception to the landmark rule; no duplicated dock code. | Accepted |

## Media (intent `261211-u5-media`)

Source: [docs/u5-media/inception/domain-design/decisions.md](../u5-media/inception/domain-design/decisions.md)

| ID | Decision | Key trade-off | Status |
| --- | --- | --- | --- |
| ADR-0026 | Content owns setting and clearing a project's cover image, then registers the usage with Media. | The call graph stays acyclic; the media screen calls two components. | Accepted |
| ADR-0027 | Setting a cover and deleting an image are made consistent by a transaction with a row lock. | Exact correctness without extra machinery; the concurrent path needs tests. | Accepted |
| ADR-0028 | A soft-deleted project keeps its cover usage registered. | Restoring a project is safe; its image cannot be deleted while it sits in the trash. | Accepted |
| ADR-0029 | Every upload is a new asset; no de-duplication. | Stable URLs and simple deletes; the same file uploaded twice takes two slots. | Accepted |
| ADR-0030 | Alt text is optional per language and defaults to the project name. | Does not block setting a cover; quality depends on the owner. | Accepted |

## Admin content (intent `261213-u6-admin-content`)

Source: [docs/u6-admin-content/inception/domain-design/decisions.md](../u6-admin-content/inception/domain-design/decisions.md) (original IDs `U6-ADR-001` to `U6-ADR-005`)

| ID | Decision | Key trade-off | Status |
| --- | --- | --- | --- |
| ADR-0031 | Content renders, sanitises and validates Markdown on the server; the public site renders separately. | Preview and save-time validation cannot drift; preview needs an API call, and the two renderers can differ. | Accepted |
| ADR-0032 | Cache refresh is its own component, and the signed revalidation path of the web app is an external dependency. | No call cycle; a lost signal can leave stale pages until the cache expires. | Accepted |
| ADR-0033 | One Content component owns all five content types. | One place for versioning, usage registration and refresh; Content grows larger. | Accepted |
| ADR-0034 | Shared editor parts are an internal module of the admin app, not a shared package. | No release overhead; cross-feature imports must be avoided. | Accepted |
| ADR-0035 | Content registers every image usage; Media never calls back into Content. | Acyclic graph and complete delete checks; each new usage kind needs a backward-compatible migration. | Accepted |

## Site branding (intent `261215-u11-site-branding`)

Source: [docs/u11-site-branding/inception/domain-design/decisions.md](../u11-site-branding/inception/domain-design/decisions.md) (original IDs `ADR-U11-001` to `ADR-U11-007`)

| ID | Decision | Key trade-off | Status |
| --- | --- | --- | --- |
| ADR-0036 | A new Branding component owns the single `SiteSettings` record. | Content stays focused; one more component, table and endpoint group. | Accepted |
| ADR-0037 | The site name is its own field and falls back to the profile name when empty. | One consistent name; one extra value to enter if it differs from the profile. | Accepted |
| ADR-0038 | Settings are one record saved whole with a version number; the public read returns already-resolved values. | No partial saves and no duplicated precedence rules; two data shapes. | Accepted |
| ADR-0039 | The public site reads branding through a tagged cache; on failure it falls back to defaults and does not cache the fallback. | Meets the 10-second refresh target without a hard dependency; visitors may briefly see defaults. | Accepted |
| ADR-0040 | Five themes are fixed in code; the database stores only the theme code. | No arbitrary CSS and no data migration to change colours; a new theme needs a release. | Accepted |
| ADR-0041 | Logo and favicon are a new Media usage kind, so in-use images cannot be deleted. | Reuses the existing delete protection; small domain extension in Media. | Accepted |
| ADR-0042 | The favicon is a single square image; no derived sizes. | No image processing added; icons may look soft at small sizes. | Accepted |

## Process

| ID | Decision | Key trade-off | Status |
| --- | --- | --- | --- |
| <a id="adr-0043"></a>ADR-0043 | Replace the full 33-stage AI-DLC with a lean loop: plan, owner approval, build, owner-run verification, ship ([record](0043-lean-workflow.md), [workflow](../workflow.md)). | Two or three human gates per feature and far less context per session; automatic traceability, the per-approval audit log and hook-enforced guards are gone. | Accepted |
| <a id="adr-0044"></a>ADR-0044 | Five public colour themes from prototype v7, fixed in code, only the theme id stored; no visitor picker ([record](0044-public-themes.md)). | The site matches the prototype and the admin shares the tokens. | Accepted |
| <a id="adr-0045"></a>ADR-0045 | Flow simulation: fixed renderers in code, scenario as versioned JSON in `jsonb`, shared `packages/flow-sim` ([record](0045-flow-simulation.md)). | Owner edits the words in the admin; the drawing cannot drift between web and admin. | Accepted |
| <a id="adr-0046"></a>ADR-0046 | Public pages are held by screenshots of the site itself (`web-visual.spec.ts`); the comparison with the prototype is removed ([record](0046-visual-snapshots.md)). | A new difference shows at once instead of drowning among old ones. | Accepted |
| <a id="adr-0047"></a>ADR-0047 | Lighthouse measures seven pages in the default look, in a job of its own, with no CPU limit on the browser; it does not block the publish yet ([record](0047-lighthouse-measurement.md)). | A CPU quota and a theme proxy inside the measuring process made the scores move. | Accepted |
| <a id="adr-0048"></a>ADR-0048 | The owner configures the CV PDF (two templates in code, colours, sections, chosen projects, freelance); preview with PDF.js and a bundle budget of its own ([record](0048-cv-layout.md)). | The PDF may differ from the CV page in sections and order. Amends ADR-0013. | Accepted |
| <a id="adr-0049"></a>ADR-0049 | restic to Cloudflare R2 from a `backup` container run by supercronic, Better Stack heartbeat and uptime, weekly restore check ([record](0049-backup-implementation.md)). | One more image and a stack limit of 2816 MB. Carries out ADR-0010 and ADR-0011. | Accepted |

## Known gaps

- ADR-0010 and ADR-0011 (nightly backups and a heartbeat) are implemented by ADR-0049 but **not yet deployed**: until the owner sets up R2 and the monitoring service, no backup runs in production.
- U5's alt-text rule (ADR-0030) overrides a line of `docs/inception/domain-design/components.md` for that unit; that file was not edited.
- The Vietnamese source files keep their original local numbering. When you cite a decision, use the global ID on this page.
