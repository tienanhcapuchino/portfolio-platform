# Functional Spec – u3-pages-and-states

Unit loại `ui`, sửa `apps/web`. Không có thực thể hay quy tắc nghiệp vụ mới: dữ liệu (dự án, hồ sơ, CV, trang Chính sách) vẫn đến từ API qua `lib/api/content.ts` và các hàm trong `lib/content/localized.ts` (`projectsFor`, `distinctTags`, `labelledMetrics`, `experiencesOf`, `skillGroupsOf`, `pick`), không đổi; logic lọc theo `?tag=`, lấy dữ liệu, ISR, SEO và `CvDownloadButton` giữ nguyên. Tài liệu này là nguồn chuẩn cho trạng thái hiển thị và tiêu chí đạt của Unit; cấu trúc component nằm ở `frontend-components.md`. [Q1–Q6]

## Phạm vi

Làm lại danh sách dự án và `TagFilter`, chi tiết dự án, trang CV, trang Chính sách riêng tư và ba ca lỗi/404 (`ErrorPage`), dùng theme, `.reveal`, `MediaPlaceholder`, `.button` của U1 và `ProjectCard`, lưới dự án, `.timeline`, `.tags` của U2. Không gồm: hero, dock, footer, `CvAction`/`CvDownloadButton` và kiểu `.button` (U1, U3 chỉ đặt `CvAction` vào trang CV, không sửa logic); trang chủ và thẻ dự án (U2). Thêm hai thứ nhỏ: một khóa i18n (`project.back`, EN và VI cùng lúc) và một phần tử bọc ở đầu trang CV. Không đổi testid hiện có, không đổi thứ tự DOM của các phần còn lại.

## Workflow 1 – Danh sách dự án (FR2.1, FR6.1, FR6.2)

1. Thứ tự DOM giữ nguyên: `h1` → `TagFilter` (nếu có tag) → lưới thẻ hoặc thông báo rỗng. `<div class="page" data-testid="projects-page">` không đổi.
2. Lưới dùng `.project-grid` của U2 (1 cột < 768 px, 2 cột từ 768 px, 3 cột từ 1024 px, đúng `@media (min-width: 48rem)` và `64rem` của U2) với `ProjectCard` mặc định `reveal` (không có cha `.reveal`); thẻ đầu tiên giữ `priority` (ảnh `eager`) như hiện nay. [Q6]
3. Trạng thái dữ liệu:

| Trạng thái | Hiển thị |
|---|---|
| Không có dự án (`all` rỗng) | h1 và `TagFilter` (rỗng nên `null`) vẫn hiện; `projects-empty` là đoạn thông báo restyle theo kiểu `.muted`, không khung |
| Có dự án nhưng tag đang chọn không khớp | h1 và bộ lọc hiện; `projects-none` là đoạn thông báo; liên kết "Clear filter" của bộ lọc còn đó để thoát |
| API lỗi (`getProjects` không `ok`) | hành vi hiện tại: coi như danh sách rỗng, không đổi |
| Tên, mô tả hoặc tag dài, tiếng Việt có dấu | tự xuống dòng ở thẻ (`overflow-wrap: anywhere` của U2), không tràn ngang |

## Workflow 2 – Chip lọc tag (FR2.1) [Q3]

