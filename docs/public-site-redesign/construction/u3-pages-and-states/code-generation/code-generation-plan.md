# Code Generation Plan – u3-pages-and-states

## Summary

- Builds: kiểu mới cho danh sách dự án và chip lọc tag, chi tiết dự án (liên kết quay lại, cột đọc), trang CV (header, `reveal`), Chính sách riêng tư (cột đọc) và ba ca lỗi/404, dùng theme, `.reveal`, `.button` của U1 và thẻ/lưới/timeline của U2.
- Touches: `apps/web/src/app/[locale]/{projects/[slug],cv,privacy}/page.tsx`, `components/pages/TagFilter.tsx` (nếu cần), `components/layout/ErrorPage.tsx`, `app/globals.css`, `lib/i18n/{en,vi}.ts` (một khóa `project.back`), test `src/__tests__/u3-pages/*` và một spec Playwright mới.
- Tests: khoảng 25–30 ca vitest (component, chuỗi CSS, i18n) cộng 5 ca Playwright mới (gồm ảnh chụp và axe); sàn 80% line coverage do Build and Test kiểm trên toàn bộ suite.

Không có thực thể, bảng, cột hay thay đổi API/DB: Unit chỉ sửa giao diện `apps/web`. Khóa i18n mới `project.back` do Q2 của Functional Design yêu cầu. Không có mục `## Assumptions` và không có dòng `Adds:`.

## Điều kiện và ràng buộc

- Test-after theo từng tầng (team.md): mỗi bước cài đặt kèm test của chính nó ngay sau đó.
- Không đổi `packages/design-tokens`, `apps/admin`, API, Docker Compose, hạ tầng, `CvAction`/`CvDownloadButton`, `ProjectCard`, `MarkdownContent`, `lib/content/localized.ts`; không thêm dependency; không script mới (CSP không đổi); ảnh chỉ qua `/media/...`.
- Không hạ ngưỡng coverage 80% (`vitest.config.ts` giữ nguyên).
- Không đổi testid hiện có, thứ tự DOM (trừ phần tử thêm ở đầu) hay chuỗi hiển thị hiện có; test hiện có phải xanh.
- AI không commit/push; chủ dự án commit với scope `u3-pages-and-states`.
- `pwsh -File scripts/verify.ps1` không chạy được trong môi trường AI (không có pwsh/dotnet); chạy trực tiếp vitest, eslint, tsc và nói rõ phần chưa chạy.
- Tham chiếu: `functional-spec.md` (FS), `frontend-components.md` (FC) của U3.

## Các bước

### Giai đoạn A – Sẵn sàng

- [x] **Step 1 – Xác nhận lệnh test theo Unit chạy được:** `pnpm --filter web exec vitest run src/__tests__/u3/pages.test.tsx` (xanh trước khi sửa). Không thêm cấu hình runner. *(mọi FR)*

### Giai đoạn B – Chuỗi i18n và chip lọc (FR2.1, FR2.2)

- [x] **Step 2 – Thêm khóa `project.back`** vào `lib/i18n/en.ts` ("Projects") và `lib/i18n/vi.ts` ("Dự án") cùng lúc; không gỡ khóa nào. *(FR2.2; FS Workflow 3, Q2)*
- [x] **Step 3 – Chip lọc trong `globals.css`:** chip chọn (`.tag-filter a[data-active='true']`) nền nhấn nhạt (`color-mix` của `--pf-primary`), viền nhấn, dấu tích `::before` trang trí; chip thường có hover viền nhấn; `tag-clear` vẽ như chip viền (dùng `.tag-filter a` sẵn có; chỉ thêm class ở `TagFilter.tsx` nếu CSS hiện tại không bắt được); `overflow-wrap: anywhere` cho `.tag-filter a`; gỡ kiểu nền đặc cũ. Không đổi DOM/testid. *(FR2.1, FR6.2; FS Workflow 2)*
- [x] **Step 4 – Test chip lọc và i18n.** `src/__tests__/u3-pages/tag-filter.test.tsx`: không tag → `null`; chọn tag → `aria-current`, `data-active`, chữ ẩn "selected" và `tag-clear` hiện; không chọn → không có `tag-clear`; liên kết có `?tag=` mã hóa; `src/__tests__/u3-pages/css.test.ts` (phần chip): chuỗi CSS có `[data-active='true']`, `::before`, `min-height: 2.75rem`; ca i18n: `project.back` có ở EN và VI. *(FR2.1, FR2.2, FR6.2)*

