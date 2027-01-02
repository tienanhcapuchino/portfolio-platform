# Changelog

All notable changes to this project are recorded here, in the style of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Commit messages follow Conventional Commits, so every entry maps to a `feat`, `fix`, `docs`, `test` or `chore` commit.

The project went to production on 2026-12-08 and was deployed Unit by Unit. Version tags start with the release that follows the portfolio review hotfix; the entries before it are grouped by deploy date and carry no tag.

## [Unreleased]

### Documentation

- READMEs, roadmap, technical guideline, operations and deploy guides brought in line with `main`: the CV Studio and the backup and monitoring work are merged and not deployed.

### Backup and monitoring

- A `backup` container (Compose profile `backup`, off until it is set up) dumps the database and the media volume every night, encrypts them with restic, uploads them to Cloudflare R2, keeps 7 days and reports to a heartbeat; it checks the disk every hour (ADR-0049, carries out ADR-0010 and ADR-0011).
- `GET /api/health/ready` on the public site: 200 or 503 with the names and verdicts of the api's readiness, asked at most once every five seconds, for an outside monitor.
- Weekly workflows: `backup-check` restores the newest backup into a throw-away PostgreSQL and compares the row counts; `external-probe` fails when the domain or a TLS certificate is close to its end.
- Restore runbook (`docs/runbooks/restore.md`) and a drill that restores into a separate stack on a development machine (`scripts/restore-drill.ps1`).
- The memory ceiling of the stack goes from 2560 MB to 2816 MB.
- `release.sh` gains `backup-init`, `backup-now`, `backup-list`, `restore-db` and `restore-media`; with the backup profile on, the preflight stops on a missing setting.
- `release.sh` treats the `backup` image as optional, so a rollback to a release from before it still works.

### U12 CV Studio

- API for the layout of the CV PDF, per language: draft, preview, publish and one step back (`/api/admin/cv-layout/{lang}`), with a Professional template beside Classic, colours, the order of the sections, chosen projects and freelance (ADR-0048). The public PDF does not change until a layout is published.
- Admin: a "CV layout" screen (CV Studio): template, order and visibility of the sections, freelance, chosen cases, colour sets and the five colours of each language, a PDF.js preview of the real PDF, draft kept across reloads, publish with a summary and restore of the one before.
- Colour sets of the CV (`/api/admin/cv-palettes`): two of the templates in code, the owner's own in the database (two to start with).
- One migration, `AddCvLayouts`: new tables `cv_layouts` and `cv_palettes`.
- Admin nginx serves `.mjs` files as JavaScript (the PDF.js worker); the admin bundle budget counts PDF.js apart (550 KB gzip) and `.mjs` files.
- Fix: the CV PDF lists a project only in the languages it is published in; one unpublished in a language but still holding its text was printed there.

### Dependency alerts

- Security: pnpm overrides raise `js-yaml` to 4.3.3 and `minimatch` 11.x to 11.0.25 or later, closing four Dependabot alerts in transitive packages of the dev tools.

### Lot 20

- The copyright year in the admin (sidebar, login page, preview) follows Vietnam time, as the public site does; it showed the old year until 07:00 on 1 January.
- The portrait of the home page has a way back: when the resized copy fails it asks for the original once, then shows the initials.
- Admin: the "featured order" box of a project is gone, as nothing read it (the stored value is kept); the box that places the three home cards says so.
- Dependencies: @eslint/js 10.0.1, AWSSDK.S3 4.1.100.3, Microsoft.NET.Test.Sdk 18.13.0, Scalar.AspNetCore 3.6.0, Serilog.Formatting.Compact 3.1.0, System.Threading.RateLimiting 10.0.16. Dependabot no longer proposes a new major of the packages that follow .NET.
- Operations: how to refresh the NuGet lock files of a red Dependabot pull request.
- Dependencies merged after the lot: TypeScript 6.0.3, typescript-eslint 8.79.0, xunit.runner.visualstudio 4.0.2, and overrides that hold js-yaml and minimatch at patched versions.

### Lot 19

- The hero portrait uses 80 px and 160 px image variants. The availability separator stays with the following word when it wraps on Home and CV.

