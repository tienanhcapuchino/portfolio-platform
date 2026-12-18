# Contract Summary – U11 Site Branding

Đầu vào: `inception/units-generation/unit-of-work.md` và `unit-of-work-dependency.md` (một Unit U11, không có cạnh liên Unit), `inception/domain-design/components.md` và `decisions.md` (ADR-U11-001 đến ADR-U11-007), `inception/requirements-analysis/requirements.md`, `inception/contract-design/contract-design-questions.md` ([Q1]–[Q2]) và các hợp đồng đã chốt ở `docs/inception/contract-design/contract-summary.md` (chương trình: C8 thẻ làm mới, C10 lỗi), `docs/u5-media/inception/contract-design/contract-summary.md` (C9 đăng ký chỗ dùng ảnh) và `docs/u6-admin-content/inception/contract-design/contract-summary.md` (quy ước `If-Match`, `409 version_conflict`).

## Quy ước kế thừa

Giữ nguyên quy ước của U6: cùng nguồn gốc cho từng ứng dụng (`/api/admin/*` qua host admin, `/api/public/*` qua host public), không đánh số phiên bản trên đường dẫn, lỗi `application/problem+json` theo RFC 9457 (C10), cookie phiên `HttpOnly`/`Secure`/`SameSite=Strict`. Mọi thao tác ghi phải kèm `X-Portfolio-Admin: 1` và `Origin` đúng bằng origin admin (mã thật `AdminRequestFilter`); thiếu thì `403 forbidden`. Endpoint quản trị yêu cầu chính sách `RequireAdmin` (NFR23). Số phiên bản gửi bằng header `If-Match`; mọi phản hồi của bản cài đặt mang `version`. Phản hồi `409 version_conflict` kèm bản hiện tại trong trường `current` (U6 Q2, Q3). Thân yêu cầu ghi nhỏ (dưới vài trăm byte cộng chuỗi bản quyền) nên nằm trong giới hạn mặc định của endpoint quản trị.

**Quy ước cộng thêm:** client bỏ qua trường lạ; thêm trường hoặc mã lỗi chi tiết là thay đổi tương thích ngược.

Trang đăng nhập Admin gọi chính endpoint công khai C11 qua host admin [Q1]. **Cần đổi Cloudflare Tunnel, không đổi nginx production:** nginx của admin (`deploy/admin/nginx.conf`) chỉ phục vụ tệp tĩnh với `index.html` dự phòng; `/api/` của host admin do route 4 của Tunnel đảm nhận và hiện chỉ khớp `^/api/(admin|public/media)/` (`deploy/README.md`, mục 3.4). Vì vậy route 4 phải mở rộng thành `^/api/(admin|public/(media|branding))/` (cách U5 đã làm cho `public/media`); đây là việc của chủ dự án trong Cloudflare, ghi vào bảng route và runbook triển khai ở giai đoạn Operation, và phải xong trước hoặc cùng lần deploy U11, nếu không `GET /api/public/branding` qua host admin nhận `index.html` và trang đăng nhập dùng giao diện mặc định. Client trang đăng nhập phải coi phản hồi không phải `application/json` hoặc không parse được là lỗi và dùng mặc định (FR27.2). Lưu ý: `deploy/admin/nginx.e2e.conf` chuyển mọi `/api/` sang API nên kiểm thử e2e không bắt được thiếu route này; kiểm tra bằng bước xác nhận route Tunnel khi deploy.

## Bảng hợp đồng

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|
| C11 | U11 (Branding, đọc công khai) | External: public web (PublicSite) và trang đăng nhập AdminApp trong trình duyệt | REST/HTTP, OpenAPI | U11 |
| C12 | U11 (Branding, ghi của admin) | External: AdminApp trong trình duyệt | REST/HTTP, OpenAPI | U11 |
| C8b | U11 (CacheRefresh) | U3 (đường làm mới của web) | Lệnh gọi HTTP có chữ ký | U3 (hợp đồng), U11 (thẻ mới) |
| C9b | U5 (Media) | U11 (Branding) trong tiến trình | Giao diện trong tiến trình (shared schema) | U5 (giao diện), U11 (loại chỗ dùng và truy vấn mới) |
| C13 | U11 (Branding) | gói token `packages/design-tokens` | Shared schema (enum mã theme) | U11 |

