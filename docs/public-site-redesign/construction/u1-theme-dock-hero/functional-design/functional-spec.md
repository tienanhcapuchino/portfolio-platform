# Functional Spec – u1-theme-dock-hero (walking skeleton)

Unit loại `ui`, sửa `apps/web`. Không có thực thể hay quy tắc nghiệp vụ mới: dữ liệu (hồ sơ, dự án, CV) vẫn đến từ API qua `@portfolio/api-client` và không đổi. Tài liệu này là nguồn chuẩn cho các luồng tương tác, trạng thái và tiêu chí đạt của Unit; cấu trúc component nằm ở `frontend-components.md`.

## Phạm vi

Theme mới (màu trung tính cộng màu nhấn xanh dương, sáng và tối, chỉ trong `apps/web`), nền lưới chấm ở hero, class `.reveal`, `MediaPlaceholder`, dock nổi (`FloatingDock`, `DockNav`, `DockAutoHide`), footer có đệm dưới, Hero của trang chủ, restyle `CvAction`/`CvDownloadButton` và kiểu `.button`. Không gồm: các khối khác của trang chủ (U2), thẻ dự án (U2), trang dự án, CV, Chính sách, trang lỗi (U3).

## Cấu trúc trang (thứ tự DOM)

1. `SkipLink` (phần tử đầu tiên của mọi trang).
2. `main#content` (nội dung trang).
3. `SiteFooter` (có đệm dưới bằng chiều cao dock + 24 px + vùng an toàn).
4. `SiteHeader` = dock (`<header data-testid="site-header" suppressHydrationWarning>` chứa `<nav aria-label>`), đặt cuối.
5. `<script nonce>` của `DOCK_SCRIPT`, đặt sau dock (phần tử cuối của layout locale) để dock đã có trong DOM khi script chạy. [R-01 của vòng review 1]

Thứ tự Tab: liên kết bỏ qua → nội dung → footer → dock. Dock là `position: fixed` ở đáy nên vị trí hiển thị không phụ thuộc thứ tự DOM. Landmark: `banner` nằm sau `contentinfo` trong cây truy cập; chốt dùng `<nav aria-label>` làm landmark chính của dock. Nếu axe báo lỗi landmark thì thêm `role="presentation"` cho `<header>` bọc ngoài, ghi lại ở Code Generation.

## Workflow 1 – Dock hiện hay ẩn

Trạng thái: `visible` (mặc định, cả khi không có JavaScript) và `hidden` (thuộc tính `data-hidden` do `DockAutoHide` đặt).

| Từ | Sự kiện | Điều kiện | Sang |
|---|---|---|---|
| visible | cuộn xuống | tích lũy ≥ 8 px cùng chiều, `scrollY` ≥ chiều cao dock, chưa ở cuối trang, không `prefers-reduced-motion`, không có focus trong dock | hidden |
| hidden | cuộn lên | tích lũy ≥ 8 px cùng chiều | visible |
| hidden | `scrollY` < chiều cao dock, hoặc tới cuối trang | luôn | visible |
| hidden | `focusin` trong dock, hoặc `focusin` trên footer | luôn | visible |
| bất kỳ | `prefers-reduced-motion: reduce` | luôn | visible, và script không đặt `data-hidden` |
| bất kỳ | đảo chiều cuộn | — | bộ đếm tích lũy đặt lại về 0 |

