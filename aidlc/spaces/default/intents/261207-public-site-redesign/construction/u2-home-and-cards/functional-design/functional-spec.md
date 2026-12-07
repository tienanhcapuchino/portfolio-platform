# Functional Spec – u2-home-and-cards

Unit loại `ui`, sửa `apps/web`. Không có thực thể hay quy tắc nghiệp vụ mới: dữ liệu (hồ sơ, dự án, số liệu, kinh nghiệm, kỹ năng) vẫn đến từ API qua `@portfolio/api-client` và các hàm trong `lib/content/localized.ts` (`featuredProjects`, `stripMetrics`, `cardMetrics`, `experiencesOf`, `skillGroupsOf`, `pick`), không đổi. Tài liệu này là nguồn chuẩn cho trạng thái hiển thị và tiêu chí đạt của Unit; cấu trúc component nằm ở `frontend-components.md`. [Q1–Q4]

## Phạm vi

Làm lại các khối của trang chủ dưới hero (`MetricsStrip`, `ProductionSystem`, `FeaturedProjects`, `ExperienceTimeline`, `SkillGroups`) và `ProjectCard`, dùng theme, `.reveal`, `MediaPlaceholder` và `.button` đã có từ U1. Không gồm: hero, dock, footer (U1); trang danh sách, chi tiết dự án, CV, Chính sách, trang lỗi (U3). U2 không thêm khóa i18n, không đổi testid, không đổi thứ tự DOM của từng khối.

## Thứ tự trang chủ (DOM, không đổi)

Hero → `metrics-strip` → `production-system` → `featured-projects` → `experience` → `skills`. Mỗi khối cấp h2 là một `<section aria-labelledby>`; thanh số liệu giữ `h2` chỉ cho trình đọc màn hình (`sr-only`).

## Workflow 1 – `.reveal` (FR5.1)

1. Class `reveal` (đã định nghĩa ở U1) được gắn thẳng lên phần tử gốc đã có: `<section>` của `metrics-strip`, `production-system`, `featured-projects`, `experience`, `skills`. `ProjectCard` có prop `reveal?: boolean` (mặc định `true`): thẻ trong `featured-projects` truyền `reveal={false}` vì section cha đã có `.reveal` (tránh `.reveal` lồng nhau, vốn nhân đôi `blur` và để lại `filter` vĩnh viễn); thẻ dùng ở nơi không có cha `.reveal` (trang danh sách của U3) giữ mặc định `true`. Không thêm thẻ bọc, không đổi cây DOM hay testid. [Q1]
   - Để `filter` không còn lại sau animation, keyframe `to` đổi `filter: blur(0)` thành `filter: none`.
2. Hero không có `.reveal`. Khối bị ẩn vì rỗng thì không render phần tử nên không có `.reveal` thừa.
3. Hành vi theo U1: animation chỉ trong `@supports (animation-timeline: view())`; ngoài đó hoặc khi `prefers-reduced-motion: reduce` nội dung hiện ngay. Không có script mới.
4. Thẻ trong lưới chạy `animation-range` như nhau; không đặt trễ so le (tránh tăng thời gian đến khi nhìn thấy đủ nội dung).
5. Kiểm lại ở Unit này rủi ro đã ghi ở U1: công cụ đo tương phản thấy khối `.reveal` chưa vào khung ở `opacity: 0`. Test hình ảnh, axe và tương phản của repo chạy với `reducedMotion: 'reduce'`; Lighthouse chạy ở Build and Test. Nếu Lighthouse báo tương phản, phương án dự phòng là đổi keyframe khởi đầu sang `opacity: 0.4` (sửa trong `globals.css`); khi đó ca `src/__tests__/u1/css.test.ts` kiểm giá trị keyframe khởi đầu phải được cập nhật cùng lúc và hai thay đổi được ghi vào checkpoint của U2.

## Workflow 2 – Thanh số liệu (FR1.2, FR6.1, FR6.2)

