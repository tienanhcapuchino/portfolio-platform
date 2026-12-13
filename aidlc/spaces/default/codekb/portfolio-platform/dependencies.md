# Dependencies

## Internal

```mermaid
flowchart LR
  Api --> Application
  Api --> Infrastructure
  Infrastructure --> Application
  Infrastructure --> Domain
  Application --> Domain
  DbTools --> Infrastructure
  UnitTests --> Application
  UnitTests --> Domain
  IntegrationTests --> Api
  IntegrationTests --> Infrastructure
  web --> apiclient[api-client]
  web --> tokens[design-tokens]
  admin --> apiclient
  admin --> tokens
  Api -.->|build time OpenAPI| spec[portfolio-api.json]
  spec -.->|openapi-typescript| apiclient
```

Text fallback: Api dùng Application và Infrastructure; Infrastructure dùng Application và Domain; Application tham chiếu Domain (use case media và mapper dùng entity `MediaAsset`, `Project`); DbTools dùng Infrastructure; test tham chiếu project mà chúng kiểm; web và admin cùng dùng api-client và design-tokens; build api ghi JSON OpenAPI để sinh kiểu cho api-client nên endpoint mới làm đổi file hợp đồng và kiểu sinh ra. Domain không tham chiếu project nào. (Mũi tên Application -> Domain được xác nhận bằng `ProjectReference` trong `Portfolio.Application.csproj`; bản quét trước ghi sai là Application không tham chiếu project nào.)

Phụ thuộc giữa vùng trong backend (đọc từ mã):
- Content (Domain) <- `PublicContentReader` và `PublicContentMapper`; Media dùng Content ở `ProjectCoverRepository` (đọc và sửa `Project`) và `MediaQueries.UsagesOfAsync` (tiêu đề dự án); Content chưa gọi Media ở đâu. Contract C9 (`IMediaUsageRegistrar`) là cổng một chiều từ Content sang Media mà U6 sẽ là bên gọi đầu tiên.
- Revalidation (`RevalidationTags`) phụ thuộc `ContentRules.IsValidSlug` của Domain.
- Admin SPA: `features/media` import `pageOf` từ `features/messages/MessagesScreen` (phụ thuộc chéo giữa feature) và `ADMIN_HEADERS` từ `features/auth/authApi`.

## External (runtime)

- PostgreSQL 17 trên host, role không đặc quyền; truy cập qua `host.docker.internal:host-gateway`.
- RustFS (dịch vụ Compose, S3 trên mạng Compose, volume dữ liệu, không publish port); api dùng khóa S3 riêng và bucket `portfolio-media` (mặc định `MediaSettings.DefaultBucket`); không có RustFS thì upload trả 503 còn các phần khác vẫn chạy.
- Seq (dịch vụ Compose) cho log; `Seq__Url` tùy chọn.
- Cloudflare Tunnel, Cloudflare Access (admin, log, SSH) và Cloudflare Turnstile (`siteverify`).
- GHCR cho image; GitHub Environments cho secret.
- Web phụ thuộc runtime vào api (đọc nội dung) và api phụ thuộc web ở một điểm: `POST /internal/revalidate` (có chữ ký, secret `REVALIDATE_SECRET`).
- Không có nhà cung cấp SMTP/email trong các đường dẫn đã quét.

## External (libraries)

Xem `technology-stack.md`. Cập nhật phụ thuộc: Dependabot cho NuGet, npm, Docker, docker-compose, Actions. Quét lỗ hổng: Trivy trên image, gitleaks quét secret. Admin chưa có thư viện nào cho form phức tạp hay markdown; thêm gói mới phải qua lockfile pnpm (`pnpm-lock.yaml`) và kiểm tra giấy phép.

## Configuration surface (environment)

`ConnectionStrings__Portfolio`, `Seq__Url`, `Seq__ApiKey`, `ClientAddress__TrustedProxies`, `WEB_REVALIDATE_URL`, `REVALIDATE_SECRET` (từ 32 ký tự, bắt buộc), `RateLimiting__Policies__*`, `ASPNETCORE_ENVIRONMENT`; đăng nhập admin: `AdminAuth__Enabled`, `AdminAuth__AllowedOrigin`, `AdminAuth__EncryptionKey` (base64, 32 byte, bí mật), `AdminAuth__PasswordIterations`, `AdminAuth__SecureCookie`, `AdminAuth__MaxFailedAttempts`, `AdminAuth__LockDuration`; Turnstile: `Turnstile__Enabled`, `Turnstile__SecretKey` (bí mật), `Turnstile__SiteKey`, `Turnstile__ExpectedHostname`; media: `Media__Endpoint`, `Media__Bucket`, `Media__AccessKey`, `Media__SecretKey` (bí mật), `Media__MaxConcurrentProcessing`, `Media__QuotaBytes`, `Media__MaxPixels`, `Media__OrphanCleanupEnabled`; RustFS: `RUSTFS_ACCESS_KEY`, `RUSTFS_SECRET_KEY`; container admin `API_URL`, `TURNSTILE_SITE_KEY`; web `API_INTERNAL_URL`, `SITE_URL`, `INTERNAL_HOSTS`, `PROXY_PUBLIC_API` (chỉ e2e), `FEATURE_*`, biến Umami.

Quy tắc biến (`scripts/lib/compose-rules.ps1`): mọi biến của dịch vụ phải nêu trong `deploy/docker-compose.yml`; bắt buộc là `${NAME:?set NAME}`, tùy chọn là `${NAME:-}`; mẫu ở `deploy/.env.example`; giá trị thật ở `deploy/.env` (máy dev) hoặc `/opt/portfolio/shared/.env` (VPS, quyền 600); biến chưa phân loại vào `SecretVariables` hay `PlainVariables` là lỗi. U6 không cần biến môi trường mới nếu chỉ dùng bảng và dịch vụ hiện có.
