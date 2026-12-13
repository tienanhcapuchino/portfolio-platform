# Code Quality Assessment

## Test Coverage

- Backend: hai project xUnit. Unit test (`Admin`, `Configuration`, `Contact`, `Content`, `Errors`, `Health`, `Inbox`, `Media`, `Network`, `Persistence`, `PublicSite`, `RateLimiting`, `Revalidation`): cài đặt, lỗi, mạng, limiter, quy tắc content (`ContentModelTests`, `PublicationRulesTests`, `PublicContentMapperTests`), CV, mật mã, domain, media (`ProjectCoverServiceTests` dùng repository giả và notifier ghi lại). Integration test (`Admin`, `Api`, `Contact`, `Content`, `DbTools`, `Inbox`, `Media`, `Persistence`, `PublicSite`, `Support`) với Testcontainers PostgreSQL: `ContentDb.CreateAsync` cho DB đã migrate cùng đồng hồ giả; `Admin/Api/AdminApiHost.StartAsync` dựng host E2E có đăng nhập bật và một tài khoản (client không giữ cookie, test tự gửi cookie); `MediaApiTests`, `ProjectCoverRepositoryTests`, `MediaRepositoryTests`, `RustFsFixture` là mẫu gần nhất cho endpoint ghi admin. Độ phủ bằng coverlet (`tests/coverlet.runsettings`, bỏ migration), sàn 80% do `scripts/checks/coverage.ps1` ép; module đăng nhập 90%. (Chỉ liệt kê cây thư mục và đọc đầu vài file của `tests/`.)
- Giao diện: Vitest + v8 coverage, ngưỡng dòng 80 và `src/features/auth/**` 90 (`apps/admin/vitest.config.ts`). Test admin: `auth`, `components`, `i18n` (có test so khóa vi/en và `u4-messages`), `inbox`, `lib` (có `lint-rules.test.ts`), `media`, `shell` (`shell.test.tsx` và `u4-shell.test.tsx` phụ thuộc danh sách sidebar), `theme`, `u1`, `support/{render.tsx,server.ts,media.ts,fakeTurnstile.ts}`. `server.ts` là máy chủ MSW toàn cục: request nào chưa được mô tả thì test thất bại (xem `setup.ts`), và mặc định chỉ trả số tin chưa đọc. `media/fakeMedia.ts` là mẫu dựng dữ liệu giả và handler cho trang có danh sách.
- E2E: spec Playwright cho skeleton, public u1-u3, admin u1-u6 (gồm `admin-u5-inbox`, `admin-u6-media`) chạy trên image sẽ deploy (`docker-compose.e2e.yml`), có axe và ảnh chụp; Turnstile dùng khóa luôn-qua đã công bố. Chưa có spec nào cho quản lý nội dung.
- Khoảng trống cho U6: chưa test nào cho ghi nội dung, khóa phiên bản, xung đột slug, chuyển trạng thái xuất bản, xóa mềm/khôi phục dự án qua API, đăng ký usage ảnh từ Content, hay màn hình A1/A2.

## Linting and Static Analysis

`TreatWarningsAsErrors=true` và `EnforceCodeStyleInBuild=true` trong `Directory.Build.props`; mọi build chạy `-warnaserror`; `dotnet format --verify-no-changes`; ESLint 9 flat (`eslint.config.mjs`, `eslint.base.mjs`, mỗi package một file) với react-hooks, riêng admin cấm `dangerouslySetInnerHTML` (NFR1.36, NFR6.21); Prettier; `tsc`; `lint-rules.test.ts`; kiểm tra Compose cấm publish port; quét secret gitleaks.

## CI/CD

`ci.yml` trên PR vào main theo bộ lọc đường dẫn (backend, web, admin, contract) và một check bắt buộc `ci-gate`, không chạy test; `test.yml` (tay hoặc được gọi) chạy `verify.ps1`, build image, Trivy, e2e, axe, Lighthouse, smoke; `deploy.yml` chạy tay qua environment `production`; `rollback.yml` chạy tay. (Workflow chưa mở lần này.) `scripts/verify.ps1` là cổng chung.

## Documentation

README, `deploy/README.md`, chú thích XML/nội dòng đầy đủ và dẫn mã thiết kế (PS, SD, C1..C16, BR, NFR, ADR) mà định nghĩa nằm trong `docs/`; tài liệu tiếng Việt dưới `docs/`.

## Đánh giá nhanh (3 bậc)

- Đặt tên: tốt (tên domain rõ, hằng giới hạn có tên). Kích thước hàm: khá (endpoint `UploadAsync` và repository dài hơn 30 dòng nhưng đơn trách nhiệm). Xử lý lỗi: tốt (một định dạng lỗi, mã ổn định, ngoại lệ domain mang tên trường, không nuốt lỗi; lỗi khi báo cache chỉ cảnh báo có chủ đích). Trùng lặp: khá (các trang admin tự lặp mẫu `sessionGuard`/`guarded`; `ModalDialog` và `pageOf` chưa tách ra dùng chung).

## Technical Debt and Risks cho intent hiện tại (U6 quản lý nội dung)

Việc U6 phải xây (chưa tồn tại trong mã):

