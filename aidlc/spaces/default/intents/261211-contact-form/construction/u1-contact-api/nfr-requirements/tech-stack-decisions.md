# Tech Stack Decisions – u1-contact-api

Đầu vào: `technology-stack.md` của codekb, `functional-spec.md`, `rules.md` và `requirements.md` (NFR6, NFR8). Không thêm công nghệ mới: Unit này nằm hoàn toàn trong stack hiện có.

| ID | Quyết định | Lý do |
|---|---|---|
| NFR8.1 | .NET 10 Minimal API theo bố cục Api/Application/Domain/Infrastructure hiện có; build `-warnaserror`; `pwsh -File scripts/verify.ps1` xanh | Khớp stack và quy tắc của dự án |
| NFR6.1 | Test backend bằng xUnit và Testcontainers (PostgreSQL 17); độ phủ dòng của code mới ≥ 80% | Khớp tư thế test của dự án; Docker phải chạy |
| NFR6.2 | Test bắt buộc: thứ tự xử lý FR2.4a (cờ tắt, body lớn, JSON sai không tăng bộ đếm; yêu cầu hợp lệ thứ 4 nhận 429), từng nhánh phản hồi, không PII trong log, không IP thô trong bản ghi, tác vụ xóa với đồng hồ giả | Rủi ro chính đã xác định ở Delivery Planning |
| NFR8.2 | Bộ đếm giới hạn tần suất là một thành phần riêng trong bộ nhớ, được gọi từ handler đúng thứ tự FR2.4a; không dùng middleware giới hạn tần suất dựng sẵn của ASP.NET Core vì nó chạy trước handler và sẽ đếm cả yêu cầu cờ tắt, body lớn, JSON sai (BR1.x), không gộp IPv6 theo /64, không bắt đầu cửa sổ ở yêu cầu đầu tiên và không có trần số khóa (NFR5.7). Cấu hình (hạn mức, trần) vẫn khai báo trong cấu hình ứng dụng | Khớp Q2, BR2.2 và hợp đồng C1 |
| NFR8.3 | Tác vụ nền bằng dịch vụ nền được lưu trữ (hosted background service) của .NET: chạy lúc 01:00 UTC+7 (múi giờ cố định, không có giờ mùa hè), hủy êm khi API dừng, xóa theo lô (mỗi lô trong một giao dịch ngắn) và chỉ có một thể hiện vì chỉ có một bản API; dùng EF Core và quyền DB hiện có | Khớp Q3; API chưa có tác vụ nền nên đây là thành phần mới trong cùng container |
| NFR8.4 | Xác minh Turnstile bằng HttpClient có thời gian chờ 5 giây. Bộ xác minh hiện có của API cần được chỉnh hoặc bọc để trả ba trạng thái (đạt, token bị từ chối, không khả dụng) và không gửi `remoteip`; trần đồng thời theo NFR5.5 | Giảm trùng lặp và đúng BR5.1, BR5.2 |
| NFR8.5 | Hợp đồng sinh bằng `scripts/update-contract.ps1` (`openapi/portfolio-api.json`, `schema.d.ts`, `ErrorCodes`); không sửa tay file sinh | Quy tắc hợp đồng của dự án |
| NFR7.2 | EF Core migration chỉ thêm bảng `contact_messages` (snake_case, khóa Guid v7, `created_at`/`updated_at` qua interceptor) | Quy ước của `team.md` |

## Sources

- codekb `technology-stack.md`; `requirements.md` NFR6–NFR8; `rules.md`; `nfr-requirements-questions.md`.

## Assumptions & Open Questions

### Assumptions

- Tên thành phần kỹ thuật cụ thể (ASP.NET Core rate limiter, hosted service) là đề xuất bám stack hiện có; Code Generation có thể chọn cách cài đặt tương đương nếu giữ đúng quy tắc.

### Open questions

None.
