# Contract Summary – U5 Media

Đầu vào: `inception/units-generation/unit-of-work.md` và `unit-of-work-dependency.md` (một Unit U5, không có cạnh liên Unit), `inception/domain-design/components.md` (ADR-001 đến ADR-005), `inception/requirements-analysis/requirements.md` (FR7, FR7C, NFR2, NFR6, NFR13, NFR14) và [Q1]–[Q2] trong `contract-design-questions.md`. Hợp đồng chung của chương trình ở `docs/inception/contract-design/contract-summary.md` (quy ước chung, C6, C9, C10, C1) được dùng lại và chi tiết hóa; chi tiết từng trường (kiểu, ràng buộc) thuộc Functional Design.

## Quy ước kế thừa

Cùng nguồn gốc cho từng ứng dụng (`/api/admin/*` qua host admin, `/api/public/*` qua host public), không đánh số phiên bản trên đường dẫn, lỗi `application/problem+json` theo RFC 9457 (C10), cookie phiên `HttpOnly`/`Secure`/`SameSite=Strict`, mọi thao tác ghi phải kèm header `X-Portfolio-Admin: 1` và `Origin` đúng bằng origin admin đã cấu hình (mã thật: `AdminRequestFilter` trong `src/Portfolio.Api/Admin/AdminGroupFilters.cs`); thiếu thì `403 forbidden`. Điểm này lệch khỏi hợp đồng chương trình, vốn ghi `X-Requested-With`; đã đối chiếu với mã và dùng mã làm chuẩn. Mọi endpoint quản trị yêu cầu chính sách `RequireAdmin` (NFR6) và có thể trả `401 unauthenticated` (chưa đăng nhập) hoặc `401 session_expired` (phiên hết hạn); mọi endpoint ghi có thể trả `403 forbidden`.

## Bảng hợp đồng

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|
| C6 | U5 (Media) | External: AdminApp trong trình duyệt | REST/HTTP, OpenAPI | U5 |
| C5c | U5 (Content, ảnh bìa) | External: AdminApp trong trình duyệt | REST/HTTP, OpenAPI | U5 (phần ảnh bìa); U6 (phần sửa dự án) |
| C9 | U5 (Media) | U5 (Content) trong tiến trình; sau này U6, U7 | Giao diện trong tiến trình (shared schema) | U5 |
| C1c | U5 (Content, đọc) | External: public web | REST/HTTP, OpenAPI | U2 (hợp đồng gốc), U5 (giá trị trường `cover`) |
| C16 | U5 (Media, tệp ảnh) | External: trình duyệt người xem | HTTP GET tệp tĩnh | U5 |

## C6 – API Media (U5 → AdminApp)

Mỗi ảnh một yêu cầu tải riêng (Q1); danh sách trả `usageCount`; nơi dùng chi tiết lấy bằng endpoint riêng (Q2). **Bổ sung ở U6:** mỗi ảnh của danh sách còn mang `usages` (`{ kind, id, title, deleted }`, mỗi nơi một lần: dự án, trang chính sách, hồ sơ) để màn Media liên kết tới nơi sửa; danh sách đọc các nơi dùng của cả trang bằng ba truy vấn trong một snapshot.

```yaml
openapi: 3.1.0
info: { title: Portfolio Admin API – Media, version: "1" }
paths:
  /api/admin/media:
    get:
      summary: Danh sách ảnh, mới nhất trước, phân trang
      parameters:
        - { name: page, in: query, schema: { type: integer, minimum: 1, default: 1 } }
        - { name: pageSize, in: query, schema: { type: integer, minimum: 1, maximum: 100, default: 24 } }
      responses:
        "200": { description: "{ items: MediaAsset[], page, pageSize, total }; mỗi MediaAsset có usageCount và usages (U6)" }
    post:
      summary: Tải một ảnh
      requestBody:
        required: true
        content:
          multipart/form-data:
            schema:
              type: object
              required: [file]
              properties:
                file: { type: string, format: binary }
      responses:
        "201": { description: MediaAsset (id, fileName, publicPath, contentType, sizeBytes, altVi, altEn, uploadedAt, usageCount = 0) }
        "400": { description: validation_failed (thiếu file, nội dung không phải ảnh) }
        "401": { description: unauthenticated hoặc session_expired }
        "403": { description: forbidden (thiếu X-Portfolio-Admin hoặc Origin sai) }
        "413": { description: "file_too_large (file vượt 5 MB sau khi đọc) hoặc request_too_large (thân yêu cầu vượt giới hạn body của endpoint)" }
        "415": { description: unsupported_media_type (SVG và loại khác) }
        "422": { description: image_too_large_to_process (vượt giới hạn kích thước hoặc số điểm ảnh) }
  /api/admin/media/{id}:
    delete:
      summary: Xóa ảnh
      responses:
        "204": { description: Đã xóa bản ghi và tệp }
        "404": { description: not_found }
        "409": { description: "media_in_use, kèm danh sách nơi đang dùng (kể cả dự án xóa mềm)" }
  /api/admin/media/{id}/usages:
    get:
      summary: Danh sách nơi đang dùng của ảnh
      responses:
        "200": { description: "MediaUsageItem[]: { kind, id, title, deleted }" }
        "404": { description: not_found }
  /api/admin/media/{id}/alt:
    put:
      summary: Cập nhật mô tả ảnh (Could, US7.7)
      requestBody: { content: { application/json: { schema: { type: object, properties: { altVi: { type: string, maxLength: 300 }, altEn: { type: string, maxLength: 300 } } } } } }
      responses:
        "400": { description: validation_failed (alt vượt 300 ký tự) }
        "200": { description: MediaAsset đã cập nhật }
        "404": { description: not_found }
```