## C11 – Đọc giao diện công khai (Branding → PublicSite, trang đăng nhập Admin)

Không cần đăng nhập, chỉ đọc, chỉ trả giá trị hiển thị (NFR23, ADR-U11-003). Server áp quy tắc ưu tiên: logo riêng của từng site thắng logo chung, giao diện tối không có bản tối thì dùng bản thường, nhóm chưa đặt dùng mặc định (FR21.3, FR22.1, FR22.2). `siteName` đã được phân giải: trường "Tên site" của cài đặt, để trống thì tên đầy đủ trong Hồ sơ theo ngôn ngữ (`lang`, mặc định `en`). `copyrightText` là chuỗi mẫu thô, client thay chỗ chèn bằng năm lúc xem trang và tên site (FR25.5); cú pháp chỗ chèn là đề xuất `{year}` và `{name}` (OQ-U11-5).

```yaml
openapi: 3.1.0
info: { title: Portfolio Public API – Branding, version: "1" }
paths:
  /api/public/branding:
    get:
      summary: Giá trị giao diện đã quyết cho Public site và Admin
      parameters:
        - { name: lang, in: query, required: false, schema: { type: string, enum: [vi, en], default: en } }
      responses:
        "200":
          description: Branding
          headers:
            Cache-Control: { description: "Giá trị cụ thể chốt ở NFR Requirements (NFR22, NFR23)", schema: { type: string } }
          content:
            application/json:
              schema: { $ref: "#/components/schemas/Branding" }
        "429": { description: "Vượt giới hạn tần suất (con số ở NFR Requirements)" }
        "503": { description: "Tạm không đọc được; client dùng mặc định (NFR22)" }
components:
  schemas:
    Image:
      type: object
      required: [path, width, height]
      properties:
        path: { type: string, description: "Đường dẫn công khai của Media, ví dụ /api/public/media/{id}.webp" }
        width: { type: integer, minimum: 1, maximum: 2000 }
        height: { type: integer, minimum: 1, maximum: 2000 }
        alt: { type: string, nullable: true }
    ThemedLogo:
      type: object
      required: [light]
      properties:
        light: { $ref: "#/components/schemas/Image" }
        dark: { allOf: [ { $ref: "#/components/schemas/Image" } ], nullable: true, description: "null thì dùng light (FR22.2)" }
    SiteBranding:
      type: object
      required: [theme]
      properties:
        theme: { $ref: "#/components/schemas/ThemeId" }
        logo: { allOf: [ { $ref: "#/components/schemas/ThemedLogo" } ], nullable: true, description: "null nghĩa là không có logo ảnh, hiện tên site bằng chữ (FR21.3)" }
    ThemeId: { type: string, enum: [claude, ocean, forest, violet, slate] }
    Branding:
      type: object
      required: [siteName, logoDisplayMode, public, admin]
      properties:
        siteName: { type: string, description: "Đã phân giải: Tên site, rỗng thì tên trong Hồ sơ" }
        copyrightText: { type: string, nullable: true, description: "Chuỗi mẫu thô, văn bản thuần; null thì dùng mẫu mặc định (FR25.3)" }
        logoDisplayMode: { type: string, enum: [besideName, replacesName], description: "Kiểu hiển thị ở header Public site (FR22.3)" }
        favicon: { allOf: [ { $ref: "#/components/schemas/Image" } ], nullable: true, description: "Một ảnh vuông; null thì dùng icon.svg hiện tại (FR23.2)" }
        public: { $ref: "#/components/schemas/SiteBranding" }
        admin: { $ref: "#/components/schemas/SiteBranding" }
```

