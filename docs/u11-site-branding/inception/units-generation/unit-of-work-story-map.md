# Unit of Work Story Map – U11 Site Branding

Đầu vào: `unit-of-work.md`, `unit-of-work-dependency.md` (cùng thư mục), `inception/requirements-analysis/requirements.md`, `inception/refined-mockups/mockups.md` và `inception/domain-design/components.md`. User Stories đã bỏ qua nên mỗi hàng khóa theo yêu cầu chức năng FR.

## Bảng yêu cầu → Unit

| Yêu cầu | Unit | Directory | Ghi chú |
|---|---|---|---|
| FR21.1 | U11 | u11-site-branding | Bản cài đặt giao diện, thêm "Tên site" (Branding, SiteSettings) |
| FR21.2 | U11 | u11-site-branding | Ghi chỉ admin, đọc công khai (Branding) |
| FR21.3 | U11 | u11-site-branding | Mặc định bằng giao diện hiện tại (Branding, PublicSite) |
| FR21.4 | U11 | u11-site-branding | Hiện trong ≤ 10 giây (CacheRefresh, PublicSite) |
| FR21.5 | U11 | u11-site-branding | Khóa phiên bản (Branding, S5) |
| FR22.1 | U11 | u11-site-branding | Logo chung và logo riêng (Branding, S1) |
| FR22.2 | U11 | u11-site-branding | Bản logo cho giao diện tối (Branding, PublicSite, S1) |
| FR22.3 | U11 | u11-site-branding | Kiểu hiển thị logo ở header (PublicSite, S1, S3) |
| FR22.4 | U11 | u11-site-branding | Logo ở header, thanh bên, trang đăng nhập (PublicSite, AdminApp, S3, S6) |
| FR22.5 | U11 | u11-site-branding | Ảnh logo và favicon bị chặn xóa (Media, Branding) |
| FR22.6 | U11 | u11-site-branding | Chỉ ảnh raster qua Media (Media, S2) |
| FR22.7 | U11 | u11-site-branding | Kích thước logo, không xê dịch bố cục (PublicSite, Branding) |
| FR23.1 | U11 | u11-site-branding | Favicon từ một ảnh vuông (PublicSite, ADR-U11-007) |
| FR23.2 | U11 | u11-site-branding | Favicon mặc định `icon.svg` (PublicSite) |
| FR23.3 | U11 | u11-site-branding | Kiểm tra favicon vuông và đủ lớn (Branding, Media, S2) |
| FR24.1 | U11 | u11-site-branding | Năm theme, sáng và tối (gói token, S1) |
| FR24.2 | U11 | u11-site-branding | Theme Public site và Admin độc lập (Branding, S1) |
| FR24.3 | U11 | u11-site-branding | Bốn bảng màu mới (gói token) |
| FR24.4 | U11 | u11-site-branding | Kiểm tra tương phản tự động (gói token) |
| FR24.5 | U11 | u11-site-branding | Theme trong HTML đầu tiên (PublicSite) |
| FR24.6 | U11 | u11-site-branding | Theme chỉ đổi màu (gói token, Branding) |
| FR25.1 | U11 | u11-site-branding | Bản quyền một chuỗi có năm và tên site (Branding, PublicSite) |
| FR25.2 | U11 | u11-site-branding | Bản quyền ở footer, thanh bên, trang đăng nhập (PublicSite, AdminApp, S3, S6) |
| FR25.3 | U11 | u11-site-branding | Mặc định là mẫu hiện tại (Branding) |
| FR25.4 | U11 | u11-site-branding | Văn bản thuần, không thực thi (Branding, PublicSite, AdminApp) |
| FR25.5 | U11 | u11-site-branding | Năm tính lúc xem trang (PublicSite) |
| FR26.1 | U11 | u11-site-branding | Mục Cài đặt giao diện trong thanh bên (AdminApp) |
| FR26.2 | U11 | u11-site-branding | Bốn nhóm, mỗi nhóm khôi phục độc lập (AdminApp, S1) |
| FR26.3 | U11 | u11-site-branding | Khung xem trước (AdminApp, S1) |
| FR26.4 | U11 | u11-site-branding | Khôi phục mặc định có xác nhận (AdminApp, S4) |
| FR26.5 | U11 | u11-site-branding | Trạng thái màn hình và xác nhận khi rời (AdminApp, S1, S4) |
| FR26.6 | U11 | u11-site-branding | Chống bấm đúp Lưu (AdminApp) |
| FR27.1 | U11 | u11-site-branding | Trang đăng nhập có logo, theme, bản quyền (AdminApp, Branding, S6) |
| FR27.2 | U11 | u11-site-branding | Lỗi API thì dùng mặc định, không chặn đăng nhập (AdminApp, S6) |

Reached through: các màn hình admin và trang công khai do chính U11 xây (`unit-of-work.md`, mục Trách nhiệm); U11 là Unit loại `service` nên mọi yêu cầu đều có Unit xây màn hình hoặc endpoint tương ứng.

## Bảng màn hình → Unit

| Màn hình hoặc thành phần | Unit |
|---|---|
| S1 Cài đặt giao diện (A7 trong unit-of-work của chương trình) | U11 |
| S2 Hộp chọn ảnh cho logo và favicon, thông báo chặn xóa ở trang Media | U11 |
| S3 Header và footer của Public site | U11 |
| S4 Hộp xác nhận khôi phục mặc định và bỏ thay đổi | U11 |
| S5 Hộp xung đột phiên bản | U11 |
| S6 Thanh bên Admin và trang đăng nhập | U11 |

## Thứ tự bên trong Unit

Do Delivery Planning chốt theo dependency-first: lưu và đọc cài đặt (Branding, Media, CacheRefresh, hợp đồng) trước, rồi gói token và theme, rồi Public site, rồi màn hình Cài đặt và giao diện Admin, kiểm thử E2E và chất lượng sau cùng.

## Coverage

Cả 34 yêu cầu chức năng (FR21.1 đến FR27.2) được gán Unit U11; Unit U11 có đủ các hàng. Không có yêu cầu nằm ngoài Construction và không có yêu cầu bị hoãn.

## Assumptions & Open Questions

None.