- CV PDF: the three cases of the home page lead the projects again (their place was read as empty from the database), and only they keep their points and link.
- Profile: the lines on being open to work and where are now one "availability line", edited in the admin and shown on the home page, the CV page and the PDF. **After a deploy it is empty until it is typed in the admin.**
- Flow diagrams: a word drawn on two lines is read with a space; the picture is unchanged.
- Dependencies: Microsoft packages 10.0.16, AWSSDK.S3 4.1.100.2, Markdig 1.8.0, Playwright 1.66.1 (the e2e browser now reaches the site as `portfolio-web`, as the new Chromium forces https on `web`); Dependabot groups the NuGet updates.
- Lighthouse is on again in a job of its own (seven pages, one look, ADR-0047); it does not block a release yet.

### Added

- Runbook for the first deploy with U15 (`docs/runbooks/deploy-public-site-v2.md`): planned downtime, backup, design mock, way back.
- Public site v7 (U15): every public page (home, projects, seven project pages with the flow simulation, CV, contact, privacy, 404) and the Ctrl K / Cmd K command palette are measured against the prototype by `scripts/design-parity.ps1`. Five colour themes (ADR-0044), flow simulation with fixed renderers and a JSON scenario (ADR-0045), `packages/flow-sim`.
- Experience: a "Hide the dates on the site" option per entry (`hide_dates` column, default false, added by a backward compatible migration). The home page, the CV page and the CV PDF then leave the period out; the months are still stored and sort the list. The admin list marks such an entry. Meant for the freelance entry.
- Open Graph and Twitter card tags on every public page: title, description, address, language and a picture (the cover of a project, else the profile avatar), so a link pasted into LinkedIn shows a preview.
- English `README.md` with an architecture diagram, "what to look at", scope and trade-offs, and a "How this was built" section; the Vietnamese README moved to `README.vi.md`.
- `docs/adr/README.md`: one decision log with stable global numbers for all 42 architecture decisions.
- `docs/hotfix-portfolio-review/README.md`: the record of this hotfix (steps, review items done and not done, checks before the merge and after the deploy).
- `docs/operation/README.md`: a deployment overview without internal host names, paths or open vulnerabilities.
- `LICENSE` (MIT).
- Architecture tests that fail the build when the layering of the api is broken (`LayeringTests`).
- `nightly.yml`: the full test run on the tip of `main` every night.
- This changelog.
- Admin project editor: featured flag, repository and demo links, topics, figures (label in both languages) and the running-system block (scale, architecture, trade-offs, measured results). The api accepts them on create and update; a save that leaves a fact out keeps what is stored, and an empty link or list clears it.
- `STATUS_PAGE_URL` (web): when set to an https address the home page links to it.
- Security policy (`SECURITY.md`): private vulnerability reporting, supported version, scope.
- Both languages: the home page, the CV page and the CV PDF say where the owner is based and can work; a case study ends with a line to the contact page when it is on; the command palette finds projects by their technology tags.

### Changed

