# Unit of Work – Giao diện public site

Ba Unit, đều loại `ui`, cùng sửa `apps/web`; không đổi API, dữ liệu, admin hay hạ tầng. Mỗi Unit chạy trên một nhánh `unit/<tên>` do chủ dự án tạo. [Q1]

| Unit ID | Directory | Kind | Complexity | Deployment |
|---|---|---|---|---|
| U1 | u1-theme-dock-hero | ui | M | Nằm trong image `web` hiện có |
| U2 | u2-home-and-cards | ui | M | Nằm trong image `web` hiện có |
| U3 | u3-pages-and-states | ui | M | Nằm trong image `web` hiện có |

## U1 – u1-theme-dock-hero (walking skeleton)

- **Mô tả:** lát cắt nhỏ nhất chạy xuyên suốt: phong cách mới, dock mới và hero mới trên trang chủ EN và VI; các khối còn lại tạm giữ kiểu cũ nhưng vẫn đọc được. [Q2]
- **Khối:** WebThemeLayer, RevealEffect, MediaPlaceholder, FloatingDock, DockAutoHide, SiteFooter; `Hero` trong HomeSections.
- **Trách nhiệm:** lớp màu `web-theme.css` (nền trung tính cộng màu nhấn xanh dương, sáng và tối) và nền lưới chấm; class `.reveal`; dock cố định ở đáy với `navItems` đã lọc Blog, ThemeToggle, LanguageSwitch, mục Liên hệ theo `FEATURE_CONTACT`; tự ẩn khi cuộn; footer có đệm dưới cho dock; hero có avatar hoặc chữ cái đầu, tên, tagline, nút Tải CV, Liên hệ, GitHub, LinkedIn; liên kết bỏ qua tới nội dung; khóa i18n mới.
- **Màn hình/điều khiển:** hero, dock, footer của mọi trang (kể cả ca 404 trong locale và lỗi vận hành vì dùng chung layout).
- **Ghi chú:** admin và gói `@portfolio/design-tokens` không đổi; script tự ẩn dùng nonce hiện có.
- **Nơi các thành phần cũ ở lại (R-02):**
  - `SiteHeader.tsx` vẫn xuất `SkipLink` và `navItems` nguyên vẹn, và vẫn xuất `SiteHeader` (nay vẽ dock: tên site `data-testid="brand"`, `language-switch`, `theme-toggle`). `app/[locale]/layout.tsx` vẫn gọi `SkipLink` và `SiteHeader`, chỉ chuyển vị trí của `SiteHeader` xuống sau `SiteFooter` trong DOM để thứ tự Tab là nội dung, footer, dock.
  - `SiteNav.tsx` đổi thành `DockNav` (client, giữ `usePathname` để đặt `aria-current="page"`; bỏ nút menu và hành vi mở/đóng vì dock luôn hiện đủ mục). Chỉ khối này là client trong dock; phần còn lại của dock là server component.
  - Phần tử dock giữ `data-testid="site-header"` (và các testid `brand`, `nav-<id>`, `language-switch`, `theme-toggle`, `skip-link`) để các ca kiểm `site-header` trong `__tests__/u3/pages.test.tsx:383` và `tests/e2e/specs/u3-public-site.spec.ts:89` (404 trong locale vẫn có header) tiếp tục xanh mà không sửa. [R-06]
  - Test hiện có trong `__tests__/u3/components.test.tsx`: các ca `navItems`, `SkipLink`/`SiteHeader` (brand, language-switch, theme-toggle) và footer giữ nguyên và phải xanh.
  - Danh sách đầy đủ test bị thay thế có chủ ý (chỉ vì nút menu và menu thu gọn không còn), được nêu ở checkpoint của U1 để chủ dự án xác nhận: (1) trong `components.test.tsx`, các ca của `SiteNav` về nút menu (mở/đóng và giữ trang, Escape, nhấp ngoài và nhấp liên kết) được thay bằng ca của `DockNav`, giữ ca "marks the current page"; (2) trong `tests/e2e/specs/u3-public-site.spec.ts`, ca "the menu works from the keyboard on a narrow screen" (dòng 96, dùng `menu-button`, `aria-expanded`, Escape) được thay bằng ca kiểm dock ở 375 px dùng được bằng bàn phím (Tab tới dock, Enter vào liên kết); ca "without scripts the links are a list in the header" (dòng 135) đổi ý thành "không có JavaScript thì dock và mọi liên kết vẫn hiện đầy đủ" và bỏ dòng kiểm `menu-button` ẩn. Ca skip link, bật tắt sáng/tối và ca 404 giữ nguyên.
  - Khóa i18n `nav.menu` và `nav.closeMenu` bị gỡ khỏi `en.ts` và `vi.ts` cùng lúc với prop `menuLabel`/`closeLabel` của `DockNav`, vì không còn nơi dùng; ca test nào còn tham chiếu thì nằm trong danh sách trên. [R-08]
  - Thứ tự landmark: dock là phần tử `<header data-testid="site-header">` đặt sau `<footer>` trong DOM để Tab đi nội dung, footer rồi dock; bên trong là `<nav aria-label>` của dock. Việc `banner` đứng sau `contentinfo` làm thứ tự đọc của trình đọc màn hình đảo nhẹ; Functional Design chốt dock dùng `<nav aria-label>` làm landmark chính và cân nhắc `role="presentation"` cho `<header>` bọc ngoài nếu axe báo. [R-07]
