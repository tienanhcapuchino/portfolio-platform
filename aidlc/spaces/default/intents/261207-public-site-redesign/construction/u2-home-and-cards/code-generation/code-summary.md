# Code Summary – u2-home-and-cards

Cả 16 bước của plan đã làm. Chỉ sửa `apps/web` và test; `packages/design-tokens` và `apps/admin` không đổi (`git diff --exit-code` thoát 0). Không đổi API, i18n, `lib/content/localized.ts`, testid hay thứ tự DOM.

## Tệp tạo / sửa

- Sửa: `apps/web/src/app/globals.css`, `components/pages/HomeSections.tsx`, `components/pages/ProjectCard.tsx`.
- Tạo: test `apps/web/src/__tests__/u2/{project-card,home-sections,css,diagram}.test.ts(x)`; `tests/e2e/specs/u2-home-and-cards.spec.ts`.
- Không xóa tệp nào.

## Quyết định chính và sai lệch so với plan/spec

- Chấm trang trí của khối production là `<span class="production-dot" aria-hidden="true">` trong h2, không phải pseudo-element (Step 7 ghi CSS thuần), vì tiêu chí FR1.3 yêu cầu `aria-hidden` mà pseudo-element không gắn được thuộc tính; tên h2 không đổi (có test).
- Nút "Xem tất cả dự án" dùng `button button-secondary featured-all`, không thêm thẻ bọc; căn phải từ 640 px, đầy chiều ngang ở 360 px.
- Nhóm kỹ năng: section `skills reveal` là lưới (1 cột < 768 px, 2 cột từ 768 px, 3 cột từ 1024 px), h2 trải toàn hàng, không thêm thẻ bọc.
- Test hình học sơ đồ SVG nằm ở `u2/diagram.test.tsx` (jsdom), không ở `css.test.ts` (node): chữ ≥ 11 px ở 278 px và 262 px, hộp nằm trong `viewBox`.
- Ca e2e `.reveal`: Chrome báo `blur(0px)` thay vì `none` ở điểm cuối dải animation, nên ca chấp nhận cả hai (như ca của U1) và kiểm thêm `featured-projects` không chứa `.reveal` lồng. Keyframe vẫn là `filter: none` đúng plan.
- Lưới dự án đổi từ `auto-fill minmax(18rem)` sang cột cố định 1/2/3 theo spec; thẻ có `overflow-wrap: anywhere`, `min-width: 0`, nâng bằng `translate` riêng và tắt nâng khi reduced-motion, không dùng `overflow: hidden`.
- `.metrics-strip` tách khỏi `.metrics`: `minmax(9rem, 1fr)` cho thanh số liệu, thẻ giữ `minmax(10rem, 1fr)`.
- `.timeline` dùng chung với trang CV (U3) nên đường dọc và chấm áp dụng cả ở đó; không đổi DOM hay test.
- `.project-cover` giữ lại vì trang chi tiết dự án còn dùng; `ProjectCard` dùng `.media-cover` của U1.
- Cần nêu ở checkpoint: lưới số liệu tối đa 3 ô (không phải 4 như wireframe, do `METRICS_LIMIT`); container `.site-main` giữ 64rem; R-17 (ảnh bìa tải lỗi) không xử lý.

## Kết quả kiểm (thật)

| Lệnh | Kết quả |
|---|---|
| Vitest theo Unit (`u2`, `u1/css.test.ts`, `u3/pages.test.tsx`) | 6 file, 109 ca, pass |
| Vitest toàn bộ web có coverage | 19 file, 387 ca, pass; line coverage 98.21% (ngưỡng 80% giữ nguyên) |
| `HomeSections.tsx` | 100% dòng; `ProjectCard.tsx` chưa đọc số riêng, chưa chạy lệnh coverage riêng của hai tệp |
| `pnpm --filter web lint`; `tsc --noEmit` (web và e2e); eslint e2e; `prettier --check` | sạch |
| `git diff --exit-code -- packages/design-tokens apps/admin` | exit 0 |
| Playwright trên dev server + API giả, Chromium | 4 ca không phải ảnh chụp pass; 6 ca ảnh chụp chạy với `--update-snapshots` (ảnh sinh ra đã xóa) |

## Viết nhưng chưa chạy ở môi trường thật

- Ảnh chụp e2e: chưa có ảnh tham chiếu, chưa so sánh; tạo lần đầu bằng `--update-snapshots` trên image e2e.
- Axe, Lighthouse, `test.yml`, `pwsh -File scripts/verify.ps1`, `docker-compose.e2e.yml`: container không có `pwsh`/`dotnet`/Docker. Rủi ro tương phản của `.reveal` (Workflow 1 mục 5) cần Lighthouse kiểm ở Build and Test.
- Playwright chạy trên Chromium với dev server, không phải image deploy.
