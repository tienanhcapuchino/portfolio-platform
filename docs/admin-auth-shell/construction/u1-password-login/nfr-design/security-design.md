# Security Design – u1-password-login

Đầu vào: `security-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `rules.md`, `contract-summary.md`, [Q1]–[Q3] trong `nfr-design-questions.md`, và mã hiện có của `src/Portfolio.Api` (`Program.cs`, `Http/ErrorHandlingMiddleware.cs`, `Http/ProblemWriter.cs`, `Http/RequestSummaryMiddleware.cs`, `Endpoints/IEndpointModule.cs`) và `src/Portfolio.Application` (`Errors/ErrorMap.cs`, `Configuration/ApiSettings.cs`). Đây là tài liệu thiết kế, không phải mã.

## Đường ống request hiện có và chỗ thêm

Thứ tự hiện tại trong `Program.cs`: `SecurityHeadersMiddleware`, `RequestSummaryMiddleware`, `ErrorHandlingMiddleware`, `UseRouting`, `UseRateLimiter`, rồi các module endpoint. U1 thêm đúng hai dòng sau `UseRateLimiter`: `UseAuthentication()` và `UseAuthorization()`. Hai middleware này hiện chưa có trong chương trình.

## Xác thực phiên [Q1]

- **Scheme `AdminSession` không phải scheme mặc định.** Chỉ policy `AdminOnly` (khai báo `AuthenticationSchemes = AdminSession` và yêu cầu người dùng đã xác thực) dùng nó. Nhờ vậy các request công khai (`/api/public/...`), dù trình duyệt gửi kèm cookie vì `Path=/api/`, không bao giờ chạm scheme này và không tốn truy vấn CSDL.
- **Handler** đọc cookie `pf_session`, tính SHA-256 của mã và hỏi AdminSessions (BR3.2). Hợp lệ thì đặt `HttpContext.User` với claim `account_id`. Cookie thiếu thì handler trả "không có kết quả"; cookie có nhưng không tìm thấy phiên (mã lạ), phiên đã hủy hoặc hết hạn thì trả thất bại có lý do `session_expired` (một mã cho cả ba trường hợp, khớp bình luận của spec: có cookie mà không hợp lệ là `session_expired`, không có cookie là `unauthenticated`).
- **Dựng 401 đúng mã.** Bộ xử lý lỗi hiện có (`ErrorMap.CodeForFrameworkStatus`) ánh xạ mọi 401 thành `unauthenticated`, không đặt cookie, và `ErrorHandlingMiddleware` chỉ viết thân khi thân còn trống. Vì vậy handler ghi đè bước challenge: gọi `ProblemWriter` với mã `unauthenticated` hoặc `session_expired` theo lý do ở trên, kèm `Set-Cookie` xóa `pf_session` (khi là `session_expired`) và `Cache-Control: no-store`, rồi đánh dấu phản hồi đã viết để middleware lỗi không viết lại. Các Unit sau dùng lại đường này.
- **Chỉ `login` và `logout` cho phép ẩn danh.** Nhóm route `/api/admin` mặc định yêu cầu `AdminOnly`; `login` và `logout` khai báo `AllowAnonymous` (đăng xuất phải trả 204 kể cả khi cookie hỏng, BR3.4). `GET session` yêu cầu `AdminOnly`.
- **Ghi `lastSeenAt`.** Handler thực hiện UPDATE có điều kiện (chỉ khi quá 1 phút kể từ lần ghi trước) trong cùng request, theo BR3.2.

## Lớp bảo vệ của nhóm route `/api/admin` [Q3]

Nhóm route `/api/admin` được khai báo trong một module endpoint (`IEndpointModule`) và gắn các endpoint filter của nhóm. Vì Minimal API đọc và giải mã thân JSON gắn vào tham số kiểu trước khi filter chạy, và vì `UseAuthorization` chạy trước filter, thiết kế sửa như sau:

| Việc | Cơ chế | Hệ quả |
|---|---|---|
| CSRF | Endpoint filter của nhóm; **`login` nhận `HttpRequest` và tự đọc thân trong handler** (không có tham số kiểu gắn thân) để filter chạy trước khi thân được đọc. Phương thức an toàn là GET, HEAD, OPTIONS; các phương thức khác phải có `X-Portfolio-Admin: 1` và `Origin` bằng đúng `AdminAuth:AllowedOrigin`, nếu không thì 403 `forbidden` (NFR1.5) | Với endpoint ẩn danh (`login`, `logout`) kiểm CSRF luôn xảy ra trước xử lý. Với endpoint có xác thực ở các Unit sau, request chưa đăng nhập nhận 401 trước 403: chấp nhận được vì không có phiên thì không có gì để bảo vệ |
| Giới hạn thân | Filter của nhóm đặt `IHttpMaxRequestBodySizeFeature.MaxRequestBodySize = 4096` trước khi handler đọc thân; thân vượt giới hạn trả **413 `request_too_large`** (mã đã có trong `ErrorMap`). Handler sau khi đọc kiểm email ≤ 254 và mật khẩu ≤ 1024 ký tự, vượt thì `422 validation_failed`, đều trước khi băm (NFR1.9) | Sửa NFR1.9 cho khớp: thân quá 4 KB là 413, trường quá dài là 422 |
| `Cache-Control: no-store` | Filter của nhóm đặt cho phản hồi của endpoint; handler xác thực tự đặt cho phản hồi 401 (xem trên); lỗi 403 của CSRF do chính filter viết nên cũng có (NFR1.8) | Phản hồi do `ErrorHandlingMiddleware` sinh ra cho lỗi 5xx không qua filter: middleware lỗi đặt `no-store` cho mọi đường dẫn bắt đầu bằng `/api/admin/` (chỉnh nhỏ trong middleware hiện có) |
| Nhật ký | Dùng `RequestSummaryMiddleware` hiện có, không thêm bộ ghi mới (xem `observability-design.md`) | Không trùng lặp, mọi phản hồi (kể cả 401 và lỗi) đều được ghi |

## Mật khẩu và phiên

- **Băm mật khẩu (NFR1.2).** Dịch vụ `PasswordHasher` dùng PBKDF2-HMAC-SHA512 của .NET, hash tự mô tả `v1.<số vòng>.<salt base64>.<hash base64>`. Số vòng cấu hình `AdminAuth:PasswordIterations` (mặc định 210.000, sàn 210.000, trần 5.000.000). Xác minh: phân tích hash, từ chối phiên bản lạ hoặc số vòng ngoài khoảng (coi là không khớp, ghi một lỗi hệ thống không chứa hash), tính lại, so bằng `CryptographicOperations.FixedTimeEquals`.
- **Băm giả (NFR1.6).** Email không tồn tại vẫn băm một chuỗi cố định với một salt cố định ở số vòng đang cấu hình. Hash thật dùng số vòng đã lưu, nên sau khi nâng số vòng cấu hình thời gian hai nhánh lệch nhẹ cho tới khi chạy lại seed; chấp nhận và ghi nhận (một tài khoản, lệch nhỏ).
- **Mã phiên (NFR1.3).** 32 byte từ `RandomNumberGenerator`, base64url trong cookie, lưu SHA-256; tìm trực tiếp theo chỉ mục duy nhất của hash.
- **Cookie (NFR1.4).** `pf_session`: `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api/`, không `Domain`, hạn bằng `expiresAt`. Cờ `Secure` theo `AdminAuth:SecureCookie` (mặc định true; chỉ môi trường E2E chạy HTTP đặt false).

## Cấu hình và khởi động (NFR1.7)

Một bản ghi `AdminAuthSettings` (cạnh `ApiSettings`) nạp `AdminAuth:AllowedOrigin`, `PasswordIterations`, `SecureCookie` bằng cùng cơ chế đọc khóa cấu hình của `ApiSettings.Load`. **Quy tắc bắt buộc (tinh chỉnh ở Infrastructure Design: chỉ khi cờ `AdminAuth:Enabled` bật, mặc định tắt):** khi `Enabled=true`, `AllowedOrigin` thiếu thì lỗi khởi động ở mọi môi trường trừ Development (kiểm bằng `builder.Environment.IsDevelopment()`, không dùng cờ production vì môi trường E2E không phải Production); `PasswordIterations` dưới sàn hoặc trên trần thì lỗi khởi động ở mọi môi trường. Đường `generatingDocument` (tạo tài liệu OpenAPI khi build) bỏ qua nạp cấu hình này, như các cấu hình khác. `ApiSettings` là bản ghi theo vị trí nên không sửa nó; `AdminAuthSettings` là bản ghi riêng được đăng ký vào DI. Lệnh `seed-admin` đọc `PasswordIterations` cùng quy tắc qua `AdminAuthSettings.LoadForCommand` (chỉ phần băm) nên sàn 210.000 áp dụng cho lệnh seed.

**Môi trường E2E (NFR5.4).** `deploy/docker-compose.e2e.yml` (môi trường `E2E`) phải cung cấp `AdminAuth__AllowedOrigin` bằng đúng origin HTTP của admin trong stack E2E và `AdminAuth__SecureCookie=false`; đây là một thay đổi của Code Generation, không để cho Infrastructure Design.

## Seed [Q2]

Lệnh `seed-admin` (mẫu `SeedCvCommand`): đọc `ADMIN_SEED_EMAIL` và `ADMIN_SEED_PASSWORD`, kiểm BR1.5, mở giao dịch thường, chèn hoặc cập nhật `AdminAccount`; **khóa duy nhất cố định** của bảng nên bên thua trong hai seed song song gặp lỗi trùng khóa, đọc lại tài khoản của bên thắng và áp BR1.2 hoặc BR1.4 (mã thoát 3); không dùng khóa tư vấn. Đổi mật khẩu và hủy phiên trong cùng giao dịch (BR1.3). Mã thoát: 0 thành công, 2 đầu vào sai, 3 email khác, **1 lỗi hạ tầng bất ngờ** (khác quy ước hiện tại của `SeedCvCommand`, nơi lỗi là 2; lệnh này theo hợp đồng C5 và Functional Design BR1.1 nên khác có chủ ý). Đầu ra không chứa bí mật (NFR1.1).

## Bí mật và container chỉ đọc

U1 không có khóa mã hóa và không ghi tệp (NFR3.1): trạng thái nằm trong PostgreSQL; chỉ `/tmp` ghi được. `AllowedOrigin`, số vòng và `SecureCookie` không phải bí mật. Email và mật khẩu seed chỉ có trong môi trường của lệnh một lần, không nằm lâu trong `.env` (NFR1.1).

## Các lớp phòng thủ

Cloudflare Access chặn người lạ trước admin; đăng nhập của ứng dụng là lớp thứ hai. Giới hạn tần suất và khóa tài khoản (U3) chưa có nên U1 không được mở production (cổng deploy). `SameSite=Strict` cộng kiểm Origin chống CSRF; `HttpOnly` chặn script đọc cookie; CSP của admin giữ `default-src 'self'` (NFR6.3).

## Kiểm thử bảo mật (NFR5.2)

Test API: thiếu header CSRF, `Origin` sai, thiếu, `null` và có cổng đều 403; thân > 4 KB là 413 và trường quá dài là 422 trước khi băm; cookie đủ cờ; `unauthenticated` (không cookie), `session_expired` (cookie lạ, phiên hủy, phiên hết hạn) có `Set-Cookie` xóa và `no-store`; request công khai kèm cookie `pf_session` không phát sinh truy vấn phiên; đăng xuất hủy phiên; `logout` với cookie hỏng trả 204; so sánh phản hồi email không tồn tại và mật khẩu sai; log không chứa giá trị đánh dấu (NFR2.1). Test đơn vị cho hash (biên số vòng, hash hỏng, phiên bản lạ), cấu hình khởi động (thiếu `AllowedOrigin` ở môi trường E2E và Production làm khởi động lỗi) và mã phiên (NFR6.2).

## Bảng theo dõi

| Yêu cầu | Giải pháp thiết kế |
|---|---|
| NFR1.1 | Seed qua biến môi trường, đầu ra không chứa bí mật |
| NFR1.2 | `PasswordHasher` PBKDF2, hash tự mô tả, biên số vòng, so sánh thời gian cố định, sàn áp cho cả lệnh seed |
| NFR1.3 | Mã phiên 32 byte, lưu SHA-256, mã mới mỗi lần đăng nhập |
| NFR1.4 | Cookie `pf_session` đủ cờ, `Secure` theo cấu hình |
| NFR1.5 | Endpoint filter CSRF của nhóm route, `login` đọc thân trong handler |
| NFR1.6 | Băm giả ở số vòng cấu hình |
| NFR1.7 | `AdminAuthSettings` kiểm khi khởi động, bắt buộc ngoài Development |
| NFR1.8 | `no-store` từ filter, handler 401 và middleware lỗi |
| NFR1.9 | Giới hạn thân 4 KB (413) và độ dài trường (422) trước khi băm |
| NFR2.1 | `RequestSummaryMiddleware` hiện có, không ghi thân hay cookie |
| NFR3.1 | Không ghi tệp, chỉ `/tmp` |
| NFR5.2 | Bộ test bảo mật ở mức API ở trên |
| NFR5.3 | nginx admin `location /api/` (xem `logical-components.md`) |
| NFR5.4 | Overlay E2E cấp `AllowedOrigin` và `SecureCookie=false` |
| NFR6.2 | Thư viện chuẩn của nền tảng |
| NFR6.3 | CSP giữ nguyên, CSS và JS build tĩnh cùng origin |

## Assumptions & Open Questions

### Assumptions

- Tên khóa cấu hình `AdminAuth:AllowedOrigin`, `AdminAuth:PasswordIterations`, `AdminAuth:SecureCookie` (biến môi trường tương ứng `AdminAuth__...`) là đề xuất, chốt ở Code Generation. [assumption]
- Sửa NFR1.9 thành 413 cho thân quá 4 KB và 422 cho trường quá dài; `security-requirements.md` được cập nhật tương ứng. [assumption]
- Việc đánh dấu "phản hồi đã viết" để `ErrorHandlingMiddleware` không viết lại dùng cơ chế sẵn có của `ProblemWriter`; chi tiết ở Code Generation. [assumption]

### Open questions

None.

## Sources

- `construction/u1-password-login/nfr-requirements/security-requirements.md`
- `construction/u1-password-login/nfr-requirements/tech-stack-decisions.md`
- `construction/u1-password-login/functional-design/functional-spec.md`
- `construction/u1-password-login/functional-design/rules.md`
- `inception/contract-design/contract-summary.md`
- `construction/u1-password-login/nfr-design/nfr-design-questions.md` ([Q1]–[Q3])