Quy tắc:

- Chưa có bản ghi nào hoặc nhóm chưa đặt thì trả giá trị mặc định (`theme: claude`, `logo: null`, `favicon: null`, `copyrightText: null`, `logoDisplayMode: besideName`), nên giao diện giữ nguyên như hiện tại (FR21.3).
- Không trả số phiên bản, thời điểm sửa, mã ảnh dạng trường riêng hay cờ nào ngoài những gì cần để hiển thị (NFR23); mã ảnh chỉ xuất hiện bên trong `path` công khai của Media, vốn đã công khai.
- Khi `lang` không hợp lệ thì dùng `en`; không trả `400` để trang đăng nhập không bao giờ lỗi vì tham số. `lang` cũng chọn ngôn ngữ của `alt` (`altVi` hoặc `altEn` của ảnh).
- Giới hạn tần suất dùng chính sách của các endpoint đọc công khai hiện có (`ContentEndpoints.RateLimitPolicyName`); vì trang đăng nhập Admin gọi endpoint này mỗi lần tải, NFR Requirements phải xác nhận địa chỉ client được đọc đúng sau Tunnel (không để mọi lượt xem chung một bộ đếm).
- PublicSite gọi với thời hạn chờ và gắn các thẻ `branding` và `profile` (xem C8b, vì `siteName` rỗng được phân giải từ Hồ sơ); lỗi, quá hạn hoặc `503` thì dùng mặc định và không lưu kết quả đó dưới thẻ (ADR-U11-004). Trang đăng nhập Admin dùng cùng phản hồi và cùng mặc định khi lỗi (FR27.2).

## C12 – Ghi cài đặt (Branding → AdminApp)

Một tài nguyên duy nhất, lưu cả bản kèm số phiên bản (ADR-U11-003, [Q4] của Refined Mockups). Lần lưu đầu dùng `If-Match: 0` [Q2]: chưa có bản ghi thì `GET` trả `version: 0` cùng toàn bộ giá trị mặc định; hai lần lưu đầu chạy song song thì lần sau nhận `409 version_conflict`.

```yaml
openapi: 3.1.0
info: { title: Portfolio Admin API – Branding, version: "1" }
paths:
  /api/admin/branding:
    get:
      summary: Cài đặt giao diện dạng thô để dựng biểu mẫu (version 0 khi chưa có bản ghi)
      responses:
        "200": { description: "BrandingSettings", content: { application/json: { schema: { $ref: "#/components/schemas/BrandingSettings" } } } }
        "401": { description: "Chưa đăng nhập" }
    put:
      summary: Lưu cả bản cài đặt
      parameters: [ { $ref: "#/components/parameters/IfMatch" } ]
      requestBody: { required: true, content: { application/json: { schema: { $ref: "#/components/schemas/BrandingSettingsInput" } } } }
      responses:
        "200": { description: "BrandingSettings đã lưu, version tăng đúng một" }
        "400": { description: "validation_failed khi thiếu hoặc sai If-Match" }
        "401": { description: "Chưa đăng nhập hoặc phiên hết hạn" }
        "403": { description: "forbidden khi thiếu X-Portfolio-Admin hoặc Origin sai" }
        "409": { description: "version_conflict, thân kèm current (bản hiện tại của cài đặt)" }
        "413": { description: request_too_large }
        "422": { description: "validation_failed, errors[]: { field, code }; không lưu gì khi một trường sai" }
components:
  parameters:
    IfMatch: { name: If-Match, in: header, required: true, schema: { type: string, pattern: "^\\d+$" }, description: "Số phiên bản đang soạn; 0 cho lần lưu đầu" }
  schemas:
    MediaRef:
      type: object
      required: [mediaId]
      properties:
        mediaId: { type: string, format: uuid }
        path: { type: string, readOnly: true, description: "Chỉ có trong phản hồi, để vẽ ô thu nhỏ; server bỏ qua khi nhận" }
        width: { type: integer, readOnly: true }
        height: { type: integer, readOnly: true }
    LogoSet:
      type: object
      properties:
        light: { allOf: [ { $ref: "#/components/schemas/MediaRef" } ], nullable: true }
        dark: { allOf: [ { $ref: "#/components/schemas/MediaRef" } ], nullable: true }
    BrandingSettingsInput:
      type: object
      required: [publicTheme, adminTheme, logoDisplayMode]
      properties:
        siteName: { type: string, nullable: true, description: "Rỗng hoặc null thì dùng tên trong Hồ sơ" }
        copyrightText: { type: string, nullable: true }
        logoDisplayMode: { type: string, enum: [besideName, replacesName] }
        publicTheme: { $ref: "#/components/schemas/ThemeId" }
        adminTheme: { $ref: "#/components/schemas/ThemeId" }
        sharedLogo: { $ref: "#/components/schemas/LogoSet" }
        publicLogo: { $ref: "#/components/schemas/LogoSet" }
        adminLogo: { $ref: "#/components/schemas/LogoSet" }
        favicon: { allOf: [ { $ref: "#/components/schemas/MediaRef" } ], nullable: true }
    BrandingSettings:
      allOf:
        - { $ref: "#/components/schemas/BrandingSettingsInput" }
        - type: object
          required: [version]
          properties:
            version: { type: integer, minimum: 0 }
            updatedAt: { type: string, format: date-time, nullable: true }
```

