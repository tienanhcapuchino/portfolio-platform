# Frontend Components – u1-theme-dock-hero

Cấu trúc component, props và trạng thái của Unit. Hành vi chi tiết và tiêu chí đạt nằm ở `functional-spec.md`. Công nghệ: Next.js (App Router), React 19, CSS thuần trong `apps/web`; không thêm thư viện.

## Cây component (phần Unit này chạm)

```text
app/layout.tsx (root, force-dynamic, BOOT_SCRIPT)           [không đổi]
└─ app/[locale]/layout.tsx                                  [sửa: đổi thứ tự, thêm DOCK_SCRIPT]
   ├─ SkipLink                                              [giữ]
   ├─ main#content.site-main
   │   └─ page (Hero ở trang chủ)                           [Hero sửa]
   ├─ SiteFooter                                            [sửa: đệm dưới]
   ├─ SiteHeader (= dock, "FloatingDock" của components.md) [viết lại, giữ tên xuất]
   │   └─ <nav aria-label>
   │       ├─ DockNav (client)                              [thay SiteNav]
   │       ├─ LanguageSwitch (client)                       [giữ hành vi, sửa markup]
   │       └─ ThemeToggle (client)                          [giữ hành vi, sửa markup]
   └─ <script nonce dangerouslySetInnerHTML={DOCK_SCRIPT}>  [mới, đặt SAU dock]
```

Khối mới: `MediaPlaceholder`, `DockNav`, `DOCK_SCRIPT`, `web-theme.css`. Khối sửa: `SiteHeader.tsx` (vẫn xuất `SkipLink`, `navItems`, `SiteHeader`), `SiteFooter`, `Hero`, `CvAction`/`CvDownloadButton` (chỉ kiểu), `[locale]/layout.tsx`, `globals.css` (nạp theme, `.reveal`, kiểu dock/hero/nút).

## SiteHeader (dock)

| Mục | Giá trị |
|---|---|
| Loại | server component, xuất từ `components/layout/SiteHeader.tsx` |
| Props | `locale: Locale`, `siteName: string` (không đổi) |
| Render | `<header className="site-dock" data-testid="site-header">` bọc `<nav aria-label={t('nav.label')}>`; trong đó `DockNav`, `LanguageSwitch`, `ThemeToggle` |
| Dữ liệu | `navItems(locale)` rồi lọc `id !== 'blog'` |
| Thuộc tính do script đặt | `data-hidden`, `inert` (không có trong JSX) |
| Testid giữ nguyên | `site-header`, `brand`, `nav-<id>`, `language-switch`, `theme-toggle` |

## DockNav

| Mục | Giá trị |
|---|---|
| Loại | client component (`'use client'`), thay `SiteNav` |
| Props | `items: readonly NavItem[]`, `siteName: string` (chữ hiển thị trong `<span>` của mục Home, luôn có trong DOM), `homeAriaLabel: string` (`${siteName} - ${t('site.homeLink')}`, giữ đúng `aria-label` hiện có của `brand`) |
| Trạng thái | không có state; chỉ `usePathname()` (qua `stripLocale`) để suy `aria-current="page"` |
| Render | danh sách `<ul>` các `<a data-testid="nav-<id>">` có biểu tượng SVG `aria-hidden` và nhãn; mục `home` có `data-testid="brand"` |
| Bỏ | nút menu, mở/đóng, Escape, nhấp ngoài, khóa cuộn trang |
| Lỗi/Trống | `items` rỗng thì chỉ hiển thị phần công cụ; không ném lỗi |

Biểu tượng: bốn SVG nhỏ tự viết (Home, Dự án, CV, Liên hệ), nét `currentColor`, `aria-hidden`, kích thước theo CSS.

## DOCK_SCRIPT (DockAutoHide)

