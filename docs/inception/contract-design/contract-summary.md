# Contract Summary – Portfolio cá nhân

Đầu vào: `unit-of-work.md` và `unit-of-work-dependency.md` (10 Unit U1–U10 và các điểm tích hợp), `components.md` (hình dạng thực thể), `requirements.md` (FR, NFR2, NFR6, NFR10, NFR12), và [Q1]–[Q4] trong `contract-design-questions.md`. Backend là một API duy nhất, nên các Unit backend gọi nhau trong cùng một tiến trình; hợp đồng qua mạng chỉ có giữa trình duyệt hoặc web với API và giữa API với hai dịch vụ ngoài. Chi tiết từng trường (kiểu, ràng buộc) thuộc Functional Design của từng Unit; tài liệu này pin hình dạng ở mức hợp đồng.

## Quy ước chung

- **Cùng nguồn gốc cho từng ứng dụng ([Q1]):** host public chuyển `/api/public/*` tới API; host admin (`portfolio-admin.tienanh2709.id.vn`) chuyển `/api/admin/*` tới API, qua quy tắc Cloudflare Tunnel. Endpoint quản trị không tới được từ host public; không cần CORS.
- **Không đánh số phiên bản trên đường dẫn ([Q2]):** hợp đồng đổi cùng commit với client sinh lại từ OpenAPI.
- **Lỗi chuẩn ([Q3]):** mọi lỗi là `application/problem+json` theo RFC 9457 (hợp đồng C10 bên dưới).
- **Ngôn ngữ nội dung:** các trường văn bản song ngữ là đối tượng `{ vi, en }`; tham số `lang` (`vi` hoặc `en`) chọn bản khi cần một bản.
- **Phiên admin:** cookie phiên `HttpOnly`, `Secure`, `SameSite=Strict`; mọi thao tác ghi gửi kèm header `X-Requested-With` để chống CSRF.

## Bảng hợp đồng

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|
| C1 | U2 (Content, đọc) | External: public web (Next.js, phía máy chủ) | REST/HTTP, OpenAPI | U2 |
| C2 | U8 (Contact) | External: trình duyệt người xem (form liên hệ) | REST/HTTP, OpenAPI | U8 |
| C3 | U3 (CV) | External: trình duyệt người xem (tải CV) | REST/HTTP, OpenAPI | U3 |
| C4 | U4 (Identity) | External: AdminApp trong trình duyệt | REST/HTTP, OpenAPI | U4 |
| C5 | U6; U7 (Content, ghi) | External: AdminApp trong trình duyệt | REST/HTTP, OpenAPI | U6 (Post: U7) |
| C6 | U5 (Media) | External: AdminApp trong trình duyệt | REST/HTTP, OpenAPI | U5 |
| C7 | U8; U9; U10 | External: AdminApp trong trình duyệt | REST/HTTP, OpenAPI | U8, U9, U10 |
| C8 | U3 (web, endpoint nội bộ) | U6; U7 (API) | Lệnh gọi HTTP có chữ ký | U3 |
| C9 | U5 (Media) | U6; U7 | Giao diện trong tiến trình (shared schema) | U5 |
| C10 | U1 (khung API) | U2–U10, web, admin | Shared schema (lỗi chuẩn) | U1 |
| C11 | U3 (Content, sự kiện) | U9 (Analytics) | Sự kiện trong tiến trình (AsyncAPI) | U3 |
| C12 | U4 (Identity) | U5–U10 | Chính sách trong tiến trình (shared schema) | U4 |
| C13 | External: Umami | U9 | REST/HTTP (client phía API) | U9 |
| C14 | External: Cloudflare Turnstile | U8 | REST/HTTP (client phía API) | U8 |
| C15 | U7 (tác vụ xuất bản theo lịch) | U6; U7 (Content) | Tác vụ nền trong tiến trình | U7 |

## C1 – API đọc nội dung public (U2 → web)

Chỉ trả nội dung đã xuất bản và đã tới lịch (FR8.2). Mỗi bản ghi trả `translations.vi` và `translations.en` có thể rỗng; web tự quyết định hiển thị thông báo bản thiếu (US1.2).

