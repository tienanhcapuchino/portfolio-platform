# Contract Summary – U6 Admin Content

Đầu vào: `inception/units-generation/unit-of-work.md` và `unit-of-work-dependency.md` (một Unit U6, không có cạnh liên Unit), `inception/domain-design/components.md` và `decisions.md` (U6-ADR-001 đến U6-ADR-005), `inception/requirements-analysis/requirements.md` (FR6A đến FR6H, NFR2, NFR6, NFR17, NFR18) và [Q1]–[Q5] trong `contract-design-questions.md`. Hợp đồng chung của chương trình ở `docs/inception/contract-design/contract-summary.md` (quy ước chung, C1, C5, C8, C9, C10) và của U5 ở `docs/u5-media/inception/contract-design/contract-summary.md` (C6, C5c, C9, C16) được dùng lại và chi tiết hóa; chi tiết từng trường (kiểu, ràng buộc, độ dài trường ngắn, danh sách thành phần Markdown) thuộc Functional Design.

## Quy ước kế thừa

Cùng nguồn gốc cho từng ứng dụng (`/api/admin/*` qua host admin, `/api/public/*` qua host public), không đánh số phiên bản trên đường dẫn, lỗi `application/problem+json` theo RFC 9457 (C10), cookie phiên `HttpOnly`/`Secure`/`SameSite=Strict`. Mọi thao tác ghi phải kèm header `X-Portfolio-Admin: 1` và `Origin` đúng bằng origin admin đã cấu hình (mã thật: `AdminRequestFilter` trong `src/Portfolio.Api/Admin/AdminGroupFilters.cs`; lệch với `X-Requested-With` ghi ở hợp đồng chương trình, mã là chuẩn như đã chốt ở U5); thiếu thì `403 forbidden`. Mọi endpoint quản trị yêu cầu chính sách `RequireAdmin` (NFR6) và có thể trả `401 unauthenticated` hoặc `401 session_expired`. Văn bản song ngữ là đối tượng `{ vi, en }`. Mã lỗi đã có trong `ErrorCodes` (đối chiếu `ErrorCodes.cs`): `validation_failed`, `not_found`, `slug_taken`, `version_conflict`, `media_in_use`, `project_deleted`, `request_too_large`, `unauthenticated`, `session_expired`, `forbidden`, `internal_error`. So với C10 của chương trình, `unauthenticated` và `project_deleted` (đã thêm ở U5) là thay đổi cộng thêm đã có; U6 thêm một mã mới `project_not_deleted` (409), cũng là thay đổi cộng thêm.

**Lỗi theo trạng thái thùng rác** (không bao giờ dùng `version_conflict` cho điều kiện trạng thái, vì giao diện dùng mã đó để mở hộp xung đột hai cột): thao tác không hợp lệ với trạng thái hiện tại của Dự án thì trả `409` với mã `project_deleted` (dự án đang ở thùng rác mà thao tác cần dự án chưa xóa: `PUT`, `DELETE`, `publish`, `unpublish`, đặt ảnh bìa) hoặc `project_not_deleted` (dự án chưa ở thùng rác mà thao tác cần dự án đã xóa: `restore`, `permanent`). Kiểm tra trạng thái làm sau kiểm tra `If-Match`: phiên bản cũ luôn thắng và trả `version_conflict`.

**Quy ước chung `404`:** mọi endpoint có `{id}` trong đường dẫn trả `404 not_found` khi mục không tồn tại, kể cả khi khối OpenAPI bên dưới không liệt kê riêng; thân problem có `target` khi có thể phân biệt (`project`, `media`).

Mọi `{id}` trong đường dẫn là uuid (ràng buộc `:guid` ở route), nên các đường dẫn cố định như `/api/admin/experiences/order` và `/api/admin/projects/cover-options` không bao giờ trùng với `/{id}`.