| Trạng thái dữ liệu | Hiển thị |
|---|---|
| `stripMetrics(...)` trả danh sách rỗng | không render khối (trả `null`) |
| 1–3 số liệu (tối đa `METRICS_LIMIT = 3`, `localized.ts` không đổi) | lưới CSS `repeat(auto-fit, minmax(9rem, 1fr))` (cột tối thiểu 9rem = 144 px, khoảng cách 1rem): 2 cột ở 360 px (2 × 144 + 16 = 304 px ≤ 312 px nội dung, vì `.site-main` đệm ngang 1.5rem), tối đa 3 cột từ 464 px nội dung (viewport 512 px); mỗi ô có nhãn nhỏ, giá trị lớn chữ monospace và liên kết nguồn tới dự án |
| Nhãn hoặc tên dự án rất dài, tiếng Việt có dấu | tự xuống dòng (`overflow-wrap: anywhere`), không tràn ngang |

1. `<dl>` giữ cấu trúc `dt` (nhãn), `dd` (giá trị), `dd.metric-source` (liên kết), giữ `data-testid="metrics-strip"` và h2 `sr-only`. [Q3] Đổi `minmax(10rem, 1fr)` hiện có thành `minmax(9rem, 1fr)` chỉ cho `.metrics-strip` (tách khỏi quy tắc chung `.metrics-strip, .metrics`; `dl.metrics` trong thẻ dự án giữ nguyên) vì 10rem không cho 2 cột ở 360 px (2 × 160 + 16 = 336 > 312).
2. Sai khác có chủ ý so với wireframe: `mockups.md` vẽ 4 ô (2×2 trên di động), nhưng giới hạn dữ liệu hiện có là tối đa 3 số liệu (PS18, `METRICS_LIMIT`) và U2 không đổi logic dữ liệu (FR6.1) nên lưới tối đa 3 cột; ghi vào checkpoint của U2.
3. Với số ô lẻ (3 ở lưới 2 cột) ô cuối chiếm một cột, không kéo giãn toàn hàng; không để ô trống có viền.
3. Liên kết nguồn vẫn là `localizedPath(locale, '/projects/<slug>')`.

## Workflow 3 – Khối production (FR1.3)

| Trạng thái | Hiển thị |
|---|---|
| Luôn | h2, mô tả (`home.production.body`), sơ đồ SVG 4 hộp, dòng uptime (`home.production.uptime`) |
| Dự án case study (`productionCaseStudySlug()`) có trong ngôn ngữ hiện tại | nút "Đọc case study" (`data-testid="production-case-study"`, kiểu `.button`) |
| Không có dự án case study | ẩn nút, các phần còn lại giữ nguyên |

1. Khung viền mảnh, nền `card`; một chấm cạnh tiêu đề là phần tử trang trí thuần CSS, `aria-hidden`, màu nhấn `--pf-primary` tĩnh (không xanh lá/đỏ, không animation) nên không ngụ ý "đang chạy"; không đọc dữ liệu uptime thật (không thêm lời gọi API). [Q4]
2. Sơ đồ SVG giữ 4 hộp (`Cloudflare`, `Web`, `API`, `PostgreSQL`), `role="img"` và `aria-label` như hiện có; nét và chữ lấy `currentColor` / token `border`, `card`, `primary` nên đúng ở sáng và tối. Bố cục đổi từ một hàng (`viewBox 0 0 560 80`, chữ 14 hiển thị chỉ ~8 px ở 360 px) sang lưới 2×2 (ví dụ `viewBox 0 0 300 130`: hộp 120 × 44, chữ 15, hàng trên Cloudflare (trái) → Web (phải), hàng dưới PostgreSQL (trái) ← API (phải), API nằm ngay dưới Web, mũi tên dọc nối Web → API), `max-width: 20rem`, `width: 100%`, nên ở 360 px, sau viền và đệm của khung (~278 px), chữ hiển thị ≥ 11 px (15 × 278/300 ≈ 13.9) và không cuộn ngang. Test kiểm `fontSize × (278 / viewBoxWidth) ≥ 11`.
3. Giữ `data-testid="production-system"`.

## Workflow 4 – Thẻ dự án (FR2.3, FR6.1, FR6.2)

