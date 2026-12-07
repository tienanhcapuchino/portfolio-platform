# Unit Test Instructions – u1-theme-dock-hero

Phương pháp: **test-after theo từng tầng** (cài tầng, rồi viết và chạy test của tầng đó). Chiến lược test: Standard (5–8 ca mỗi component quan trọng, cộng ca biên).

## Khung test

- Vitest 5 + jsdom + React Testing Library + jest-dom (đã cấu hình ở `apps/web/vitest.config.ts` và `src/__tests__/setup.ts`; không thêm runner).
- Playwright (đã có ở `tests/e2e`), dự án `chromium`, chạy trên stack `docker compose` cục bộ (không có Cloudflare Access).
- Tệp test mới của Unit nằm ở `apps/web/src/__tests__/u1/` và `tests/e2e/specs/u1-theme-dock-hero.spec.ts`.

## Lệnh chạy (chỉ trong phạm vi Unit này, chạy từ gốc workspace)

Lệnh sẵn sàng trước test đầu tiên:

```bash
pnpm --filter web exec vitest run src/__tests__/u3/components.test.tsx
```

Test Vitest của Unit (không đo coverage):

```bash
pnpm --filter web exec vitest run src/__tests__/u1 src/__tests__/u3/components.test.tsx src/__tests__/u3/pages.test.tsx
```

Test E2E của Unit (cần stack đang chạy và biến `BASE_URL` theo `tests/e2e/playwright.config.ts`):

```bash
pnpm --filter e2e exec playwright test specs/u1-theme-dock-hero.spec.ts specs/u3-public-site.spec.ts specs/skeleton.spec.ts --trace off
```

Kiểm tĩnh phạm vi Unit:

```bash
pnpm --filter web lint
pnpm --filter web typecheck
git diff --exit-code -- packages/design-tokens apps/admin
```

Kiểm tra toàn repo (do chủ dự án chạy ở checkpoint; không chạy được trong môi trường AI vì thiếu `pwsh`/`dotnet`):

```bash
pwsh -File scripts/verify.ps1
```

## Mục tiêu độ phủ

- Sàn 80% line coverage cho toàn bộ UI (team.md). Ngưỡng này nằm ở `apps/web/vitest.config.ts` (`thresholds.lines: 80`) và **không bị hạ**. Build and Test kiểm nó trên toàn bộ suite; một lần chạy theo Unit có thể thoát mã khác 0 chỉ vì ngưỡng trong khi mọi ca đã xanh, và khi đó được ghi riêng với kết quả test chứ không tính là test lỗi.
- Mục tiêu riêng của Unit: các tệp mới (`DockNav.tsx`, `dock-script.ts`, `MediaPlaceholder.tsx`) và phần đã sửa của `SiteHeader.tsx`, `HomeSections.tsx` (Hero) ≥ 80% dòng; kiểm riêng bằng:

```bash
pnpm --filter web exec vitest run src/__tests__/u1 --coverage --coverage.include=src/components/layout/DockNav.tsx --coverage.include=src/components/layout/dock-script.ts --coverage.include=src/components/pages/MediaPlaceholder.tsx
```

## Nhóm ca test

| Tệp | Nội dung chính |
|---|---|
| `u1/theme.test.ts` | tương phản WCAG các cặp chính ở sáng/tối, ba chỗ ghi đè, biến mới, không sửa token/admin |
| `u1/css.test.ts` | `.reveal` trong `@supports`, `animation-range`, reduced-motion, không `url(` ngoài nguồn gốc, nền lưới chấm |
| `u1/media-placeholder.test.tsx` | có ảnh, avatar/cover thiếu ảnh, chữ cái đầu có dấu, tên rỗng, `?` |
| `u1/dock.test.tsx` | tổ hợp cờ, không Blog, `brand`, landmark, công cụ, `items` rỗng |
| `u1/dock-script.test.ts` | chuỗi cuộn, `focusin`, reduced-motion, tìm dock trễ, thiếu API |
| `u1/hero.test.tsx` | các trạng thái dữ liệu của Hero, h1 duy nhất, nút theo cờ, tên dài |
| `u3/components.test.tsx` | ca `DockNav` thay ca menu; giữ `navItems`, `SkipLink`, footer |
| `e2e/u1-theme-dock-hero.spec.ts` | bố cục dock 360 px, tự ẩn, footer bấm được, không cuộn ngang, `.reveal`, ảnh chụp |

## Giả lập (mocking)

- `next/navigation` (`usePathname`) giả lập bằng `vi.mock` như các test hiện có.
- `DOCK_SCRIPT`: chạy bằng `new Function`/`eval` trong jsdom; `scrollY`, `innerHeight`, `scrollHeight` gán qua `Object.defineProperty`; `matchMedia` là hàm giả có thể phát sự kiện `change`.
- Dữ liệu hồ sơ dùng fixture tĩnh (không gọi API); MSW đã có sẵn cho test client hiện hữu.
- Tương phản WCAG tính bằng hàm thuần trong test (không thêm thư viện).

## Dữ liệu test

- Fixture hồ sơ: đủ dữ liệu; thiếu avatar; thiếu headline/summary; thiếu GitHub/LinkedIn; `profile = null`; tên dài có dấu (ví dụ chuỗi 80 ký tự tiếng Việt).
- E2E dùng dữ liệu seed cố định của `docker-compose.e2e.yml`; ảnh chụp chạy với `reducedMotion: 'reduce'` và tham chiếu ảnh nằm cạnh spec.

## Ghi chú

- Ca e2e và `docker compose up` có thể không chạy được trong môi trường AI (thiếu Docker); khi đó `code-summary.md` ghi rõ "đã viết, chưa chạy" và lý do.
