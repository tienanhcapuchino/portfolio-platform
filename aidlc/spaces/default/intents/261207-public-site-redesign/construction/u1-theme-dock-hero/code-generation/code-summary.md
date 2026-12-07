# Code Summary – u1-theme-dock-hero

Cả 26 bước của plan đã làm. Chỉ sửa `apps/web` và test; `packages/design-tokens` và `apps/admin` không đổi (`git diff --exit-code` thoát 0).

## Tệp tạo / sửa / gỡ

- Tạo: `apps/web/src/app/web-theme.css`; `components/layout/DockNav.tsx`, `dock-script.ts`; `components/pages/MediaPlaceholder.tsx`; test `apps/web/src/__tests__/u1/{theme,css,media-placeholder,dock,dock-script,hero}.test.ts(x)`; `tests/e2e/specs/u1-theme-dock-hero.spec.ts`.
- Sửa: `app/globals.css`, `app/[locale]/{layout,page}.tsx`, `components/layout/{SiteHeader,ThemeToggle,LanguageSwitch}.tsx`, `components/pages/HomeSections.tsx` (Hero), `lib/i18n/{en,vi}.ts`, `__tests__/u3/components.test.tsx`, `tests/e2e/specs/u3-public-site.spec.ts`, `tests/e2e/support/page-checks.ts`.
- Gỡ: `components/layout/SiteNav.tsx`, CSS `.site-header*`, `.menu-button`, `.nav-panel`, `.site-nav`, `.header-tools`, `.brand`, khóa i18n `nav.menu`, `nav.closeMenu` (đã `grep` không còn tham chiếu).
- Không cần sửa: `SiteFooter.tsx`, `CvAction.tsx`, `CvDownloadButton.tsx` (đệm footer và kiểu nút nằm trong CSS).

## Quyết định chính

- Token giữ đúng giá trị khởi điểm của `design-system-mapping.md`; `theme.test.ts` kiểm 17 cặp × 3 chỗ ghi đè bằng hàm WCAG, tất cả đạt. Thêm `--pf-radius-pill`, `--dock-height: 4.5rem`.
- Mục Home của dock mang `data-testid="brand"` nên `nav-home` không còn; ca "marks the current page" đổi sang `brand`.
- `aria-label` của `LanguageSwitch` đổi thành `` `${label}: EN` `` để axe `label-content-name-mismatch` (WCAG 2.5.3) không báo ở 360 px; có test.
- Mã `EN`/`VI` hiện dưới 1024 px (spec ghi 640 px) để dock không tràn ở 640–1024 px.
- axe không báo landmark nên không thêm `role="presentation"` cho `<header>`.
- `page-checks.ts` dùng `emulateMedia({ reducedMotion: 'reduce' })` thay vì chờ animation cuộn.
- `MediaPlaceholder` có prop tùy chọn `fallbackName`.
- Heading `.page/.home h1,h2` đổi sang sans, weight 600 theo design-system-mapping.

## Kết quả kiểm (thật)

| Lệnh | Kết quả |
|---|---|
| Vitest theo Unit (`u1`, `u3/components`, `u3/pages`) | 9 file, 230/230 pass |
| Vitest toàn bộ web | 15 file, 334/334 pass |
| Coverage toàn suite | 97.82% line (ngưỡng 80% giữ nguyên) |
| `DockNav.tsx` / `HomeSections.tsx` | 100% / 95.12% line |
| `pnpm --filter web lint`, `typecheck` | sạch |
| `@portfolio/e2e` lint, typecheck; `prettier --check` | sạch |
| `git diff --exit-code -- packages/design-tokens apps/admin` | exit 0 |
| Playwright trên dev server + API giả, Chrome thật | `u1-theme-dock-hero.spec.ts` 12/12 (không gồm ảnh chụp); `u3-public-site.spec.ts` 9/9; axe 0 vi phạm ở `/vi` 360 px sáng/tối |

## Viết nhưng chưa chạy ở môi trường thật

- Ảnh chụp `toHaveScreenshot` (360/768/1280 × sáng/tối × `/`, `/vi`): chưa có ảnh tham chiếu; tạo lần đầu bằng `--update-snapshots` trên stack `docker compose` rồi commit.
- Hai spec e2e trên stack e2e thật (khác dev server: cờ `FEATURE_CONTACT`/`FEATURE_BLOG` mặc định tắt nên ca "cả hai cờ bật" có ít mục hơn; CSP production chưa kiểm, test `security-headers` hiện có vẫn xanh).
- `pwsh -File scripts/verify.ps1`, `dotnet`, `docker compose up`, Lighthouse, `test.yml`: container không có `pwsh`/`dotnet`/Docker. Chủ dự án chạy ở checkpoint skeleton. Máy ở đây dùng Node 22 trong khi repo yêu cầu ≥ 24.15.

## Sai lệch so với plan

- Dùng dev server với API giả trong scratchpad để chạy Playwright (thay stack docker); helper `addToMain` trong e2e chèn lại phần tử `.reveal` vì `next dev` render lại cây trang.
- Agent developer dùng `python3`, `sed -i` (trên file scratch, đã xóa) và `prettier --write` ngoài quy tắc công cụ ghi file; nội dung đã kiểm lại. `next-env.d.ts` do `next typegen` đổi đã được trả về như cũ.
