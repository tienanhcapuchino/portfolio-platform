# API Documentation

## REST API

Nguồn: `src/Portfolio.Api/Endpoints/` và `src/Portfolio.Api/Admin/`; bản hợp đồng `packages/api-client/openapi/portfolio-api.json` (sinh lúc build; trang tham chiếu Scalar ngoài production). Bề mặt public là ẩn danh (GET, cộng thêm gửi form liên hệ); bề mặt admin nằm dưới `/api/admin`.

### Public (ẩn danh)

| Method | Path | Operation id | Rate limit | Ghi chú |
|---|---|---|---|---|
| GET | `/health` | getHealth | không | liveness, `no-store` |
| GET | `/health/ready` | getReadiness | không | 200 hoặc 503, chỉ nêu tên kiểm tra |
| GET | `/api/public/profile` | getPublicProfile | public-read | profile + experiences + skills; `avatar` hiện là null |
| GET | `/api/public/projects` | listPublicProjects | public-read | kiểm tra tham số `lang`; mỗi phần tử có `cover` (có giá trị khi dự án có ảnh, kèm alt hai ngôn ngữ) |
| GET | `/api/public/projects/{slug}` | getPublicProject | public-read | 404 cho mọi lý do không công khai; `cover` có alt |
| GET | `/api/public/posts` | listPublicPosts | public-read | `cover` null |
| GET | `/api/public/posts/{slug}` | getPublicPost | public-read | |
| GET | `/api/public/pages/{slug}` | getPublicPage | public-read | |
| GET, HEAD | `/api/public/media/{id}.webp` | getPublicMediaFile | không | file WebP, `Cache-Control: public, max-age=31536000, immutable`; 404 khi id không có bản ghi; 503 `storage_unavailable` khi store hỏng |
| GET | `/api/public/cv.pdf` | downloadCv | cv-download | `lang` đúng một lần; `no-store`; 404/422/429/500 |
| GET | `/api/public/cv/availability` | getCvAvailability | public-read | cờ theo ngôn ngữ |
| POST | form liên hệ trong `ContactEndpoints.cs` | (xem file) | policy contact | U8 |

JSON public đi qua `PublicJson.Respond` (ETag theo nội dung); 6 phép đọc content nằm trong một nhóm có `.RequireRateLimiting("public-read")`. Response public không mang id, phiên bản, trạng thái hay thời điểm kiểm toán: chỉ `slug`, `publishedAt` (hiệu lực: ngày xuất bản, nếu không thì ngày hẹn), các trường song ngữ (`Localized { vi, en }`, mỗi giá trị là chuỗi hoặc null), `Tags` (chỉ tên), `Metrics`, `Featured`, `Cover` và các trường chi tiết. `ImageResponse(string PublicPath, Localized Alt)` là dạng ảnh public.

### Admin (`/api/admin`, chỉ map khi `AdminAuth__Enabled=true`, nếu không thì 404 JSON `not_found`)

| Method | Path | Operation id | Ghi chú |
|---|---|---|---|
| POST | `/api/admin/auth/login`, `/auth/2fa/verify`, `/auth/2fa/setup/{start,confirm,complete}`, `/auth/logout` | adminLogin, ... | ẩn danh hoặc vé `pf_pending`; policy `admin-login` |
| GET | `/api/admin/auth/session` | getAdminSession | cookie `pf_session` |
| GET/POST/DELETE | `/api/admin/messages*` (6 endpoint, `InboxEndpoints.cs`) | listMessages, getMessage, markMessageRead, ... | phiên |
| GET | `/api/admin/media` | listMedia | `page`, `pageSize` (mặc định 24, tối đa 100), mỗi ảnh có `usageCount` và `usages` (`{ kind, id, title, deleted }`, mỗi nơi dùng một lần); 422 `validation_failed` nếu tham số sai |
| POST | `/api/admin/media` | uploadMedia | multipart một trường `file`, `AdminBodyLimit` = 5 MB + 64 KB; 201 `MediaItem`; mã lỗi 400/413/415/422/429/503 |
| DELETE | `/api/admin/media/{id}` | deleteMedia | 204; 409 `media_in_use` kèm `usages`; 404 |
| GET | `/api/admin/media/{id}/usages` | listMediaUsages | `[{ kind, id, title, deleted }]` |
| PUT | `/api/admin/media/{id}/alt` | updateMediaAlt | `{ altVi, altEn }`, mỗi giá trị tối đa 300 ký tự (điểm mã Unicode) |
| GET | `/api/admin/projects/cover-options` | listProjectCoverOptions | dự án chưa xóa mềm: `{ id, title, coverMediaId }` |
| PUT | `/api/admin/projects/{id}/cover` | setProjectCover | `{ mediaId }`; 200 `{ projectId, coverMediaId }`; 404 `not_found` có `target` là `project` hoặc `media`; 409 `project_deleted` |
| DELETE | `/api/admin/projects/{id}/cover` | removeProjectCover | 204, cũng chạy cho dự án đã xóa mềm; 404 chỉ khi dự án không tồn tại |

