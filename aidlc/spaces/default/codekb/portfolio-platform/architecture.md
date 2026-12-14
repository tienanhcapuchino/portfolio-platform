# Architecture

## Architecture Analysis

### System Overview

Monorepo nhỏ có bốn image triển khai (web, admin, api, migrator) cùng các container hỗ trợ (Seq, cloudflared, rustfs, công cụ theo yêu cầu) trong một project Docker Compose `portfolio`. PostgreSQL chạy trên host VPS, truy cập qua `host.docker.internal`. Lưu lượng internet chỉ vào qua Cloudflare Tunnel; không dịch vụ nào publish port. Host admin có thêm Cloudflare Access, và đường `/api/admin/` được route tới api trước nginx. Từ U5 có dịch vụ `rustfs` (S3, image pin theo tag + digest, `mem_limit 192m`, volume `mediadata`, console tắt) mà api gọi qua `Media__Endpoint`; ảnh được phục vụ qua api (`GET /api/public/media/{id}.webp`, cache một năm `immutable`), không qua CDN riêng.

### Architectural Style

Modular monolith API theo Clean Architecture rút gọn (Api -> Application <- Infrastructure, Domain ở giữa), Minimal API chia module `IEndpointModule`, và hai front end tách biệt (Next.js SSR và SPA Vite phục vụ bởi nginx). Bằng chứng: tham chiếu project trong `Portfolio.Api.csproj`, đăng ký `IEndpointModule` trong `Program.cs`, `deploy/docker-compose.yml`.

### Component Relationships

```mermaid
flowchart LR
  V[Visitor browser] --> CF[Cloudflare Tunnel]
  O[Owner browser] --> ACC[Cloudflare Access] --> CF
  CF -->|apex /| WEB[web Next.js :3000]
  CF -->|apex /api/public/, /health/ready| API[api ASP.NET :8080]
  CF -->|admin host /api/admin/| API
  CF -->|admin host other| ADM[admin nginx SPA :8080]
  WEB -->|server side fetch API_INTERNAL_URL| API
  API --> DB[(PostgreSQL on host)]
  MIG[migrator] --> DB
  API -->|signed revalidate| WEB
  API -->|siteverify| TS[Cloudflare Turnstile]
  API --> SEQ[Seq]
  WEB --> SEQ
  API -->|S3 put, get, delete, list| RFS[(rustfs bucket)]
```

Text fallback: khách vào web và api (đường public) qua tunnel; chủ site vào SPA admin và `/api/admin/` qua Access và tunnel; web đọc api qua mạng nội bộ; api và migrator dùng PostgreSQL trên host; api gọi siteverify của Cloudflare cho đăng nhập và liên hệ; api báo web làm mới cache; api ghi và đọc ảnh WebP trong RustFS qua mạng Compose; api, web, migrator ghi log vào Seq. Trong stack e2e không có tunnel: web proxy `/api/public/*` (`PROXY_PUBLIC_API=1`) và nginx admin proxy `/api/` tới api.

### Data Flow

Pipeline request của API (`Program.cs`): SecurityHeadersMiddleware -> RequestSummaryMiddleware -> ErrorHandlingMiddleware -> routing -> rate limiter -> authentication (scheme mặc định "Nobody" không xác thực ai) -> authorization -> endpoint. Endpoint admin dựng bằng `endpoints.MapAdminGroup()` (`Admin/AdminGroupFilters.cs`): `RequireAuthorization("AdminOnly")` (scheme `AdminSession`, đọc cookie `pf_session`, tra SHA-256 token trong bảng phiên) cùng `AdminRequestFilter` (với method ghi: header `X-Portfolio-Admin: 1` và `Origin` bằng `AdminAuth__AllowedOrigin`; `Cache-Control: no-store`; giới hạn body). Giới hạn body mặc định `AdminRequestFilter.DefaultMaxBodyBytes = 4096`, nâng riêng từng endpoint bằng metadata `AdminBodyLimit(int Bytes)` (upload ảnh dùng 5 MB + 64 KB); Kestrel và vòng đọc body đều đọc qua `MaxBodyBytesOf`. Module admin chỉ được map trong khối `if (generatingDocument || adminAuth.Enabled)` của `Program.cs`.