1. Script chỉ lắng nghe `scroll` (passive), `focusin` và sự kiện `change` của `matchMedia('(prefers-reduced-motion: reduce)')` (khi người dùng bật giảm chuyển động giữa chừng thì bỏ `data-hidden` và `inert` ngay); không đọc layout trong vòng lặp cuộn ngoài việc so `scrollY`, `innerHeight` và `scrollHeight`. Script không đặt thuộc tính nào lúc tải trang, chỉ phản ứng khi có sự kiện, nên không gây lệch hydration lúc tải.
2. Khi `hidden`, CSS trượt dock xuống ngoài màn hình rồi đặt `visibility: hidden` sau khi chuyển động xong (độ trễ bằng thời lượng chuyển động) để dock không nhận Tab và không bị trình đọc màn hình đọc; script đồng thời đặt `inert`, và khi về `visible` thì bỏ cả `data-hidden` lẫn `inert`. `data-hidden` và `inert` được đặt trên phần tử do React render; JSX không có prop cùng tên (React không ghi đè khi render lại) và `<header>` có `suppressHydrationWarning` để chắc chắn không phát cảnh báo.
3. Không có JavaScript: không có `data-hidden`, dock luôn hiện đầy đủ. [NFR7]
4. Script được nhúng nội tuyến với `nonce` lấy từ `x-nonce` trong layout locale, cùng cách với `BOOT_SCRIPT`; mã là một hằng chuỗi `DOCK_SCRIPT` xuất ra để test, và không nới CSP. [NFR4]

## Workflow 2 – Mục của dock

Danh sách mục tạo từ `navItems(locale)` (giữ nguyên, trả cả `home`, `projects`, `cv`, và `blog`/`contact` theo cờ), rồi:

1. Lọc bỏ mục `id === 'blog'` ở lớp dock (không sửa `navItems`, để ca test hiện có đòi `/vi/blog` khi bật `FEATURE_BLOG` vẫn xanh).
2. Mục `home` là liên kết `data-testid="brand"` về trang chủ, giữ `aria-label` hiện có (`${siteName} - ${t('site.homeLink')}`). Bên trong có biểu tượng Home (`aria-hidden`) và `<span>` chứa đúng tên site, nên `textContent` của `brand` vẫn là tên site (các ca `pages.test.tsx` dòng 384 và 393 đòi "Tiến Anh" và "Portfolio" vẫn xanh). Dưới 640 px `<span>` được ẩn bằng CSS kiểu chỉ dành cho trình đọc màn hình (không bỏ khỏi DOM); từ 640 px hiện chữ. Mục `projects`, `cv`, `contact` hiển thị biểu tượng và nhãn từ `nav.*`.
3. Cuối dock là hai công cụ: `ThemeToggle` và `LanguageSwitch` (hành vi không đổi), kích thước ≥ 44 × 44 px.
4. `DockNav` (client) đặt `aria-current="page"` cho mục khớp đường dẫn hiện tại (logic `isCurrent` của `SiteNav` cũ). Phần client của dock gồm `DockNav` (mới) cùng `ThemeToggle` và `LanguageSwitch` (đã là client); phần còn lại của dock là server component. Dưới 640 px, `LanguageSwitch` hiện mã `EN`/`VI` và `ThemeToggle` hiện biểu tượng bằng CSS (đổi markup/lớp CSS của hai thành phần này, giữ props, `aria-*` và testid). `FloatingDock` trong `components.md` chính là component `SiteHeader` xuất từ `SiteHeader.tsx`.

| Cờ | Mục Liên hệ | Mục Blog |
|---|---|---|
| `FEATURE_CONTACT` tắt | ẩn (cả ở dock và nút Liên hệ ở hero) | ẩn |
| `FEATURE_CONTACT` bật | hiện, trỏ `/contact` hoặc `/vi/contact` | ẩn |
| `FEATURE_BLOG` bật | — | vẫn ẩn (chưa có route blog) |

## Workflow 3 – Bố cục dock theo chiều rộng

| Chiều rộng | Bố cục |
|---|---|
| < 640 px | viên thuốc, biểu tượng trên nhãn ngắn; mục Home chỉ có biểu tượng; ThemeToggle và LanguageSwitch chỉ có biểu tượng hoặc mã `EN`/`VI`; rộng tối đa viewport − 32 px; mỗi mục ≥ 44 × 44 px; với cả hai cờ bật không tràn viewport |
| 640–1024 px | biểu tượng cạnh nhãn; mục Home hiện tên site, cắt bằng dấu ba chấm khi dài hơn 20 ký tự (đầy đủ trong `aria-label`) |
| > 1024 px | như trên với khoảng cách rộng hơn |

