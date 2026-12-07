# Code Generation Plan – u1-theme-dock-hero (walking skeleton)

## Summary

- Builds: theme mới (neutral + xanh dương), dock nổi tự ẩn thay header, hero mới, `.reveal`, `MediaPlaceholder`, footer có đệm dưới, restyle nút CV.
- Touches: `apps/web/src/app/{web-theme.css,globals.css,[locale]/layout.tsx,[locale]/page.tsx}`, `components/layout/*` (SiteHeader, DockNav mới, dock-script mới, SiteFooter, ThemeToggle, LanguageSwitch; gỡ SiteNav), `components/pages/{HomeSections,MediaPlaceholder,CvAction,CvDownloadButton}.tsx`, `lib/i18n/{en,vi}.ts`, test web và e2e.
- Tests: khoảng 35–45 ca vitest (jsdom, CSS-as-text, tương phản WCAG) cộng 6 ca Playwright mới/sửa; sàn 80% line coverage do Build and Test kiểm trên toàn bộ suite.

Không có thực thể, bảng, cột hay thay đổi API/DB: Unit chỉ sửa giao diện `apps/web`. Vì vậy không có mục `## Assumptions` và không có dòng `Adds:`.

## Điều kiện và ràng buộc

- Phương pháp test: **test-after theo từng tầng** (team.md). Mỗi bước cài đặt kèm bước test của chính tầng đó ngay sau nó; không dời test sang Build and Test.
- Không đổi `packages/design-tokens`, `apps/admin`, API, Docker Compose, hạ tầng (FR7.2). Không publish port, không thêm dependency (dùng SVG nội tuyến, CSS thuần).
- Không hạ ngưỡng coverage 80% (`vitest.config.ts` giữ nguyên `thresholds.lines: 80`); ngưỡng đo trên toàn suite ở Build and Test.
- Chủ dự án tự commit; AI không commit/push. Scope commit: `u1-theme-dock-hero`.
- Mã tham chiếu: `functional-spec.md` (FS), `frontend-components.md` (FC) trong `construction/u1-theme-dock-hero/functional-design/`.
- Bản chạy `pwsh -File scripts/verify.ps1` không chạy được trong môi trường AI (không có pwsh/dotnet); các lệnh thành phần (vitest, eslint, tsc) chạy trực tiếp bằng pnpm và chủ dự án chạy `verify.ps1` ở checkpoint.

## Các bước (thứ tự thực hiện)

### Giai đoạn A – Sẵn sàng chạy test

- [x] **Step 1 – Xác nhận lệnh test theo Unit chạy được.** Chạy `pnpm --filter web exec vitest run src/__tests__/u3/components.test.tsx` để chắc runner và `setup.ts` sẵn sàng trước bước test đầu tiên. Không thêm cấu hình runner mới (vitest đã có). *(Test runner readiness; mọi FR)*

### Giai đoạn B – Theme (FR7.1, FR7.2, FR5.3)

- [x] **Step 2 – Tạo `apps/web/src/app/web-theme.css`.** Ghi đè `--pf-*` ở ba chỗ (`:root`, `@media (prefers-color-scheme: dark) :root:not(.light)`, `:root.dark`) theo bảng `design-system-mapping.md`; thêm `--pf-primary-soft`, `--pf-radius-pill`, `--dock-height: 4.5rem`. Nạp trong `globals.css` sau gói token. *(FR7.1, FR7.2; FS Workflow 4)*
- [x] **Step 3 – Test theme.** `src/__tests__/u1/theme.test.ts`: đọc `web-theme.css` dạng chuỗi, lấy giá trị `--pf-*` ở ba chỗ ghi đè, tính tỉ lệ tương phản WCAG cho các cặp chính ở sáng và tối (≥ 4.5:1 chữ, ≥ 3:1 thành phần); kiểm có `--pf-primary-soft`, `--pf-radius-pill`; kiểm `packages/design-tokens` và `apps/admin` không bị tham chiếu bởi file theme. *(FR7.1, FR7.2)*
- [x] **Step 4 – Nền lưới chấm và `.reveal` trong `globals.css`.** Lớp `.hero` có `radial-gradient` lặp + `mask-image`; `.reveal` trong `@supports (animation-timeline: view())` với `animation-range: entry 0px entry 240px`, và khối `@media (prefers-reduced-motion: reduce)` tắt animation. *(FR5.1, FR5.3; FS Workflow 6)*
- [x] **Step 5 – Test CSS.** `src/__tests__/u1/css.test.ts`: chuỗi CSS có `@supports`, `animation-timeline: view()`, `animation-range: entry 0px entry 240px`, khối reduced-motion; không có `url(` trỏ ngoài nguồn gốc (không `http(s)://`) trong `globals.css` và `web-theme.css`; `.hero` có `radial-gradient`. *(FR5.1, FR5.3)*