1. Giữ nguyên DOM, thuộc tính và testid: `<nav class="tag-filter" data-testid="tag-filter">` → `ul.tags` → `li > a[data-testid="tag-<tag>"]` (`aria-current="true"` và `data-active` khi đang chọn, kèm `<span class="sr-only"> (selected)</span>`); liên kết `tag-clear` chỉ hiện khi có tag đang chọn.
2. Chip thường: viền mảnh, nền trong suốt, chữ thường; vùng bấm cao ≥ 44 px (đã có `min-height: 2.75rem`); hover đổi viền sang màu nhấn.
3. Chip đang chọn: nền màu nhấn nhạt (`color-mix` của `--pf-primary` trên `--pf-background`), viền màu nhấn và dấu tích `✓` đặt trước chữ bằng pseudo-element `::before` (trang trí, không đọc; trạng thái được đọc qua `aria-current` và chữ ẩn "selected"). Trạng thái chọn không chỉ dựa vào màu: có dấu tích và viền đậm hơn. Thay kiểu "nền đặc `--pf-primary`" hiện có.
4. Liên kết "Clear filter" (`tag-clear`) vẽ như một chip viền (cùng kích cỡ, vùng bấm ≥ 44 px), đứng sau danh sách chip. Không thêm chip "Tất cả". Chữ vẫn là `projects.filter.clear`.
5. Vòng focus thấy được ở sáng và tối; tag dài xuống dòng trong chip (`overflow-wrap: anywhere`, `min-width: 0`).
6. Không có JavaScript: bộ lọc là liên kết thường nên dùng được; không thêm script.

## Workflow 3 – Chi tiết dự án (FR2.2, FR6.1, FR6.2) [Q1, Q2, Q6]

1. Thứ tự DOM của `<article class="page project" data-testid="project-page">`: **liên kết quay lại (mới)** → `h1` → `p.lead` (nếu có summary) → `ul.tags` (có tag) → ảnh bìa (có `cover`) → khối số liệu (có số liệu) → `.project-links` (repo, demo) → mục lục `nav.toc` (khi ≥ 2 mục) → các `<section>` Markdown. Chỉ phần đầu là thêm; mọi thứ khác giữ thứ tự và testid.
2. Liên kết quay lại: `<a class="back-link" href={localizedPath(locale, '/projects')} data-testid="project-back">` với chữ `t('project.back')` ("Projects" / "Dự án"), kèm mũi tên trang trí `aria-hidden` ở đầu (CSS `::before`, không phải ký tự trong chữ); vùng bấm ≥ 44 px.
3. Hàng đầu (h1, lead, tag, ảnh bìa, số liệu, nút, mục lục) dùng chiều rộng chung của `.page`. Các `<section>` Markdown của chi tiết dự án dùng cột đọc hẹp: `max-width: 44rem` (khoảng 70 ký tự), căn trái trong container; khối mã (`.code-block pre`) và bảng (`.table-scroll`) cuộn ngang trong chính khối nên trang không cuộn ngang. Cột đọc là một lớp CSS (`.reading`) gắn lên các `<section>` Markdown, không thêm phần tử bọc.
4. Ảnh bìa: dưới tiêu đề và tag, giữ `<img>` `/media/...` hiện có (tỉ lệ 16:9, `object-fit: cover`, `border-radius` theo token); không có `cover` thì không có khung giữ chỗ ở trang này. [mockups Màn hình 3; R-08]
5. Số liệu: `dl.metrics` giữ nguyên nhãn và `h2` của khối; hiện mọi số liệu của dự án như code hiện tại (cách hiểu có chủ ý của "3 số liệu" ở FR2.2: dự án có tối đa 3 số liệu theo dữ liệu, không thêm giới hạn cắt ở trang này); lưới `minmax(10rem, 1fr)` của U2 (class `.metrics`); không có số liệu thì ẩn cả khối (đã đúng).
6. Hai nút repo và demo giữ `.button button-secondary` và testid hiện có.
7. Không có `.reveal` ở trang này (trang đọc dài). [Q6]
8. Dự án thiếu ngôn ngữ của locale (`title` null): giữ `LanguageNotice` như hiện nay, kiểu theo `.notice`; dự án không tồn tại: `notFound()` hiện ca 404 trong locale (Workflow 6).
9. Ảnh bìa có URL nhưng tải lỗi (R-17): không xử lý, `<img>` hiện như trình duyệt (khung `alt`), cùng quyết định với U1 và U2; ghi ở checkpoint.

