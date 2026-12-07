# Domain Design – Câu hỏi: các khối xây dựng của giao diện mới

Phạm vi: chỉ các khối giao diện trong `apps/web`; không có thực thể dữ liệu mới (dữ liệu thuộc API, không đổi). Mức Minimal: chỉ hỏi những chỗ có nhiều cách chia khối.

## Q1. [Kiến trúc] Dock nổi chia thành khối nào?

- A. `FloatingDock` (server component, nhận `navItems`, lọc Blog, chứa ThemeToggle và LanguageSwitch) cộng một khối nhỏ `DockAutoHide` (script có nonce, chỉ đặt `data-hidden`)
- B. Một client component duy nhất làm cả điều hướng lẫn tự ẩn
- X. Other (please specify)

[Answer]: A

## Q2. [Kiến trúc] Hiệu ứng blur-fade đặt ở đâu?

- A. Chỉ là class CSS `.reveal` trong stylesheet của web, không có component React (khớp quyết định CSS thuần)
- B. Component bọc `BlurFade` quanh từng khối
- X. Other (please specify)

[Answer]: A

## Q3. [Kiến trúc] Lớp màu riêng của `apps/web` (ghi đè `--pf-*`) đặt ở đâu?

- A. Một tệp CSS riêng `web-theme.css` trong `apps/web`, nạp sau gói token
- B. Ngay trong `globals.css` hiện có
- X. Other (please specify)

[Answer]: A

## Q4. [Kiến trúc] Khung giữ chỗ ảnh (chữ cái đầu cho avatar, gradient cho ảnh bìa) thuộc khối nào?

- A. Một khối dùng chung `MediaPlaceholder` cho cả Hero và `ProjectCard`
- B. Viết riêng bên trong Hero và bên trong `ProjectCard`
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
