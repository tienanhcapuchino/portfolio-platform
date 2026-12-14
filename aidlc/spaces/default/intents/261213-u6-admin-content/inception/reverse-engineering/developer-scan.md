## Developer Code Scan Results

Quét FOCUSED trên kho `portfolio-platform` (verdict STALE, head_commit 367d37f59cc879cef11e1fb8e507a57b004085db), intent `u6-admin-content`, độ sâu Standard. Chỉ đọc, không chạy build/test.

### Scan Coverage
- **Analyzed deeply**:
  - `src/` (Api, Application, Domain, Infrastructure: toàn bộ phần Content, Media, Revalidation, Errors, khung admin `MapAdminGroup`/`AdminRequestFilter`, `Program.cs`, `PortfolioDbContext`, `AuditingInterceptor`, `ContentModelConfiguration`, `MediaModelConfiguration`, migration `AddMedia`)
  - `apps/admin/src/` (App, shell, Sidebar, auth/session guard, media feature, messages feature, i18n, ui primitives, test support)
  - `packages/api-client/` (index, danh sách đường dẫn của `openapi/portfolio-api.json`)
- **Skimmed only**:
  - `apps/web/src/` (chỉ `app/internal/revalidate/route.ts`, `MediaPlaceholder`, bố cục thư mục)
  - `deploy/` (chỉ `docker-compose.yml` dịch vụ `rustfs`, `admin/nginx.conf`, `admin/nginx.e2e.conf`)
  - `scripts/` (không mở)
  - `tests/` (chỉ liệt kê cây thư mục qua `git ls-files`, đọc đầu `AdminApiHost.cs`, `ContentDb.cs`, `ProjectCoverServiceTests.cs`)
  - `src/Portfolio.DbTools/` (chỉ liệt kê)
- **Left out**: `bin/`, `obj/`, `node_modules/`, `dist/`, `coverage/` (kết quả build, thư mục phụ thuộc, không mở); `.claude/`, `aidlc/` (cài đặt AI-DLC, ngoài phạm vi); `Migrations/*.Designer.cs` và snapshot (sinh tự động, chỉ đọc `AddMedia`).

### Packages Found
- Portfolio.Api — ASP.NET Core Minimal API host — C# — endpoint public/admin, middleware, đăng ký DI, lệnh CLI seed
- Portfolio.Application — thư viện — C# — port, cài đặt, mô hình lỗi, use case (`MediaService`, `ProjectCoverService`), mapper public
- Portfolio.Domain — thư viện — C# — entity Content (Profile, Experience, Skill, Project, Post, SitePage), Media (`MediaAsset`, `MediaUsage`), Admin, Contact
- Portfolio.Infrastructure — thư viện — C# — EF Core/Npgsql, repository, reader public, S3 store, xử lý ảnh, revalidation HTTP
- admin — SPA Vite React 19 — TypeScript — màn hình quản trị (auth, shell, messages, media)
- @portfolio/api-client — thư viện — TypeScript — client openapi-fetch sinh từ OpenAPI

### Build System
- **Type**: .NET SDK 10 (central package management, lock file) + pnpm workspace
- **Config Files**: `Directory.Build.props`, `Directory.Packages.props`, `apps/admin/package.json`, `vitest.config.ts`, `eslint.config.mjs`
- **Build Dependencies**: Api -> Application, Infrastructure; Infrastructure -> Application, Domain; api build ghi `portfolio-api.json` -> `schema.d.ts` -> admin

### APIs Discovered
- Public content (`ContentEndpoints`) — `/api/public/{profile,projects,projects/{slug},posts,posts/{slug},pages/{slug}}` — 6 GET, nhóm rate limit `public-read`, ETag theo nội dung
- Public media file (`PublicMediaEndpoints`) — `GET|HEAD /api/public/media/{id}.webp` — 1
- Admin media (`MediaEndpoints`) — `/api/admin/media*` — 5 (list, upload, delete, usages, alt)
- Admin project cover (`ProjectCoverEndpoints`) — `/api/admin/projects/cover-options`, `PUT|DELETE /api/admin/projects/{id}/cover` — 3. Đường dẫn này cố ý để chừa `/api/admin/projects` cho U6
- Admin inbox, auth — không phân tích sâu
- KHÔNG có endpoint ghi nội dung nào (Profile, Experience, Skill, Project, SitePage)

### Frameworks & Libraries
- EF Core + Npgsql (+ NamingConventions) — snake_case, GUID v7 — lưu trữ
- ASP.NET Core Minimal API — `IEndpointModule`
- React 19.3.1, react-router 8.5.3, Tailwind 4, vitest 5 + Testing Library + MSW — admin; không có thư viện form, bảng, tab, markdown nào
- openapi-fetch — client typed dùng chung

### Test Coverage
- **Test Directories**: `tests/Portfolio.UnitTests/{Content,Media,Revalidation,...}`, `tests/Portfolio.IntegrationTests/{Content,Media,Admin,Support,...}`, `tests/e2e/specs`, `apps/admin/src/__tests__/{auth,shell,inbox,media,i18n,support,...}`
- **Test Frameworks**: xUnit + Testcontainers (Postgres, có `RustFsFixture`), Vitest + MSW, Playwright
- **Coverage Config**: có (`tests/coverlet.runsettings`, `vitest.config.ts` ngưỡng 80, `auth/**` 90)