Đọc public đi qua `IPublicContentReader` (scoped, EF Core, `ReadRetryPolicy` và hạn 1,5 giây cho một lần đọc). Điều kiện "công khai" có đúng một định nghĩa: `PublicVisibility.IsPublic` (biểu thức dịch được sang SQL và dạng compile cho đối tượng trong bộ nhớ). Reader ghép bảng `media` để lấy alt của cover trong danh sách dự án (hai truy vấn con) và `FindCoverAltAsync` cho trang chi tiết. `PublicContentMapper` dựng `PublicResponses`; ngôn ngữ không tồn tại cho một item thì mọi trường song ngữ của nó là null, API không bao giờ lấy ngôn ngữ này thay cho ngôn ngữ kia. Lỗi chỉ ra ngoài dưới dạng `application/problem+json` với mã ổn định (`ProblemWriter`, `ErrorCodes`; `AdminProblem` là `IResult` dùng trong endpoint admin, mang được `errors`, `usages`, `target`).

Ghi dữ liệu: `AuditingInterceptor` gán `CreatedAt/UpdatedAt` và đổi lệnh xóa của entity `ISoftDeletable` thành đánh dấu `DeletedAt`. Chỉ `Project` và `Post` xóa mềm. Cặp văn bản song ngữ lưu thành hai cột `<tên>_vi`, `<tên>_en` (complex property), có CHECK không để trống (khoảng trắng) ở DB; danh sách con (`Links`, `Achievements`, `Metrics`, `Tags`) lưu JSON. Cài đặt đọc và kiểm tra một lần lúc khởi động (`ApiSettings.Load`, `AdminAuthSettings.Load`, `TurnstileSettings.Load`, `ContactSettings.Load`, `MediaSettings.Load`), lỗi chỉ nêu tên biến, không nêu giá trị.

### Key Design Decisions

- Khóa GUID v7 do ứng dụng gán (`Entity`), tên snake_case, soft delete qua query filter (`ModelConventions`); đếm tham chiếu phải gồm cả dòng đã xóa mềm thì cần `IgnoreQueryFilters()`. Slug có chỉ mục duy nhất trên mọi dòng, gồm cả dòng đã xóa mềm, so sánh theo collation "C".
- Role DB phải không đặc quyền (`RoleInspector`); giới hạn pool ép trong code; migration phải tương thích ngược (rollback không hạ schema).
- Tài liệu OpenAPI sinh lúc build (nhánh `generatingDocument`, assembly `GetDocument.Insider`), bản commit được `scripts/checks/contract.ps1` so; client TS sinh từ đó. Endpoint admin luôn có trong tài liệu dù tắt lúc chạy.
- Rate limit theo policy có tên cấu hình sẵn; thiếu policy thì khởi động thất bại.
- Đăng nhập admin tắt mặc định (`AdminAuth__Enabled`); khi tắt `/api/admin` là 404 thường. Phiên là dòng trong DB, khóa bằng token ngẫu nhiên đã băm.
- Domain đóng: setter private, tạo bằng `Create(Draft)` có validate (`ContentValidationException` mang tên trường); entity chưa có phương thức sửa nào ngoại trừ `Project.SetCover`. `PublishableContent` đã có sẵn các quy tắc cho thao tác ghi: `ChangeSlug` (khóa slug khi từng công khai, SitePage luôn khóa), `FixPublicationDate`, `PublishedAtOnPublish`, `HasBeenPublic`.
- Khóa phiên bản chưa có: `ContentEntity.Version` bắt đầu 1, chỉ là cột thường; mã lỗi `version_conflict`, `slug_taken`, `checklist_incomplete` đã khai báo trong `ErrorCodes` nhưng chưa nơi nào dùng.
- Nhất quán Media (ADR-002): ghi cover và dòng `media_usages` cùng một transaction; thứ tự khóa luôn là hàng ảnh trước, hàng dự án sau (`SELECT ... FOR UPDATE`); `IMediaUsageRegistrar` dùng chính `PortfolioDbContext` của lời gọi nên nhập vào transaction đang mở của Content, không tự mở transaction (contract C9). Khóa ngoại `media_usages.media_id` và `projects.cover_media_id` là RESTRICT làm lưới an toàn cuối.
- Revalidation (contract C8): `IRevalidationNotifier` chỉ được gọi sau khi lưu xong; thông báo giao cho tác vụ nền, tối đa 3 lần thử, thất bại chỉ là cảnh báo. Tag do `RevalidationTags` dựng: `ForProfileChange()`, `ForProjectChange(slug, previousSlug)`, `ForPageChange()` (không nhận slug), `ForPostChange(...)`.
- Header bảo mật định nghĩa ở đúng một chỗ mỗi tầng; CSP `img-src 'self' data:` vì ảnh được phục vụ từ chính gốc của trang qua `/api/public/media/...`.
- Có dịch vụ nền trong tiến trình api: `MediaBucketInitializer`, `OrphanCleaner` (3 giờ UTC), `MediaMetricsReporter`, `ContactPurgeService`, `ContactRateLimiterReporter`. Chưa có job chuyển bài hẹn giờ sang đã xuất bản: trạng thái hẹn giờ được suy ra lúc đọc.
- Compose được `scripts/lib/compose-rules.ps1` kiểm: không `ports`, `mem_limit`, `logging`, `read_only`, healthcheck interval >= 30 s, mọi biến phân loại `SecretVariables`/`PlainVariables`, ngân sách bộ nhớ.

