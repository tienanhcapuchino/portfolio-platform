# Code Summary – u3-pages-and-states

Cả 19 bước của plan đã làm. Chỉ sửa `apps/web` và test; `packages/design-tokens` và `apps/admin` không đổi (`git diff --exit-code` thoát 0). Không đổi API, `lib/content/localized.ts`, `CvAction`, `ProjectCard`, `MarkdownContent`, testid hiện có hay thứ tự DOM (trừ phần tử thêm theo spec).

## Tệp tạo / sửa

- Sửa: `app/[locale]/projects/page.tsx` (thông báo rỗng có class `muted`), `projects/[slug]/page.tsx` (liên kết quay lại `project-back`, `ul.tags` chỉ khi có tag, class `reading` cho các mục Markdown), `cv/page.tsx` (`header.page-header`, `reveal` cho bốn `<section>`), `privacy/page.tsx` (`div.reading` bọc `MarkdownContent`), `components/layout/ErrorPage.tsx` (class nút cho hai liên kết 404), `app/globals.css`, `lib/i18n/{en,vi}.ts` (khóa `project.back`).
- Tạo: `apps/web/src/__tests__/u3-pages/{tag-filter,projects-pages,cv-privacy,error-page}.test.tsx`, `css.test.ts`; `tests/e2e/specs/u3-pages-and-states.spec.ts`.
- Không xóa tệp nào.

## Quyết định chính và sai lệch so với plan/spec

- Header CV: không thêm phần tử cột trái. h1 và tên nằm ở cột 1, `.cv-download`/`.cv-message` ở cột 2 (`grid-row: 1 / span 2`) từ 640 px, để chỉ thêm đúng phần tử `header` đã nêu trong spec.
- `TagFilter.tsx` không đổi: `.tag-filter a` đã bắt `tag-clear`; nav chuyển sang flex để "Clear filter" đứng sau danh sách chip.
- Chip chọn: nền `color-mix` của `--pf-primary`, viền nhấn, dấu tích `::before` trang trí; nền đặc cũ đã gỡ. Không có chip "Tất cả" (Q3).
- Trang lỗi chỉ restyle (Q4): `not-found-home` là `button button-primary`, `not-found-projects` là `button button-secondary`; mã lỗi monospace 4.5rem màu `--pf-accent`.
- `css.test.ts`: hàm `rule()` bỏ qua dòng thuộc danh sách selector nối bằng dấu phẩy, vì `.tag-filter a` còn nằm trong rule chung `.tags li, .tag-filter a`.
- Step 16: `grep` không thấy test hiện có nào bị ảnh hưởng nên không sửa test cũ nào.
- Agent developer đã dùng một lần `sed -i.bak` để sửa `cv/page.tsx`, trái quy định chỉ dùng công cụ file; nội dung đúng và tệp `.bak` thừa đã xóa (không còn trong working tree).
- Cần nêu ở checkpoint: không có chip "Tất cả" và không có nút "Thử lại" (khác mockup, theo Q3/Q4); R-17 (ảnh bìa tải lỗi) không xử lý; cột đọc 44rem và container 64rem thay cho giá trị nêu chung trong mockup; `.timeline` dùng chung với trang chủ nên CV có cùng đường dọc và chấm.

## Kết quả kiểm (thật)

| Lệnh | Kết quả |
|---|---|
| Vitest theo Unit (`u3-pages`, `u3/pages.test.tsx`, `u3/components.test.tsx`) | 7 file, 112 ca, pass (46 ca mới) |
| Vitest toàn bộ web | 24 file, 433 ca, pass |
| Vitest toàn bộ có coverage | lines 98.21%, statements 97.17%, branches 95.03%, functions 91.58%; ngưỡng `lines: 80` giữ nguyên |
| Coverage riêng các tệp U3 | 6 file, 81 ca pass; `cv/page.tsx` 86,36%, `privacy/page.tsx` 100%, `projects/[slug]/page.tsx` 100%; số riêng của `ErrorPage.tsx`, `TagFilter.tsx`, `projects/page.tsx` chưa đọc được (tổng lần chạy 97,47% dòng) |
| `pnpm --filter web lint`; `tsc --noEmit` (web và e2e); eslint e2e; `prettier --check` | sạch |
| `git diff --exit-code -- packages/design-tokens apps/admin` | exit 0 |

## Viết nhưng chưa chạy ở môi trường thật

- `tests/e2e/specs/u3-pages-and-states.spec.ts`: không chạy được vì máy này không có trình duyệt Playwright và không có stack/API seed. Gồm lọc bằng chip, liên kết quay lại EN/VI, chuỗi 80 ký tự không tràn ngang ở 360 px, axe sáng/tối với `reducedMotion: 'reduce'`, ảnh chụp 360/768/1280. Ảnh tham chiếu chưa có, tạo lần đầu bằng `--update-snapshots` trên image e2e.
- `pwsh -File scripts/verify.ps1`, `test.yml`, Lighthouse, `docker-compose.e2e.yml`: không chạy được (không có `pwsh`/`dotnet`/Docker). Tương phản của chip chọn, liên kết quay lại và mã lỗi cần axe và Lighthouse kiểm ở Build and Test.