## Bảng hợp đồng

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|
| C5 | U6 (Content, ghi) | External: AdminApp trong trình duyệt | REST/HTTP, OpenAPI | U6 (Post: U7) |
| C5v | U6 (Content, xem trước) | External: AdminApp trong trình duyệt | REST/HTTP, OpenAPI | U6 |
| C1u | U6 (Content, đọc) | External: public web | REST/HTTP, OpenAPI | U2 (hợp đồng gốc), U6 (trạng thái ngôn ngữ) |
| C8u | U6 (CacheRefresh) | U3 (đường làm mới của web) | Lệnh gọi HTTP có chữ ký | U3 (hợp đồng), U6 (thẻ mới) |
| C9u | U5 (Media) | U6 (Content) trong tiến trình | Giao diện trong tiến trình (shared schema) | U5 (giao diện), U6 (loại chỗ dùng mới) |

## C5 – Ghi nội dung (U6 → AdminApp)

Từng loại một tài nguyên riêng (Q1). Số phiên bản gửi bằng `If-Match` (Q2); mọi phản hồi của một mục mang `version`. Phản hồi `409 version_conflict` kèm bản hiện tại của mục (Q3).

```yaml
openapi: 3.1.0
info: { title: Portfolio Admin API – Content, version: "1" }
paths:
  /api/admin/profile:
    get:
      summary: Hồ sơ hiện tại (một bản ghi)
      responses: { "200": { description: "Profile: id, name, headline, summary, links, avatarMediaId, version" } }
    put:
      summary: Sửa Hồ sơ (lưu là hiển thị ngay, không có nháp)
      parameters: [ { $ref: "#/components/parameters/IfMatch" } ]
      responses:
        "200": { description: Profile đã lưu, version tăng một }
        "400": { description: "validation_failed (thiếu If-Match)" }
        "409": { description: "version_conflict kèm bản hiện tại" }
        "413": { description: request_too_large }
        "422": { description: "validation_failed, errors[]: { field, code, lang }" }
  /api/admin/experiences:
    get: { summary: Danh sách Kinh nghiệm theo thứ tự hiển thị, responses: { "200": { description: Experience[] } } }
    post: { summary: Tạo Kinh nghiệm, responses: { "201": { description: Experience, version 1 }, "413": { description: request_too_large }, "422": { description: validation_failed } } }
  /api/admin/experiences/{id}:
    put:
      summary: Sửa Kinh nghiệm
      parameters: [ { $ref: "#/components/parameters/IfMatch" } ]
      responses: { "200": { description: Experience đã lưu }, "404": { description: not_found }, "409": { description: version_conflict kèm bản hiện tại }, "422": { description: validation_failed } }
    delete:
      summary: Xóa hẳn (không hoàn tác)
      parameters: [ { $ref: "#/components/parameters/IfMatch" } ]
      responses: { "204": { description: Đã xóa }, "404": { description: not_found }, "409": { description: version_conflict } }
  /api/admin/experiences/order:
    put:
      summary: Lưu thứ tự kéo thả
      requestBody: { required: true, content: { application/json: { schema: { type: object, required: [items], properties: { items: { type: array, items: { type: object, required: [id, version], properties: { id: { type: string, format: uuid }, version: { type: integer } } } } } } } } }
      responses:
        "200": { description: Experience[] theo thứ tự mới, version của từng mục bị ảnh hưởng tăng một }
        "404": { description: "not_found khi một mục trong items đã bị xóa; thân kèm danh sách hiện tại" }
        "409": { description: "version_conflict, thân kèm danh sách hiện tại để giao diện tải lại" }
        "422": { description: "validation_failed khi items trùng id hoặc không đủ so với tập Kinh nghiệm hiện có" }
  /api/admin/skills:
    get: { summary: Danh sách Kỹ năng, parameters: [ { name: page, in: query, schema: { type: integer, minimum: 1, default: 1 } } ], responses: { "200": { description: "Trang 20 dòng cố định: { items: Skill[], page, pageSize: 20, total }; sắp theo displayOrder" }, "422": { description: "validation_failed khi page không hợp lệ" } } }
    post: { summary: Tạo Kỹ năng, responses: { "201": { description: Skill, version 1 }, "413": { description: request_too_large }, "422": { description: validation_failed } } }
  /api/admin/skills/{id}:
    put:
      summary: Sửa Kỹ năng
      parameters: [ { $ref: "#/components/parameters/IfMatch" } ]
      responses: { "200": { description: Skill đã lưu }, "404": { description: not_found }, "409": { description: version_conflict kèm bản hiện tại }, "422": { description: validation_failed } }
    delete:
      summary: Xóa hẳn (không hoàn tác)
      parameters: [ { $ref: "#/components/parameters/IfMatch" } ]
      responses: { "204": { description: Đã xóa }, "404": { description: not_found }, "409": { description: version_conflict } }
  /api/admin/projects:
    get:
      summary: Danh sách Dự án
      parameters: [ { name: state, in: query, schema: { enum: [active, trash], default: active } }, { name: page, in: query, schema: { type: integer, minimum: 1, default: 1 } } ]
      responses: { "200": { description: "Trang 20 dòng cố định: { items: ProjectListItem[], page, pageSize: 20, total }; ProjectListItem gồm id, slug, title, publication { vi, en }, deletedAt, version; sắp theo ngày cập nhật mới nhất, id để phá hòa (FR6A.2, AC11.1.3 sau NFR Requirements)" }, "422": { description: "validation_failed khi page không hợp lệ" } }
    post:
      summary: Tạo Dự án (nháp ở cả hai ngôn ngữ)
      responses: { "201": { description: Project, version 1 }, "404": { description: "not_found với target = media khi coverMediaId trỏ tới ảnh không còn" }, "409": { description: "slug_taken kèm nội dung đang giữ slug" }, "413": { description: request_too_large }, "422": { description: validation_failed } }
  /api/admin/projects/{id}:
    get: { summary: Một Dự án đầy đủ hai ngôn ngữ (kể cả trong thùng rác), responses: { "200": { description: Project }, "404": { description: not_found } } }
    put:
      summary: Sửa Dự án; thân gồm slug (chỉ đổi được trước lần xuất bản đầu), coverMediaId, các trường song ngữ
      parameters: [ { $ref: "#/components/parameters/IfMatch" } ]
      responses: { "200": { description: Project đã lưu }, "404": { description: "not_found; thân problem có target = project hoặc target = media (coverMediaId trỏ tới ảnh không còn), cùng quy ước C5c" }, "409": { description: "version_conflict kèm bản hiện tại, slug_taken, hoặc project_deleted khi dự án đang ở thùng rác" }, "413": { description: request_too_large }, "422": { description: "validation_failed (kể cả component_not_allowed kèm vị trí, trường dài quá 100.000 ký tự, slug đã khóa)" } }
    delete:
      summary: Xóa mềm (vào thùng rác)
      parameters: [ { $ref: "#/components/parameters/IfMatch" } ]
      responses: { "204": { description: Đã vào thùng rác }, "409": { description: "version_conflict, hoặc project_deleted khi đã ở thùng rác" } }
  /api/admin/projects/{id}/publish:
    post:
      summary: Xuất bản một hoặc cả hai ngôn ngữ
      parameters: [ { $ref: "#/components/parameters/IfMatch" } ]
      requestBody: { required: true, content: { application/json: { schema: { type: object, required: [languages], properties: { languages: { type: array, items: { enum: [vi, en] } } } } } } }
      responses: { "200": { description: "Project đã xuất bản, kèm warnings: [missing_translation:vi]" }, "409": { description: "version_conflict, hoặc project_deleted khi dự án ở thùng rác" }, "422": { description: "validation_failed, errors[] chỉ rõ trường thiếu theo ngôn ngữ" } }
  /api/admin/projects/{id}/unpublish:
    post:
      summary: Gỡ xuất bản một hoặc cả hai ngôn ngữ (đưa về nháp)
      parameters: [ { $ref: "#/components/parameters/IfMatch" } ]
      requestBody: { required: true, content: { application/json: { schema: { type: object, required: [languages], properties: { languages: { type: array, items: { enum: [vi, en] } } } } } } }
      responses: { "200": { description: Project đã gỡ }, "409": { description: "version_conflict, hoặc project_deleted khi dự án ở thùng rác" } }
  /api/admin/projects/{id}/restore:
    post:
      summary: Khôi phục từ thùng rác (về trạng thái trước khi xóa)
      parameters: [ { $ref: "#/components/parameters/IfMatch" } ]
      responses: { "200": { description: Project }, "409": { description: "version_conflict, hoặc project_not_deleted khi dự án chưa ở thùng rác" } }
  /api/admin/projects/{id}/permanent:
    delete:
      summary: Xóa hẳn Dự án đang ở thùng rác (không hoàn tác; giải phóng slug và chỗ dùng ảnh)
      parameters: [ { $ref: "#/components/parameters/IfMatch" } ]
      responses: { "204": { description: Đã xóa hẳn }, "404": { description: not_found }, "409": { description: "version_conflict, hoặc project_not_deleted khi dự án chưa ở thùng rác" } }
  /api/admin/pages:
    get: { summary: Danh sách trang chính sách (tập cố định), responses: { "200": { description: "SitePageListItem[]: id, slug, title, publication { vi, en }, version" } } }
  /api/admin/pages/{id}:
    get: { summary: Một trang chính sách đầy đủ, responses: { "200": { description: SitePage }, "404": { description: not_found } } }
    put:
      summary: Sửa trang chính sách (không tạo, không xóa, slug cố định)
      parameters: [ { $ref: "#/components/parameters/IfMatch" } ]
      responses: { "200": { description: SitePage đã lưu }, "409": { description: version_conflict kèm bản hiện tại }, "413": { description: request_too_large }, "422": { description: validation_failed } }
  /api/admin/pages/{id}/publish:
    post:
      summary: Xuất bản một hoặc cả hai ngôn ngữ (cần tiêu đề, nội dung)
      parameters: [ { $ref: "#/components/parameters/IfMatch" } ]
      requestBody: { required: true, content: { application/json: { schema: { type: object, required: [languages], properties: { languages: { type: array, items: { enum: [vi, en] } } } } } } }
      responses: { "200": { description: SitePage đã xuất bản kèm warnings }, "409": { description: version_conflict }, "422": { description: validation_failed } }
  /api/admin/pages/{id}/unpublish:
    post:
      summary: Gỡ xuất bản (đưa về nháp)
      parameters: [ { $ref: "#/components/parameters/IfMatch" } ]
      requestBody: { required: true, content: { application/json: { schema: { type: object, required: [languages], properties: { languages: { type: array, items: { enum: [vi, en] } } } } } } }
      responses: { "200": { description: SitePage đã gỡ }, "409": { description: version_conflict } }
components:
  parameters:
    IfMatch: { name: If-Match, in: header, required: true, schema: { type: string }, description: Số phiên bản đã đọc của mục }
```