### Improvement Opportunities

- Tầng ghi nội dung chưa tồn tại và là việc của U6: phương thức sửa trong domain, một use case/repository ghi (đặt trong Application/Infrastructure theo mẫu `MediaService`/`MediaRepository`), một module endpoint `/api/admin/{profile,experiences,skills,projects,pages}`, khóa phiên bản, xử lý trùng slug. Endpoint ghi nội dung phải khai `AdminBodyLimit` lớn hơn 4 KB (body tới 100.000 ký tự mỗi ngôn ngữ) và khớp giới hạn của Cloudflare/nginx.
- Hai đường ghi `CoverMediaId` của dự án (endpoint cover của U5 và form dự án của U6) phải dùng cùng một mã đăng ký usage và cùng thứ tự khóa; nếu không `media_usages` có thể lệch với `projects.cover_media_id`.
- `media_usages` chỉ chấp nhận `used_by_kind = 'project'` (CHECK ở DB) và có chỉ mục duy nhất một dòng trên mỗi dự án; thêm avatar của Profile hay ảnh trong thân bài cần migration tương thích ngược và sửa `MediaUsageKinds`.
- Admin SPA có mẫu danh sách/chi tiết (`features/messages`), mẫu hộp thoại (`features/media/ModalDialog`) và mẫu `call()` trả về union kết quả không ném lỗi (`mediaApi.ts`), nhưng chưa có thành phần dùng chung cho form dài, textarea, select, tab ngôn ngữ, hay xem trước markdown; `ModalDialog` và `pageOf` nằm trong thư mục feature khác nên bị import chéo.
- Chưa có job xuất bản hẹn giờ: khi U6 cho đặt `Scheduled`, tag cache của web không tự đổi vào đúng giờ (trang public được tính theo `now` mỗi lần đọc, nhưng cache của web chỉ hết hạn theo tag hoặc thời gian).
- `RevalidationTags.ForPageChange()` không có slug; với trang tĩnh thì tag `pages` chung là đủ nhưng cần kiểm tra phía web.

## Interaction Diagrams

### Khách đọc nội dung public