```yaml
openapi: 3.1.0
info: { title: Portfolio Public API, version: "1" }
paths:
  /api/public/profile:
    get: { summary: Profile và danh sách kinh nghiệm, kỹ năng, responses: { "200": { $ref: "#/components/responses/Profile" } } }
  /api/public/projects:
    get:
      summary: Danh sách dự án đã xuất bản
      parameters: [ { name: lang, in: query, schema: { enum: [vi, en] } } ]
      responses: { "200": { description: Danh sách tóm tắt } }
  /api/public/projects/{slug}:
    get:
      summary: Chi tiết dự án
      responses: { "200": { description: ProjectDetail }, "404": { $ref: "#/components/responses/Problem" } }
  /api/public/posts:
    get: { summary: Danh sách bài đã xuất bản, responses: { "200": { description: PostSummary[] } } }
  /api/public/posts/{slug}:
    get: { summary: Chi tiết bài, responses: { "200": { description: PostDetail }, "404": { $ref: "#/components/responses/Problem" } } }
  /api/public/pages/{slug}:
    get: { summary: Trang tĩnh như chính sách riêng tư, responses: { "200": { description: SitePage }, "404": { $ref: "#/components/responses/Problem" } } }
components:
  schemas:
    Localized:
      type: object
      properties: { vi: { type: string, nullable: true }, en: { type: string, nullable: true } }
    ProjectDetail:
      type: object
      required: [slug, publishedAt, title, body]
      properties:
        slug: { type: string }
        publishedAt: { type: string, format: date-time }
        title: { $ref: "#/components/schemas/Localized" }
        summary: { $ref: "#/components/schemas/Localized" }
        body: { $ref: "#/components/schemas/Localized" }
        metrics: { type: array, items: { type: object } }
        productionSystemBlock: { type: object }
        tags: { type: array, items: { type: string } }
        cover: { type: object, properties: { publicPath: { type: string }, alt: { $ref: "#/components/schemas/Localized" } } }
```

- **Thất bại:** API không phản hồi thì web phục vụ bản cache cuối cùng của trang; trang chưa có cache trả lỗi theo C10.
- **Cache:** phản hồi có `ETag`; web dùng làm mới theo yêu cầu (C8).

## C2 – Gửi tin nhắn liên hệ (U8 → trình duyệt)

```yaml
openapi: 3.1.0
paths:
  /api/public/contact:
    post:
      summary: Gửi tin nhắn liên hệ
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [name, email, body, turnstileToken]
              properties:
                name: { type: string }
                email: { type: string, format: email }
                body: { type: string }
                turnstileToken: { type: string }
      responses:
        "202": { description: Đã nhận }
        "422": { description: Lỗi hợp lệ theo trường validation_failed, content: { application/problem+json: {} } }
        "403": { description: Xác minh bot thất bại, code turnstile_failed }
        "429": { description: Vượt giới hạn tần suất, code rate_limited, headers: { Retry-After: { schema: { type: integer } } } }
```

- **Thất bại:** form giữ nguyên nội dung và hiện thông báo song ngữ dựa trên `code` (US1.12). Không có thử lại tự động từ máy chủ.
- **Riêng tư:** API lưu hash IP, không lưu IP thô, và không trả lại IP.

## C3 – Tải CV PDF (U3 → trình duyệt)

```yaml
openapi: 3.1.0
paths:
  /api/public/cv.pdf:
    get:
      summary: Tải CV PDF theo ngôn ngữ
      parameters:
        - { name: lang, in: query, required: true, schema: { enum: [vi, en] } }
        - { name: utm_campaign, in: query, schema: { type: string } }
      responses:
        "200": { description: PDF, content: { application/pdf: {} } }
        "404": { description: Thiếu dữ liệu để sinh CV ngôn ngữ này, code cv_unavailable }
        "429": { description: Vượt giới hạn tần suất, code rate_limited }
```

- **Sự kiện:** tải thành công phát sự kiện C11; 429 và 404 không phát.
- **Thất bại:** nút hiện thông báo trong trang và cho thử lại (US1.10).

## C4 – Đăng nhập và phiên admin (U4 → AdminApp)

```yaml
openapi: 3.1.0
paths:
  /api/admin/auth/login:
    post: { summary: Đăng nhập bằng mật khẩu, responses: { "200": { description: Cần 2FA hoặc cần thiết lập 2FA }, "401": { description: Lỗi chung invalid_credentials }, "423": { description: Tài khoản đang bị khóa, code account_locked } } }
  /api/admin/auth/2fa/verify:
    post: { summary: Xác minh mã 2FA hoặc mã khôi phục, responses: { "204": { description: Đã vào }, "401": { description: invalid_code } } }
  /api/admin/auth/2fa/setup:
    post: { summary: Thiết lập 2FA lần đầu và nhận 10 mã khôi phục, responses: { "200": { description: Mã khôi phục hiển thị một lần } } }
  /api/admin/auth/logout:
    post: { summary: Kết thúc phiên, responses: { "204": { description: OK } } }
  /api/admin/auth/session:
    get: { summary: Trạng thái phiên hiện tại, responses: { "200": { description: Còn hạn }, "401": { description: session_expired } } }
```

