# Functional Design – u1-theme-dock-hero – Câu hỏi

Bối cảnh từ code: `app/layout.tsx` là `force-dynamic`, đọc `x-nonce` và đã chèn `BOOT_SCRIPT` có nonce; CSP `script-src` có `'self'` và nonce; `SiteNav` (client) tính `aria-current` bằng `usePathname`; `ThemeToggle` và `LanguageSwitch` giữ nguyên. Các điểm đã chốt ở stage trước (dock lọc Blog khi render, giữ testid `site-header`, `DockNav` client, đệm dưới cho footer, thứ tự DOM header sau footer, gỡ `nav.menu`/`nav.closeMenu`) không hỏi lại.

## Q1. [Thiết kế] `DockAutoHide` được đưa vào trang bằng cách nào?

- A. Script nội tuyến có nonce (lấy `x-nonce` trong layout locale, giống `BOOT_SCRIPT`): không thêm request, không nới CSP, mã nằm trong repo dưới dạng hằng chuỗi có test
- B. Tệp tĩnh `public/dock-autohide.js` nạp bằng `<script src>` cùng nguồn gốc (`'self'`): cache được nhưng thêm một request trên đường tải trang
- X. Other (please specify)

[Answer]: A

## Q2. [Thiết kế] Biểu tượng của dock lấy từ đâu?

- A. SVG nội tuyến nhỏ tự viết (Home, Dự án, CV, Liên hệ), `aria-hidden`, không thêm thư viện biểu tượng
- B. Không dùng biểu tượng, chỉ chữ ở mọi kích cỡ
- X. Other (please specify)

[Answer]: A

## Q3. [Hiệu năng] Ảnh đại diện trong Hero tải thế nào để không làm hỏng LCP?

- A. Thẻ `<img>` thường (như `ProjectCard`), có `width`/`height` cố định, `loading="eager"` và `fetchpriority="high"`; hero không có `.reveal`
- B. Tải lười như ảnh thẻ dự án
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