```mermaid
sequenceDiagram
  participant B as Browser
  participant W as web (Next.js)
  participant A as api
  participant D as PostgreSQL
  B->>W: GET /projects/x
  W->>A: GET /api/public/projects/x (internal URL)
  A->>A: SecurityHeaders, RequestSummary, ErrorHandling, RateLimiter(public-read)
  A->>D: query IsPublic(now), slug
  D-->>A: project row
  A->>D: FindCoverAlt(coverMediaId) if cover
  D-->>A: alt vi, en
  A->>A: PublicContentMapper (languages exist only with title and body)
  A-->>W: 200 JSON + ETag
  W-->>B: HTML (cached, tagged for revalidation)
```

Text fallback: trình duyệt hỏi web; web gọi api qua mạng Compose; api áp middleware và giới hạn `public-read`, truy vấn các hàng đang công khai tại `now`, đọc thêm alt của cover nếu có, mapper chỉ giữ ngôn ngữ nào có đủ title và body; web render và cache với tag.

### Đặt cover dự án (U5, đã có) và điểm U6 phải nối vào

```mermaid
sequenceDiagram
  participant UI as admin Media page
  participant E as ProjectCoverEndpoints
  participant S as ProjectCoverService
  participant R as ProjectCoverRepository
  participant D as PostgreSQL
  participant N as IRevalidationNotifier
  UI->>E: PUT /api/admin/projects/id/cover {mediaId}
  E->>S: SetCoverAsync
  S->>R: SetCoverAsync
  R->>D: BEGIN; lock media row; lock project row
  R->>D: project.SetCover; delete old usage; insert usage; COMMIT
  R-->>S: Changed, slug, previous
  S->>N: NotifyAsync(ForProjectChange(slug)) after commit
  S-->>E: outcome
  E-->>UI: 200 / 404 target / 409 project_deleted
```

Text fallback: màn hình thư viện ảnh gọi PUT cover; service nhờ repository mở một transaction, khóa hàng ảnh rồi hàng dự án, đổi `CoverMediaId`, thay dòng `media_usages` rồi commit; chỉ sau commit mới gọi notifier với tag của dự án; lỗi báo web không hoàn tác bản lưu. Một endpoint ghi dự án của U6 phải giữ cùng thứ tự khóa và gọi `IMediaUsageRegistrar.RegisterAsync/UnregisterAsync` trong cùng transaction với lần ghi `projects`.

### Xóa ảnh được bảo vệ

```mermaid
flowchart LR
  DEL[DELETE /api/admin/media/id] --> LK[lock media row, count media_usages]
  LK --> DEC{usages exist?}
  DEC -->|yes| CONF[409 media_in_use with usages list, soft deleted projects flagged]
  DEC -->|no| RM[delete row, commit, then delete file]
  FK[FK RESTRICT] -.safety net.-> DEC
```

Text fallback: xóa ảnh khóa hàng ảnh, đếm `media_usages` (dự án đã xóa mềm vẫn tính và được đánh dấu `deleted`); còn dùng thì trả 409 `media_in_use` kèm danh sách; không dùng thì xóa dòng, commit rồi mới xóa file; khóa ngoại RESTRICT là lưới cuối nếu một đường mã bỏ sót kiểm tra. Vì vậy mọi nơi U6 lưu một tham chiếu ảnh phải có dòng usage tương ứng.

### Luồng ghi nội dung của admin (đích của U6, hiện CHƯA có)

```mermaid
sequenceDiagram
  participant SPA as admin SPA (A1 list, A2 editor)
  participant G as MapAdminGroup (session, CSRF, body limit)
  participant EP as content endpoints (to build)
  participant UC as content service (to build)
  participant D as PostgreSQL
  participant REG as IMediaUsageRegistrar
  participant N as IRevalidationNotifier
  SPA->>G: PUT /api/admin/projects/id + version
  G->>EP: authenticated, CSRF ok, body within AdminBodyLimit
  EP->>UC: update(draft, expected version)
  UC->>D: BEGIN; load entity; compare version
  UC->>UC: domain rules (slug lock, language rule, publication state)
  UC->>REG: RegisterAsync(cover id, project, id) in same context
  UC->>D: SaveChanges (UpdatedAt by interceptor); COMMIT
  UC->>N: NotifyAsync(ForProjectChange(slug, previousSlug)) after commit
  EP-->>SPA: 200 new version / 409 version_conflict / 409 slug_taken / 422 validation_failed
```