| Trạng thái | Hiển thị |
|---|---|
| Không có tag | ẩn `ul.tags` (đổi từ luôn render `ul` rỗng thành không render khi rỗng; một `ul` rỗng không có `li` nên chỉ là khung trống) |
| Không có số liệu | ẩn khối số liệu |
| Không có cover | không ảnh, không khung |
| Không có repo/demo | ẩn `.project-links` |
| Ít hơn 2 mục Markdown | ẩn mục lục |
| Tên dự án 80 ký tự | `h1` xuống dòng (`overflow-wrap: anywhere`), không tràn |

## Workflow 4 – Trang CV (FR4.1, FR6.1, FR6.2) [Q5, Q6]

1. Thứ tự DOM của `<div class="page" data-testid="cv-page">`: **phần tử bọc đầu trang `<header class="page-header">` (mới)** chứa `h1`, `p.muted` (tên đầy đủ, chỉ khi có) và `CvAction` (`testId="cv-page-download"`), rồi các `<section>` Summary → Experience → Education → Skills như hiện có.
2. `.page-header`: dưới 640 px xếp dọc, nút Tải CV đầy chiều ngang (`CvAction` không đổi, bố cục do cha quyết định; CSS riêng `.page-header .cv-download { margin-top: 0 }` và `.page-header .cv-download .button { width: 100% }` dưới 640 px, `width: auto` từ 640 px, vì `.cv-download` đang có `margin-top: 1.5rem`); từ 640 px là lưới 2 cột: h1 và tên ở cột trái, nút ở cột phải căn giữa theo chiều dọc với h1 (`align-items: center`). Khi `CvAction` là thông báo `cv-message` (không có PDF nào) thì thông báo nằm cột phải và tự xuống dưới khi hẹp.
3. Mỗi `<section>` cấp h2 của trang CV có class `reveal` (Summary, Experience, Education, Skills). Header không có `.reveal`. [Q6]
4. Experience và Education dùng `.timeline` của U2 (đường dọc, chấm màu nhấn). Kiểu của `.timeline` dùng chung với trang chủ; U3 không đổi lại kiểu đó, chỉ kiểm nó vẫn đúng ở CV (mốc có `h3`, thời gian `.muted`, danh sách thành tựu `ul`). Tiêu đề mốc dài xuống dòng.
5. Skills: mỗi nhóm có `h3` (nếu có tên) và chip `ul.tags` như hiện nay, chip tự xuống dòng; nhóm không tên không có `h3`.
6. Khối rỗng bị ẩn như hiện nay: không có Summary, work, education hay skills thì không render `<section>` tương ứng; trang chỉ còn header.
7. `CvAction` giữ nguyên các trạng thái (`cv.loading`, `cv.rateLimited`, `cv.error`, `cv.unavailable`, `cv.noneAvailable`): nút vô hiệu hoặc thông báo kiểu U1; U3 không sửa.
8. Không tìm thấy hồ sơ (`getProfilePage` not-found): `ErrorPage` kind `not-found` như hiện nay.

## Workflow 5 – Chính sách riêng tư (FR4.2, FR6.1) [Q1, Q6]

1. Thứ tự DOM của `<article class="page" data-testid="privacy-page">` không đổi: `h1` → `p.muted` (cập nhật lúc) → `MarkdownContent`.
2. Nội dung Markdown dùng cột đọc hẹp (`.reading`, `max-width: 44rem`): vì `MarkdownContent` chỉ trả `<div class="markdown">` và không nhận `className`, trang này bọc nó trong một `<div className="reading">` (phần tử bọc duy nhất được thêm ở trang Chính sách; không đổi `MarkdownContent` và không đổi `.markdown` của các trang khác); `h1` và dòng cập nhật nằm ở chiều rộng chung. Khối mã và bảng cuộn trong chính khối. Không có `.reveal`.
3. Thiếu ngôn ngữ của locale: `LanguageNotice` như hiện nay.

