# Tech Stack Decisions – u2-content-api

Đầu vào: `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md`, `docs/technical-environment.md`, quyết định công nghệ của U1 và [Q1]–[Q2] trong `nfr-requirements-questions.md`. Stack đã chốt trước; bảng này ghi phần U2 dùng thêm.

## Quyết định

| ID | Lựa chọn | Lý do | Phương án không chọn |
|---|---|---|---|
| NFR12.11 | EF Core 10 + Npgsql trên PostgreSQL 17; tên bảng và cột snake_case; khóa chính Guid v7 cho mọi bảng Content, kể cả trang tĩnh (slug vẫn duy nhất và không đổi); `created_at`, `updated_at` qua interceptor; xóa mềm cho dự án và bài | Stack đã chốt và quy ước của nhóm | Dapper hoặc SQL tay: lệch stack; slug làm khóa chính: khó đăng ký ảnh với Media sau này |
| NFR12.12 | Tài liệu OpenAPI sinh từ API là nguồn cho client TypeScript; chỗ lệch với C1 được ghi lại | Cách làm của U1 (NFR12.6) | Viết hợp đồng và client tay |
| NFR9.14 | Giới hạn tần suất dùng khung ASP.NET Core Rate Limiting đã có của U1 | Không thêm thư viện | Chỉ dựa vào Cloudflare: chủ site không chọn [Q1] |
| NFR1.10 | `ETag` và cache dùng khả năng sẵn có của nền tảng; không thêm kho cache | Giữ RAM trong ngân sách, nội dung mới thấy ngay | Redis hoặc cache trong bộ nhớ: thêm thành phần và rủi ro dữ liệu cũ |
| NFR5.4 | Line coverage backend ≥ 80%, test bằng xUnit và Testcontainers; `pwsh -File scripts/verify.ps1` phải xanh | NFR5 và team practices | Hạ ngưỡng cho phần mô hình dữ liệu |
| NFR11.2 | U2 không thêm service, dịch vụ trả phí hay dịch vụ AWS | NFR11 và ràng buộc dự án | Dịch vụ cache hoặc tìm kiếm ngoài |

## Chưa chốt

| Mục | Chốt ở |
|---|---|
| Lưu trường song ngữ, tag, số liệu, link trong bảng và cột thế nào | NFR Design và Code Generation |
| Dạng lệnh nạp dữ liệu mẫu | NFR Design |

## Assumptions & Open Questions

### Assumptions

- Bảng này không đổi lựa chọn nào của `docs/technical-environment.md`. [assumption]

### Open questions

- `entities.md` định danh trang tĩnh bằng slug; NFR12.11 thêm khóa kỹ thuật `id` Guid v7 theo quy ước của nhóm mà không đổi hành vi.
- Các điểm lệch hợp đồng cần ghi khi sinh mã: `cover` và `avatar` được phép null so với C1; tác vụ đặt lịch (C15) phải bỏ qua mục trong thùng rác; đặt lịch cho dự án và trang tĩnh phải được giao cho U6, U7.