- Domain: `src/Portfolio.Domain/Content/*.cs` chỉ có `Create(...)`; mọi trường có `private set`. Cần phương thức sửa cho Profile, Experience, Skill, Project, SitePage, chuyển trạng thái xuất bản, xóa mềm/khôi phục Project (`DeletedAt` là `set` công khai và `AuditingInterceptor` biến `Remove` thành đánh dấu). Quy tắc xuất bản đã có sẵn: `PublishableContent.ChangeSlug`, `FixPublicationDate`, `PublishedAtOnPublish`, `HasBeenPublic`, `PublicVisibility`.
- Khóa phiên bản: `ContentEntity.Version` (`int`, bắt đầu 1) được ánh xạ là cột thường, không `IsConcurrencyToken`, không nơi nào tăng. `ErrorCodes.VersionConflict` có nhưng chưa dùng. `UpdatedAt` do interceptor gán mỗi lần `Modified` nhưng không dùng để so sánh. Hai tab cùng sửa một mục hiện sẽ ghi đè lẫn nhau nếu không thiết kế so sánh phiên bản.
- Trùng slug: chỉ mục duy nhất phủ cả dòng đã xóa mềm, nên slug của dự án đang ở thùng rác vẫn bị chiếm; vi phạm khóa duy nhất ở DB là `PostgresException` SQLSTATE 23505, chưa có mã nào đổi nó thành `slug_taken`.
- Giới hạn body: `AdminRequestFilter.DefaultMaxBodyBytes = 4096`; một project có thể gửi tới hàng trăm KB (body 100.000 ký tự mỗi ngôn ngữ, 4 phần production system mỗi phần 20.000 ký tự mỗi ngôn ngữ, metric, tag); endpoint ghi phải dùng `AdminBodyLimit`; Cloudflare có giới hạn 100 MB nên không phải ràng buộc thực tế, nhưng nginx e2e đặt `client_max_body_size 6m`.
- Chọn ảnh: cover là cột `projects.cover_media_id` có khóa ngoại RESTRICT và dòng `media_usages` (kind `project`, chỉ mục duy nhất một dòng cho mỗi dự án, CHECK kind chỉ cho `project`). Endpoint cover của U5 (`ProjectCoverRepository`) lock ảnh trước, dự án sau. Nếu form dự án của U6 cũng đổi cover, phải dùng cùng thứ tự khóa và gọi `IMediaUsageRegistrar.RegisterAsync` trong cùng transaction; `RegisterAsync` thay toàn bộ danh sách usage của (kind, id), gọi `SaveChangesAsync` bên trong, nên không được gọi khi thực thể Content chưa ở trạng thái muốn lưu. `MissingAsync` cho biết id ảnh nào không tồn tại để trả `validation_failed`. Avatar của Profile và cover của Post không có kind usage; thêm cần migration (CHECK, chỉ mục) tương thích ngược.
- Xóa dự án: ảnh vẫn bị chặn xóa khi dự án đã xóa mềm còn dùng (usage còn nguyên); chỉ `DELETE /projects/{id}/cover` mới giải phóng ảnh. Khôi phục dự án phải kiểm tra ảnh cover còn tồn tại (khóa ngoại đảm bảo, nhưng chỉ khi usage không bị gỡ).
- Hẹn giờ: không có tác vụ nền nào chuyển `Scheduled` sang `Published`; `HasBeenPublic` coi mục hẹn giờ đã đến hạn là đã công khai (khóa slug). Cache của web chỉ làm mới khi có tag hoặc hết hạn, nên một bài hẹn giờ có thể xuất hiện muộn tại web.
- Revalidation: `ForPageChange()` không nhận slug (chỉ `pages` và `sitemap`); `profile` dùng chung cho Profile, Experience và Skill; chưa có tag cho CV (`cv`), nên đổi nội dung CV (cùng nguồn dữ liệu) có thể không làm mới nút CV; cần kiểm tra phía web.
- Cache công khai: ETag tính theo nội dung nên ghi xong là đổi.
- Admin UI: `ui/` chỉ có button, input, label; không có textarea, select, tab; `ModalDialog` chỉ nằm trong `features/media`; `pageOf` (`MessagesScreen.tsx`) đang bị `MediaPage` import chéo; khóa i18n phải có cả vi và en (test so khóa); trang phải tự bọc `sessionGuard`; mọi chuỗi trong UI qua `t(...)`; không được dùng `dangerouslySetInnerHTML` (xem trước markdown phải dùng thư viện render qua React).
- Hợp đồng: `ErrorCodes.All`, `portfolio-api.json` và `schema.d.ts` được test hoặc CI kiểm; endpoint mới cần `scripts/update-contract.ps1`; bản commit phải khớp.
- Rủi ro cũ vẫn đúng: migration bị loại khỏi coverage; kiểm tra cách ly DB (`RoleInspector`, `IsolationCheck`); sàn 80% cho mã mới; `-warnaserror`; migration phải tương thích ngược để rollback.
- Vệ sinh log: không ghi nội dung bài viết, tên file hay cookie; chỉ ghi id, mã cố định và kích thước (mẫu: `LogCover`, `LogUpload`).