Text fallback: đây là luồng đích được suy ra từ các mẫu hiện có (không phải mã đã tồn tại): SPA gửi bản sửa kèm phiên bản đã đọc; nhóm admin kiểm tra phiên, CSRF và giới hạn body; use case tải entity, so phiên bản, áp quy tắc domain, đăng ký usage ảnh trong cùng ngữ cảnh, lưu và commit, sau đó mới báo web làm mới cache (cả slug cũ và mới nếu đổi). Mã lỗi `version_conflict`, `slug_taken` và `validation_failed` (kèm `errors[].field`) đã có trong `ErrorCodes`/`ProblemDocument`.

### CV download

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as api
  B->>A: GET /api/public/cv.pdf?lang=en (tunnel route)
  A->>A: rate limit cv-download (10/min)
  A->>A: CvAvailability.Build, ICvPdfService
  A-->>B: 200 application/pdf (no-store)
  A->>A: OnCompleted publish CvDownloaded
```

Text fallback: trình duyệt gọi api trực tiếp qua tunnel; api áp giới hạn `cv-download`, dựng PDF, trả `no-store` và phát sự kiện CvDownloaded sau khi hoàn tất. (Nội dung CV đọc từ cùng các bảng Content mà U6 sẽ sửa; `CvContentFingerprint` đã có.)

### Đăng nhập admin với Turnstile

```mermaid
sequenceDiagram
  participant B as Admin SPA
  participant CFW as Turnstile widget (Cloudflare)
  participant A as api /api/admin
  participant T as Cloudflare siteverify
  participant D as PostgreSQL
  B->>CFW: render widget (site key from /config.js)
  CFW-->>B: token
  B->>A: POST /auth/login {email,password,turnstileToken} + X-Portfolio-Admin + Origin
  A->>A: rate limit admin-login, CSRF filter, body limit, validate input
  A->>T: POST secret, token, remoteip (5 s timeout)
  T-->>A: success / error-codes
  A->>D: lock gate, verify password, create pending ticket
  A-->>B: 200 {next} + pf_pending cookie
```

Text fallback: SPA lấy token từ widget và gửi cùng thông tin đăng nhập; api giới hạn tốc độ, kiểm tra CSRF và đầu vào, nhờ Cloudflare xác minh token, rồi kiểm tra khóa tài khoản và mật khẩu, đặt cookie vé ngắn hạn; bot check hỏng là 403 `turnstile_failed`.

### Admin shell, điều hướng và mẫu gọi API

```mermaid
flowchart TD
  M[main.tsx] --> APP[App routes]
  APP --> LG[/login LoginPage/]
  APP --> RS[RequireSession]
  RS --> IP[InboxProvider]
  IP --> SH[AdminShell: header, Sidebar, Drawer]
  SH --> HP[HomePage]
  SH --> MS[/messages/:id? MessagesScreen/]
  SH --> MD[/media MediaPage/]
  SB[Sidebar SIDEBAR_ITEMS: nav.profile, experience, skills, projects, blog, launchCheck have no to] --> SH
  MD --> MA[mediaApi.ts call() returns union, never throws]
  MD --> SG[AuthProvider.sessionGuard ends session once on 401]
```

Text fallback: `App.tsx` định tuyến `/login` và các trang trong `RequireSession` + `InboxProvider` + `AdminShell` (home, `/messages/:id?`, `/media`); mục sidebar `nav.profile`, `nav.experience`, `nav.skills`, `nav.projects` đã có nhưng chưa có `to` nên hiển thị mờ (`role="link" aria-disabled`); trang media bọc từng lời gọi bằng `sessionGuard` để 401 kết thúc phiên đúng một lần và dùng `call()` trả về union `ok | unauthenticated | not-found | in-use | project-deleted | failed`. U6 thêm tuyến mới vào cùng nhóm tuyến và cấp `to` cho các mục sidebar tương ứng; test `shell.test.tsx` kiểm sidebar nên phải đổi theo.