- **Quy tắc tải:** loại ảnh xác định bằng nội dung file, không dựa tên hay phần mở rộng (FR7.6); ảnh được nén, chuyển WebP, xóa EXIF (FR7.3, FR7.5); mỗi lần tải là một ảnh mới, không khử trùng lặp (ADR-004). Endpoint tải ảnh khai `AdminBodyLimit` riêng bằng 5 MB cộng phần đệm multipart (mặc định của nhóm admin chỉ 4 KB và trả `413 request_too_large`); nginx admin và Cloudflare cho phép cùng mức đó (NFR14). Mã lỗi: thân yêu cầu vượt giới hạn body thì `413 request_too_large`; file đọc ra lớn hơn 5 MB thì `413 file_too_large`; ở endpoint này client coi cả hai là "quá lớn" và hiển thị thông báo giới hạn 5 MB (AC7.1.3). File đúng 5 MB được chấp nhận.
- **Đồng thời:** xóa ảnh kiểm tra chỗ dùng trong giao dịch có khóa dòng (ADR-002); thua cuộc đua thì `409 media_in_use` hoặc `404 not_found`.
- **Mã lỗi mới:** `image_too_large_to_process` (422), thêm vào C10 như thay đổi cộng thêm.

## C5c – Ảnh bìa dự án (U5 Content → AdminApp)

Endpoint riêng cho ảnh bìa, tách khỏi việc sửa nội dung dự án để U6 dùng lại (ADR-001). Nằm ở Content, không ở Media.

```yaml
openapi: 3.1.0
info: { title: Portfolio Admin API – Project cover, version: "1" }
paths:
  /api/admin/projects/cover-options:
    get:
      summary: Danh sách dự án chưa xóa mềm để chọn ảnh bìa (id, title, coverMediaId); tên đường dẫn riêng để không đụng CRUD dự án của U6
      responses:
        "200": { description: "ProjectOption[]: { id, title, coverMediaId }" }
  /api/admin/projects/{id}/cover:
    put:
      summary: Đặt hoặc thay ảnh bìa
      requestBody:
        required: true
        content: { application/json: { schema: { type: object, required: [mediaId], properties: { mediaId: { type: string, format: uuid } } } } }
      responses:
        "200": { description: "{ projectId, coverMediaId } và ảnh bìa cũ (nếu có) được hủy đăng ký" }
        "400": { description: "validation_failed (mediaId sai định dạng)" }
        "404": { description: "not_found; thân problem có trường target = project (dự án không tồn tại) hoặc target = media (ảnh vừa bị xóa) để giao diện làm mới đúng danh sách" }
        "409": { description: "project_deleted (dự án đã xóa mềm); kiểm tra dự án trước, rồi mới kiểm tra ảnh" }
    delete:
      summary: Gỡ ảnh bìa
      responses:
        "204": { description: Đã gỡ, chỗ dùng được hủy }
        "404": { description: not_found }
```

- **Giao dịch:** đặt hoặc gỡ ảnh bìa cập nhật `CoverMediaId` và chỗ dùng trong cùng một giao dịch; thành công thì phát lệnh làm mới trang public (C8) để cập nhật ≤ 10 giây (NFR2). Lỗi gọi C8 không làm hỏng việc lưu (quy ước của C5).
- **Danh sách dự án:** chỉ dự án chưa xóa mềm (mockups A3a). Dự án đã xóa mềm không đặt được ảnh bìa mới (`409 project_deleted`) nhưng vẫn giữ ảnh bìa cũ và chỗ dùng (ADR-003).
- **Mã lỗi mới:** `project_deleted` (409), thêm vào C10 như thay đổi cộng thêm.
- **Thân `media_in_use`:** problem+json có thêm trường `usages: [{ kind, id, title, deleted }]`, cùng hình dạng `MediaUsageItem` của endpoint usages.