- **Số phiên bản:** mỗi lần ghi thành công tăng `version` đúng một (FR6B.2). Thiếu `If-Match` trả `400 validation_failed`; số cũ trả `409 version_conflict` và dữ liệu đã lưu không đổi. Thân `409 version_conflict` có trường `current` (bản hiện tại của mục, cùng dạng với phản hồi đọc) để hộp xung đột hai cột hiện ngay [Q3]. Thao tác đổi thứ tự bị từ chối khi bất kỳ mục nào trong `items` có phiên bản cũ.
- **Slug:** `409 slug_taken` có thân `conflict: { kind, id, title, location }` với `location` là `list` hoặc `trash`; kiểm tra tính cả thùng rác (FR6A.4). Slug của Dự án khóa sau lần xuất bản đầu; sửa slug đã khóa trả `422 validation_failed` với `field = slug`.
- **Xuất bản theo ngôn ngữ:** `languages` chỉ định ngôn ngữ cần xuất bản hoặc gỡ; thiếu trường bắt buộc của ngôn ngữ nào thì `422` kèm `errors[]: { field, lang, code }` và không xuất bản; xuất bản một ngôn ngữ trả `200` kèm `warnings: ["missing_translation:<lang>"]` cho ngôn ngữ còn lại (FR6C.3).
- **Markdown khi lưu:** thành phần ngoài danh sách cho phép bị từ chối bằng `422 validation_failed` với `errors[]: { field, lang, code: component_not_allowed, line, column, component }` (FR6E.3). Trường dài quá 100.000 ký tự bị `422` (`code: too_long`), thân vượt 1 MiB bị `413 request_too_large` (NFR17).
- **Ảnh bìa:** `PUT/DELETE /api/admin/projects/{id}/cover` của U5 giữ nguyên đường dẫn và thân (C5c); trường `coverMediaId` trong `PUT /api/admin/projects/{id}` là đường ghi thứ hai. Cả hai đi qua cùng một đoạn mã đặt ảnh bìa, cùng thứ tự khóa (dự án rồi ảnh) và cùng giao dịch (FR6F.3, NFR18). Ràng buộc với số phiên bản (thay đổi cộng thêm vào C5c): đặt hoặc gỡ ảnh bìa qua endpoint U5 **tăng `version` của Dự án đúng một** và phản hồi thêm trường `version` mới; endpoint này không bắt `If-Match` (giao diện Media không giữ phiên bản dự án) nên việc ghi ảnh bìa luôn thắng, nhưng một form Dự án đang mở giữ `version` cũ khi lưu sẽ nhận `409 version_conflict` kèm `current` (đã có ảnh bìa mới), không bao giờ lặng lẽ ghi đè ảnh bìa vừa đổi (FR6B.1). `coverMediaId` trong `PUT /api/admin/projects/{id}` trỏ tới ảnh không còn trả `404 not_found` với `target = media`, dự án ở thùng rác trả `409 project_deleted`, cùng mã và `target` như C5c.
- **Sau khi lưu:** Content gọi `IRevalidationNotifier` của CacheRefresh (C8u) sau khi giao dịch cơ sở dữ liệu hoàn tất; lỗi làm mới không làm hỏng việc lưu (FR6H.1).