**Chưa có (việc của U6)**: không có endpoint nào đọc hay ghi Profile, Experience, Skill, Project (ngoài cover) hay SitePage cho admin; `/api/admin/projects` (không có hậu tố) và các đường tương tự chưa được dùng. Không có endpoint xuất bản, hủy xuất bản, xóa mềm hay khôi phục dự án, không có endpoint làm mới cache thủ công.

#### Mẫu endpoint admin (U6 phải theo)

`endpoints.MapAdminGroup()` (`Admin/AdminGroupFilters.cs`) = `MapGroup("/api/admin")` + `RequireAuthorization("AdminOnly")` + `AdminRequestFilter`. Bộ lọc: đặt `Cache-Control: no-store`; với method không an toàn đòi header `X-Portfolio-Admin: 1` và `Origin` bằng `AdminAuth__AllowedOrigin` (nếu thiếu thì 403 `forbidden`, sự kiện log `csrf_rejected`); giới hạn body `DefaultMaxBodyBytes = 4096` trừ khi endpoint mang `.WithMetadata(new AdminBodyLimit(bytes))` (quá giới hạn: 413 `request_too_large`). Một body ghi project/page có thể lớn hơn 4 KB (xem giới hạn độ dài trong `code-structure.md`), nên endpoint ghi nội dung phải khai `AdminBodyLimit`. Endpoint khai `.Produces(...)` và `.WithName(...)` camelCase; hàm `Change(...)` trong từng module gom các `Produces` chung (204/401/403/404/413/500). Module mới đăng ký bằng `AddSingleton<IEndpointModule, XxxEndpoints>()` trong khối `if (generatingDocument || adminAuth.Enabled)`; dịch vụ của nó bằng `AddPortfolioXxx(...)`. Lỗi trả bằng `AdminProblem(status, code, errors?, usages?, target?)` hoặc `TypedResults`; kiểm tra tham số truy vấn bằng `TryReadInt` rồi 422 `validation_failed` với `FieldError(field, code)`.

Policy giới hạn tốc độ (`appsettings.json`): `public-read` 120/phút dùng chung chỉ với địa chỉ proxy tin cậy; `cv-download` 10/phút; `admin-login` 10/phút; cộng policy contact. Endpoint ghi admin không đặt policy riêng; khởi động thất bại nếu một endpoint gọi tên policy chưa cấu hình.

## Error format (contract C10)

Tài liệu `application/problem+json` (`ProblemDocument`: `type` có tiền tố `urn:portfolio:error:`, `title`, `status`, `code`, `traceId`, tùy chọn `errors[]` là `{ field, code }`, `usages[]`, `target`). `ErrorCodes.All` hiện có 27 mã (test khẳng định danh sách). Dùng cho ghi nội dung và đã khai sẵn: `validation_failed` (422 hoặc 400 theo endpoint), `not_found`, `slug_taken`, `version_conflict`, `checklist_incomplete`, `media_in_use`, `project_deleted`, `forbidden`, `unauthenticated`, `request_too_large`, `internal_error`; còn có `storage_unavailable` (503), `rate_limited` (429, `Retry-After`) cho vùng khác. Các mã `slug_taken`, `version_conflict`, `checklist_incomplete` chưa được endpoint nào phát ra; thêm mã mới nghĩa là sửa `ErrorCodes` (cả `All`) và test khẳng định danh sách. Response lỗi luôn `no-store`.