### Giai đoạn C – MediaPlaceholder (FR1.1, FR6.1)

- [x] **Step 6 – Tạo `components/pages/MediaPlaceholder.tsx`.** Hai biến thể `avatar`/`cover`; có ảnh → `<img>` (avatar: `loading="eager"`, `fetchpriority="high"`, `width`/`height`); không ảnh → vòng tròn chữ cái đầu `aria-hidden` hoặc khung 16:9 gradient. Hàm `initialOf(name, fallback)` theo quy tắc FS Workflow 5 (`Array.from`, chữ hoa, `?` khi rỗng). *(FR1.1, FR6.1)*
- [x] **Step 7 – Test MediaPlaceholder.** `src/__tests__/u1/media-placeholder.test.tsx`: có ảnh; không ảnh avatar/cover; chữ cái đầu có dấu tiếng Việt; tên rỗng dùng `siteName`; cả hai rỗng → `?`; `aria-hidden`; thuộc tính `fetchpriority`/`loading`. *(FR1.1, FR6.1)*

### Giai đoạn D – Dock (FR3.1, FR3.2, FR3.4, FR3.5, FR5.2)

- [x] **Step 8 – Tạo `components/layout/DockNav.tsx`** (client) thay `SiteNav`: danh sách `<ul>` các liên kết `data-testid="nav-<id>"` có SVG nội tuyến `aria-hidden` (Home, Dự án, CV, Liên hệ) và nhãn; mục `home` là `data-testid="brand"` với `aria-label` hiện có và `<span>` tên site; `aria-current="page"` bằng `usePathname`/`stripLocale`; `items` rỗng không ném lỗi. Chuyển kiểu `NavItem` về đây, `SiteHeader.tsx` import lại. *(FR3.1, FR3.2)*
- [x] **Step 9 – Viết lại `components/layout/SiteHeader.tsx`.** Giữ xuất `SkipLink`, `navItems`, `SiteHeader`; `SiteHeader` render `<header className="site-dock" data-testid="site-header" suppressHydrationWarning>` bọc `<nav aria-label>` gồm `DockNav`, `LanguageSwitch`, `ThemeToggle`; lọc `blog` ở lớp dock, giữ `navItems` nguyên vẹn. *(FR3.1, FR3.2, FR3.4, FR3.5)*
- [x] **Step 10 – Sửa markup `ThemeToggle.tsx` và `LanguageSwitch.tsx`.** Chỉ đổi markup/lớp CSS để hiện biểu tượng hoặc mã `EN`/`VI` ở < 640 px; giữ props, `aria-*`, testid, hành vi. *(FR3.4)*
- [x] **Step 11 – Tạo `components/layout/dock-script.ts`** xuất hằng chuỗi `DOCK_SCRIPT` (IIFE): lắng nghe `scroll` passive, `focusin`, `change` của `matchMedia('(prefers-reduced-motion: reduce)')`; tìm dock trễ trong từng handler; ngưỡng tích lũy 8 px, chiều cao dock, dung sai 2 px ở đầu/cuối trang; đặt/bỏ `data-hidden` và `inert`; mọi bước bọc `try/catch`. *(FR5.2; FS Workflow 1)*
- [x] **Step 12 – Sửa `app/[locale]/layout.tsx`.** Thứ tự DOM: `SkipLink` → `main#content` → `SiteFooter` → `SiteHeader` → `<script nonce dangerouslySetInnerHTML={DOCK_SCRIPT}>` (nonce từ `x-nonce`, cùng cách `BOOT_SCRIPT`); truyền `siteName`. *(FR3.1, FR3.5, NFR4)*
- [x] **Step 13 – CSS dock trong `globals.css`.** `.site-dock` (fixed đáy, cách đáy 16 px + `env(safe-area-inset-bottom)`, `height: var(--dock-height)`, viên thuốc, kính mờ có dự phòng nền đặc, mục ≥ 44×44 px, bố cục theo 3 mốc 640/1024 px, rộng tối đa `100vw − 32px`), `[data-hidden]` (trượt xuống rồi `visibility: hidden`), tắt chuyển động khi reduced-motion. Gỡ CSS cũ `.site-header`, `.site-header-inner`, `.menu-button`, `.nav-panel` sau khi `grep` xác nhận không còn nơi dùng. *(FR3.1, FR5.2)*
- [x] **Step 14 – Gỡ `components/layout/SiteNav.tsx`** và khóa i18n `nav.menu`, `nav.closeMenu` khỏi `lib/i18n/en.ts` và `vi.ts` (cùng lúc, sau khi `grep` không còn tham chiếu). *(FR3.1)*
- [x] **Step 15 – Cập nhật test hiện có của dock.** `__tests__/u3/components.test.tsx`: thay các ca `SiteNav` về nút menu bằng ca `DockNav` (giữ ca "marks the current page", bỏ prop `menuLabel`/`closeLabel`); giữ nguyên ca `navItems`, `SkipLink`/`SiteHeader`, footer. Danh sách thay thế có chủ ý theo FS "Test hiện có bị thay thế". *(NFR5)*
- [x] **Step 16 – Test dock mới.** `src/__tests__/u1/dock.test.tsx`: `SiteHeader` với các tổ hợp `FEATURE_CONTACT`/`FEATURE_BLOG` (không bao giờ có Blog, Contact theo cờ); `brand` có `textContent` là tên site; có `nav aria-label`; `ThemeToggle` + `LanguageSwitch` có mặt; `DockNav` với `items` rỗng. *(FR3.1, FR3.2, FR3.4)*
- [x] **Step 17 – Test `DOCK_SCRIPT`.** `src/__tests__/u1/dock-script.test.ts`: chạy chuỗi trong jsdom với chuỗi cuộn giả lập: xuống (ẩn + `inert`), lên (hiện), đảo chiều đặt lại bộ đếm, `scrollY` < chiều cao dock, tới cuối trang, `focusin` trong dock và trên footer, reduced-motion (kể cả đổi giữa chừng), dock chèn vào DOM sau khi script chạy (tìm trễ), thiếu `matchMedia`/thiếu dock không ném lỗi. *(FR5.2)*

