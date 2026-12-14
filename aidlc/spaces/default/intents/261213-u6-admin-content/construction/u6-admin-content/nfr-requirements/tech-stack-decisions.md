# Tech Stack Decisions – u6-admin-content

Đầu vào: `technology-stack.md` (codekb), `requirements.md` (Constraints), `components.md` (U6-ADR-001 đến U6-ADR-005), `nfr-requirements-questions.md` ([Q1], [Q2]). Stack đã chốt từ trước; U6 chỉ thêm thư viện ở hai chỗ dưới đây.

| ID | Quyết định | Lý do | Lựa chọn khác đã xét | Nguồn |
|---|---|---|---|---|
| NFR17.15 | Backend: .NET 10 Minimal API, EF Core 10 với Npgsql, PostgreSQL 17, Serilog với Seq; giữ nguyên | Đã chốt, U6 là Unit thêm vào | Không có | technology-stack.md |
| NFR17.16 | Bộ dựng và kiểm tra Markdown ở .NET dùng Markdig với phần mở rộng khối có rào (container) cho `:::note`, `:::warning`, `:::figure`, kèm bộ làm sạch theo danh sách cho phép đọc từ tệp chung | Markdig là thư viện Markdown .NET phổ biến, có điểm mở rộng cho khối tùy biến và vị trí nguồn của từng nút cho lỗi theo dòng và cột | Tự viết bộ phân tích: rủi ro cao; dựng ở Next.js rồi gọi từ .NET: thêm tiến trình, trái ADR-004 và Q1=B của Domain Design | Q1 Functional Design, BR4.4, BR4.5 |
| NFR17.17 | Web dựng Markdown tiếp tục dùng `react-markdown` và `remark-gfm` hiện có, thêm `remark-directive` cho ba thành phần | Đã có trong `apps/web`; directive cùng cú pháp `:::tên` với Markdig | Đổi thư viện dựng: tốn công và rủi ro lệch kiểu | BR4.1, BR4.4 |
| NFR17.18 | Danh sách phần tử, thành phần và giao thức cho phép nằm ở một tệp dữ liệu JSON trong monorepo (`contracts/markdown/allowlist.json`) cùng thư mục mẫu dùng chung cho cả .NET và Next.js | Chốt ở Functional Design [Q2]; một nguồn sự thật chống lệch | Hai danh sách viết riêng | BR4.1 |
| NFR17.19 | Giới hạn tần suất xem trước dùng `System.Threading.RateLimiting` đã có trong API, phân vùng theo phiên | Đã có thư viện, không thêm phụ thuộc | Giới hạn ở nginx: không biết phiên | NFR6.5, [Q1] |
| NFR17.20 | Giới hạn thân yêu cầu 1 MiB đặt ở API cho nhóm endpoint ghi nội dung và xem trước; nginx admin và Cloudflare cấu hình không nhỏ hơn 1 MiB | Giới hạn có hiệu lực thấp nhất ở API để mọi vượt giới hạn nhận cùng 413 của ứng dụng | Giới hạn ở nginx: lỗi chung chung | NFR17 |
| NFR17.21 | Admin: Vite, React, shadcn/ui, Tailwind; danh sách phân trang dùng thành phần phân trang sẵn có của shadcn; trình soạn Markdown là ô văn bản thuần kèm xem trước từ máy chủ, không thêm trình soạn WYSIWYG | Giữ nhẹ, xem trước bằng đúng bộ dựng của máy chủ để kết quả đồng nhất | Trình soạn nhúng (CodeMirror, Monaco): tăng dung lượng bundle và công sức trợ năng | NFR8, NFR20 |
| NFR17.22 | Kiểm tra: backend xUnit và Testcontainers, UI Vitest và React Testing Library và MSW, E2E Playwright với axe, Lighthouse CI; hợp đồng bằng sinh lại client OpenAPI | Theo team.md | Không có | team.md |
| NFR17.23 | Cơ sở dữ liệu: migration EF Core cộng thêm; không đổi nghĩa cột cũ; chỉ mục duy nhất từng phần cho một dòng cover mỗi Dự án | Tương thích ngược | Đổi khóa chính: không rollback được | NFR12, BR14.6 |
| NFR17.24 | Không dùng dịch vụ AWS; không publish port; không bí mật mới | Ràng buộc dự án | Không có | project.md |

## Thư viện mới ở U6

| Thư viện | Dùng ở | Ghi chú |
|---|---|---|
| Markdig | Content (.NET) | Thêm vào `Directory.Packages.props` và khóa phiên bản; phiên bản chốt ở Infrastructure Design hoặc Code Generation |
| remark-directive | web (Next.js) | Thêm vào `apps/web/package.json`; phiên bản chốt ở Code Generation |

## Sources

- `aidlc/spaces/default/codekb/portfolio-platform/technology-stack.md`
- `inception/requirements-analysis/requirements.md` (Constraints, NFR17)
- `inception/domain-design/components.md` (U6-ADR-002, U6-ADR-004)
- `construction/u6-admin-content/functional-design/rules.md` (BR4.1, BR4.4, BR4.5, BR14.6)
- `nfr-requirements-questions.md` ([Q1])

## Assumptions & Open Questions

None.