## Cross-cutting HTTP behaviour

- Header trên mọi response API: CSP `default-src 'none'; frame-ancestors 'none'` kèm `img-src 'self' data:` (`SecurityHeadersMiddleware.cs`), HSTS, nosniff, `Referrer-Policy: no-referrer`, Permissions-Policy, `X-Frame-Options: DENY`.
- Thứ tự middleware: SecurityHeaders, RequestSummary (ghi `EventCode` do `RequestEvent.Set` đặt), ErrorHandling, routing, rate limiter, authentication, authorization, endpoint.
- JSON dùng `JsonNumberHandling.Strict` (số phải là số, không nhận chuỗi số).
- Địa chỉ client: header kiểu `CF-Connecting-IP` chỉ tin khi kết nối đến từ proxy tin cậy; địa chỉ chỉ ở bộ nhớ, không ghi log.
- Không có CORS. Cookie chỉ dành cho admin: `pf_session` (HttpOnly, SameSite=Strict, Path `/api/`) và `pf_pending` (Path `/api/admin/auth`).
- Nginx admin production không có location `/api/` (tunnel route đưa `/api/admin/` thẳng tới api); stack e2e có `location /api/` với `client_max_body_size 6m`, nên giới hạn body lớn hơn 6 MB sẽ cần chỉnh cả `nginx.e2e.conf`.

## Internal APIs

- Web `GET /api/health`, web `POST /internal/revalidate` (có chữ ký, chỉ tên host nội bộ; làm tag hết hạn ngay `expire: 0`), `/robots.txt`, `/sitemap.xml`.
- Chế độ CLI của image api: `seed-sample`, `seed-cv`, `seed-admin`, `reset-admin-2fa` (không bao giờ khởi động web host). Migrator: bundle migration và `check-isolation`.

## Revalidation (contract C8) cho nội dung

`IRevalidationNotifier.NotifyAsync(RevalidationRequest)` nhận `tags` và/hoặc `paths` (cần ít nhất một). Tag hợp lệ (`RevalidationTags.IsKnownTag`): `projects`, `posts`, `profile`, `pages`, `rss`, `sitemap`, `project:<slug>`, `post:<slug>`. Bảng thay đổi -> tag: profile/experience/skill -> `profile` (`ForProfileChange()`); dự án (xuất bản, sửa, hủy xuất bản, xóa mềm, khôi phục, đổi slug) -> `projects`, `project:<slug>`, cả `project:<slugCũ>` nếu đổi slug, và `sitemap` (`ForProjectChange(slug, previousSlug)`); trang tĩnh -> `pages`, `sitemap` (`ForPageChange()`). HTTP notifier giao qua tác vụ nền, mỗi lần thử 2 giây, tối đa 3 lần (chờ 200 ms rồi 500 ms), 4xx không thử lại, thất bại chỉ cảnh báo; không có secret hay body trong log. Khi chưa cấu hình URL thì dùng `NoOpRevalidationNotifier`.

## Client library

`@portfolio/api-client` xuất `createPortfolioClient(options)` (openapi-fetch trên `paths` sinh ra) và alias kiểu response public (`ProfilePage`, `ProjectSummary`, `ProjectDetail`, `SitePageDetail`, ...). Các kiểu admin dùng thẳng `components['schemas'][...]` (ví dụ `MediaItem`, `MediaPage`, `MediaUsageItem`, `ProjectOption` trong `mediaApi.ts`). Admin bọc client bằng `createApi(config, origin)` (`lib/api.ts`), `createAuthApi`, `messagesApi.ts` và `mediaApi.ts` (`call()` không bao giờ ném lỗi; `ADMIN_HEADERS = { 'X-Portfolio-Admin': '1' }`; upload dùng XMLHttpRequest để có tiến độ). Tái tạo: build ghi JSON OpenAPI, `pnpm --filter @portfolio/api-client generate` (openapi-typescript) tạo lại `schema.d.ts`, `scripts/checks/contract.ps1` so bản commit; endpoint mới nên chạy `scripts/update-contract.ps1`. `schema.d.ts` chứa schema của media và cover; sẽ cần thêm schema cho profile, experience, skill, project, page admin.