Mã lỗi chi tiết trong `errors[]` của `422` (cộng thêm, theo quy ước U6):

| `field` | `code` | Khi nào |
|---|---|---|
| `publicTheme`, `adminTheme` | `invalid_theme` | Mã không thuộc năm theme |
| `logoDisplayMode` | `invalid_display_mode` | Giá trị khác `besideName`, `replacesName` |
| `sharedLogo.*`, `publicLogo.*`, `adminLogo.*`, `favicon` | `media_not_found` | Ảnh không còn trong Media |
| `sharedLogo.dark`, `publicLogo.dark`, `adminLogo.dark` | `logo_light_required` | Có bản tối mà thiếu bản thường của cùng bộ logo (C11 yêu cầu `light` khi có logo) |
| `favicon` | `favicon_not_square`, `favicon_too_small` | Ảnh không vuông hoặc nhỏ hơn mức tối thiểu (FR23.3; mức chốt ở Functional Design, OQ-U11-2) |
| `siteName`, `copyrightText` | `too_long` | Vượt giới hạn độ dài (OQ-U11-3) |

Quy tắc: chỉ `RequireAdmin` ghi được (NFR23); chuỗi nhập vào là văn bản thuần và được lưu nguyên văn, việc thoát ký tự làm khi hiển thị (FR25.4); lưu thành công đăng ký và hủy chỗ dùng ảnh (C9b) trong cùng giao dịch rồi báo CacheRefresh (C8b); thứ tự kiểm tra: `If-Match` trước, rồi hợp lệ toàn bộ bản, phiên bản cũ luôn thắng và trả `version_conflict`.

## C8b – Thẻ làm mới cache (CacheRefresh → web)

Hợp đồng C8 của chương trình (`POST /internal/revalidate`, chữ ký HMAC, `X-Timestamp`) giữ nguyên; PublicSite là bên cung cấp, U11 là bên gọi qua `IRevalidationNotifier` như Content. U11 thêm một thẻ vào tập thẻ cho phép của web (`STATIC_TAGS` trong `revalidation.ts`, hiện `projects`, `posts`, `profile`, `pages`, `rss`, `sitemap`):

| Hành động | Thẻ |
|---|---|
| Lưu cài đặt giao diện (kể cả đổi hoặc gỡ ảnh logo, favicon, theme, tên site, bản quyền) | `branding` |
| Lưu Hồ sơ (đã có ở U6), vì `siteName` rỗng lấy từ Hồ sơ | `profile` |