## C5v – Xem trước Markdown (U6 → AdminApp)

```yaml
openapi: 3.1.0
info: { title: Portfolio Admin API – Markdown preview, version: "1" }
paths:
  /api/admin/content/preview:
    post:
      summary: Dựng HTML đã làm sạch từ Markdown, cùng bộ dựng với bước kiểm tra khi lưu
      requestBody:
        required: true
        content: { application/json: { schema: { type: object, required: [markdown], properties: { markdown: { type: string, maxLength: 100000 } } } } }
      responses:
        "200": { description: "{ html, errors[] }: errors[] gồm { code: component_not_allowed, line, column, component }; luôn 200 kể cả khi có lỗi thành phần, html chứa phần dựng được" }
        "401": { description: unauthenticated hoặc session_expired }
        "403": { description: forbidden }
        "413": { description: request_too_large (thân vượt 1 MiB) }
        "422": { description: "validation_failed (markdown vượt 100.000 ký tự)" }
```

- **Lý do 200:** người dùng gõ liên tục nên lỗi thành phần là bình thường; giao diện đánh dấu lỗi mà vẫn hiện phần dựng được (Q4). Lưu bản có lỗi thành phần vẫn bị từ chối ở C5.
- **Giới hạn:** cùng giới hạn thân và độ dài với endpoint lưu; ngưỡng độ trễ và giới hạn tần suất chốt ở NFR Design (OQ-U6-8).