### Giai đoạn C – Danh sách và chi tiết dự án (FR2.1, FR2.2, FR6.1, FR6.2)

- [x] **Step 5 – Danh sách `projects/page.tsx`:** giữ DOM; thông báo `projects-empty` và `projects-none` có class `muted`; thẻ vẫn `priority={index === 0}`. Lưới 1/2/3 cột dùng `.project-grid` của U2 (768/1024 px), không đổi CSS lưới. *(FR2.1, FR6.1; FS Workflow 1)*
- [x] **Step 6 – Chi tiết `projects/[slug]/page.tsx`:** thêm `<a className="back-link" href={localizedPath(locale, '/projects')} data-testid="project-back">{t('project.back')}</a>` ở đầu `<article>`; chỉ render `<ul className="tags">` khi có tag; thêm `className="reading"` cho các `<section>` Markdown; giữ nguyên mọi testid và thứ tự phần còn lại; không `.reveal`. *(FR2.2, FR6.1; FS Workflow 3)*
- [x] **Step 7 – CSS chi tiết dự án trong `globals.css`:** `.back-link` (mũi tên `::before` trang trí, `min-height: 2.75rem`, `margin-bottom`), `.reading { max-width: 44rem }`, `overflow-wrap: anywhere` cho `.page h1`, khối mã và bảng cuộn trong chính khối (kiểm `.code-block pre`/`.table-scroll` đã có `overflow-x: auto`). *(FR2.2, FR6.2; FS Workflow 3, 7)*
- [x] **Step 8 – Test danh sách và chi tiết.** `src/__tests__/u3-pages/projects-pages.test.tsx`: danh sách rỗng, lọc không khớp (`projects-none`), lưới có thẻ khi có dữ liệu; chi tiết có `project-back` với href theo locale (EN và VI), `ul.tags` ẩn khi không tag, ẩn khối số liệu khi rỗng, không cover thì không `img.project-cover`, các `<section>` Markdown có class `reading`, không có `reveal`; `css.test.ts` (phần chi tiết): `.reading` `max-width: 44rem`, `overflow-wrap: anywhere` cho `.page h1`. *(FR2.1, FR2.2, FR6.1, FR6.2)*

### Giai đoạn D – CV và Chính sách (FR4.1, FR4.2, FR5.1, FR6.1, FR6.2)

- [x] **Step 9 – Trang CV `cv/page.tsx`:** bọc `h1`, `p.muted` (chỉ khi có tên) và `CvAction` (`testId="cv-page-download"`) trong `<header className="page-header">`; thêm `reveal` vào class của mỗi `<section>` (Summary, Experience, Education, Skills); giữ `aria-labelledby`, `.timeline` và `.tags`. *(FR4.1, FR5.1, FR6.1; FS Workflow 4)*
- [x] **Step 10 – Trang Chính sách `privacy/page.tsx`:** bọc `MarkdownContent` trong `<div className="reading">`; giữ h1 và dòng cập nhật; không `reveal`. *(FR4.2; FS Workflow 5)*
- [x] **Step 11 – CSS CV và Chính sách trong `globals.css`:** `.page-header` (xếp dọc dưới 640 px, lưới `1fr auto` từ 640 px, `align-items: center`), `.page-header .cv-download { margin-top: 0 }`, nút đầy chiều ngang dưới 640 px và `auto` từ 640 px; kiểm `.timeline` và `.tags` vẫn đúng ở CV. *(FR4.1, FR6.2; FS Workflow 4, 7)*
- [x] **Step 12 – Test CV và Chính sách.** `src/__tests__/u3-pages/cv-privacy.test.tsx`: CV đủ dữ liệu có `header.page-header` chứa h1 và nút; mỗi `<section>` có `reveal`; thiếu summary/education/skills thì ẩn mục; không có tên thì không render `p.muted`; không có PDF thì `cv-page-download-none`; Chính sách có `div.reading` và không `reveal`; `css.test.ts` (phần CV): `.page-header` grid từ `40rem`. *(FR4.1, FR4.2, FR5.1, FR6.1)*