## Workflow 6 – Trang lỗi và 404 (FR3.6, FR6.1) [Q4, Q6]

Ba ca giữ khác nhau về dock/footer, chỉ đổi kiểu của `ErrorPage` (dùng chung):

| Ca | Tệp | Dock/footer | Hành động |
|---|---|---|---|
| 1. 404 trong cây ngôn ngữ | `[locale]/not-found.tsx`, `[locale]/[...rest]`, `notFound()` của trang | Có (layout locale) | `not-found-home` (nút chính) và `not-found-projects` (nút phụ), theo locale |
| 2. 404 gốc | `app/not-found.tsx` | Không có dock, `nav`, footer; chỉ `main#content`, h1, mô tả, liên kết | như ca 1 (locale đọc từ `x-locale`, mặc định `en`) |
| 3. Lỗi vận hành | `[locale]/error.tsx` | Có | không có hành động (không "Thử lại", không thêm khóa i18n) |

1. `ErrorPage` giữ DOM và testid (`not-found`, `unavailable`, `not-found-home`, `not-found-projects`): `section.error-page` → `p.error-code[aria-hidden]` → `h1` → mô tả → `ul` (chỉ ca 404). `h1` vẫn là h1 duy nhất của trang.
2. Kiểu: căn giữa; `.error-code` là chữ monospace lớn màu nhấn (404/503) với gradient nhạt hoặc nền lưới chấm của theme; liên kết trong `ul` được vẽ thành nút: `not-found-home` là `.button` (chính), `not-found-projects` là `.button button-secondary`; danh sách `ul` trở thành hàng nút (`flex`, `gap`, xuống dòng ở 360 px, nút đầy chiều ngang dưới 640 px). Dùng `className` trên `<a>`; không thêm phần tử bọc.
3. Không có `.reveal` ở ba ca (cần hiện ngay). Trang gốc (ca 2) không có dock nên không cần đệm dưới của dock, nhưng vẫn đủ đệm cho `.site-main`.
4. Ca lỗi vận hành giữ `<meta name="robots" content="noindex">` và kiểu `unavailable`.

## Workflow 7 – Bố cục và truy cập

1. Container giữ `.site-main` (`max-width: 64rem`, đệm ngang 1.5rem); cột đọc `44rem` nằm trong container. Con số "khoảng 1100 px" của `mockups.md` được thay bằng giá trị thực, như đã ghi ở U2.
2. Mỗi trang có đúng một `h1`; các mục dưới dùng `h2`, mục con `h3`; không nhảy cấp (nội dung Markdown dùng `headingOffset` hiện có).
3. Liên kết, chip và nút có vùng bấm ≥ 44 px ở màn hẹp; vòng focus thấy được ở sáng và tối, không bị cắt bởi `overflow`.
4. Tương phản chữ ≥ 4.5:1 và thành phần ≥ 3:1 ở sáng và tối, gồm chip chọn (chữ trên nền nhấn nhạt), liên kết quay lại và chữ mã lỗi.
5. Không có JavaScript: mọi trang hiện đầy đủ; `.reveal` là CSS thuần; bộ lọc là liên kết.
6. `prefers-reduced-motion`: không có hiệu ứng (kế thừa từ U1); không thêm animation mới.

## Tiêu chí đạt (pass/fail)

