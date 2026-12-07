# Code Generation Plan – u2-home-and-cards

## Summary

- Builds: kiểu mới cho thanh số liệu, khối production (sơ đồ 2×2), dự án nổi bật, timeline, nhóm kỹ năng và `ProjectCard` (khung cover 16:9, `reveal`, hover/focus), dùng theme và `.reveal` của U1.
- Touches: `apps/web/src/components/pages/{HomeSections,ProjectCard}.tsx`, `apps/web/src/app/globals.css`, test web `src/__tests__/u2/*` và một ca Playwright mới.
- Tests: khoảng 25–30 ca vitest (component, chuỗi CSS, hình học SVG) cộng 4 ca Playwright mới; sàn 80% line coverage do Build and Test kiểm trên toàn bộ suite.

Không có thực thể, bảng, cột hay thay đổi API/DB: Unit chỉ sửa giao diện `apps/web`. Không thêm khóa i18n, không đổi `lib/content/localized.ts`. Không có mục `## Assumptions` và không có dòng `Adds:`.

## Điều kiện và ràng buộc

- Test-after theo từng tầng (team.md): mỗi bước cài đặt kèm test của chính nó ngay sau đó.
- Không đổi `packages/design-tokens`, `apps/admin`, API, Docker Compose, hạ tầng; không thêm dependency; không script mới (CSP không đổi); ảnh chỉ qua `/media/...`.
- Không hạ ngưỡng coverage 80% (`vitest.config.ts` giữ nguyên).
- Không đổi testid, thứ tự DOM hay chuỗi hiển thị hiện có; test hiện có phải xanh.
- AI không commit/push; chủ dự án commit với scope `u2-home-and-cards`.
- `pwsh -File scripts/verify.ps1` không chạy được trong môi trường AI (không có pwsh/dotnet); chạy trực tiếp vitest, eslint, tsc và nói rõ phần chưa chạy.
- Tham chiếu: `functional-spec.md` (FS), `frontend-components.md` (FC) của U2.

## Các bước

### Giai đoạn A – Sẵn sàng và nền CSS

- [ ] **Step 1 – Xác nhận lệnh test theo Unit chạy được:** `pnpm --filter web exec vitest run src/__tests__/u3/pages.test.tsx` (xanh trước khi sửa). Không thêm cấu hình runner. *(mọi FR)*
- [ ] **Step 2 – Keyframe `.reveal` cuối đổi `filter: blur(0)` thành `filter: none`** trong `globals.css`; kiểm `src/__tests__/u1/css.test.ts` vẫn xanh (chỉ so `from` và `to` opacity 1). *(FR5.1; FS Workflow 1)*

### Giai đoạn B – ProjectCard (FR2.3, FR5.1, FR6.1, FR6.2)

- [ ] **Step 3 – Sửa `components/pages/ProjectCard.tsx`:** dùng `MediaPlaceholder variant="cover"` cho ảnh bìa (`image={cover ? { publicPath, alt: pick(cover.alt, locale) ?? '' } : null}`, `priority`); thêm prop `reveal?: boolean` (mặc định `true`) gắn class `reveal`; giữ `h3 > a`, mô tả, `dl.metrics` (≤ 3), `ul.tags`, testid `project-card-<slug>` và `project-link-<slug>`; không render khi `pick(title)` null. *(FR2.3, FR5.1, FR6.1; FS Workflow 4)*
- [ ] **Step 4 – CSS thẻ trong `globals.css`:** `.project-card` hover (viền màu nhấn, nâng 2 px bằng thuộc tính `translate` riêng, bóng nhẹ, tắt nâng khi `prefers-reduced-motion`), `:focus-within` (viền nhấn, không `overflow: hidden` cắt vòng focus), `overflow-wrap: anywhere` cho tên, tag, số liệu; `.project-grid` 1 cột (< 768 px), 2 cột (768–1023 px), 3 cột (≥ 1024 px). *(FR2.3, FR6.2; FS Workflow 4)*
- [ ] **Step 5 – Test thẻ.** `src/__tests__/u2/project-card.test.tsx`: có ảnh bìa (`src`, `alt`, `lazy`/`eager` theo `priority`); không ảnh → khung giữ chỗ; thiếu summary/số liệu/tag; số liệu cắt còn 3; tag đầy đủ; tên không có trong ngôn ngữ → không render; `reveal` mặc định có class, `reveal={false}` không có; truy vấn ảnh bằng `within(card)`. *(FR2.3, FR5.1, FR6.1)*

### Giai đoạn C – Các khối trang chủ (FR1.2–FR1.6)