| Trạng thái dữ liệu | Hiển thị |
|---|---|
| Không có tên trong ngôn ngữ (`pick(title)` null) | không render thẻ (giữ hành vi hiện tại) |
| Có `cover` | `<img>` 16:9 qua `MediaPlaceholder` (`variant="cover"`), `src` là `publicPath` (`/media/...`), `alt` từ dữ liệu; `loading="lazy"` và `decoding="async"` mặc định; `priority` (eager) chỉ khi nơi dùng đặt (thẻ đầu trang danh sách ở U3). Trên trang chủ khối nổi bật nằm dưới hero, ngoài khung nhìn đầu tiên, nên `FeaturedProjects` không còn truyền `priority` cho thẻ đầu (đổi so với code hiện tại `index === 0`) để không tải ảnh ngoài màn hình ở đường quan trọng (Lighthouse) |
| Không có `cover` | khung 16:9 gradient nhạt theo màu nhấn (`MediaPlaceholder` cover) để mọi thẻ cùng chiều cao phần ảnh [Q2] |
| Thiếu summary | bỏ dòng, không để khoảng trống |
| Không có số liệu | ẩn khối số liệu; có thì tối đa 3 (`cardMetrics`) |
| Không có tag | ẩn danh sách tag; có thì hiển thị mọi tag (FR2.3, Q3 của Requirements), tự xuống dòng |
| Tên, tag, số liệu dài hoặc tiếng Việt có dấu | tự xuống dòng, không tràn ngang ở 360 px |

1. Thẻ là `<article class="project-card reveal" data-testid="project-card-<slug>">`; tiêu đề `<h3><a data-testid="project-link-<slug>">` giữ nguyên.
2. Thứ tự trong thẻ: ảnh/khung giữ chỗ, h3, mô tả, số liệu, tag (như DOM hiện có).
3. Trạng thái tương tác của thẻ: khi hover thẻ đổi viền sang màu nhấn và nâng lên 2 px kèm bóng đổ nhẹ (hiệu ứng nâng tắt khi `prefers-reduced-motion`; viền đổi màu vẫn giữ; vì animation `.reveal` với `fill-mode: both` giữ `transform: none` nên với thẻ có `.reveal` (trang danh sách U3) hiệu ứng nâng dùng thuộc tính `translate` riêng thay cho `transform`, để không bị animation ghi đè); khi `:focus-within` thẻ có viền màu nhấn và vòng focus của liên kết tiêu đề thấy được, không bị cắt bởi `overflow` của thẻ (thẻ không đặt `overflow: hidden` lên vòng focus). Dấu hiệu hover gồm cả đổi viền và nâng/bóng, không chỉ màu.
   - Mọi thẻ có phần ảnh dùng cùng `data-testid="media-image"` / `media-placeholder` của `MediaPlaceholder`; test truy vấn trong từng thẻ bằng `within(card)`, không dùng `getByTestId` toàn trang.
4. Lưới `.project-grid`: 1 cột (< 768 px), 2 cột (768–1023 px), 3 cột (≥ 1024 px); khoảng cách và bán kính theo token. `ProjectCard` là thành phần dùng chung: U3 tái dùng cho trang danh sách mà không sửa lại.
5. Liên kết "Xem tất cả dự án" (`data-testid="all-projects"`) là `.button` thứ cấp, căn phải ở ≥ 640 px và đầy chiều ngang ở 360 px; khối `featured-projects` ẩn hoàn toàn khi danh sách nổi bật rỗng (giữ hành vi hiện tại).

## Workflow 5 – Timeline kinh nghiệm (FR1.5, FR6.1, FR6.2)

| Trạng thái | Hiển thị |
|---|---|
| `experiencesOf(..., 'work', locale)` rỗng | không render khối |
| Có mốc | `<ol class="timeline">`; đường dọc mảnh bên trái; mỗi mốc có chấm màu nhấn trên đường; h3 vai trò · tổ chức, thời gian (`formatMonth`, "hiện tại" qua `cv.present`), mô tả, danh sách thành tựu |
| Thiếu mô tả hoặc thành tựu | bỏ dòng/danh sách tương ứng |
| Văn bản dài | tự xuống dòng, không tràn ngang |

