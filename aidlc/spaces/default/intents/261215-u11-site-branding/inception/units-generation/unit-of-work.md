# Unit of Work – U11 Site Branding

Đầu vào: `inception/domain-design/components.md` và `decisions.md` (ADR-U11-001 đến ADR-U11-007), `inception/requirements-analysis/requirements.md` (FR21–FR27, NFR21–NFR25), `inception/refined-mockups/mockups.md` và `interaction-spec.md`, và [Q1]–[Q2] trong `units-generation-questions.md`.

## Danh sách Unit

| Unit ID | Directory | Kind | Độ phức tạp | Mô hình triển khai |
|---|---|---|---|---|
| U11 | u11-site-branding | service | M | Mở rộng API (thành phần mới Branding, Media, CacheRefresh), admin và web hiện có; không thêm service mới vào Docker Compose |

## U11 – u11-site-branding

**Mô tả.** Cho chủ site tự đặt logo, favicon, theme, tên site và dòng bản quyền của cả Public site và trang Admin từ màn hình Cài đặt giao diện trong Admin, không sửa code và không deploy lại. Chưa cấu hình thì giao diện giữ nguyên như hiện tại; đổi xong Public site hiện trong ≤ 10 giây.

**Ranh giới.** Thành phần mới Branding (SiteSettings, đọc công khai, ghi của admin), phần mở rộng nhỏ của Media (loại chỗ dùng mới, truy vấn kích thước ảnh) và CacheRefresh (một tag mới), PublicSite (header, footer, theme, favicon), AdminApp (màn hình Cài đặt, logo, theme, bản quyền) và gói token dùng chung. Không gồm CV (U12), xác minh bot (U14), đổi mật khẩu (U13).

**Trách nhiệm.**

- Component Branding (ADR-U11-001): thực thể SiteSettings (một bản ghi, id cố định, số phiên bản 0 rồi 1, lưu cả bản, ADR-U11-003); kiểm tra hợp lệ (năm theme, kiểu logo, ảnh tồn tại, favicon vuông đủ lớn, giới hạn chuỗi); trường "Tên site" riêng (ADR-U11-002); đọc công khai trả giá trị đã quyết kèm kích thước ảnh và mặc định; ghi của admin dưới `RequireAdmin`; đăng ký và hủy chỗ dùng ảnh; báo CacheRefresh sau khi lưu; cache header, giới hạn tần suất và thời hạn xử lý của endpoint đọc công khai.
- Component Media (ADR-U11-006): loại chỗ dùng `sitesettings` với vai trò `logo` và `favicon`; migration nới `ck_media_usages_kind` và `ck_media_usages_role`, tương thích ngược; truy vấn kích thước ảnh theo mã; thông báo chặn xóa nêu tên chỗ dùng ở trang Media.
- Component CacheRefresh: thêm tag của cài đặt giao diện vào tập tag cho phép (hợp đồng C8 của chương trình), Branding gọi như Content.
- Component PublicSite (ADR-U11-004, ADR-U11-007): đọc giá trị đã quyết qua lời gọi có cache gắn tag và thời hạn chờ; header (logo cạnh tên, logo thay tên, tên site bằng chữ), footer (bản quyền có năm và tên site thay vào), theme trên `<html>` ở layout gốc, favicon bằng thẻ liên kết tới một ảnh; giá trị mặc định khi lỗi và không cache kết quả lỗi dưới tag.
- Component AdminApp (mockups S1–S6): mục "Cài đặt giao diện" trong thanh bên, màn hình S1 (bốn nhóm, một nút Lưu, hai khung xem trước, khôi phục từng nhóm), hộp chọn ảnh S2, hộp xác nhận S4, hộp xung đột S5, logo, theme, bản quyền ở thanh bên, ngăn kéo và trang đăng nhập S6; ô "Tên site" (vị trí chủ dự án duyệt ở Functional Design, OQ-U11-7).
- Gói `packages/design-tokens` (ADR-U11-005): năm theme (Claude, Ocean, Forest, Violet, Slate) mỗi theme sáng và tối, bộ kiểm tra tương phản tự động cho mọi cặp token (C1); theme Claude sinh đúng CSS như trước U11.
- Hợp đồng API và client: hợp đồng OpenAPI của endpoint công khai và quản trị, enum mã theme đồng bộ C# và TypeScript, client sinh lại (U11 Contract Design).
- Chất lượng: E2E Playwright cho luồng đặt logo, đổi theme, bản quyền, khôi phục, xung đột phiên bản và trạng thái cài đặt không đọc được; axe và Lighthouse ≥ 95 trên Public site với mọi theme (NFR21); axe trên S1 và trang đăng nhập với theme mặc định (NFR24); test bảo mật ở mức API (NFR23); coverage ≥ 80% (NFR25).

**Quyết định kế thừa.** ADR-006 và ADR-009 của chương trình, ADR-001 đến ADR-005 của U5, U6-ADR-001 đến U6-ADR-005, và ADR-U11-001 đến ADR-U11-007 của intent này.

**Ghi chú triển khai và ràng buộc.**

- Điều kiện chặn của Functional Design: OQ-U11-1 (khóa phiên bản, hợp đồng lưu), OQ-U11-2 (kích thước tối thiểu favicon), OQ-U11-3 (giới hạn chuỗi bản quyền), OQ-U11-5 (cú pháp `{year}` và `{name}`), OQ-U11-7 (vị trí ô "Tên site" do chủ dự án duyệt). Của Code Generation: OQ-U11-4 (bảng màu, tương phản đo được). Của Contract Design: truy vấn kích thước ảnh của Media và tag mới của C8.
- OQ-U11-8 (FR23.1 hiểu hẹp: một ảnh favicon, không sinh kích thước) đã được chủ dự án xác nhận ở gate Domain Design.
- Migration DB tương thích ngược để rollback được (NFR25).
- Dữ liệu và ảnh nằm trên VPS; không thêm dịch vụ ngoài; không ảnh hưởng Odoo `odoo-school`; không publish port; không thêm secret mới.
- Thứ tự bên trong: dependency-first, phần lưu và đọc cài đặt trước, màn hình sau; Delivery Planning chốt thứ tự cụ thể.

## Assumptions & Open Questions

None.
