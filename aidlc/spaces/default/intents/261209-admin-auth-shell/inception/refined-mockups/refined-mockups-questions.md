# Refined Mockups – câu hỏi (trang admin U4)

Bối cảnh: lần làm trước đã chốt shadcn/ui + Tailwind CSS cùng gói `@portfolio/design-tokens` dùng chung (xem `docs/inception/refined-mockups/design-system-mapping.md`), vùng chạm tối thiểu 44 px, tương phản 4.5:1, và admin chỉ tiếng Việt. Lần này wireframes đã chốt admin song ngữ Việt/Anh với nút `[VI|EN]` (Rough Mockups Q2 của intent này), nên điểm đó của lần trước bị thay thế. Các mục khác dùng lại, không hỏi lại. Phần mockup mức trung–cao cho các màn L1–L4, E1, H1 trong `wireframes.md`.

## Q1. [Design system] Dùng lại hệ thiết kế đã chốt

- A. Dùng lại đúng: shadcn/ui + Tailwind trong `apps/admin`, token từ `@portfolio/design-tokens`, thành phần sao vào `apps/admin` (không có package UI chung); admin là bản fork của shadcn-admin nên chỉ lấy các thành phần cần cho đăng nhập và khung
- B. Giữ shadcn/ui nhưng không dùng Tailwind cho admin (dùng CSS thuần hiện có)
- X. Other (please specify)

[Answer]: A. Dùng lại đúng: shadcn/ui + Tailwind trong `apps/admin`, token từ `@portfolio/design-tokens`, thành phần sao vào `apps/admin`; chỉ lấy thành phần cần cho đăng nhập và khung

## Q2. [Responsive] Mốc kích thước của admin

Requirements (FR8.3 và AC5.1.6) viết: màn đăng nhập dùng được từ 360 px, khung admin từ 1024 px; wireframes nói không thiết kế riêng cho điện thoại.

- A. Đăng nhập và thiết lập 2FA responsive từ 360 px; khung admin chỉ cam kết từ 1024 px (dưới đó thu sidebar thành ngăn kéo nhưng không cam kết kiểm thử)
- B. Cả đăng nhập lẫn khung admin responsive từ 360 px, sidebar thành ngăn kéo dưới 1024 px và được kiểm thử
- X. Other (please specify)

[Answer]: A. Đăng nhập và thiết lập 2FA responsive từ 360 px; khung admin chỉ cam kết từ 1024 px (dưới đó thu sidebar thành ngăn kéo nhưng không cam kết kiểm thử)

## Q3. [Giao diện] Cách trình bày các thông báo trạng thái

Có bốn loại thông báo: lỗi chung (sai thông tin), khóa tài khoản kèm giờ mở khóa, phiên hết hạn, và cảnh báo còn ≤ 2 mã khôi phục.

- A. Dùng khối thông báo (`Alert`) có biểu tượng và chữ, một biến thể cho mỗi loại (lỗi, cảnh báo, thông tin), nằm đầu thẻ đăng nhập hoặc dưới header; không dùng toast cho lỗi đăng nhập
- B. Dùng toast cho phiên hết hạn và đăng xuất, còn lỗi đăng nhập và khóa vẫn là khối thông báo trong thẻ
- X. Other (please specify)

[Answer]: B. Dùng toast cho phiên hết hạn và đăng xuất, còn lỗi đăng nhập và khóa vẫn là khối thông báo trong thẻ

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