1. Giữ cấu trúc ngữ nghĩa `ol/li`; đường và chấm là trang trí bằng CSS (`::before`), không thêm phần tử DOM. Ở 360 px đường nằm sát lề trái nội dung.
2. Giữ `data-testid="experience"`.

## Workflow 6 – Nhóm kỹ năng (FR1.6, FR6.1, FR6.2)

| Trạng thái | Hiển thị |
|---|---|
| `skillGroupsOf(...)` rỗng | không render khối |
| Có nhóm có tên | thẻ nhỏ (viền, nền `card`) có h3 tên nhóm và danh sách chip |
| Nhóm không tên (`group` null) | chip không có h3 |
| Chip dài | chip tự xuống dòng nội bộ, không tràn ngang |

Các nhóm xếp lưới 1 cột (< 768 px), 2–3 cột (≥ 768 px). Giữ `data-testid="skills"`; chip dùng class `.tags li` đã có.

## Workflow 7 – Bố cục và truy cập

1. Container của trang giữ nguyên `.site-main` hiện có (`max-width: 64rem` = 1024 px, đệm ngang 1.5rem ở mọi chiều rộng): U2 không đổi container vì nó dùng chung với Hero (U1), các trang U3 và trang 404, và vì không thêm thẻ bọc (Q1). Con số "khoảng 1100 px / đệm 16 và 24 px" trong `mockups.md` được thay bằng giá trị thực này; ghi vào checkpoint của U2. Nội dung trong container dùng khoảng cách dọc giữa các khối theo `.home > * + *` hiện có.
2. Mỗi khối có đúng một h2; thẻ và mốc dùng h3; không nhảy cấp tiêu đề.
3. Liên kết và nút có vùng bấm ≥ 44 px ở màn hẹp; mọi liên kết trong khối có vòng focus thấy được ở sáng và tối.
4. Tương phản chữ ≥ 4.5:1 và thành phần ≥ 3:1 ở sáng và tối, gồm chữ trên khung giữ chỗ và chip.
5. Không có JavaScript: mọi khối hiện đầy đủ (không phụ thuộc script; `.reveal` là CSS thuần).

## Tiêu chí đạt (pass/fail)

| ID | Tiêu chí | Cách kiểm |
|---|---|---|
| FR1.2 | Thanh số liệu hiện số liệu có liên kết nguồn; rỗng thì ẩn khối; lưới `minmax(9rem, 1fr)` cho 2 cột ở 360 px (304 ≤ 312 px) | test component `MetricsStrip`; test vitest chuỗi CSS (`minmax(9rem`); Playwright khẳng định (không điều kiện; nếu dữ liệu seed có ít hơn 2 số liệu thì ca tự thêm ô qua `page.evaluate`) hai ô cùng hàng ở 360 px; ảnh chụp là bằng chứng để chủ dự án xem, không có ngưỡng tự động |
| FR1.3 | Khối production có sơ đồ, uptime, mô tả; nút case study chỉ khi dự án tồn tại; chấm trạng thái `aria-hidden` | test component `ProductionSystem` (có/không dự án) |
| FR1.4 | Khối "Dự án nổi bật" dùng `ProjectCard`, nút "Xem tất cả dự án"; ẩn khi rỗng | test component `FeaturedProjects` |
| FR1.5 | Timeline có đường dọc và chấm, ẩn khi rỗng, thiếu mô tả/thành tựu thì bỏ dòng | test component `ExperienceTimeline` |
| FR1.6 | Nhóm kỹ năng dạng thẻ + chip, ẩn khi rỗng, nhóm không tên không có h3 | test component `SkillGroups` |
| FR2.3 | Thẻ có ảnh bìa hoặc khung 16:9, tên, mô tả, tag đầy đủ và tối đa 3 số liệu; `lazy` mặc định, `eager` chỉ khi có prop `priority` | test `ProjectCard` các tổ hợp dữ liệu |
| FR5.1 | Mọi khối cấp h2 của trang chủ có class `reveal`; thẻ trong `featured-projects` không có (section cha đã có), thẻ độc lập có; hero không có; không thêm phần tử bọc | test component (chuỗi class, cả `reveal={false}` và mặc định) và ca Playwright không đặt reduced-motion |
| R-17 | Ảnh bìa có URL nhưng tải lỗi: không xử lý ở U2 (ngoài FR6.1, thẻ là server component), `<img>` hiện như trình duyệt (khung `alt`); ghi nhận là rủi ro đã biết, cùng quyết định với U1 | không có test; ghi ở checkpoint |
| FR6.1 | Trạng thái thiếu dữ liệu của các khối theo Workflow 2–6 không để lại khung rỗng | test component |
| FR6.2 | Tên, tag, nhãn dài và tiếng Việt có dấu không tràn ngang ở 360 px | test vitest chuỗi CSS (`overflow-wrap: anywhere` cho `.metrics-strip`, `.project-card`, `.tags li`, `.timeline`, `.skill-group`); Playwright: dữ liệu seed không có chuỗi dài nên ca e2e dùng `page.evaluate` để gán tên dự án, nhãn số liệu và tag 80 ký tự tiếng Việt có dấu vào các phần tử đã render rồi kiểm `scrollWidth ≤ clientWidth` của `document.documentElement` ở 360 px (cùng cách ca tên dài của U1) |
| NFR1–NFR3 | Lighthouse trang chủ EN/VI ≥ 95; không cuộn ngang 360–1920 px; axe không lỗi nghiêm trọng với `reducedMotion: 'reduce'` | Build and Test |
| NFR4 | Ảnh chỉ qua `/media/...`; không `url(` ngoài nguồn gốc trong CSS mới; không script mới | test vitest chuỗi CSS; test `security-headers` hiện có xanh |
| NFR5 | Test hiện có của `HomeSections`/`ProjectCard` và testid giữ xanh, trừ danh sách thay thế dưới | `verify.ps1`, e2e |