## C9 – `IMediaUsageRegistrar` (Content → Media, trong tiến trình)

Kế thừa C9 của chương trình; U5 dùng với `usedByKind = "project"` và thêm thao tác liệt kê.

```yaml
shared-schema:
  name: IMediaUsageRegistrar
  owner: U5
  operations:
    - { name: Register, input: { mediaIds: [guid], usedByKind: string, usedById: guid }, effect: Đặt danh sách ảnh đang dùng của mục này }
    - { name: Unregister, input: { usedByKind: string, usedById: guid }, effect: Xóa mọi đăng ký của mục này }
    - { name: Exists, input: { mediaIds: [guid] }, output: { missing: [guid] } }
    - { name: ListUsages, input: { mediaId: guid }, output: "[{ kind, id, title, deleted }]" }
  rules:
    - Register thay thế toàn bộ danh sách của mục (idempotent).
    - Gọi trong cùng giao dịch lưu của Content (ADR-002); lỗi thì lưu thất bại.
    - usedByKind hợp lệ trong U5 chỉ là "project"; U6, U7 mở rộng cho "post" và "profile".
```

## C1c – Giá trị trường `cover` công khai (U5 → web)

Hợp đồng C1 của U2 đã có trường `cover: { publicPath, alt }` (hiện luôn `null`). U5 không đổi hình dạng, chỉ cho trường có giá trị, nên là thay đổi tương thích ngược.

```yaml
shared-schema:
  name: PublicProjectCover
  owner: U2
  fields:
    publicPath: Đường dẫn công khai ổn định của ảnh WebP (null nếu dự án chưa có ảnh bìa)
    alt: "Localized { vi, en } luôn có mặt (rỗng khi chưa có alt), khớp ImageResponse trong mã; web dùng tên dự án khi cả hai ngôn ngữ rỗng (FR7C.5)"
```

## C16 – Tệp ảnh công khai (U5 → trình duyệt người xem)

```yaml
shared-schema:
  name: PublicMediaFile
  owner: U5
  rules:
    - GET đường dẫn công khai của ảnh trả ảnh WebP đã xử lý; không có đường dẫn nào phục vụ tệp gốc (FR7.3).
    - Đường dẫn gắn với định danh ảnh và không đổi sau khi đặt, gỡ ảnh bìa hay deploy (FR7.7).
    - Phản hồi có Content-Type image/webp và cache dài hạn vì nội dung bất biến theo định danh.
    - Hostname và route Tunnel do chủ site tạo khi deploy; CSP img-src của web phải cho phép nguồn này (NFR15).
```

## Ghi chú về các khối OpenAPI

Các khối YAML ở trên là bản tóm tắt ở mức hợp đồng. Tham số đường dẫn `{id}` (uuid), schema `MediaAsset`, `MediaUsageItem`, `ProjectOption`, schema lỗi `application/problem+json` và `content` của từng phản hồi được Functional Design và Code Generation hoàn chỉnh khi sinh OpenAPI đầy đủ để sinh client TypeScript (NFR12).

## Quy tắc sở hữu và thay đổi

- U5 sở hữu C6, C5c (phần ảnh bìa), C9 và C16; U2 sở hữu C1, và U5 chỉ thay giá trị trường `cover`.
- Thay đổi cộng thêm (mã lỗi mới `image_too_large_to_process`, `project_deleted`; endpoint mới) an toàn vì client bỏ qua trường lạ và xử lý mã lạ như lỗi chung. Thay đổi phá vỡ cần sinh lại client từ OpenAPI trong cùng commit.
- Client TypeScript được sinh lại từ OpenAPI cùng commit với thay đổi hợp đồng (NFR12).

## Open questions

| Contract | Question | Blocks |
|---|---|---|
| C16 | Hostname media riêng hay cùng origin qua `/media/*`, và quy tắc cache cụ thể | Infrastructure Design |
| C6 | Giới hạn kích thước và số điểm ảnh cụ thể của `image_too_large_to_process` | NFR Design |
| C5c | U6 mở rộng endpoint dự án có chứa trường ảnh bìa hay giữ endpoint riêng; hiện giữ riêng. Danh sách chọn dự án dùng đường dẫn `/api/admin/projects/cover-options`, U6 vẫn tự do định nghĩa `/api/admin/projects`; chủ sở hữu U5 | U6 |

## Sources

- `inception/units-generation/unit-of-work.md`
- `inception/units-generation/unit-of-work-dependency.md`
- `inception/domain-design/components.md`
- `inception/requirements-analysis/requirements.md`
- `inception/contract-design/contract-design-questions.md` ([Q1], [Q2])
- `docs/inception/contract-design/contract-summary.md`

## Assumptions & Open Questions

None.
