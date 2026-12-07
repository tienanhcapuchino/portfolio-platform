# Unit Test Instructions – u3-pages-and-states

Phương pháp: **test-after theo từng tầng**. Chiến lược test: Standard.

## Khung test

- Vitest + jsdom + React Testing Library + jest-dom (cấu hình sẵn ở `apps/web/vitest.config.ts`, `src/__tests__/setup.ts`; không thêm runner).
- Playwright (đã có ở `tests/e2e`), dự án `chromium`; axe qua `@axe-core/playwright` đã có.
- Test mới của Unit nằm ở `apps/web/src/__tests__/u3-pages/` (tránh trùng thư mục `u3` có sẵn của dự án gốc) và `tests/e2e/specs/u3-pages-and-states.spec.ts`.

## Lệnh chạy (phạm vi Unit, từ gốc workspace)

Lệnh sẵn sàng trước test đầu tiên:

```bash
pnpm --filter web exec vitest run src/__tests__/u3/pages.test.tsx
```

Test Vitest của Unit:

```bash
pnpm --filter web exec vitest run src/__tests__/u3-pages src/__tests__/u3/pages.test.tsx src/__tests__/u3/components.test.tsx
```

Test E2E của Unit (cần stack đang chạy và `BASE_URL` theo `tests/e2e/playwright.config.ts`):

```bash
pnpm --filter @portfolio/e2e exec playwright test specs/u3-pages-and-states.spec.ts --trace off
```

Kiểm tĩnh phạm vi Unit:

```bash
pnpm --filter web lint
pnpm --filter web exec tsc -p tsconfig.json --noEmit
git diff --exit-code -- packages/design-tokens apps/admin
```

Kiểm toàn repo do chủ dự án chạy ở checkpoint (không chạy được trong môi trường AI: thiếu `pwsh`/`dotnet`):

```bash
pwsh -File scripts/verify.ps1
```

## Mục tiêu độ phủ

- Sàn 80% line coverage cho toàn bộ UI (team.md), ở `apps/web/vitest.config.ts` (`thresholds.lines: 80`), **không bị hạ**. Build and Test kiểm trên toàn suite; một lần chạy theo Unit có thể thoát mã khác 0 chỉ vì ngưỡng khi mọi ca đã xanh, và khi đó được ghi riêng, không tính là test lỗi.
- Mục tiêu riêng: các tệp trang và component U3 sửa (`TagFilter.tsx`, `ErrorPage.tsx`, `projects/page.tsx`, `projects/[slug]/page.tsx`, `cv/page.tsx`, `privacy/page.tsx`) ≥ 80% dòng, kiểm riêng:

```bash
pnpm --filter web exec vitest run src/__tests__/u3-pages src/__tests__/u3/pages.test.tsx --coverage --coverage.include=src/components/pages/TagFilter.tsx --coverage.include=src/components/layout/ErrorPage.tsx --coverage.include='src/app/[[]locale]/**/page.tsx'
```

## Nhóm ca test

| Tệp | Nội dung chính |
|---|---|
| `u3-pages/tag-filter.test.tsx` | không tag, chọn/không chọn, `tag-clear`, mã hóa `?tag=` |
| `u3-pages/projects-pages.test.tsx` | danh sách rỗng/không khớp/có thẻ; chi tiết: `project-back` theo locale, ẩn tag/số liệu/cover khi thiếu, `reading`, không `reveal` |
| `u3-pages/cv-privacy.test.tsx` | CV: `page-header`, `reveal` ở mỗi section, ẩn mục rỗng, không có PDF; Chính sách: `reading`, không `reveal` |
| `u3-pages/error-page.test.tsx` | hai kind, hai liên kết nút theo locale, `unavailable` không liên kết, `app/not-found` không có `nav`/footer |
| `u3-pages/css.test.ts` | chip chọn (`[data-active='true']`, `::before`), `.reading` 44rem, `.page-header` từ 40rem, `overflow-wrap`, không `url(` ngoài nguồn gốc; i18n `project.back` ở EN và VI |
| `e2e/u3-pages-and-states.spec.ts` | lọc bằng chip, liên kết quay lại, chuỗi dài không tràn ngang ở 360 px, axe sáng/tối, ảnh chụp 360/768/1280 |

## Giả lập và dữ liệu

- `next/navigation` giả lập bằng `vi.mock` như test hiện có; không gọi API (fixture tĩnh); MSW đã có sẵn.
- Fixture: dự án đủ dữ liệu; không tag; không số liệu; không cover; tên 80 ký tự tiếng Việt có dấu; hồ sơ CV thiếu summary/education/skills; không có PDF; Chính sách thiếu ngôn ngữ.
- E2E dùng dữ liệu seed cố định của `docker-compose.e2e.yml`; chuỗi dài được gán bằng `page.evaluate`; axe và ảnh chụp chạy với `reducedMotion: 'reduce'`.

## Ghi chú

- Ca e2e và `docker compose up` có thể không chạy được trong môi trường AI; khi đó `code-summary.md` ghi "đã viết, chưa chạy" cùng lý do. Ảnh tham chiếu tạo lần đầu trên image e2e bằng `--update-snapshots`.