## Test hiện có bị thay thế hoặc cần cập nhật

Không có test nào bị thay thế có chủ ý ở Unit này: các testid, thứ tự DOM và chuỗi hiển thị giữ nguyên. Test hiện có kiểm class CSS cũ của các khối này (nếu có; kiểm bằng `grep` khi Code Generation) được cập nhật theo class mới và ghi vào checkpoint của U2.

## Tệp thay đổi

- Sửa: `apps/web/src/components/pages/HomeSections.tsx` (`MetricsStrip`, `ProductionSystem`, `FeaturedProjects`, `ExperienceTimeline`, `SkillGroups`: class `reveal` và lớp CSS mới), `components/pages/ProjectCard.tsx` (dùng `MediaPlaceholder` cover, class `reveal`), `app/globals.css` (kiểu các khối này; gỡ kiểu cũ không còn dùng).
- Không đổi: `lib/content/localized.ts`, `lib/i18n/*`, `lib/api/*`, `packages/design-tokens`, `apps/admin`, Hero, dock, footer.

## Sources

- [scope] Workflow-selected scope: feature.
- Unit: `unit-of-work.md` (U2) và `unit-of-work-story-map.md` ở `inception/units-generation/`.
- Requirements: `requirements.md` (FR1.2–FR1.6, FR2.3, FR5.1, FR6.1, FR6.2; NFR1–NFR7).
- Components: `components.md` và `decisions.md` ở `inception/domain-design/`.
- Mockups: `mockups.md` (Màn hình 1), `interaction-spec.md`, `design-system-mapping.md`, `accessibility-checklist.md` ở `inception/refined-mockups/`.
- Câu trả lời: [Q1] `.reveal` gắn trực tiếp, [Q2] khung cover 16:9 khi thiếu ảnh, [Q3] lưới `auto-fit`, [Q4] chấm trạng thái chỉ trang trí, trong `functional-design-questions.md`.
- Unit trước: `construction/u1-theme-dock-hero/functional-design/functional-spec.md` (theme, `.reveal`, `MediaPlaceholder`).
- Code hiện có: `components/pages/HomeSections.tsx`, `ProjectCard.tsx`, `lib/content/localized.ts`, `app/globals.css`.

## Assumptions & Open Questions

None.