| ID | Tiêu chí | Cách kiểm |
|---|---|---|
| FR2.1 | Danh sách có h1, `TagFilter` và lưới 1/2/3 cột; chip chọn có nền nhấn nhạt, viền nhấn, dấu tích và `aria-current`; "Clear filter" chỉ khi có tag chọn; rỗng và không khớp có thông báo, h1 và bộ lọc vẫn hiện | test component `TagFilter` (chọn/không chọn/không tag) và `ProjectsPage`; test vitest chuỗi CSS (`[data-active='true']`, `::before` dấu tích, `min-height: 2.75rem`); Playwright: bấm chip rồi `tag-clear` (ca hiện có) |
| FR2.2 | Chi tiết có liên kết quay lại, h1, tag, cover (nếu có), số liệu, nội dung Markdown trong `.reading`; ẩn tag/số liệu khi rỗng; khối mã cuộn trong khối | test component `ProjectPage` các tổ hợp dữ liệu; test CSS chuỗi (`.reading` `max-width: 44rem`); Playwright: không cuộn ngang với chuỗi dài |
| FR3.6 | Ba ca lỗi dùng cùng kiểu, ca 404 có hai nút, ca gốc không có dock/`nav`/footer, ca lỗi vận hành không thêm hành động | test component `ErrorPage` (hai kind); test `app/not-found`; Playwright (ca 404 trong locale hiện có) |
| FR4.1 | CV có header (h1, tên, nút), các mục reveal, timeline, chip; ẩn mục rỗng; nút ở bên phải từ 640 px | test component `CvPage` (đủ/thiếu dữ liệu, không có PDF); Playwright ảnh chụp |
| FR4.2 | Chính sách có h1, dòng cập nhật, Markdown trong `.reading` | test component `PrivacyPage` |
| FR5.1 (phần U3) | Section h2 của CV và thẻ danh sách có `reveal`; chi tiết dự án, Chính sách, trang lỗi không có | test component (chuỗi class) |
| R-17 | Ảnh bìa tải lỗi: không xử lý, ghi nhận rủi ro | không có test; ghi ở checkpoint |
| FR6.1 | Trạng thái thiếu dữ liệu theo các Workflow 1 đến 6 không để lại khung rỗng hay `ul` rỗng | test component |
| FR6.2 | Tên, tag, tiêu đề mốc dài và tiếng Việt có dấu không tràn ngang ở 360 px (danh sách, chi tiết, CV) | test vitest chuỗi CSS (`overflow-wrap: anywhere` cho `.page h1`, `.tag-filter a`, `.timeline`); Playwright: gán chuỗi 80 ký tự vào phần tử đã render rồi kiểm `scrollWidth ≤ clientWidth` ở 360 px |
| NFR1–NFR3 | Lighthouse trang chủ EN/VI ≥ 95 (chạy ở Build and Test); không cuộn ngang 360–1920 px; axe không lỗi nghiêm trọng với `reducedMotion: 'reduce'` | Build and Test |
| NFR4 | Ảnh chỉ qua `/media/...`; không `url(` ngoài nguồn gốc trong CSS mới; không script mới | test vitest chuỗi CSS; test `security-headers` hiện có xanh |
| NFR5 | Test hiện có của các trang này và testid giữ xanh, trừ danh sách thay thế dưới | `verify.ps1`, e2e |
| i18n | `project.back` có ở `en.ts` và `vi.ts` cùng lúc; không khóa nào bị gỡ | test `i18n` hiện có (hai tệp cùng tập khóa) |

## Khác biệt có chủ ý so với mockup (ghi ở checkpoint của U3)

- Không có chip "Tất cả" ở bộ lọc (Q3): `mockups.md` Màn hình 2 vẫn vẽ chip này; "Clear filter" đảm nhiệm vai trò đó.
- Không có nút "Thử lại" ở lỗi vận hành (Q4): `mockups.md` Màn hình 6 và `interaction-spec.md` còn nhắc tới.
- Cột đọc 44rem thay cho "~70 ký tự" nêu chung; container 64rem thay cho "~1100 px" (như U2).
- CSS bổ sung cho FR6.2 và khoảng cách: `overflow-wrap: anywhere` cho `.page h1` và `.tag-filter a`; `.back-link` có `margin-bottom` nhỏ và `min-height: 2.75rem`; `.error-page` giữ đệm dọc 3rem.
- Kiểm tự động truy cập cho Màn hình 2 đến 6 (axe, tương phản, vùng bấm ≥ 44 px, sáng và tối, `reducedMotion: 'reduce'`) chạy ở Build and Test và ca Playwright của Unit; test chuỗi CSS ở Unit chỉ là kiểm phụ.
- `TagFilter.tsx`: nếu `.tag-filter a` đã vẽ `tag-clear` đúng như chip thì không đổi class (chỉ đổi khi Code Generation thấy cần).