Tính ở 360 px với cả hai cờ bật (6 mục): rộng khả dụng 360 − 32 = 328 px, trừ đệm trong 2 × 8 = 312 px; các mục rộng 44 (Home), 52 (Dự án), 44 (CV), 52 (Liên hệ), 44 (sáng/tối), 44 (EN/VI) = 280 px cộng 5 khoảng cách 4 px = 20 px, tổng 300 px ≤ 312 px nên vừa. Ở 200% phóng to trên cửa sổ 720 px, khung nhìn là 360 px CSS nên áp dụng đúng bố cục này.

Dock cách đáy 16 px cộng vùng an toàn của thiết bị (`env(safe-area-inset-bottom)`), nền kính mờ nhẹ có viền; khi không hỗ trợ `backdrop-filter` thì dùng nền đặc `card`.

## Workflow 4 – Màu sáng, tối và theme

1. `web-theme.css` nạp sau gói token, ghi đè `--pf-*` ở ba chỗ: `:root`, `@media (prefers-color-scheme: dark) :root:not(.light)` và `:root.dark`; lựa chọn thủ công (`.light`/`.dark`, do `ThemeToggle` và `BOOT_SCRIPT` đặt) thắng hệ điều hành. Giá trị cụ thể theo bảng ở `design-system-mapping.md` (Refined Mockups).
2. Thêm hai biến chỉ của web: `--pf-primary-soft` và `--pf-radius-pill`.
3. Không sửa `packages/design-tokens` và `apps/admin`; tiêu chí: `git diff` trên hai đường dẫn đó rỗng.
4. Tương phản chữ thường ≥ 4.5:1 và thành phần giao diện ≥ 3:1, ở sáng và tối, gồm chữ trên nền lưới chấm và trên khung giữ chỗ; giá trị khởi điểm được đo lại khi code và chỉnh nếu không đạt.

## Workflow 5 – Hero

Thứ tự DOM giữ như `Hero` hiện có: h1 tên → headline → summary → nút (Tải CV, Liên hệ nếu bật cờ, GitHub, LinkedIn).

| Trạng thái dữ liệu | Hiển thị |
|---|---|
| `profile.avatar` có | `<img>` tròn 112 px (< 640) đến 128 px (≥ 640), `src` là `publicPath` (`/media/...`), `alt` từ dữ liệu, `width`/`height` cố định, `loading="eager"`, `fetchpriority="high"` |
| `profile.avatar` không có | `MediaPlaceholder` dạng avatar: vòng tròn gradient `primary-soft` → `muted` chứa chữ cái đầu của tên, `aria-hidden` |
| `profile` null | h1 dùng tên site (`siteName`) để vẫn có đúng một h1; không avatar; bỏ headline và summary |
| `profile` có nhưng `fullName` không có bản dịch cho locale | h1 dùng `siteName`, không bao giờ rỗng |
| `ImageResponse.alt` là đối tượng đa ngôn ngữ | `Hero` dùng `pick(avatar.alt, locale)` (chuỗi, rỗng nếu thiếu) rồi truyền cho `MediaPlaceholder` |
| chữ cái đầu của tên | ký tự đầu tiên của tên đã cắt khoảng trắng (tách bằng `Array.from` để không cắt đôi ký tự có dấu), chuyển chữ hoa; tên rỗng thì dùng chữ cái đầu của `siteName`, vẫn rỗng thì `?` |
| ảnh có URL nhưng tải lỗi (R-17) | không xử lý ở Unit này: nằm ngoài FR6.1, `<img>` hiển thị như trình duyệt (khung `alt`); ghi nhận là rủi ro đã biết |
| thiếu headline hoặc summary | bỏ dòng đó, không để khoảng trống |
| thiếu liên kết GitHub/LinkedIn | bỏ nút tương ứng |
| tên rất dài hoặc tiếng Việt có dấu | h1 tự xuống dòng (`overflow-wrap: anywhere`), không tràn ngang |
| CV chưa có để tải | `CvAction` giữ trạng thái hiện tại; nút vô hiệu có chữ giải thích |

Hero không có `.reveal` (hiện ngay để tối ưu LCP); nền lưới chấm là lớp CSS (`radial-gradient` lặp, che bằng `mask-image` mờ dần xuống dưới) nằm trong hero, không dùng ảnh.