- **Không lộ trạng thái:** `401 invalid_credentials` giống nhau cho tài khoản sai hoặc mật khẩu sai (AC3.1.3).
- **Khóa:** theo ADR-004; `423 account_locked` kèm `Retry-After`.

## C5 – Ghi nội dung (U6, U7 → AdminApp)

```yaml
openapi: 3.1.0
paths:
  /api/admin/content/{kind}:
    get: { summary: "Danh sách theo loại: profile, experiences, skills, projects, posts, pages", responses: { "200": { description: Danh sách kèm trạng thái } } }
    post: { summary: Tạo mục, responses: { "201": { description: Đã tạo }, "409": { description: slug_taken } } }
  /api/admin/content/{kind}/{id}:
    put:
      summary: Cập nhật mục
      parameters: [ { name: If-Match, in: header, required: true, schema: { type: string }, description: Số phiên bản đã đọc } ]
      responses: { "200": { description: Đã lưu, trả phiên bản mới }, "409": { description: version_conflict }, "422": { description: Lỗi theo trường } }
    delete: { summary: Xóa mềm (dự án, bài), responses: { "204": { description: Vào thùng rác } } }
  /api/admin/content/{kind}/{id}/publish:
    post:
      summary: Xuất bản ngay hoặc đặt lịch (chỉ projects, posts, pages)
      requestBody:
        content: { application/json: { schema: { type: object, properties: { scheduledAt: { type: string, format: date-time, nullable: true, description: Rỗng là xuất bản ngay } } } } }
      responses: { "200": { description: Đã xuất bản hoặc đã đặt lịch, kèm warnings thiếu bản }, "422": { description: validation_failed } }
  /api/admin/content/{kind}/{id}/unschedule:
    post: { summary: Hủy lịch xuất bản, responses: { "200": { description: Về bản nháp } } }
  /api/admin/content/{kind}/{id}/restore:
    post: { summary: Khôi phục từ thùng rác (projects, posts), responses: { "200": { description: Về trạng thái trước khi xóa } } }
  /api/admin/content/experiences:reorder:
    put:
      summary: Lưu thứ tự kéo thả
      requestBody: { content: { application/json: { schema: { type: object, properties: { orderedIds: { type: array, items: { type: string } } } } } } }
      responses: { "204": { description: OK }, "409": { description: version_conflict nếu danh sách đã đổi } }
```

- **Theo loại:** `profile`, `experiences`, `skills` có `version` (dùng `If-Match`) nhưng không có `status`, `publish`, `restore`, xóa mềm: lưu là có hiệu lực ngay (kind `experiences` và `skills` xóa cứng). `projects`, `posts`, `pages` có đủ vòng đời bản nháp, xuất bản, đặt lịch; chỉ `projects` và `posts` xóa mềm và khôi phục. Cần cập nhật `components.md` và ADR-006 cho Profile, Experience, Skill có `version` khi vào Functional Design U6 (OQ-UG2).
- **Lỗi theo trường:** mọi endpoint dùng `422 validation_failed` (thống nhất với C2).

- **Phiên bản:** client gửi `If-Match` với phiên bản đã đọc; `409 version_conflict` kèm bản hiện tại để AdminApp cho chọn tải lại hoặc ghi đè (ADR-006). Ghi đè là một lần gửi lại với phiên bản mới nhất.
- **Cảnh báo:** `warnings: ["missing_translation:vi"]` trong phản hồi xuất bản, không phải lỗi (ADR-007).
- **Slug:** `409 slug_taken` kèm gợi ý, tính cả thùng rác (ADR-008).
- **Sau khi lưu:** API gọi C8 để làm mới web; lỗi gọi C8 không làm hỏng việc lưu.

## C6 – Media (U5 → AdminApp)