- **Thẻ cộng thêm:** `branding` không có trong danh sách thẻ của C8 chương trình; web (U3) phải chấp nhận thẻ này như thay đổi cộng thêm (mở rộng `STATIC_TAGS`). Thẻ không biết bị bỏ qua âm thầm, nên web phải phát hành `branding` trong `STATIC_TAGS` **trước hoặc cùng lúc** với API, vì U11 là một Unit nên cả hai đi chung một lần deploy; kiểm thử hợp đồng kiểm tra cả hai phía có cùng tập thẻ. Thẻ `profile` đã có sẵn ở cả `STATIC_TAGS` và phía API.
- **Phía web:** lời gọi C11 của PublicSite gắn cả `branding` và `profile` nên đổi tên trong Hồ sơ cũng làm mới tên site khi Tên site để trống.
- **Độ bền:** như U6, tín hiệu nằm trong tiến trình, không có hàng đợi bền (U6-ADR-002); cách bù khi mất tín hiệu dùng chung với OQ-U6-7 ở NFR Design. Thất bại sau 3 lần thử chỉ ghi cảnh báo, không làm mất bản lưu (FR21.4, NFR2).

## C9b – Loại chỗ dùng ảnh mới và truy vấn kích thước (Media → Branding, trong tiến trình)

Giao diện `IMediaUsageRegistrar` của C9 giữ nguyên `RegisterAsync`, `MissingAsync` và các thao tác sẵn có; U11 thêm giá trị loại và vai trò, và một truy vấn mới:

```yaml
shared-schema:
  name: IMediaUsageRegistrar
  owner: U5
  usedByKind: ["project", "sitepage", "profile", "sitesettings"]
  roles:
    sitesettings: ["logo", "favicon"]
  registers:
    sitesettings: "role logo: mọi ảnh logo (chung, riêng Public, riêng Admin, bản tối); role favicon: ảnh favicon"
  newQuery:
    name: GetDimensionsAsync
    input: "danh sách mã ảnh"
    output: "mỗi ảnh: id, publicPath, width, height, alt; ảnh không tồn tại thì vắng mặt trong kết quả"
    usedFor: "kiểm tra favicon vuông và đủ lớn (FR23.3), dựng kích thước logo cho C11 (FR22.7)"
  usedById: "id cố định của đúng một bản ghi SiteSettings (ADR-U11-003)"
  readSide:
    - "Truy vấn danh sách nơi dùng của Media (`MediaQueries.UsagesOfAsync`, hiện chỉ nối Project, SitePage, Profile) phải thêm nhánh `sitesettings` để danh sách và thông báo chặn xóa ở trang Media nêu 'Cài đặt giao diện' và vai trò (logo hoặc favicon) (mockups S2)."
    - "`kind` của mục trong danh sách nơi dùng của API quản trị Media (`MediaUsageItem`) thêm giá trị `sitesettings`; đây là thay đổi cộng thêm của hợp đồng C5c của U5, client phải xử lý giá trị lạ như nhãn chung."
  rules:
    - RegisterAsync thay thế toàn bộ hàng của một vai trò của cài đặt (idempotent) và chạy trong cùng giao dịch lưu của Branding; lỗi thì lưu thất bại.
    - Cùng một ảnh ở nhiều vị trí logo là một hàng (Distinct), không va chạm.
    - Hủy đăng ký khi đổi hoặc gỡ ảnh; ảnh còn chỗ dùng thì xóa bị chặn (FR22.5, ADR-009 của chương trình).
    - Migration nới ràng buộc `ck_media_usages_kind` và `ck_media_usages_role`, tương thích ngược (NFR25).
```

## C13 – Enum mã theme (Branding ↔ gói token)