| Mục | Giá trị |
|---|---|
| Loại | hằng chuỗi xuất từ module (ví dụ `components/layout/dock-script.ts`), nhúng nội tuyến có `nonce` |
| Đầu vào | dock tìm trễ (lazy) bên trong từng handler bằng `document.querySelector('[data-testid="site-header"]')` (script chạy sau dock, nhưng tìm trễ để không phụ thuộc thứ tự), `window.scrollY`, `matchMedia('(prefers-reduced-motion: reduce)')` kèm sự kiện `change` |
| Đầu ra | đặt/bỏ `data-hidden` và `inert` trên dock |
| Lỗi | mọi bước bọc `try/catch`; thiếu dock hoặc `matchMedia` thì không làm gì (dock luôn hiện) |
| Test | chạy chuỗi trong jsdom với các chuỗi cuộn giả lập: xuống, lên, đảo chiều, `focusin`, reduced-motion (kể cả đổi giữa chừng); thêm ca chèn dock vào DOM sau khi script đã chạy để chứng minh tìm trễ hoạt động |

## MediaPlaceholder

| Mục | Giá trị |
|---|---|
| Loại | server component, `components/pages/MediaPlaceholder.tsx` |
| Props | `variant: 'avatar' \| 'cover'`, `name?: string` (lấy chữ cái đầu cho avatar theo quy tắc ở `functional-spec.md`), `image?: { publicPath: string; alt: string }` (`alt` đã được `Hero`/`ProjectCard` chuyển từ đối tượng đa ngôn ngữ bằng `pick`), `priority?: boolean`, `size?: number` |
| Trạng thái | có ảnh → `<img>` (avatar: `eager`, `fetchpriority="high"`, `width`/`height`); không ảnh → khung giữ chỗ (avatar: vòng tròn chữ cái đầu `aria-hidden`; cover: khung 16:9 gradient) |
| Ghi chú | không ca "ảnh tải lỗi" (ngoài FR6.1); cover chỉ được dùng ở U2 nhưng khối được viết đủ hai chế độ ở U1 vì Hero và ProjectCard dùng chung |

## Hero (trong HomeSections)

| Mục | Giá trị |
|---|---|
| Props | `locale`, `page`, `availability` (không đổi) |
| Render | `section.hero` có nền lưới chấm; `MediaPlaceholder` avatar; h1; headline; summary; `.hero-actions` giữ thứ tự và testid hiện có (`hero`, `hero-contact`, `hero-github`, `hero-linkedin`) |
| Trạng thái dữ liệu | theo bảng Workflow 5 của `functional-spec.md` |
| h1 | tên hồ sơ theo locale; `profile` null hoặc không có bản dịch cho locale thì `siteName` (thêm prop `siteName`; `app/[locale]/page.tsx` truyền `siteName` từ `siteNameOf`) |

## SiteFooter

Giữ props `locale`, `siteName`; thêm lớp đệm dưới bằng biến `--dock-height`; giữ testid `site-footer`, `footer-privacy`, `footer-rss`.

## CvAction và CvDownloadButton

Chỉ đổi kiểu qua class `.button` và biến thể; props, logic tải, trạng thái đang tải, giới hạn tốc độ, lỗi và thử lại giữ nguyên. U3 chỉ đặt chúng vào trang CV.

## Tích hợp API và tương tác

- Không có lời gọi API mới. Dữ liệu hồ sơ đến từ `profileOrNull` và `page` như hiện nay; `siteName` từ `siteNameOf`.
- Tương tác: bấm liên kết (điều hướng thường), bấm `ThemeToggle` (đổi lớp `light`/`dark`, lưu `localStorage`), bấm `LanguageSwitch`, cuộn (script dock). Không có biểu mẫu nên không có quy tắc kiểm tra nhập liệu.

## Sources

- [scope] Workflow-selected scope: feature.
- Unit: `unit-of-work.md` (U1).
- Requirements: `requirements.md` (FR1.1, FR3.1–FR3.5, FR5.x, FR6.x, FR7.x).
- Components: `components.md` ở `inception/domain-design/`.
- Mockups và đặc tả tương tác: `inception/refined-mockups/`.
- Code hiện có: `components/layout/SiteHeader.tsx`, `SiteNav.tsx`, `SiteFooter.tsx`, `ThemeToggle.tsx`, `components/pages/HomeSections.tsx`, `app/[locale]/layout.tsx`.

## Assumptions & Open Questions

None.