## Test hiện có bị thay thế hoặc cần cập nhật

- Không có test bị thay thế có chủ ý: testid, thứ tự DOM (trừ phần tử thêm ở đầu) và chuỗi hiển thị giữ nguyên.
- Cần cập nhật khi Code Generation (kiểm bằng `grep`): test kiểm `ul.tags` rỗng của chi tiết dự án nếu có (nay ẩn khi rỗng); test chuỗi class hoặc kiểu cũ của `tag-filter`/`error-page` nếu có; test snapshot hình ảnh của e2e cho các màn hình này chưa có ảnh tham chiếu (tạo ở lần chạy đầu bằng `--update-snapshots`). Mọi thay đổi ghi vào checkpoint của U3.

## Tệp thay đổi

- Sửa: `apps/web/src/app/[locale]/projects/[slug]/page.tsx` (liên kết quay lại, `reading`, ẩn `ul.tags` rỗng), `app/[locale]/cv/page.tsx` (header, `reveal`), `app/[locale]/privacy/page.tsx` (`reading`), `app/[locale]/projects/page.tsx` (kiểu thông báo rỗng, nếu cần), `components/pages/TagFilter.tsx` (class cho `tag-clear`), `components/layout/ErrorPage.tsx` (class nút), `app/globals.css`, `lib/i18n/en.ts`, `lib/i18n/vi.ts` (`project.back`).
- Thêm test ở `apps/web/src/__tests__/u3-pages/` hoặc tên tương tự do Code Generation chọn (không trùng thư mục `u3` có sẵn), và `tests/e2e/specs/` cho ảnh chụp các màn hình 2 đến 6.
- Không đổi: `lib/content/localized.ts`, `lib/api/*`, `CvAction.tsx`, `CvDownloadButton.tsx`, `ProjectCard.tsx`, `packages/design-tokens`, `apps/admin`, hero, dock, footer.

## Sources

- [scope] Workflow-selected scope: feature.
- Unit: `unit-of-work.md` (U3) và `unit-of-work-story-map.md` ở `inception/units-generation/`.
- Requirements: `requirements.md` (FR2.1, FR2.2, FR3.6, FR4.1, FR4.2, FR5.1, FR6.1, FR6.2; NFR1–NFR7).
- Components: `components.md` và `decisions.md` ở `inception/domain-design/`.
- Mockups: `mockups.md` (Màn hình 2 đến 6), `interaction-spec.md`, `design-system-mapping.md`, `accessibility-checklist.md` ở `inception/refined-mockups/`.
- Câu trả lời: [Q1] cột đọc hẹp chỉ cho văn bản dài, [Q2] liên kết quay lại với `project.back`, [Q3] chip chọn nền nhấn nhạt và không có chip "Tất cả", [Q4] trang lỗi chỉ restyle, [Q5] header trang CV, [Q6] `.reveal` ở CV và thẻ danh sách, trong `functional-design-questions.md`.
- Unit trước: `construction/u1-theme-dock-hero/functional-design/functional-spec.md` và `construction/u2-home-and-cards/functional-design/functional-spec.md`.
- Code hiện có: `app/[locale]/projects/page.tsx`, `projects/[slug]/page.tsx`, `cv/page.tsx`, `privacy/page.tsx`, `error.tsx`, `not-found.tsx`, `app/not-found.tsx`, `components/pages/TagFilter.tsx`, `CvAction.tsx`, `components/layout/ErrorPage.tsx`, `app/globals.css`.

## Assumptions & Open Questions

None.