```yaml
openapi: 3.1.0
paths:
  /api/admin/media:
    get: { summary: Danh sách media, responses: { "200": { description: MediaAsset[] kèm số chỗ dùng } } }
    post:
      summary: Tải ảnh lên
      requestBody: { content: { multipart/form-data: { schema: { type: object, properties: { file: { type: string, format: binary }, alt: { type: object } } } } } }
      responses: { "201": { description: MediaAsset kèm publicPath }, "415": { description: unsupported_media_type }, "413": { description: file_too_large (5 MB) } }
  /api/admin/media/{id}:
    delete: { summary: Xóa ảnh, responses: { "204": { description: Đã xóa }, "409": { description: media_in_use, kèm danh sách nội dung đang dùng } } }
```

- **Đường dẫn công khai:** `publicPath` ổn định, ảnh gốc không phục vụ ra public (FR7.3).
- **Chặn xóa:** `409 media_in_use` liệt kê nội dung đang dùng (ADR-009).

## C7 – Tin nhắn, dashboard, kiểm tra ra mắt (U8, U9, U10 → AdminApp)

```yaml
openapi: 3.1.0
paths:
  /api/admin/messages:
    get: { summary: Inbox, responses: { "200": { description: ContactMessage[] } } }
  /api/admin/messages/{id}/read:
    post: { summary: Đánh dấu đã đọc, responses: { "204": { description: OK } } }
  /api/admin/messages/{id}:
    delete: { summary: Xóa tin nhắn, responses: { "204": { description: OK } } }
  /api/admin/analytics/summary:
    get:
      summary: Lượt xem, trang xem nhiều, lượt tải CV, theo utm_campaign
      responses: { "200": { description: Số liệu; trường views và topPages có thể là null kèm cờ degraded khi Umami không trả lời } }
  /api/admin/launch/check:
    post: { summary: Chạy danh sách kiểm tra ra mắt, responses: { "200": { description: Từng mục Đạt hoặc Thiếu kèm số hiện có } } }
  /api/admin/launch/approval:
    post: { summary: Người duyệt xác nhận, responses: { "201": { description: LaunchApproval }, "409": { description: checklist_incomplete } } }
```

- **Suy giảm:** Umami không trả lời thì dashboard vẫn hiển thị lượt tải CV và cờ `degraded` (C13).

## C8 – Làm mới cache web theo yêu cầu (API → web, [Q4])

Web có một endpoint nội bộ chỉ có trong mạng Docker Compose, không đi qua Tunnel và không publish port. API gọi sau mỗi lần lưu thành công và khi bài tới giờ đặt lịch.

```yaml
openapi: 3.1.0
paths:
  /internal/revalidate:
    post:
      summary: Làm mới trang theo thẻ hoặc đường dẫn
      parameters:
        - { name: X-Signature, in: header, required: true, schema: { type: string }, description: HMAC-SHA256 của thân yêu cầu bằng khóa bí mật chung }
        - { name: X-Timestamp, in: header, required: true, schema: { type: string }, description: Chống phát lại, chấp nhận lệch tối đa 60 giây }
      requestBody:
        content: { application/json: { schema: { type: object, properties: { tags: { type: array, items: { type: string } }, paths: { type: array, items: { type: string } } } } } }
      responses: { "204": { description: Đã làm mới }, "401": { description: Chữ ký sai hoặc quá hạn } }
```

- **Thẻ cache:** `projects`, `posts`, `profile`, `pages`, `rss`, `sitemap`, kèm `project:<slug>` và `post:<slug>`.
- **Thất bại:** API ghi log và thử lại tối đa vài lần ngắn; lưu vẫn thành công. Khi web không nhận được, thời gian sống cache ngắn làm lưới an toàn; giá trị cụ thể là câu hỏi mở bên dưới.
- **Bí mật:** khóa chung nằm trong `.env` quyền 600, không commit.
- **Trước U3:** phía API gọi qua giao diện trong tiến trình `IRevalidationNotifier` do U1 sở hữu, mặc định là bản no-op; U3 gắn bản gọi thật tới `/internal/revalidate`. Nhờ đó U6 và U7 gọi được trước khi U3 tồn tại và không cần cạnh phụ thuộc U6 → U3 (đồ thị vẫn không vòng; kiểm thử làm mới đầu cuối nằm ở U7, nơi cả U3 và U6 đã có).
- **Thứ tự:** luôn lưu và cập nhật trạng thái trong cơ sở dữ liệu trước, rồi mới gọi `IRevalidationNotifier` (kèm thẻ `rss`, `sitemap`, `post:<slug>` với bài).

## C15 – Tác vụ xuất bản theo lịch (U7, trong tiến trình)