## Workflow 6 – Hiệu ứng `.reveal`

1. Trong `@supports (animation-timeline: view())`: phần tử `.reveal` có keyframes từ `opacity: 0`, `blur(8px)`, dịch xuống 8 px tới trạng thái đầy đủ, `animation-timeline: view()` và `animation-range: entry 0px entry 240px`. Dùng độ dài cố định thay vì phần trăm để khối cao hơn khung nhìn (có thể xảy ra ở 360 px) vẫn hoàn tất sau khi 240 px đầu của khối đã vào khung, không kẹt ở độ mờ dở dang. Khối cuối trang luôn có footer và đệm dưới nằm dưới nó, nên 240 px đầu của khối đã vào khung khi cuộn hết trang; kiểm bằng ca Playwright cuộn tới cuối. [R-11 của Refined Mockups]
2. Ngoài `@supports`, hoặc khi `prefers-reduced-motion: reduce`: không có animation, nội dung hiện ngay. [FR5.1]
3. Class `.reveal` được tạo ở Unit này; U1 chưa áp dụng cho khối nào (hero không có), U2 và U3 áp dụng. Để U1 kiểm được FR5.1 mà không có khối thật, ca Playwright của U1 chèn thêm một phần tử `.reveal` cao khoảng 2 lần khung nhìn ở cuối `main` bằng `page.evaluate` (chỉ trong test), cuộn tới nó rồi xác nhận `opacity` về 1 và nó không kẹt ở độ mờ dở dang; thêm một test vitest kiểm chuỗi CSS có `@supports`, `animation-range` và khối `prefers-reduced-motion`.
4. Rủi ro đã biết: công cụ đo tương phản có thể thấy khối `.reveal` chưa vào khung nhìn ở `opacity: 0`. Test hình ảnh, axe và đo tương phản của repo chạy với `reducedMotion: 'reduce'`. Lighthouse không đặt giảm chuyển động nên được kiểm lại ở U2 khi `.reveal` có khối thật; phương án dự phòng nếu Lighthouse báo tương phản là đổi keyframe khởi đầu sang `opacity: 0.4`.

## Workflow 7 – Footer và đệm dưới

`SiteFooter` giữ nội dung hiện có (bản quyền, liên kết Chính sách riêng tư, RSS khi bật) và có đệm dưới = `--dock-height` + 16 px (khoảng cách dock cách đáy) + 24 px + `env(safe-area-inset-bottom)`, đặt trên chính footer để liên kết cuối footer vẫn thấy và bấm được khi cuộn hết trang ở 360 px. Cùng với đệm này, `html` có `scroll-padding-bottom` bằng đúng tổng đệm để phần tử có focus không bị dock che (WCAG 2.2 focus not obscured). Kiểm "tới cuối trang" và "đầu trang" dùng dung sai 2 px. `--dock-height` là hằng trong theme (ví dụ `4.5rem`) và dock có `height` cố định bằng đúng giá trị đó ở mọi chiều rộng, nên đệm không lệch; nhãn dài bị cắt bằng dấu ba chấm thay vì làm dock cao thêm.

## Tiêu chí đạt (pass/fail)