### Giai đoạn E – Trang lỗi và 404 (FR3.6)

- [x] **Step 13 – `ErrorPage.tsx` và CSS:** thêm class `button` (chính) cho `not-found-home` và `button button-secondary` cho `not-found-projects`; `ul` thành hàng nút (`flex`, `gap`, xuống dòng, nút đầy ngang dưới 640 px); `.error-code` monospace lớn màu nhấn; không `reveal`; giữ DOM/testid và `h1` duy nhất; ca `unavailable` không thêm hành động. *(FR3.6; FS Workflow 6)*
- [x] **Step 14 – Test trang lỗi.** `src/__tests__/u3-pages/error-page.test.tsx`: `not-found` có h1, hai liên kết đúng href theo locale (EN và VI) với class nút; `unavailable` không có liên kết; `app/not-found.tsx` render `ErrorPage` trong `main#content` không có `nav` hay footer; mã lỗi `aria-hidden`. *(FR3.6)*

### Giai đoạn F – E2E và hoàn tất

- [x] **Step 15 – Thêm `tests/e2e/specs/u3-pages-and-states.spec.ts`:** (a) chip lọc: bấm chip rồi thấy `aria-current` và `tag-clear` (chạy thật); (b) chi tiết dự án có `project-back` dẫn về danh sách; (c) gán chuỗi 80 ký tự tiếng Việt có dấu vào tên dự án, tag và tiêu đề rồi kiểm `expectNoHorizontalOverflow` ở 360 px (danh sách, chi tiết, CV); (d) axe không lỗi nghiêm trọng ở các trang danh sách, chi tiết, CV, Chính sách, 404, sáng và tối, `reducedMotion: 'reduce'`; (e) ảnh chụp 360/768/1280 sáng và tối của các màn hình 2 đến 6 (ảnh tham chiếu tạo lần đầu bằng `--update-snapshots`). *(FR2.1, FR2.2, FR3.6, FR4.1, FR4.2, FR6.2, NFR2, NFR3, NFR6)*
- [x] **Step 16 – Cập nhật test hiện có nếu cần:** `grep` các test kiểm `ul.tags` rỗng, class cũ của `tag-filter`/`error-page` trong `__tests__/u3/*` và `tests/e2e/specs/u3-public-site.spec.ts`; sửa phần bị ảnh hưởng và ghi vào `code-summary.md`. *(NFR5)*
- [x] **Step 17 – Gỡ CSS cũ không còn dùng** (nền đặc chip chọn) sau khi `grep` xác nhận không còn tham chiếu. *(NFR5)*
- [x] **Step 18 – Chạy kiểm thành phần:** vitest theo Unit, `pnpm --filter web lint`, `pnpm --filter web exec tsc -p tsconfig.json --noEmit`, `git diff --exit-code -- packages/design-tokens apps/admin`; ghi kết quả thật vào `code-summary.md`; trả `next-env.d.ts` về như cũ nếu bị đổi. *(NFR5, FR7.2)*
- [x] **Step 19 – Ghi chú:** comment ngắn trong code cho `reading`, `page-header` và dấu tích chip; không tạo README mới.

## Truy vết yêu cầu → bước

| ID | Bước |
|---|---|
| FR2.1 | 3, 4, 5, 8, 15 |
| FR2.2 | 2, 4, 6, 7, 8, 15 |
| FR3.6 | 13, 14, 15 |
| FR4.1 | 9, 11, 12, 15 |
| FR4.2 | 10, 12, 15 |
| FR6.1 | 5, 6, 8, 9, 12 |
| FR6.2 | 3, 7, 8, 11, 15 |

## Sources

- [scope] Workflow-selected scope: feature.
- Unit: `unit-of-work.md` (U3) ở `inception/units-generation/`.
- Functional design: `functional-spec.md`, `frontend-components.md` của U3.
- Requirements: `requirements.md` (FR2.1, FR2.2, FR3.6, FR4.1, FR4.2, FR6.1, FR6.2; NFR1–NFR7).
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