### Giai đoạn E – Footer, Hero, CV (FR1.1, FR3.3, FR6.1, FR6.2)

- [x] **Step 18 – Sửa `SiteFooter.tsx` và CSS.** Đệm dưới = `--dock-height` + 16 px + 24 px + `env(safe-area-inset-bottom)`; `html { scroll-padding-bottom }` bằng đúng tổng đó; giữ testid `site-footer`, `footer-privacy`, `footer-rss`. *(FR3.3)*
- [x] **Step 19 – Viết lại `Hero` trong `HomeSections.tsx`** và `app/[locale]/page.tsx`: prop mới `siteName`; avatar qua `MediaPlaceholder` (`pick(avatar.alt, locale)`); h1 = tên theo locale, rơi về `siteName` khi `profile` null hoặc thiếu bản dịch; bỏ headline/summary/nút thiếu; giữ thứ tự DOM và testid (`hero`, `hero-contact`, `hero-github`, `hero-linkedin`); `overflow-wrap: anywhere` cho h1; không `.reveal` trên hero. *(FR1.1, FR6.1, FR6.2)*
- [x] **Step 20 – Restyle `CvAction.tsx`/`CvDownloadButton.tsx` và `.button`** (chỉ lớp CSS và biến thể; giữ props, logic tải, giới hạn tốc độ, lỗi/thử lại). *(FR1.1; R-03)*
- [x] **Step 21 – Test Hero, footer, CV.** `src/__tests__/u1/hero.test.tsx` và bổ sung `__tests__/u3/pages.test.tsx` nếu cần: đủ dữ liệu; thiếu avatar; `profile` null (đúng một h1 = tên site); thiếu bản dịch tên; thiếu headline/summary; thiếu GitHub/LinkedIn; Liên hệ theo cờ; tên dài có dấu; `CvAction` giữ trạng thái cũ. Giữ xanh `pages.test.tsx:383/384/393`. *(FR1.1, FR6.1, FR6.2, FR3.3)*

### Giai đoạn F – E2E và ảnh chụp

- [x] **Step 22 – Sửa `tests/e2e/support/page-checks.ts`.** Đặt `reducedMotion: 'reduce'` trước khi chạy axe và bỏ chờ `getAnimations().finished`. Đặt `reducedMotion: 'reduce'` cho ảnh chụp ở `playwright.config.ts` hoặc `test.use` từng spec. *(NFR3, NFR6)*
- [x] **Step 23 – Sửa `tests/e2e/specs/u3-public-site.spec.ts`.** Thay ca menu bàn phím (dòng ~96) bằng ca dock dùng được bằng bàn phím ở 375 px; đổi ca "without scripts…" (dòng ~135) thành "không có JavaScript thì dock và mọi liên kết vẫn hiện đầy đủ". Giữ ca skip link, sáng/tối, 404. *(FR3.1, FR3.5, NFR7)*
- [x] **Step 24 – Thêm `tests/e2e/specs/u1-theme-dock-hero.spec.ts`.** Ca: dock không rộng quá viewport − 32 px ở 360 px với cả hai cờ bật; mỗi mục ≥ 44×44 px; dock ẩn khi cuộn xuống/hiện khi cuộn lên; footer Chính sách riêng tư bấm được khi cuộn hết trang ở 360 px; không cuộn ngang với tên dài ở 360 px (`/` và `/vi`); chèn `.reveal` cao 2 lần khung nhìn rồi cuộn tới, `opacity` về 1; ảnh chụp 360/768/1280 sáng và tối cho `/` và `/vi`. *(FR3.1, FR3.3, FR5.1, FR5.2, FR6.2, NFR2, NFR6)*

