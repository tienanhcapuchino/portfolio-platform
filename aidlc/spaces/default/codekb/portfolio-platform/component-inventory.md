# Component Inventory

Mỗi tiêu đề là tên thành phần dùng trong khối Scope of Analysis.

### Portfolio.Api
- Trách nhiệm: host HTTP; module endpoint (Health, Content, Cv, Contact, Inbox, `AdminAuthEndpoints`, `MediaEndpoints`, `ProjectCoverEndpoints`, `PublicMediaEndpoints`); middleware (`SecurityHeadersMiddleware` với `img-src 'self' data:`); đăng ký rate limit; OpenAPI/Scalar; xác thực phiên admin (`AdminSessionAuthenticationHandler`, `AdminRequestFilter`, `AdminBodyLimit`, `AdminProblem`, cookie); lệnh CLI seed/reset.
- Phụ thuộc: Portfolio.Application, Portfolio.Infrastructure.
- Điểm mở rộng: tính năng mới là một `IEndpointModule` đăng ký singleton trong `Program.cs` (module admin nằm trong khối `generatingDocument || adminAuth.Enabled`); thứ tự pipeline cố định ở đó. Đường `/api/admin/projects/cover-options` và `/api/admin/projects/{id}/cover` đã được `ProjectCoverEndpoints` dùng; `/api/admin/projects` còn trống.

### Portfolio.Application
- Trách nhiệm: `ApiSettings`, `AdminAuthSettings`, `TurnstileSettings` + `ITurnstileVerifier`, cài đặt và port liên hệ, mô hình lỗi (`ErrorCodes` 27 mã, `ProblemDocument`, `FieldError`, `ProblemUsage`), proxy tin cậy và địa chỉ client, limiter, port content (`IPublicContentReader`, `ProfileData`, `ProjectListRow`, `CoverAlt`), CV, health, revalidation (`IRevalidationNotifier`, `RevalidationRequest`, `RevalidationTags`), danh tính/phiên/kiểm toán admin, các helper mật mã, bản ghi response public (`PublicResponses`, `ImageResponse`) và `PublicContentMapper` (`Cover` ghép alt; `NoImage => null` cho avatar và cover bài viết); media: `MediaSettings`, `MediaService` (upload, danh sách, xóa, alt, mở file public), `ProjectCoverService`, `OrphanSweeper`, `ConcurrencyGate`, port `IMediaStore`, `IImageProcessor`, `IMediaRepository`, `IProjectCoverRepository`, `IMediaUsageRegistrar`.
- Phụ thuộc: Portfolio.Domain (`ProjectReference` trong csproj; bản quét trước ghi "không" là sai).
- Điểm mở rộng: use case ghi nội dung (`ContentAdminService` hoặc tương tự) và các port repository của nó đặt ở đây, theo mẫu `MediaService`/`IMediaRepository`; chưa tồn tại.

### Portfolio.Domain
- Trách nhiệm: entity và quy tắc của profile, experience, skill, project, post, site page; entity admin (AdminAccount, AdminSession, PendingLogin, TotpCredential, RecoveryCode, SecurityEvent); `ContactMessage`; media (`MediaAsset`, `MediaUsage`, `MediaUsageKinds`); lớp nền `Entity` (GUID v7), `IAuditable`, `ISoftDeletable`; `ContentEntity` (`Version`, `CreatedAt`, `UpdatedAt`) và `PublishableContent` (slug, trạng thái, lịch, `Title`/`Body` song ngữ, `ChangeSlug`, `FixPublicationDate`, `PublishedAtOnPublish`, `HasBeenPublic`, `HasVietnamese`, `HasEnglish`); `PublicVisibility` (định nghĩa duy nhất của "công khai" và ngày hiệu lực). `Project.CoverMediaId` có `SetCover(Guid?)` công khai (người gọi tự đổi dòng usage); `Profile.AvatarMediaId` và `Post.CoverMediaId` chưa có phương thức sửa.
- Phụ thuộc: không.
- Điểm mở rộng: mọi entity nội dung chỉ có `Create(...)`; phương thức sửa (cập nhật trường, đổi trạng thái, xóa mềm/khôi phục `Project`) chưa tồn tại và là việc của U6. `ContentEntity.Version` chưa được tăng bởi mã nào.

### Portfolio.Infrastructure
- Trách nhiệm: `PortfolioDbContext`; migration (8: InitialBaseline, AddContentTables, AddAdminAuthTables, AddTwoFactor, AddLockoutAndSecurityEvents, AddContactMessages, AddContactMessageUnreadIndex, AddMedia); `ModelConventions` (GUID v7, snake_case, bộ lọc xóa mềm); `AuditingInterceptor`; kiểm tra role; chính sách thử lại khi đọc; `PublicContentReader` (đọc public, có ghép alt của cover) và seeding; `ContentModelConfiguration` (cặp cột `_vi`/`_en`, CHECK không trống, danh sách JSON, chỉ mục slug duy nhất, ràng buộc trạng thái); `MediaModelConfiguration` (bảng `media`, `media_usages`, khóa ngoại RESTRICT từ `projects.cover_media_id`, chỉ mục duy nhất một usage/dự án, CHECK `used_by_kind IN ('project')`); `MediaRepository`, `ProjectCoverRepository`, `MediaUsageRegistrar`, `MediaStore` (S3), `ImageProcessor`, dịch vụ nền media (`MediaBucketInitializer`, `OrphanCleaner`, `MediaMetricsReporter`); CV PDF (QuestPDF); logging (Serilog/Seq); notifier revalidation HTTP; dịch vụ admin và cấu hình model admin; lưu trữ liên hệ.
- Phụ thuộc: Portfolio.Application, Portfolio.Domain, Npgsql, EF Core.
- Điểm mở rộng: repository ghi nội dung (transaction, khóa hàng, kiểm tra phiên bản, gọi `IMediaUsageRegistrar`) đăng ký trong `AddPortfolioPersistence` hoặc `AddPortfolioContent`; nếu thêm cột hay kiểu usage mới thì cần migration tương thích ngược và sửa CHECK của `media_usages`.