## C1u – API đọc công khai: trạng thái ngôn ngữ (U6 → web)

Mở rộng C1 của U2, hoàn toàn cộng thêm. Áp cho `GET /api/public/projects/{slug}`, các phần tử của `GET /api/public/projects` và `GET /api/public/pages/{slug}`.

```yaml
shared-schema:
  name: PublicLanguageAvailability
  owner: U2
  fields:
    availableLanguages: "mảng con của [vi, en] liệt kê ngôn ngữ đang xuất bản; luôn có ít nhất một phần tử"
  rules:
    - Ngôn ngữ chưa xuất bản có mọi trường văn bản trong Localized là null (đã đúng ở mã hiện tại); availableLanguages phải khớp với các giá trị khác null.
    - Không có ngôn ngữ nào xuất bản (nháp, thùng rác, trang chưa đủ điều kiện) thì 404 not_found, không bao giờ lộ nội dung nháp (FR8.2).
    - Web hiện thông báo "chưa có bản <ngôn ngữ>" khi ngôn ngữ đang xem không nằm trong availableLanguages, thay vì 404 (FR1.2).
    - Hồ sơ, Kinh nghiệm, Kỹ năng không có trạng thái xuất bản nên không có trường này; GET /api/public/profile giữ nguyên.
```

## C8u – Thẻ làm mới cache (CacheRefresh → web)