| ID | Tiêu chí | Cách kiểm |
|---|---|---|
| FR1.1 | Hero có avatar hoặc chữ cái đầu, tên (h1), tagline, nút Tải CV; Liên hệ chỉ khi `FEATURE_CONTACT`; trạng thái dữ liệu thiếu theo bảng Workflow 5 | test component Hero, ảnh chụp |
| FR3.1 | Dock cố định đáy, mỗi mục ≥ 44 × 44 px, có `aria-label` cho `nav`, thứ tự Tab nội dung → footer → dock; không rộng quá viewport − 32 px ở 360 px khi cả hai cờ bật | test component, Playwright 360/375 px |
| FR3.2 | Dock có Home (tên site), Dự án, CV, sáng/tối, EN/VI; Liên hệ theo `FEATURE_CONTACT`; không bao giờ có Blog kể cả khi `FEATURE_BLOG` bật | test `FloatingDock` với các tổ hợp cờ |
| FR3.3 | Footer có liên kết Chính sách riêng tư, bấm được khi cuộn hết trang ở 360 px | Playwright |
| FR3.4 | Sáng/tối và chuyển ngôn ngữ giữ hành vi hiện tại, nằm trong dock | test hiện có của `ThemeToggle`, `LanguageSwitch` xanh |
| FR3.5 | `skip-link` vẫn là mục đầu của mọi trang và dẫn tới `#content` | ca e2e skip link giữ nguyên |
| FR5.1 | Class `.reveal` có animation trong `@supports`, hiện ngay ngoài đó và khi giảm chuyển động | test CSS (chuỗi) và một ca Playwright không đặt reduced-motion |
| FR5.2 | `DockAutoHide`: ẩn khi cuộn xuống, hiện khi cuộn lên, ở đầu hoặc cuối trang, khi `focusin`; không bao giờ ẩn khi giảm chuyển động hoặc không có JavaScript; khi ẩn thì `inert` và không nhận Tab | test `DOCK_SCRIPT` (jsdom) và Playwright |
| FR5.3 | Nền lưới chấm bằng CSS ở hero, không ảnh ngoài nguồn gốc, chữ trên nền đạt tương phản | test vitest kiểm CSS không có `url(` ngoài nguồn gốc; ảnh chụp; test tương phản bên dưới |
| FR6.1 | Trạng thái thiếu avatar, thiếu headline/summary, thiếu liên kết, `profile` null theo Workflow 5 | test Hero |
| FR6.2 | Tên dài và tiếng Việt có dấu không tràn ngang ở 360 px | Playwright, kiểm không cuộn ngang |
| FR7.1 | Nền trung tính và một màu nhấn xanh dương với giá trị cho sáng và tối | test vitest đọc `web-theme.css`, lấy giá trị `--pf-*` của ba chỗ ghi đè và tính tỉ lệ tương phản WCAG cho các cặp chính (foreground/background, muted-foreground/background, primary-foreground/primary, primary/background, focus-ring/background): ≥ 4.5:1 cho chữ, ≥ 3:1 cho thành phần giao diện, ở sáng và tối; lặp lại được, không đo tay |
| FR7.2 | Chỉ `apps/web` đổi; `packages/design-tokens` và `apps/admin` không đổi | `git diff` rỗng trên hai đường dẫn |
| NFR1, NFR2, NFR3 | Lighthouse trang chủ EN/VI ≥ 95; không cuộn ngang 360–1920 px; axe không lỗi nghiêm trọng, chạy với `reducedMotion: 'reduce'` | Build and Test |
| NFR4 | CSP không đổi; script dock có nonce | test `security-headers` hiện có xanh, test e2e header giữ nguyên |
| NFR5 | Test hiện có xanh, trừ danh sách thay thế có chủ ý ở dưới | `verify.ps1`, e2e |

## Test hiện có bị thay thế có chủ ý

Chỉ vì nút menu và menu thu gọn không còn; chủ dự án xác nhận ở checkpoint của U1.

| Test | Xử lý |
|---|---|
| `__tests__/u3/components.test.tsx`, ca `SiteNav`: mở/đóng và giữ trang (dòng ~50), "keeps the focus inside while open" (~88), "closes when the page changes" (~101), Escape, nhấp ngoài và nhấp liên kết | thay bằng ca của `DockNav` |
| Cùng tệp, fixture `nav()` (truyền `menuLabel`, `closeLabel`, import `SiteNav`) và ca "marks the current page" | sửa theo `DockNav`: giữ nội dung ca, bỏ hai prop |
| `tests/e2e/specs/u3-public-site.spec.ts`, ca "the menu works from the keyboard on a narrow screen" (dòng 96) | thay bằng ca dock dùng được bằng bàn phím ở 375 px: `focus()` vào liên kết của dock (hoặc `Shift+Tab` từ cuối trang), Enter vào liên kết; không đếm số lần Tab cố định |
| Cùng tệp, ca "without scripts the links are a list in the header" (dòng 135) | đổi ý thành "không có JavaScript thì dock và mọi liên kết vẫn hiện đầy đủ"; bỏ dòng kiểm `menu-button` ẩn |