- Public pages are now held by screenshots of the site itself (`web-visual.spec.ts`); the comparison with the prototype is removed, and `e2e.ps1 -UpdateSnapshots` writes the pictures again instead of dropping the flag.
- Public site: about 5 KB less script on every page. The texts of both languages were part of it, for two lines of the error page.
- Public site: links between its pages open without loading the document again, and switching the language keeps the place on the page. The focus ring takes the accent colour instead of the signal colour of the prototype, for a contrast of at least 3:1.
- The Lighthouse step of `test.yml` is off for now, so the demo can be deployed; the script and the floor of 95 stay as they are.
- Development process: the full 33-stage AI-DLC is replaced by a lean loop (plan, owner approval, build, owner-run verification, ship) described in `docs/workflow.md` and `docs/workflow.vi.md`, with `/plan`, `/build`, `/review` and `/ship` skills, one reviewer agent, `docs/roadmap.md` and a work file template in `docs/work/`. The AI no longer runs `scripts/verify.ps1`, the end-to-end or Lighthouse suites or any test command (`CLAUDE.md` forbids it and `.claude/settings.json` refuses the common forms); `git commit` and `git push` always ask first. Changes to authentication, migrations, secrets or infrastructure need a reviewer-agent pass. Recorded as ADR-0043 (`docs/adr/0043-lean-workflow.md`); new ADRs are written as `docs/adr/NNNN-<slug>.md`.
- Verification in three tiers: `scripts/quick.ps1` is a fast loop the AI runs itself on the changed files (prettier, eslint, type check, related vitest tests, build, `dotnet format`, unit tests); `scripts/verify.ps1` no longer stops at the first failure and writes `.verify-tmp/verify/summary.md` (`-Only`, `-From`, `-Skip`); `scripts/e2e.ps1` and `scripts/design-parity.ps1` write a summary too and can rerun only what failed (`-LastFailed`; e2e also `-Spec` and `-Isolated`). Both workflow documents and the Vietnamese README describe the same three tiers.
- The U11 build-and-test drafts moved from `aidlc/` to `docs/u11-site-branding/construction/build-and-test/`.
- The pages that mention the production runbook (`CLAUDE.md`, `docs/README.md`, `docs/operation/README.md`, `docs/03-quy-trinh-ai-dlc.md`, `docs/technical-environment.md`, `deploy/README.md`) name the private repository `portfolio-runbook` instead of "a separate wiki".
- `deploy/README.md` keeps only the local run and the repository settings; the checklist for the production server and the steps that run on it moved to the private runbook of the owner.
- README: the sentence about who commits now matches the `Co-Authored-By` trailer on commits the AI wrote at the owner's request.
- Admin > Media: the menu of an image hangs from its button and is no longer cut off by the card (it opens upwards near the bottom of the screen); every card has a Delete button; Delete on an image in use lists the places that use it instead of asking; "Remove from project cover" is offered only for an image a project uses.
- Admin > Projects: the list shows the title in the language of the admin (the api sends `titleVi` and `titleEn` next to `title`).
- The numbers strip takes the first figure of each featured project before any second figure, so one project with many figures no longer fills it. A date range is written with an en dash and a long figure is sized to its cell and kept on one line.
- The table of contents of a project page lists the headings of the case study text (Problem, Key decisions, ...) followed by the running-system sections, and the headings carry the anchors it links to.
- Admin image: base is now `nginxinc/nginx-unprivileged:mainline-alpine` (pinned by digest, nginx 1.31.7) because `stable-alpine` still ships nginx 1.30.6; the four nginx findings accepted in `.trivyignore` are fixed, so the file has no entries left.
- Home page look: the hero is left aligned with the picture on the right and draws no letter circle when there is no avatar; the numbers strip, skill groups and the "production system" block lose their cards (big numbers, chips, a plain panel with an accent rule); more room between blocks; extra room at the bottom so the dock never covers the last lines.
- The blocks of the home page show at once, with no scroll reveal (the blur and movement are gone, and the fade rule turned out to be malformed and never ran).
- The numbers strip of the home page shows up to four figures (a project card still shows three).
- The public profile now returns the avatar chosen in the admin, so the home page shows it instead of the letter circle.
- The contact page shows the owner's email (the profile link of kind email).
- A project page no longer puts a "Context" heading in front of a text that opens with its own headings; headings keep their order under the title.
- The admin experience list labels the kind the api sends in lower case ("Education", not "Work").
- `ci.yml` now runs the unit and integration tests (back end) and the UI tests (web and admin) on every pull request; a red test blocks the merge through the `ci-gate` check.
- `Program.cs` hands the four command line tools (`seed-sample`, `seed-cv`, `seed-admin`, `reset-admin-2fa`) to a `CommandDispatcher` instead of repeating the same setup four times.
- ADR-004 (escalating lockout) is marked superseded by the fixed 60 minute lockout; ADR-005 is marked amended.

### Fixed