Hợp đồng C8 của chương trình (`POST /internal/revalidate`, chữ ký HMAC, `X-Timestamp`) giữ nguyên; PublicSite là bên cung cấp, U6 là bên gọi qua `IRevalidationNotifier`. U6 chỉ chốt các thẻ cần phát:

| Hành động | Thẻ |
|---|---|
| Lưu Hồ sơ; lưu, xóa hoặc đổi thứ tự Kinh nghiệm; lưu hoặc xóa Kỹ năng | `profile` |
| Lưu, xuất bản, gỡ, xóa mềm, khôi phục, xóa hẳn Dự án; đặt hoặc gỡ ảnh bìa qua endpoint U5 | `projects`, `project:<slug>`, `sitemap` |
| Lưu, xuất bản, gỡ trang chính sách | `pages`, `page:<slug>`, `sitemap` |

- **Thẻ cộng thêm:** `page:<slug>` không có trong danh sách thẻ của C8 chương trình (`projects`, `posts`, `profile`, `pages`, `rss`, `sitemap`, `project:<slug>`, `post:<slug>`); web (U3) phải chấp nhận thẻ này như thay đổi cộng thêm, và U6 không phát thẻ nào ngoài bảng trên.
- **Ảnh đại diện Hồ sơ:** đổi ảnh đại diện là một lần lưu Hồ sơ nên đã nằm trong thẻ `profile`.
- **Slug cũ:** slug của Dự án khóa sau lần xuất bản đầu và slug trang chính sách cố định, nên trang công khai chưa từng có slug cũ để làm mới; khi đổi slug trước lần xuất bản đầu thì chỉ cần thẻ của slug mới. Không có đường mở khóa slug trong U6.

- **Độ bền:** tín hiệu từ Content nằm trong tiến trình, không có hàng đợi bền (U6-ADR-002); cách bù khi mất tín hiệu chốt ở NFR Design (OQ-U6-7). Sau tối đa 3 lần thử mà thất bại thì ghi cảnh báo vào Seq kèm loại nội dung và slug, không kèm dữ liệu nhạy cảm.

## C9u – Loại chỗ dùng ảnh mới (Media → Content, trong tiến trình)

Giao diện `IMediaUsageRegistrar` của C9 giữ nguyên các thao tác `Register`, `Unregister`, `Exists`, `ListUsages`; U6 chỉ thêm giá trị `usedByKind` và nội dung được đăng ký:

```yaml
shared-schema:
  name: IMediaUsageRegistrar
  owner: U5
  usedByKind: ["project", "sitepage", "profile"]
  registers:
    project: ảnh bìa và mọi ảnh chèn trong nội dung song ngữ của Dự án
    sitepage: mọi ảnh chèn trong nội dung song ngữ của trang chính sách
    profile: ảnh đại diện của Hồ sơ
  rules:
    - Register thay thế toàn bộ danh sách của mục (idempotent) và chạy trong cùng giao dịch lưu của Content; lỗi thì lưu thất bại (FR6F.2).
    - Xóa hẳn Dự án gọi Unregister cho "project", giải phóng chỗ dùng; xóa mềm giữ nguyên chỗ dùng (FR6D.4).
    - Exists kiểm tra mọi ảnh trong danh sách trước khi lưu; ảnh không tồn tại thì lưu thất bại bằng 422 validation_failed.
```

## Ghi chú về các khối OpenAPI

Các khối YAML là bản tóm tắt ở mức hợp đồng. Schema `Profile`, `Experience`, `Skill`, `Project`, `SitePage`, các `...ListItem`, `ConflictBody` và schema lỗi `application/problem+json` được Functional Design và Code Generation hoàn chỉnh khi sinh OpenAPI đầy đủ để sinh client TypeScript (NFR12).

## Quy tắc sở hữu và thay đổi

- U6 sở hữu C5, C5v và phần mở rộng của C1u; U2 vẫn sở hữu C1; U5 sở hữu C9 và C5c, U3 sở hữu hợp đồng C8.
- Thay đổi cộng thêm (endpoint mới, trường `availableLanguages`, mã lỗi chi tiết `component_not_allowed`, `too_long` trong `errors[]`, giá trị `usedByKind` mới) an toàn vì client bỏ qua trường lạ và xử lý mã lạ như lỗi chung. Thay đổi phá vỡ cần sinh lại client từ OpenAPI trong cùng commit (NFR12).
- Lịch xuất bản thuộc U7 (C15): `scheduledAt` trong thân `publish` và endpoint `unschedule` của C5 chương trình không có trong U6; U7 thêm chúng cho Dự án và trang chính sách như thay đổi cộng thêm, nên không phá hợp đồng U6.
- Hợp đồng C5 dạng chung `/api/admin/content/{kind}` của chương trình được thay bằng các tài nguyên riêng ở trên cho U6 (Q1); phần Post của C5 thuộc U7 và dùng cùng quy ước `If-Match`, `409 version_conflict` và `current`.

## Open questions

| Contract | Question | Blocks |
|---|---|---|
| C5v | Ngưỡng độ trễ và giới hạn tần suất của endpoint xem trước (OQ-U6-8) | NFR Design |
| C8u | Cách bù khi tín hiệu làm mới bị mất lúc tiến trình dừng (OQ-U6-7) | NFR Design |
| C5, C5v | Danh sách thành phần Markdown được phép và cách chia sẻ giữa Content (.NET) và PublicSite (Next.js), kèm kiểm thử bộ mẫu chung (OQ-U6-6) | Functional Design |
| C5 | Điều kiện hợp lệ để lưu Hồ sơ, Kinh nghiệm, Kỹ năng và độ dài trường ngắn (OQ-U6-1, OQ-U6-4) | Functional Design |
| C9u | Cách mở rộng ràng buộc chỗ dùng hiện chỉ cho `project` trong DB (OQ-U6-2) | Functional Design |

## Sources

- `inception/units-generation/unit-of-work.md`
- `inception/units-generation/unit-of-work-dependency.md`
- `inception/domain-design/components.md`
- `inception/requirements-analysis/requirements.md`
- `inception/contract-design/contract-design-questions.md` ([Q1]–[Q5])
- `docs/inception/contract-design/contract-summary.md`
- `docs/u5-media/inception/contract-design/contract-summary.md`

## Assumptions & Open Questions

None.
