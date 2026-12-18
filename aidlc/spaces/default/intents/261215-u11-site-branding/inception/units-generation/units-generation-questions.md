# Kế hoạch và câu hỏi Units Generation – U11 Site Branding

Đầu vào: `inception/domain-design/components.md` và `decisions.md` (ADR-U11-001 đến ADR-U11-007), `inception/requirements-analysis/requirements.md` (FR21–FR27, NFR21–NFR25), `inception/refined-mockups/mockups.md` và `interaction-spec.md` (S1–S6), và mục U11 trong `docs/inception/units-generation/unit-of-work.md` (kind `service`, độ phức tạp M, phụ thuộc U3, U5, U6 đều đã xong).

## Kế hoạch đề xuất

- **Số Unit:** một Unit `u11-site-branding`, ID `U11`, khớp tên nhánh `unit/u11-site-branding` đã tạo.
- **Phụ thuộc:** `depends_on: []` trong intent này, vì U3 (Public site), U5 (Media, đăng ký chỗ dùng ảnh) và U6 (nội dung, CacheRefresh, hộp chọn ảnh, hộp xung đột) đã xong và nằm ngoài DAG của intent.
- **Phạm vi Unit:** thành phần mới Branding (SiteSettings, đọc công khai, ghi của admin, khóa phiên bản, kiểm tra hợp lệ, năm theme), mở rộng Media (loại chỗ dùng mới, truy vấn kích thước ảnh, migration), mở rộng CacheRefresh và hợp đồng tag, PublicSite (header, footer, theme ở `<html>`, favicon, giá trị mặc định khi lỗi), AdminApp (màn hình Cài đặt S1, hộp S2 đến S5, logo, theme, bản quyền ở thanh bên và trang đăng nhập S6), gói token (5 theme, kiểm tra tương phản).
- **Thứ tự bên trong Unit:** dependency-first, phần lưu và đọc cài đặt trước, màn hình sau (scope-document); Delivery Planning chốt thứ tự cụ thể.
- **Walking skeleton:** đã xong ở U1; intent này không phải skeleton.

## Q1. [Kiến trúc] Giữ U11 là một Unit duy nhất hay tách thành nhiều Unit nhỏ?

Lý do hỏi: U11 cỡ M gồm backend Branding, thay đổi nhỏ ở Media và CacheRefresh, giao diện Admin và thay đổi ở Public site. Tách đôi cho phép duyệt và merge từng phần nhưng thêm một nhánh và một checkpoint.

A. Một Unit `u11-site-branding` (khớp nhánh `unit/u11-site-branding` đã tạo, cách làm của U5 và U6, một checkpoint duyệt cuối)
B. Hai Unit: `u11a-branding-api` (Branding, Media, CacheRefresh, hợp đồng) rồi `u11b-branding-ui` (Admin, Public site, theme), mỗi Unit một nhánh và một checkpoint
X. Other (please specify)

[Answer]: A

## Q2. [Kiến trúc] Loại (kind) của Unit để chọn bộ tài liệu thiết kế ở Construction?

Lý do hỏi: chương trình gốc ghi U11 là `service`; loại quyết định Unit có đủ tài liệu thiết kế (mô hình nghiệp vụ, thiết kế NFR, thiết kế hạ tầng) hay bộ rút gọn.

A. `service` (như chương trình gốc: có bảng và migration mới, endpoint đọc công khai và ghi, hợp đồng tag cache, cộng giao diện admin và web)
B. `ui` (bộ tài liệu rút gọn; không hợp vì có phần backend mới)
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Giữ U11 là một Unit duy nhất `u11-site-branding` (ID U11), khớp nhánh `unit/u11-site-branding`, một checkpoint duyệt cuối; không phụ thuộc Unit nào trong intent này.
- Q2: Loại Unit là `service`: có bảng và migration mới, endpoint đọc công khai và ghi, hợp đồng tag cache, cộng giao diện admin và web (như chương trình gốc).

- Looks correct
- Request changes

[Answer]: Looks correct