- **`CvAction` (R-03):** U1 sở hữu việc restyle `CvAction`/`CvDownloadButton` và kiểu nút dùng chung (`.button`) vì hero dùng chúng; U3 chỉ đặt chúng vào trang CV và không sửa lại logic.
- **Tiêu chí hoàn thành của skeleton (R-05):** `pwsh -File scripts/verify.ps1` xanh; trang chủ EN `/` và VI `/vi` chạy với dữ liệu thật qua `docker compose` cục bộ, thấy theme mới, hero mới, dock và footer; ảnh chụp Playwright (360/768/1280, sáng và tối, `reducedMotion: 'reduce'`) cho phần U1 làm; các khối chưa làm lại vẫn đọc được trên nền mới và chưa có `.reveal` (chấp nhận được giữa U1 và U2).

## U2 – u2-home-and-cards

- **Mô tả:** hoàn thiện phần còn lại của trang chủ và thẻ dự án.
- **Khối:** ProjectCard; các khối còn lại của HomeSections (MetricsStrip, ProductionSystem, FeaturedProjects, ExperienceTimeline, SkillGroups).
- **Trách nhiệm:** thanh số liệu có liên kết nguồn, khối production (sơ đồ SVG, uptime, nút case study), thẻ dự án (ảnh bìa hoặc khung giữ chỗ, tag, tối đa 3 số liệu), timeline, nhóm kỹ năng; ẩn khối rỗng; blur-fade cho từng khối.
- **Màn hình/điều khiển:** các khối cấp h2 của trang chủ, thẻ dự án.
- **Ghi chú:** phụ thuộc U1 (theme, MediaPlaceholder, RevealEffect).

## U3 – u3-pages-and-states

- **Mô tả:** các trang còn lại và mọi trạng thái đặc biệt.
- **Khối:** ProjectPages, TagFilter, ErrorPages; kiểu của trang CV và Chính sách riêng tư.
- **Trách nhiệm:** danh sách dự án (lưới 1/2/3 cột, chip lọc), chi tiết dự án (số liệu, tag, ảnh bìa, Markdown trong cột đọc hẹp, liên kết quay lại), trang CV với nút Tải CV PDF, Chính sách riêng tư, ba ca lỗi/404 (404 trong locale, 404 gốc không dock, lỗi vận hành), trạng thái dữ liệu thiếu của các trang này.
- **Màn hình/điều khiển:** màn hình 2 đến 6 của `mockups.md`.
- **Ghi chú:** phụ thuộc U1 và U2 (dùng ProjectCard); sau Unit này chạy Build and Test: Lighthouse trang chủ EN/VI, ảnh chụp so sánh 360/768/1280 sáng và tối, độ phủ ≥ 80%.

## Ràng buộc chung

- Khóa i18n (`lib/i18n/en.ts`, `vi.ts`): mỗi Unit thêm khóa cho chữ mới của chính mình, luôn thêm cả EN và VI cùng lúc (U1: `nav.theme`, `nav.language` và nhãn dock; U2: nhãn thanh số liệu và khối production nếu đổi; U3: chữ của trạng thái lỗi/404 nếu đổi). [R-04]

- Mỗi Unit tự thêm test của phần mình (Vitest, và ảnh chụp Playwright chạy với `reducedMotion: 'reduce'` cho màn hình Unit đó làm); Build and Test chạy tổng. [Q3]
- Mỗi Unit phải qua `pwsh -File scripts/verify.ps1` trước khi đề nghị duyệt; chủ dự án tự commit, scope là tên Unit (ví dụ `feat(u1-theme-dock-hero): ...`).
- Các điểm mở R-01 đến R-06 của Domain Design (`aria-current` của dock, ca ảnh tải lỗi, SkipLink, khóa i18n, `x-nonce`, ánh xạ CV/Chính sách) và R-11 đến R-17 của Refined Mockups được xử lý trong Functional Design của Unit liên quan.

## Sources

- [desc] Initial description: làm lại public site kiểu Magic UI.
- [scope] Workflow-selected scope: feature.
- [Q1] Ba Unit loại `ui`.
- [Q2] Unit đầu gồm theme, dock, footer và Hero.
- [Q3] Mỗi Unit tự thêm test của mình.
- Components: `components.md` và `decisions.md` ở `inception/domain-design/`.
- Requirements: `requirements.md` ở `inception/requirements-analysis/`.

## Assumptions & Open Questions

None.