### Portfolio.DbTools
- Trách nhiệm: migrator (chạy bundle migration EF) và `check-isolation`; `DesignTimeDbContextFactory` là điểm vào của `dotnet ef`.
- Phụ thuộc: Portfolio.Infrastructure.

### web
- Trách nhiệm: site Next.js song ngữ (trang chủ, dự án, chi tiết dự án, CV, riêng tư, catch-all), SEO/sitemap, header bảo mật và proxy nonce, endpoint revalidate, nút CV, dock điều hướng, footer, cờ tính năng. Ảnh: `MediaPlaceholder` vẽ `<img>` 640x360 khi `image` có `publicPath` và `alt`, ngược lại vẽ placeholder; `ProjectCard` và `projects/[slug]/page.tsx` đã truyền `cover`; không dùng `next/image`. (Chỉ liếc lần này.)
- Phụ thuộc: @portfolio/api-client, @portfolio/design-tokens.
- Tác động của U6: web đọc nội dung qua API public và cache theo tag; việc đổi nội dung bởi admin chỉ hiện ra sau khi tag được làm mới.

### admin
- Trách nhiệm: SPA React với router: `/login`, và bên trong `RequireSession` + `InboxProvider` + `AdminShell` có trang chủ, `/messages/:id?` (feature `messages`) và `/media` (feature `media`); auth (`AuthProvider` với `sessionGuard`, `authApi`, đăng nhập, hai bước, thiết lập, khóa, `TurnstileWidget`); shell (header, `Sidebar` nơi `nav.messages` và `nav.media` có `to`, còn `nav.profile`, `nav.experience`, `nav.skills`, `nav.projects`, `nav.blog`, `nav.launchCheck` chưa có `to` nên mờ, `Drawer`, trang chủ, cảnh báo khôi phục, tóm tắt bảo mật); `I18nProvider` (vi/en); chủ đề; toast; ui chỉ có button, input, label; feature `media` (`MediaPage`, `MediaCard`, `MediaUploader`, `AltDialog`, `CoverDialog`, `ConfirmDeleteDialog`, `InUseDialog`, `ModalDialog`, `mediaApi.ts`); phân trang `pageOf` đặt trong `MessagesScreen.tsx`.
- Phụ thuộc: @portfolio/api-client, @portfolio/design-tokens, react, react-dom, react-router.
- Điểm mở rộng: màn hình A1 (danh sách) và A2 (trình sửa) cho Profile, Experience, Skill, Project, SitePage là các feature mới trong `features/` (mẫu: `media/`, `messages/`), tuyến mới trong nhóm tuyến của `App.tsx`, `to` cho các mục sidebar tương ứng, khóa i18n vi/en cùng tập, và wrapper API có `sessionGuard`. Cần các thành phần chưa có: textarea, select, tab ngôn ngữ, bộ chọn ảnh (`CoverDialog` có thể tái dùng một phần), xác nhận rời trang khi có thay đổi chưa lưu.

### @portfolio/api-client
- Trách nhiệm: kiểu OpenAPI sinh ra và nhà máy client openapi-fetch; alias kiểu của response public.
- Phụ thuộc: openapi-fetch; sinh lại bằng `scripts/update-contract.ps1`.

### @portfolio/design-tokens
- Trách nhiệm: token thiết kế, kiểm tra tương phản, CSS sinh ra. (Không quét lần này.)

### Deployment stack
- Trách nhiệm: file Compose trong `deploy/`, Dockerfile (api, web, admin, migrator, tools, e2e, lighthouse), nginx admin và cấu hình runtime, công cụ smoke/load, `release.sh` trên VPS. Dịch vụ prod hiện có: api, web, admin, seq, seq-init, cloudflared, rustfs (S3, `mem_limit 192m`, volume `mediadata`, không publish port), migrator (chạy một lần), db-isolation-check; `Media__Endpoint: http://rustfs:9000` truyền cho api. (Chỉ liếc lần này.)

### Quality gate and CI
- Trách nhiệm: kiểm tra PowerShell trong `scripts/` và `scripts/verify.ps1`; `scripts/lib/compose-rules.ps1` ép quy tắc port, ngân sách bộ nhớ, phân loại biến; `.github/workflows` ci, test, deploy, rollback; Dependabot, gitleaks, Trivy. (Chưa mở lần này.)

### Test suites
- Trách nhiệm: `tests/Portfolio.UnitTests` (admin, cấu hình, liên hệ, content, errors, health, inbox, media, network, persistence, public site, rate limit, revalidation), `tests/Portfolio.IntegrationTests` (Admin/Api với `AdminApiHost` + `FakeTurnstileVerifier`, Admin/Persistence, Api, Contact, Content với `ContentDb` có đồng hồ giả, Inbox, Media, Persistence, DbTools, PublicSite; `ApiFactory`, `PostgresFixture`, `RustFsFixture` trong `Support/`), `tests/e2e` (Playwright: admin u1..u6, public u1-u3, skeleton), test UI ở `apps/*/src/__tests__` (admin có `media/fakeMedia.ts` làm mẫu MSW). Chỉ liệt kê cây thư mục và đọc đầu vài file trong lần này.