```yaml
shared-schema:
  name: ThemeId
  owner: U11
  values: [claude, ocean, forest, violet, slate]
  rules:
    - Danh sách có ở hai nơi (C# của Branding và TypeScript của gói token) và được đồng bộ bằng enum `ThemeId` trong hợp đồng OpenAPI; client được sinh lại từ OpenAPI nên lệch thì kiểm tra hợp đồng (sinh lại rồi so sánh) và `tsc` bắt được (ADR-U11-005).
    - Thêm theme mới là thay đổi cộng thêm cho server nhưng client cũ gặp mã lạ phải dùng `claude`; theme `claude` phải sinh đúng CSS như trước U11 (FR21.3).
```

## Ghi chú về các khối OpenAPI

Các khối YAML là bản tóm tắt ở mức hợp đồng. Schema lỗi `application/problem+json`, `ConflictBody` (phần `current`) và chi tiết mã trạng thái được Functional Design và Code Generation hoàn thiện, theo cùng cách các khối của U6.

## Quy tắc sở hữu và thay đổi

- U11 sở hữu C11, C12 và C13; U3 vẫn sở hữu hợp đồng C8 (U11 chỉ thêm thẻ `branding`); U5 vẫn sở hữu C9 (U11 chỉ thêm loại chỗ dùng và truy vấn).
- Thay đổi cộng thêm (trường mới trong phản hồi, mã lỗi chi tiết, theme mới, loại chỗ dùng mới) an toàn vì client bỏ qua trường lạ và xử lý mã lạ như lỗi chung. Thay đổi phá vỡ (đổi tên trường, đổi ý nghĩa `version`, bỏ trường) cần Unit sở hữu và mọi consumer đồng ý và đi kèm đường dẫn mới.
- Hợp đồng được kiểm tra bằng cách sinh lại client từ OpenAPI rồi `git diff` và `tsc` (team-practices, Testing Posture).

## Open questions

| Contract | Question | Blocks |
|---|---|---|
| C11 | Giá trị `Cache-Control`, giới hạn tần suất và thời hạn xử lý phía API của endpoint đọc công khai (NFR22, NFR23) | NFR Requirements |
| C11 | Route 4 của Cloudflare Tunnel phải mở rộng thành `^/api/(admin\|public/(media\|branding))/`; chủ dự án sở hữu việc đổi, ghi vào runbook `deploy/README.md` mục 3.4 và bước xác nhận route khi deploy | Operation (trước lần deploy U11) |
| C11 | Thời hạn chờ của PublicSite và trang đăng nhập Admin khi gọi C11 (NFR22, R-01 của Requirements) | NFR Requirements |
| C11, C12 | Cú pháp chỗ chèn `{year}` và `{name}` và hành vi khi gõ sai (OQ-U11-5); giới hạn độ dài `siteName` và `copyrightText` (OQ-U11-3) | Functional Design |
| C12 | Kích thước tối thiểu của ảnh favicon (OQ-U11-2) và cách hiển thị khác biệt ở hộp xung đột (OQ-U11-1) | Functional Design |
| C12 | Vị trí ô "Tên site" ở màn hình Cài đặt do chủ dự án duyệt (OQ-U11-7) | Functional Design |
| C8b | Cách bù khi tín hiệu làm mới bị mất lúc tiến trình dừng (dùng chung OQ-U6-7) | NFR Design |
| C13 | Bảng màu cụ thể của bốn theme mới và độ tương phản đo được (OQ-U11-4) | Code Generation |

## Sources

- `inception/units-generation/unit-of-work.md`
- `inception/units-generation/unit-of-work-dependency.md`
- `inception/domain-design/components.md`
- `inception/requirements-analysis/requirements.md`
- `inception/contract-design/contract-design-questions.md` ([Q1]–[Q2])
- `docs/inception/contract-design/contract-summary.md`
- `docs/u5-media/inception/contract-design/contract-summary.md`
- `docs/u6-admin-content/inception/contract-design/contract-summary.md`

## Assumptions & Open Questions

None.