### Giai đoạn G – Hoàn tất

- [x] **Step 25 – Chạy kiểm thử thành phần.** `pnpm --filter web exec vitest run <các tệp của Unit>`, `pnpm --filter web lint`, `pnpm --filter web typecheck`; ghi kết quả thật (kể cả thất bại) vào `code-summary.md`. Kiểm `git diff -- packages/design-tokens apps/admin` rỗng. Nêu rõ `verify.ps1`, e2e Playwright và `docker compose` chưa chạy được ở đây nếu đúng như vậy. *(NFR5, FR7.2)*
- [x] **Step 26 – Tài liệu.** Ghi chú inline cho `DOCK_SCRIPT` và `MediaPlaceholder`; không tạo README mới.

## Truy vết yêu cầu → bước

| ID | Bước |
|---|---|
| FR1.1 | 6, 7, 19, 20, 21 |
| FR3.1 | 8, 9, 12, 13, 14, 16, 23, 24 |
| FR3.2 | 8, 9, 16 |
| FR3.3 | 18, 21, 24 |
| FR3.4 | 9, 10, 16 |
| FR3.5 | 9, 12, 23 |
| FR5.1 | 4, 5, 24 |
| FR5.2 | 11, 13, 17, 24 |
| FR5.3 | 2, 4, 5 |
| FR6.1 | 6, 7, 19, 21 |
| FR6.2 | 19, 21, 24 |
| FR7.1 | 2, 3 |
| FR7.2 | 2, 3, 25 |

## Sources

- [scope] Workflow-selected scope: feature.
- Unit: `unit-of-work.md` (U1) ở `inception/units-generation/`.
- Functional design: `functional-spec.md`, `frontend-components.md` của U1.
- Requirements: `requirements.md` (FR1.1, FR3.1–FR3.5, FR5.1–FR5.3, FR6.1, FR6.2, FR7.1, FR7.2; NFR1–NFR7).
- Team posture: `team.md` (test-after theo tầng, sàn 80% toàn suite, Conventional Commits scope Unit).

## Assumptions & Open Questions

None.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "Với mỗi tầng có thể test (Domain, Application, API của backend; logic và component của UI), chúng tôi cài đặt tầng đó trước, rồi viết và chạy test của chính tầng đó trước khi chuyển sang tầng kế tiếp.",
  "scope": "feature",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: Chủ dự án chọn Q4 = A (\"Viết code xong mới viết test cho từng lớp (test-after) – mặc định của framework\"); khớp với `scripts/verify.ps1` chạy test sau build và với mặc định của org.md.\n- **Ordering**: Với mỗi tầng có thể test (Domain, Application, API của backend; logic và component của UI), chúng tôi cài đặt tầng đó trước, rồi viết và chạy test của chính tầng đó trước khi chuyển sang tầng kế tiếp.\n- Độ phủ: sàn **80% line coverage cho toàn bộ backend và toàn bộ UI** (web + admin). Ngưỡng này không được hạ ở bước Build and Test để cho một bước qua.\n- Trước khi đề nghị duyệt bất kỳ thay đổi nào: `pwsh -File scripts/verify.ps1` (gồm build `-warnaserror`, `dotnet test`, `pnpm -r lint`, `typecheck`, `pnpm test`) phải xanh.\n- Trước khi merge PR của mỗi Unit: chạy workflow `test.yml` (test đầy đủ, E2E, Trivy, Lighthouse) và nó phải xanh.\n- `ci.yml` chạy tự động trên mỗi PR: build + lint/format/typecheck; lỗi thì chặn merge.\n- Công cụ: backend xUnit + Testcontainers (cần Docker đang chạy); UI Vitest + React Testing Library + MSW; E2E Playwright (+ `@axe-core/playwright`, `toHaveScreenshot()`); contract test bằng sinh lại client từ OpenAPI rồi `git diff`/`tsc`; Lighthouse CI.\n- E2E chạy trên chính Docker image sẽ deploy (`docker-compose.e2e.yml`), dữ liệu seed cố định, Turnstile test key, tài khoản admin seed + `storageState`; môi trường test không có Cloudflare Access.\n- Ngưỡng chất lượng khác: Lighthouse ≥ 95 (gồm Accessibility ≥ 95); không có lỗi a11y nghiêm trọng (axe)."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:6cbf331f93d74bc5867ebae119e0d8edaefdf470701fc97bfffc23a1a836db2d",
  "contract_sha256": "sha256:0cf6972d4b58858821d14c7a7d1d0be8723a2c509ef3a641b8d0cab6dc997ce2"
}
```
