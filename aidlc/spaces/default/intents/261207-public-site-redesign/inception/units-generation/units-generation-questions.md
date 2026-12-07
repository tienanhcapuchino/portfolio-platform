# Units Generation – Câu hỏi: chia công việc giao diện thành Unit

Bối cảnh: 11 khối ở `components.md`, tất cả là giao diện trong `apps/web`; không đổi API, admin, hạ tầng. Làm tuần tự, một người, mỗi Unit một nhánh `unit/<tên>` do chủ dự án tạo. Walking skeleton bật: Unit đầu là lát cắt nhỏ nhất chạy được xuyên suốt. Thứ tự giá trị (trang chủ → dự án → phần dùng chung) thuộc Delivery Planning, không hỏi ở đây.

## Q1. [Kiến trúc] Chia thành mấy Unit?

- A. Ba Unit, đều loại `ui`: `u1-theme-dock-hero` (WebThemeLayer, RevealEffect, MediaPlaceholder, FloatingDock, DockAutoHide, SiteFooter và Hero của trang chủ), `u2-home-and-cards` (các khối còn lại của trang chủ và ProjectCard), `u3-pages-and-states` (ProjectPages, TagFilter, CV, Chính sách riêng tư, ErrorPages)
- B. Năm Unit nhỏ hơn (theme, dock/footer, trang chủ, dự án, CV/lỗi): mỗi Unit ngắn nhưng nhiều nhánh và nhiều lần duyệt hơn
- C. Một Unit duy nhất cho toàn bộ giao diện: ít thủ tục nhưng khó duyệt và khó quay lại
- X. Other (please specify)

[Answer]: A

## Q2. [Kiến trúc] Unit đầu (walking skeleton) chứa gì để chạy được xuyên suốt?

- A. Theme mới, dock nổi, footer có đệm và Hero của trang chủ: người xem thấy phong cách mới và điều hướng mới ngay ở trang chủ EN và VI, các khối còn lại tạm giữ kiểu cũ nhưng vẫn đọc được
- B. Chỉ theme và dock, chưa đụng Hero
- X. Other (please specify)

[Answer]: A

## Q3. [Chất lượng] Test và ảnh chụp so sánh đặt ở đâu?

- A. Mỗi Unit tự thêm test cho phần của mình (Vitest, và ảnh chụp Playwright cho màn hình nó làm); Build and Test cuối chỉ chạy tổng, đo Lighthouse và kiểm lại độ phủ
- B. Dồn ảnh chụp và test hình ảnh vào Unit cuối
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