### Code Quality Indicators
- **Linting**: `.editorconfig` + `-warnaserror`; ESLint 9 flat (cấm `dangerouslySetInnerHTML` ở admin)
- **CI/CD**: `.github/workflows` (không mở lần này)
- **Documentation**: comment giải thích "vì sao", dẫn BR/NFR/ADR; cấu trúc dễ sao chép (media là mẫu mới nhất)

### Technical Debt Signals
- `ContentEntity.Version` bắt đầu 1, chưa là concurrency token, chưa có mã nào tăng nó (`ContentEntity.cs`, `ContentModelConfiguration.cs`: `Property(item => item.Version)` không `IsConcurrencyToken`). `ErrorCodes.VersionConflict`, `SlugTaken`, `ChecklistIncomplete` đã khai báo nhưng chưa dùng.
- Các entity chỉ có `Create(...)`; mọi setter private; chưa có phương thức sửa nào ngoài `Project.SetCover` (`Project.cs`). `PublishableContent.ChangeSlug`, `FixPublicationDate`, `PublishedAtOnPublish` đã có trong domain nhưng chưa có nơi gọi.
- Chưa có job xuất bản theo lịch: `Scheduled` chỉ được tính lúc đọc (`PublicVisibility.IsPublic`); `FixPublicationDate` nhắc "background job" nhưng chưa có.
- Giới hạn body admin mặc định `AdminRequestFilter.DefaultMaxBodyBytes = 4096` (`AdminGroupFilters.cs`), trong khi nội dung có thể tới 100.000 ký tự mỗi ngôn ngữ cho body (`PublishableContent.BodyMaxLength`) và 20.000 cho mỗi phần "production system". Endpoint ghi nội dung phải khai `AdminBodyLimit`.
- `media_usages` có check `used_by_kind IN ('project')` và index duy nhất lọc `used_by_kind = 'project'` (`MediaModelConfiguration.cs`, migration `AddMedia`); `MediaUsageKinds.All = [Project]`. Avatar của Profile hay cover của Post cần kind mới và migration.
- Admin SPA: `ui/` chỉ có button, input, label; `ModalDialog` nằm trong `features/media/` chứ chưa dùng chung; `pageOf` nằm trong `MessagesScreen.tsx` và được media import chéo.
- Revalidation: `RevalidationTags.ForPageChange()` không nhận slug; `ForPostChange` đã có nhưng Post nằm ngoài phạm vi U6.

## Handoff Summary
- **Intent-relevant finding**: Phần đọc Content đã đủ (`IPublicContentReader`/`PublicContentReader`, `PublicVisibility`), và Media đã có điểm vào cho U6: `IMediaUsageRegistrar` (contract C9: `RegisterAsync`, `UnregisterAsync`, `MissingAsync`, `ListUsagesAsync`) chạy trên cùng `PortfolioDbContext` nên tham gia transaction của Content (`MediaUsageRegistrar.cs`); `ProjectCoverRepository` đã khóa theo thứ tự ảnh rồi dự án (ADR-002) và đặt/bỏ cover cho dự án kể cả dự án đã xóa mềm. Phần ghi nội dung chưa tồn tại: không endpoint, không phương thức sửa trong domain, không khóa phiên bản.
- **Risks / follow-up**:
  1. Body admin 4 KB (xem trên); thêm `AdminBodyLimit` cho endpoint ghi nội dung và kiểm tra giới hạn Cloudflare/nginx (nginx prod không có `/api/`, e2e có `client_max_body_size 6m`).
  2. Hai đường ghi cover: `PUT /projects/{id}/cover` của U5 và (nếu U6 lưu `CoverMediaId` trong form dự án) endpoint dự án của U6 phải cùng đi qua `IMediaUsageRegistrar` và cùng thứ tự khóa để không tạo deadlock và không lệch `media_usages`.
  3. `ux_media_usages_project` buộc một dòng usage cho mỗi dự án: `RegisterAsync` thay toàn bộ danh sách, nên chỉ truyền tối đa một ảnh cho `used_by_kind = 'project'`.
  4. Slug duy nhất cả với dòng đã xóa mềm (`HasIndex(Slug).IsUnique()`); `SitePage` luôn khóa slug; `Profile` tối đa một dòng (index duy nhất trên biểu thức hằng, trong migration `AddContentTables`).
  5. Khóa phiên bản: cần quyết định cơ chế (cột `Version` + `IsConcurrencyToken` hay so sánh thủ công), mã lỗi `version_conflict` đã có; `UpdatedAt` do `AuditingInterceptor` gán.
  6. "Xuất bản một ngôn ngữ": `HasVietnamese`/`HasEnglish` suy ra từ title + body cùng có giá trị; `PublicVisibility.IsPublic` cho hiện nếu có ít nhất một ngôn ngữ đầy đủ, nên không cần cột mới.
  7. Mọi cặp text song ngữ có CHECK `NOT blank` ở DB; chuỗi trống phải chuẩn hóa thành `null` (`LocalizedText` đã làm).
  8. Hợp đồng OpenAPI/`schema.d.ts` và `ErrorCodes.All` được test/CI kiểm; endpoint mới cần `scripts/update-contract.ps1`.