- [ ] **Step 6 – `MetricsStrip`:** thêm `reveal` lên `<section data-testid="metrics-strip">`; giữ `dl/dt/dd`, h2 `sr-only`, liên kết nguồn. CSS: tách `.metrics-strip` khỏi quy tắc chung `.metrics`, `grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr))`, giá trị monospace, `overflow-wrap: anywhere`; `.metrics` của thẻ giữ `minmax(10rem, 1fr)`. *(FR1.2, FR6.2; FS Workflow 2)*
- [ ] **Step 7 – `ProductionSystem`:** thêm `reveal`; khung viền mảnh nền `card`; chấm trang trí `aria-hidden` (CSS, `--pf-primary` tĩnh, không animation); nút case study là `.button` khi dự án tồn tại, giữ testid `production-case-study`; sơ đồ SVG chuyển lưới 2×2 (`viewBox 0 0 300 130`, hộp 120×44 tại x = 10 và 170, chữ 15, mũi tên ngang ở hàng trên và dưới, mũi tên dọc nối Web → API, `max-width: 20rem`, `role="img"` và `aria-label` giữ nguyên), màu từ `currentColor`/token. *(FR1.3; FS Workflow 3)*
- [ ] **Step 8 – `FeaturedProjects`:** thêm `reveal` lên `<section data-testid="featured-projects">`; thẻ truyền `reveal={false}` và không truyền `priority`; nút "Xem tất cả dự án" là `.button` thứ cấp, giữ testid `all-projects`; trả `null` khi rỗng. *(FR1.4, FR5.1; FS Workflow 4)*
- [ ] **Step 9 – `ExperienceTimeline`:** thêm `reveal`; giữ `ol/li`, h3, thời gian, mô tả, thành tựu; CSS đường dọc và chấm màu nhấn bằng `::before` (không thêm phần tử DOM); `overflow-wrap`. *(FR1.5, FR6.2; FS Workflow 5)*
- [ ] **Step 10 – `SkillGroups`:** thêm `reveal`; mỗi nhóm là `<div className="skill-group">` (thẻ nhỏ) có h3 khi có tên; chip dùng `.tags li`; lưới 1 cột (< 768 px), 2–3 cột (≥ 768 px). *(FR1.6; FS Workflow 6)*
- [ ] **Step 11 – Gỡ CSS cũ không còn dùng** sau khi `grep` xác nhận không còn tham chiếu (trong `globals.css`, test, e2e). *(NFR5)*
- [ ] **Step 12 – Test các khối.** `src/__tests__/u2/home-sections.test.tsx`: mỗi khối có class `reveal` và trả `null` khi rỗng (số liệu, nổi bật, timeline, kỹ năng); `ProductionSystem` có/không dự án case study, chấm `aria-hidden`; `FeaturedProjects` không truyền `priority`, thẻ bên trong không có `reveal`; `SkillGroups` nhóm không tên không có h3; timeline thiếu mô tả/thành tựu; `Hero` không có `reveal`. *(FR1.2–FR1.6, FR5.1, FR6.1)*
- [ ] **Step 13 – Test CSS và SVG.** `src/__tests__/u2/css.test.ts`: `globals.css` có `minmax(9rem, 1fr)` cho `.metrics-strip` và `minmax(10rem` cho `.metrics`, `overflow-wrap: anywhere` cho `.metrics-strip`, `.project-card`, `.tags li`, `.timeline`, `.skill-group`, `filter: none` trong keyframe `to`, khối hover tắt nâng khi `prefers-reduced-motion`, không `url(` ngoài nguồn gốc; kiểm hình học sơ đồ: `fontSize × (278 / viewBoxWidth) ≥ 11` và mọi hộp nằm trong `viewBox`. *(FR1.2, FR1.3, FR6.2, NFR4)*

### Giai đoạn D – E2E và hoàn tất

- [ ] **Step 14 – Thêm `tests/e2e/specs/u2-home-and-cards.spec.ts`:** (a) ở 360 px hai ô số liệu cùng hàng (nếu seed có < 2 số liệu thì thêm ô qua `page.evaluate`); (b) gán tên dự án, nhãn số liệu và tag 80 ký tự tiếng Việt có dấu vào phần tử đã render rồi kiểm `expectNoHorizontalOverflow` ở 360 px, `/` và `/vi`; (c) ca không đặt reduced-motion: cuộn tới `featured-projects` rồi `opacity` về 1; (d) ảnh chụp 360/768/1280 sáng và tối của các khối U2 với `reducedMotion: 'reduce'` (ảnh tham chiếu tạo lần đầu bằng `--update-snapshots`). *(FR1.2, FR5.1, FR6.2, NFR2, NFR6)*
- [ ] **Step 15 – Chạy kiểm thành phần:** vitest theo Unit, `pnpm --filter web lint`, `pnpm --filter web typecheck` (hoặc `tsc --noEmit` nếu typegen đổi `next-env.d.ts`: trả lại tệp về như cũ), `git diff --exit-code -- packages/design-tokens apps/admin`; ghi kết quả thật vào `code-summary.md`. *(NFR5, FR7.2)*
- [ ] **Step 16 – Ghi chú:** comment ngắn trong code cho phần sơ đồ và quyết định `reveal={false}`; không tạo README mới.

## Truy vết yêu cầu → bước

| ID | Bước |
|---|---|
| FR1.2 | 6, 12, 13, 14 |
| FR1.3 | 7, 12, 13 |
| FR1.4 | 8, 12 |
| FR1.5 | 9, 12 |
| FR1.6 | 10, 12 |
| FR2.3 | 3, 4, 5 |
| FR5.1 | 2, 3, 5, 8, 12, 14 |
| FR6.1 | 3, 5, 12 |
| FR6.2 | 4, 6, 9, 13, 14 |

## Sources

- [scope] Workflow-selected scope: feature.
- Unit: `unit-of-work.md` (U2) ở `inception/units-generation/`.
- Functional design: `functional-spec.md`, `frontend-components.md` của U2.
- Requirements: `requirements.md` (FR1.2–FR1.6, FR2.3, FR5.1, FR6.1, FR6.2; NFR1–NFR7).
- Team posture: `team.md` (test-after theo từng tầng, sàn 80% toàn suite).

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