- Review of 28/12: the CV PDF orders projects like the site, with a line of place, period and team size and at most three points and six technologies each; new SEO descriptions; the time of a project also shows under the label "Period"; Vietnamese figures group thousands with a dot; no label of the flow simulation touches its box; the small Curricula picture uses country codes; American spelling; the command palette keeps what is typed while it loads; the AvePoint entry of the seed matches the CV.
- Dependabot no longer proposes the major updates the project cannot take, or the Playwright image on its own, and groups the rest.
- The repository rule test of the image store runs again (it sat after `exit`) and pins RustFS 1.1.0.
- Review of PR #79 and code scanning: the CV PDF writes Present like its experience; the command palette gives the keys back when its code fails to load; Dependabot opens major updates on their own; the theme proxy of the Lighthouse run only forwards paths of the measured site; a stricter cookie domain check in a test; the simulation escapes its id and log class.
- After lot 16: the closing of the home page shows the title and the text saved in the admin; the title of the Smart Cabinet simulation follows the admin; the CV and the home page write one status for a job (entries without dates no longer say "part-time"); the sitemap lists the privacy page only in its published languages; the portrait is loaded at the size it is shown; the days of the camera case keep 6 px up to 447 px; long project names and the English copyright line leave no word alone.
- After lot 14: each of the 30 days of the camera case is at least 6 px wide on a phone (the newest records now stand under the history below 26rem); the 500 squares reach 3:1 in every theme; with wider text spacing the words of every simulation stay in their frames and the camera case leaves no word alone (lot 16). The Vietnamese footer says "Do chính tôi xây dựng, triển khai và vận hành." and never breaks its compound words; the two descriptions of the camera case are rewritten in Vietnamese.
- Tests: web-visual no longer depends on the day it runs (the number of the contact slip and the date of the privacy page are held).
- Docs: record the production deploy of 27/12.
- Docs: record the deploy of the lot 14 follow-ups (27/12, `0bf1545`).
- Docs: record the deploy of lot 17 (28/12, `50ccef8`).
- Docs: record the deploy of lot 18 and 18b (29/12, `552c000`).
- Dependencies (29/12): RustFS 1.1.0, cloudflared 2026.12.2, Next.js 16.5.3, Vite 8.4, ESLint 10, dotnet-ef 10.0.16 and newer base images.
- Home: on a phone the years and labels of the route map no longer touch; the figure of the camera case reads more calmly in Vietnamese.
- Home: the camera case shows a square for each of the 500 pages before, and the 30 days kept in the database with the newest records now (14d).
- Home: the line of the tool wall no longer ends on one word (14a).
- Home and projects: the labels of the route map and long figures of a case study stay inside the screen when a visitor spreads the text (14b).
- CV: a line is at most 68 characters wide on a large screen (14c).
- Case studies: on a very narrow screen the picture of a simulation reaches both edges (13b).
- Case studies: the small words of the phone pictures are larger and stay inside their boxes (13c).
- Smart Cabinet: the words on the cabinet of the project page are larger and readable on a phone (13d).
- Tests: the size of every word of the simulations is measured on narrow screens (13a).
- Home: the figures and the label over the run wrap instead of spilling when a visitor spreads the text (WCAG 1.4.12) (12a).
- CV page: paragraphs and points keep a readable length of about 72 characters on a wide screen (12b).
- CV PDF: section headings and the names of positions and projects are larger than the text (12c).
- Home: no word stands alone under the tool wall or in the question of the run (12d).
- Tests: the long names of the command palette are checked at 320 and 768 as well (12e).
- Link previews: a description cut between words no longer ends on a joining word such as "and" or "và" (11c).
- Footer: the default copyright carries the year again, taken from Ho Chi Minh City time; a text saved in Branding still wins (11b).
- Command palette: a long name of a project wraps instead of being cut at the right edge of its option (11a).
- Route map: tests for the marker of today in January and February 2027; no change of behaviour was needed (11d).
- Home page, camera case: the two numbers are now two cards and the note about the newest records sits with "1 database query", not under "about 500".
- Contact page: the notification after "Send the slip" showed behind the fixed header; it now starts below it.
- Tests: the sign-in hook of the public branding spec may take 90 s, as waiting for a fresh app code can use the default 30 s.
- Admin: the session is checked when the tab shows again even right after the screen appears; the test of this failed now and then.
- Docs: the U15 runbook records the deploy of 26/12 (PR #49, `096f206`) and is now the procedure for later deploys and the ways back.
- Docs: the U15 runbook covers the next deploy and the ways back now that the first deploy is done, and names the migration history table correctly.
- Docs: the operation overview says that the Lighthouse step of the full tests is off for now.
- Admin: text typed while a project or the profile is being saved is kept and marked as not saved, and the Save button stays locked until the answer arrives.
- CV PDF: a section heading is never left alone at the foot of a page, the links can be clicked and are shown without `https://` and `www.`, each on one line.
- The description of a shared link ends after a whole sentence or a whole word, never inside a word.
- Ctrl K keeps the chosen command in sight; the filter of the projects is kept in the address (`?tag`) through a reload and the language switch; the words "Filter by technology" link to the filter.
- Home: the marker of today on the experience map, its year figures and running work follow the current month (Asia/Ho_Chi_Minh) instead of stopping at 12/2026.
- Project simulations: the five steps of the cabinet can be pressed, with Back and Play it all; every message log is shut behind "Show the technical log" and no longer pulls a reader to the end; NHG counts both sides with a line between the two tanks, and its orange block only moves forward.
- Home page: the loan strip under the tool board has a title, stands still until a tool is taken or returned, gives each stop 800 ms and says in plain words what happens there; the NVR case shows two numbers (about 500 pages, 1 database query) in place of the grid of squares.
- Menu and contact form: the pressed menu entry is marked at once, a thin bar shows under the header when a page takes over 150 ms, and a page is fetched ahead when its link is pointed at or focused. The contact page no longer asks for the privacy page before it shows, fetches the check when a field is entered, and holds a press that comes before the check is done.
- Admin: the project editor has a "Home page and list" part for the showcase of a project (short name, one line, status, drawing, places, departure board, band figure). `showcase.shortName` is now a text per language; the migration `ShortNameByLanguage` copies the old name into both. **Not backward compatible**: run its `Down` before putting older images back.
- A shared link shows a wide 1200×630 card (name, headline, address) instead of the portrait; the home page carries `Person` structured data; the palette button is there on phones, the theme button shows a sun in the dark; the simulation log has its first line without script; the palette and the links to the project before and after follow the order of the list page; a screen reader no longer reads the date and "Current" as one word, nor only the name for the portrait; the deploy documents warn not to seed production again.
- Contact form: the Turnstile check no longer lies over the name field; it sits between the message and the send button.
- Home and projects pages: a finished system reads "Completed" / "Hoàn thành" with its whole period instead of "Delivered since"; a project row with an end month shows both months.
- Wording: Vietnamese texts of the 404 page, filters, experience and lending slip; texts written into components, the simulation and the CV PDF follow the language; the privacy date is written in words; a line under the role says what the owner is open to; the READMEs name the role "back-end engineer".
- Command palette, Projects, CV and project pages: whole project names and search without Vietnamese marks; the featured systems are not listed twice; no "Home" strip on Projects, CV and Contact, and a project page leads back to the list; jobs on the CV page stay open; square bullets, white fields, straight rules, the diagram bracket, the narrow and middle widths, `/favicon.ico` and the header and footer of the 404 of a file address.
- CV PDF: a project whose text has no list is no longer printed twice, and a point that repeats the summary is left out.
- Public site: the policy of the pages lets the Cloudflare Web Analytics beacon load and report (production only).
- Runbook of the first deploy of public site v2: the backup, data removal and restore commands run as the database administrator. With the role of the application the server refuses them.
- Public site: the first visitor after a save in the admin sees the new content. When the clocks of the machine had drifted apart, the old answer was served once more.
- Public site against the prototype, second review: dark rules keep the strength they have in the prototype (the marks of the timeline were too dark), the mark of the header has its ring in dark mode, the blurred copy behind a cover fills its frame, the wrench is off the board from the first picture, and the tab of a page that is not found says so.
- `robots.txt` names the sitemap of the running site. It was written when the image was built and always said `localhost`.
- "Play it all" of the flow simulations did nothing on the site, and on a phone the words of a step covered the top of the drawing: the code looked for the header by its name in the prototype.
- Public site against the prototype: two dark rules were lost when the stylesheet was generated (the message log was too light), the tick box of a simulation has its margin back, the links of the footer are 2rem high to press, and the first step of a simulation and the line under the tool board are written by the server, so nothing appears late.
- Admin > Skills: adding a skill opens the page it is on. With 20 skills or more it was added on a later page and seemed lost.
- Public site: a very long word in a name, title, label or chip breaks onto the next line. It made the page scroll sideways or was cut off on a phone.
- Public site: the small text on the lit box of the home diagrams is easier to read in the blueprint, verdigris and arc themes (contrast was under 4.5:1).
- Project pages: the simulation stops its timers when the page is left, the part being read is announced in the contents list, and repeated text no longer gives a console warning.
- Public site accessibility: "Previous" and "Next" have enough contrast, the labels of the brand and the command palette button hold their visible text, and the message log is a real list. The axe checks no longer have exceptions.
- `scripts/lighthouse.ps1` starts the image store with the API (pictures answered 503), and its theme proxy sends text with gzip like the web does.
- `scripts/lighthouse.ps1` writes `.verify-tmp/lighthouse/summary.md`: the scores and timings of every page, and the audits that pull a failed page down.
- Command palette: the email command copies the address and says so, the CV downloads in place like the button does, and the colour mode and the language no longer depend on the buttons of the header.
- Project pages show the "Live demo" button again when the project has a demo link, and the privacy page the date of its last update.
- `seed-design-mock` can run a second time on the same database: it removes the rows that use an image before it replaces the image.
- The pages of the projects are back under 150 KB of script: the simulation code loads after the page, and the project filter no longer carries the dictionaries of both languages.
- A new project stores an empty repository or demo link as none, as saving an existing one already did.
- Saving a project reports every problem at once: a bad fact no longer hides a bad slug or title until the next save.
- The profile avatar sent by the public api carries the person's name as its alt text (it was empty).
- Removed a malformed `@keyframes` rule and the unused scroll-reveal animation from `globals.css`; the browser ignored the rule, so nothing visible changes. A CSS test now rejects malformed at-rules and keyframes that nothing uses.

### Removed

- The AI-DLC framework (`aidlc/`, `aidlc.settings.json`, the engine, hooks, sensors, agents and stage skills under `.claude/`). Its records are kept at the git tag `aidlc-archive-2026-12`.
- The invented "30-day uptime: updating" line of the home page; it appears only as a link to a real status page.
- The VPS and Cloudflare runbook, the production install guide, the deployment status page and the Operation stage records from the public repository.
- `.mcp.json` (it configured AWS MCP servers the project does not use) and `extras/odoo-school/` (a pipeline of another project).

## 2026-12-19 – Site branding (U11)

### Added

- Branding settings in the admin: logo, favicon, five themes, site name and a bilingual copyright line, read by the public site and the admin through `GET /api/public/branding`.
- Table `site_settings` (additive migration; the previous image still runs against it).

### Fixed

- Lighthouse runs asynchronously so the theme proxy can answer while it measures.
- Integration tests close idle connections so PostgreSQL does not run out of slots.

## 2026-12-14 and 2026-12-15 – Admin content (U6)

### Added

- Admin screens for profile, experience, skills, projects, policy pages and trash, with per-language publishing; the privacy policy page is seeded as a draft by `seed-cv`.
- The places that use an image are named on the media card and link to them.

### Fixed

- Project and policy lists showed `Draft` for published items because the admin compared upper case enums with the lower case values the api sends.

## 2026-12-13 – Media (U5)

### Added

- Image upload and library, project cover images, and RustFS as the media store.

### Fixed

- `prune` keeps only the images of the current release; the release script pulls and starts RustFS.

## 2026-12-11 – Admin shell and contact form (U4, U8)

### Added

- Admin shell: sidebar, security status, Vietnamese and English, light and dark, and Cloudflare Turnstile on the first login step.
- Contact form: public page, `POST /api/public/contact` with Turnstile, a rate limit and a honeypot, an inbox in the admin, and automatic deletion after six months.

## 2026-12-09 and 2026-12-10 – Admin login (U1–U3 of the admin intent)

### Added

- Password login with server-side sessions, TOTP two factor with recovery codes, a lockout after five failures and a rate limit on login.
- Commands `gen-admin-key`, `seed-admin` and `reset-admin-2fa` for the server.
- `seed-cv` to load the CV content, and projects in the CV PDF.
- Workflow `prune-packages.yml` to remove old GHCR package versions (manual).

## 2026-12-08 – First production release

### Added

- Public site in two languages, CV PDF generated from the same data as the CV page, content API, and the redesigned theme, dock and hero.
- Manual `deploy.yml`, `rollback.yml` and `test.yml` workflows; images built once, scanned with Trivy and published by digest; smoke test after deploy.
- Site live at `tienanh2709.id.vn` behind a Cloudflare Tunnel, replacing the old site.

## 2026-12-04 to 2026-12-07 – Foundation (U1–U3)

### Added

- Walking skeleton: monorepo, Docker Compose without published ports, `scripts/verify.ps1` quality gate, `ci.yml`.
- Content model and public read API, public pages, and `CODEOWNERS`.