```yaml
shared-schema:
  name: ScheduledPublishJob
  owner: U7
  behaviour:
    - Quét định kỳ các mục status=scheduled có scheduledAt <= now, chuyển sang published trong một giao dịch.
    - Idempotent: mục đã published bị bỏ qua; chạy nhiều lần hoặc nhiều tiến trình không xuất bản hai lần (khóa theo bản ghi).
    - Chạy lại khi API khởi động; lịch bị lỡ lúc API tắt được xử lý ở lần quét kế tiếp.
    - Sau khi cập nhật thành công gọi IRevalidationNotifier (C8).
```

- **Phạm vi:** áp cho `posts`, `projects` và `pages` có đặt lịch; U7 sở hữu tác vụ, U6 dùng lại cho dự án.
- **Tần suất quét:** câu hỏi mở bên dưới.

## C9 – Đăng ký ảnh đang dùng (U5 → U6, U7, trong tiến trình)

```yaml
shared-schema:
  name: IMediaUsageRegistrar
  owner: U5
  operations:
    - { name: Register, input: { mediaIds: [guid], usedByKind: string, usedById: guid }, effect: Đặt danh sách ảnh đang dùng của mục này }
    - { name: Unregister, input: { usedByKind: string, usedById: guid }, effect: Xóa mọi đăng ký của mục này }
    - { name: Exists, input: { mediaIds: [guid] }, output: { missing: [guid] } }
  rules:
    - Register thay thế toàn bộ danh sách của mục (idempotent).
    - Gọi trong cùng giao dịch lưu của Content; lỗi thì lưu thất bại.
```

- **Trước U5:** U2, U3 không gọi giao diện này; U6, U7 đã phụ thuộc U5.

## C10 – Lỗi chuẩn (U1, [Q3])

```yaml
shared-schema:
  name: ProblemDetails
  media_type: application/problem+json
  owner: U1
  fields:
    type: URI định danh loại lỗi
    title: Tóm tắt ngắn không dùng để hiển thị trực tiếp
    status: Mã HTTP
    code: Mã ổn định cho client dịch (xem danh sách)
    traceId: Khớp log có cấu trúc trong Seq
    errors: Danh sách { field, code } cho lỗi theo trường (tùy chọn)
  codes: [validation_failed, invalid_credentials, account_locked, invalid_code, session_expired, slug_taken, version_conflict, media_in_use, unsupported_media_type, file_too_large, turnstile_failed, rate_limited, cv_unavailable, checklist_incomplete, not_found, internal_error]
```

- **Quy tắc:** `429` luôn có `Retry-After`; `internal_error` không lộ chi tiết nội bộ; thêm mã mới là thay đổi cộng thêm, client xử lý mã lạ như lỗi chung.

## C11 – Sự kiện "đã tải CV" (U3 → U9, trong tiến trình)

```yaml
asyncapi: 3.0.0
info: { title: Domain events, version: "1" }
channels:
  cvDownloaded:
    address: in-process
    messages:
      CvDownloaded:
        payload:
          type: object
          required: [language, occurredAt]
          properties:
            language: { enum: [vi, en] }
            utmCampaign: { type: string, description: Đã chuẩn hóa chữ thường, gạch nối; rỗng nếu sai quy ước }
            occurredAt: { type: string, format: date-time }
```

- **Phân phối:** gọi sau khi gửi xong phản hồi PDF; lỗi bên nhận được ghi log và không ảnh hưởng người tải (ADR-003).
- **Trước U9:** không có bên nhận; việc tải CV vẫn chạy.

## C12 – Chính sách `RequireAdmin` (U4 → U5–U10, trong tiến trình)

```yaml
shared-schema:
  name: RequireAdmin
  owner: U4
  behaviour:
    - Mọi endpoint /api/admin/* (trừ /api/admin/auth/login, /2fa/*, /session) yêu cầu phiên hợp lệ.
    - Thao tác ghi yêu cầu header X-Requested-With.
    - Phiên hết hạn trả 401 session_expired.
```

## C13 – Umami (API → Umami)

- **Cách dùng:** U9 đọc số liệu qua API của Umami phía máy chủ bằng khóa API nằm trong `.env`.
- **Thất bại:** quá thời gian chờ hoặc lỗi thì endpoint dashboard trả phần còn lại kèm `degraded: true` thay vì lỗi; không làm hỏng trang admin.
- **Giới hạn:** người chặn analytics không được Umami đếm (FR9.3).

