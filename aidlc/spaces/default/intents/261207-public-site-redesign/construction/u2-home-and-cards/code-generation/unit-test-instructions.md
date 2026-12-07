# Unit Test Instructions – u2-home-and-cards

Phương pháp: **test-after theo từng tầng**. Chiến lược test: Standard.

## Khung test

- Vitest + jsdom + React Testing Library + jest-dom (cấu hình sẵn ở `apps/web/vitest.config.ts`, `src/__tests__/setup.ts`; không thêm runner).
- Playwright (đã có ở `tests/e2e`), dự án `chromium`.
- Test mới của Unit nằm ở `apps/web/src/__tests__/u2/` và `tests/e2e/specs/u2-home-and-cards.spec.ts`.

## Lệnh chạy (phạm vi Unit, từ gốc workspace)

Lệnh sẵn sàng trước test đầu tiên:

```bash
pnpm --filter web exec vitest run src/__tests__/u3/pages.test.tsx
```

Test Vitest của Unit:

```bash
pnpm --filter web exec vitest run src/__tests__/u2 src/__tests__/u1/css.test.ts src/__tests__/u3/pages.test.tsx
```

Test E2E của Unit (cần stack đang chạy và `BASE_URL` theo `tests/e2e/playwright.config.ts`):

```bash
pnpm --filter @portfolio/e2e exec playwright test specs/u2-home-and-cards.spec.ts --trace off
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
- Mục tiêu riêng: `ProjectCard.tsx` và phần đã sửa của `HomeSections.tsx` ≥ 80% dòng, kiểm riêng:

```bash
pnpm --filter web exec vitest run src/__tests__/u2 src/__tests__/u3/pages.test.tsx --coverage --coverage.include=src/components/pages/ProjectCard.tsx --coverage.include=src/components/pages/HomeSections.tsx
```

## Nhóm ca test

| Tệp | Nội dung chính |
|---|---|
| `u2/project-card.test.tsx` | ảnh bìa/khung giữ chỗ, lazy/eager, thiếu summary/số liệu/tag, `reveal` mặc định và `reveal={false}`, tên không có trong ngôn ngữ |
| `u2/home-sections.test.tsx` | từng khối: `reveal`, ẩn khi rỗng, production có/không case study, kỹ năng nhóm không tên, timeline thiếu dòng, hero không có `reveal` |
| `u2/css.test.ts` | `minmax(9rem` / `minmax(10rem`, `overflow-wrap`, `filter: none`, reduced-motion cho hover, không `url(` ngoài nguồn gốc, hình học sơ đồ SVG |
| `e2e/u2-home-and-cards.spec.ts` | 2 ô số liệu cùng hàng ở 360 px, chuỗi dài không tràn ngang, `.reveal` chạy khi không giảm chuyển động, ảnh chụp |

## Giả lập và dữ liệu

- `next/navigation` giả lập bằng `vi.mock` như test hiện có; không gọi API (fixture tĩnh); MSW đã có sẵn.
- Fixture: dự án đủ dữ liệu; thiếu cover; thiếu summary; không số liệu; > 3 số liệu; không tag; tên 80 ký tự tiếng Việt có dấu; danh sách nổi bật rỗng; timeline rỗng; kỹ năng nhóm không tên.
- E2E dùng dữ liệu seed cố định của `docker-compose.e2e.yml`; chuỗi dài được gán bằng `page.evaluate`; ảnh chụp chạy với `reducedMotion: 'reduce'`.

## Ghi chú

- Ca e2e và `docker compose up` có thể không chạy được trong môi trường AI; khi đó `code-summary.md` ghi "đã viết, chưa chạy" cùng lý do.