Giữ nguyên và phải xanh: ca `navItems` (kể cả ca bật `FEATURE_BLOG` đòi `/vi/blog`), `SkipLink`/`SiteHeader` (brand, language-switch, theme-toggle), footer, `pages.test.tsx:383` và e2e dòng 89 (cần `data-testid="site-header"` trên dock), ca skip link, bật tắt sáng/tối, 404, `skeleton.spec.ts`.

## Khóa i18n

Không thêm khóa mới: dock dùng `nav.label`, `nav.home`, `nav.projects`, `nav.cv`, `nav.contact`, `site.homeLink`, `theme.*` và `lang.*` đã có; nút sáng/tối và chuyển ngôn ngữ chỉ có biểu tượng hoặc mã `EN`/`VI` kèm nhãn truy cập hiện có. Gỡ `nav.menu` và `nav.closeMenu` khỏi `en.ts` và `vi.ts` cùng lúc với prop `menuLabel`/`closeLabel`.

## Tệp thay đổi và bị gỡ

- Sửa test hỗ trợ: `tests/e2e/support/page-checks.ts` (`expectNoSeriousAccessibilityViolations` đang chờ `getAnimations().finished`, promise này không bao giờ xong với animation theo `view()`; đổi để đặt `reducedMotion: 'reduce'` trước khi chạy axe và không chờ animation cuộn), và nơi đặt `reducedMotion: 'reduce'` cho test ảnh chụp là `playwright.config` của bộ e2e (hoặc `test.use` ở từng spec); liệt kê trong checkpoint của U1.
- Sửa: `components/layout/ThemeToggle.tsx` và `LanguageSwitch.tsx` (chỉ markup/lớp CSS để hiện biểu tượng hoặc mã `EN`/`VI` trên màn hình hẹp), `app/[locale]/layout.tsx` (thứ tự DOM, `DOCK_SCRIPT`, truyền `siteName`), `app/[locale]/page.tsx` (truyền `siteName` cho `Hero`), `components/layout/SiteHeader.tsx`, `SiteFooter.tsx`, `components/pages/HomeSections.tsx` (`Hero`: thêm prop `siteName`), `CvAction.tsx`/`CvDownloadButton.tsx` (chỉ kiểu), `app/globals.css`, `lib/i18n/en.ts`, `vi.ts`.
- Mới: `components/layout/DockNav.tsx` (nhận `NavItem`; kiểu `NavItem` chuyển về đây và `SiteHeader.tsx` import lại), `components/layout/dock-script.ts`, `components/pages/MediaPlaceholder.tsx`, `app/web-theme.css`.
- Gỡ: `components/layout/SiteNav.tsx` và CSS cũ `.site-header`, `.site-header-inner`, `.menu-button`, `.nav-panel` (không test nào còn dùng các lớp này; kiểm bằng tìm kiếm trước khi gỡ).

## Sources

- [scope] Workflow-selected scope: feature.
- Unit: `unit-of-work.md` (U1) và `unit-of-work-story-map.md` ở `inception/units-generation/`.
- Requirements: `requirements.md` (FR1.1, FR3.1–FR3.5, FR5.1–FR5.3, FR6.1, FR6.2, FR7.1, FR7.2; NFR1–NFR7).
- Components: `components.md` và `decisions.md` ở `inception/domain-design/`.
- Mockups: `mockups.md`, `interaction-spec.md`, `design-system-mapping.md`, `accessibility-checklist.md` ở `inception/refined-mockups/`.
- Câu trả lời: Q1 (`DOCK_SCRIPT` nội tuyến có nonce), Q2 (SVG nội tuyến), Q3 (ảnh hero eager, fetchpriority high) trong `functional-design-questions.md`.
- Code hiện có: `app/layout.tsx`, `app/[locale]/layout.tsx`, `components/layout/*`, `components/pages/HomeSections.tsx`, `CvAction.tsx`.

## Assumptions & Open Questions

None.