## C14 – Cloudflare Turnstile (API → Cloudflare)

- **Cách dùng:** U8 gửi `turnstileToken` tới endpoint xác minh của Cloudflare từ máy chủ.
- **Thất bại:** Cloudflare không trả lời thì coi như xác minh thất bại (`403 turnstile_failed`) và form cho thử lại; không bỏ qua xác minh.

## Quy tắc sở hữu và thay đổi hợp đồng

- Mỗi hợp đồng có đúng một Unit chủ (cột Owner); Unit chủ giữ spec và là nơi sửa đầu tiên.
- Thay đổi cộng thêm (thêm trường tùy chọn, thêm mã lỗi, thêm endpoint) an toàn: người nhận bỏ qua trường lạ.
- Thay đổi phá vỡ (đổi tên, bỏ trường, đổi nghĩa) chỉ được làm khi sửa cả hai phía trong cùng một Pull Request, vì không có đánh số phiên bản ([Q2]); `rollback` về SHA trước vẫn chạy được nhờ migration tương thích ngược (NFR12).
- Client TypeScript của web và admin được sinh lại từ OpenAPI; `git diff` hoặc `tsc` phát hiện lệch hợp đồng (US4.9).
- Hợp đồng trong tiến trình (C9, C11, C12) là giao diện mã nguồn: Unit chủ thêm giao diện trước, Unit khác dùng sau theo đồ thị phụ thuộc.

## Assumptions & Open Questions

### Assumptions

- Đường dẫn cụ thể, tên tham số, tên header `X-Requested-With`, `X-Signature`, `X-Timestamp`, và chuẩn chống CSRF `SameSite=Strict` là đề xuất của bước này dựa trên [Q1]–[Q4], chưa được chủ site xác nhận riêng. [assumption]

### Open questions

| Contract | Question | Blocks |
|---|---|---|
| C8 | Thời gian sống cache an toàn khi web không nhận được lệnh làm mới (nếu lớn hơn 10 giây thì NFR2 chỉ đúng khi lệnh làm mới thành công) | U3, U6, U7 |
| C1, C3 | Thời gian chờ và số lần thử lại của web khi gọi API (SSR/ISR) | U3 |
| C13 | Thời gian chờ gọi Umami và cách lưu đệm kết quả | U9 |
| C2, C3 | Ngưỡng giới hạn tần suất cụ thể (số request mỗi phút) | U3, U8 |
| C5 | Giải pháp tránh mất bản nháp khi `version_conflict` ở hai tab (cách giao diện hiển thị khác biệt) | U6, U7 |
| C4 | Cách đóng gói lệnh đặt lại 2FA trên VPS (OQ-DD4) không thuộc hợp đồng HTTP | U4 |
| C15 | Tần suất quét lịch xuất bản (ví dụ mỗi 30 giây) để bảo đảm NFR2 ≤ 10 giây sau giờ đặt lịch | U7 |
| C8 | Số lần thử lại và thời gian chờ của lệnh gọi làm mới | U3, U6, U7 |
| C9 | Hành vi khi lưu Content và Media đồng thời gây `media_in_use` | U5, U6 |
| C4, C12 | Phiên một phần "chờ 2FA": `/2fa/verify` và `/2fa/setup` chỉ hợp lệ với cookie ngắn hạn do `login` cấp, thiếu thì `401 session_expired` | U4 |
| Khung giới hạn tần suất | Giao diện khung của U1 (khóa theo IP và endpoint, `Retry-After`) chưa là hợp đồng riêng; ngưỡng ở hàng C2, C3 trên | U1, U3, U8 |
| C1, RSS | RSS và sitemap thuộc web (U7) hay API; schema chi tiết ProjectSummary, PostSummary, Profile, phân trang | U3, U7 |
| Thay đổi phá vỡ | `docker compose up -d` cập nhật không đồng thời nên có cửa sổ client cũ gọi API mới; cần quy tắc expand/contract hoặc smoke test | Deployment Pipeline |

## Sources

- `inception/units-generation/unit-of-work.md`
- `inception/units-generation/unit-of-work-dependency.md`
- `inception/domain-design/components.md`
- `inception/domain-design/decisions.md` (ADR-003, ADR-004, ADR-006 đến ADR-009)
- `inception/requirements-analysis/requirements.md` (NFR2, NFR6, NFR10, NFR12)
- `inception/contract-design/contract-design-questions.md` ([Q1]–[Q4])
