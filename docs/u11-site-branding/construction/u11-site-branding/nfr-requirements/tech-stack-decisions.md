# Tech Stack Decisions – u11-site-branding

Đầu vào: `technology-stack.md` (codekb), `requirements.md` (Constraints), `components.md` và `decisions.md` (ADR-U11-001 đến ADR-U11-007), `nfr-requirements-questions.md` ([Q1] đến [Q4]). Stack đã chốt từ trước; U11 không thêm thư viện mới.

| ID | Quyết định | Lý do | Lựa chọn khác đã xét | Nguồn |
|---|---|---|---|---|
| NFR25.4 | Backend: .NET 10 Minimal API, EF Core 10 với Npgsql, PostgreSQL 17, Serilog với Seq; giữ nguyên | Đã chốt, U11 là Unit thêm vào | Không có | technology-stack.md |
| NFR25.5 | Một bản ghi `SiteSettings` (id cố định, ràng buộc để không có bản ghi thứ hai), migration EF Core chỉ cộng thêm, tên bảng và cột snake_case, `updated_at` qua interceptor hiện có | Khớp quy ước cơ sở dữ liệu của dự án; tương thích ngược | Lưu trong bảng cấu hình khóa-giá trị: mất ràng buộc kiểu và khóa phiên bản | ADR-U11-003, team.md |
| NFR23.15 | Giới hạn tần suất dùng `System.Threading.RateLimiting` và chính sách `public-read` hiện có; không thêm chính sách | Đã có và đã đọc địa chỉ client qua proxy tin cậy | Chính sách riêng `public-branding` 120/phút: thêm cấu hình không cần thiết | [Q4] |
| NFR23.16 | Đọc công khai có `Cache-Control: public, max-age=60`; Public site gắn thẻ cache `branding` và `profile`, hết hạn tối đa 5 phút, thời hạn chờ 1 giây | Cân bằng độ tươi và tải; giữ giá trị mới ≤ 10 giây khi tín hiệu tới | `no-store` hoặc `max-age=300` | [Q1], [Q3] |
| NFR22.18 | Web (Next.js): theme đặt trên `<html>` ở `app/layout.tsx` đã dựng theo từng yêu cầu; theme áp qua biến CSS của `packages/design-tokens`, không CSS tùy ý | Không nháy sai theme; không thêm phụ thuộc | Áp theme ở client sau khi tải: nháy sai theme | ADR-U11-004, ADR-U11-005 |
| NFR22.19 | Admin (Vite, React, shadcn/ui, Tailwind): màn hình A7 là một biểu mẫu với xem trước dựng trong trang; trang đăng nhập hiện mặc định ngay rồi áp giá trị khi về | Giữ stack; đã chấp nhận nháy một lần (mockups S6) | Chờ kết quả rồi mới hiện: chậm khi API lỗi | [Q2] |
| NFR21.5 | Năm theme là hằng trong gói `packages/design-tokens` kèm kiểm tra tương phản tự động chạy trong `verify.ps1`; cơ sở dữ liệu chỉ lưu mã theme | Một nguồn cho cả hai site; theme không qua kiểm tra không vào danh sách | Lưu bảng màu trong cơ sở dữ liệu: cho nhập màu tùy ý, vi phạm FR24.6 | ADR-U11-005 |
| NFR25.6 | Kiểm tra: backend xUnit và Testcontainers, UI Vitest và React Testing Library và MSW, E2E Playwright với axe, Lighthouse CI ma trận 5 theme × 2 chế độ; hợp đồng bằng sinh lại client OpenAPI | Theo team.md | Không có | team.md |
| NFR25.7 | Không dùng dịch vụ AWS; không publish port; không bí mật mới | Ràng buộc dự án | Không có | project.md |

## Thư viện mới ở U11

Không có.

## Sources

- `inception/domain-design/decisions.md` (ADR-U11-003, ADR-U11-004, ADR-U11-005)
- `construction/u11-site-branding/nfr-requirements/nfr-requirements-questions.md` ([Q1] đến [Q4])
- `aidlc/spaces/default/memory/team.md`, `project.md`

## Assumptions & Open Questions

None.
