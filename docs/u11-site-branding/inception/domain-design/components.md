# Components – U11 Site Branding

Đầu vào: `inception/requirements-analysis/requirements.md` (FR21–FR27, NFR21–NFR25), các tệp Refined Mockups đã duyệt, codekb `architecture.md` và `component-inventory.md`, danh mục thành phần của chương trình và U6 (`docs/u6-admin-content/inception/domain-design/components.md`), và [Q1]–[Q2] trong `domain-design-questions.md`. User Stories đã bỏ qua nên bản dò yêu cầu dùng mã FR. Danh mục dưới đây khai báo mọi thành phần U11 chạm tới; `Content` và `Identity` giữ nguyên hành vi, chỉ khai báo để đồ thị đầy đủ.

## Component Catalogue

```yaml
components:
  - name: Branding
    summary: Sở hữu bản cài đặt giao diện của site (logo, favicon, theme, tên site, bản quyền) và cung cấp giá trị đã quyết cho Public site và trang đăng nhập Admin.
    behaviour: >
      Có đúng một bản cài đặt (SiteSettings) với số phiên bản; mỗi lần ghi gửi kèm số phiên bản đang soạn, bản cũ bị từ chối, lưu thành công tăng đúng một (FR21.5, cơ chế như ADR-006 của chương trình).
      Ghi là một lần lưu cho cả bản: một nhóm không hợp lệ thì không lưu gì (FR26, [Q4] của Refined Mockups). Kiểm tra hợp lệ: theme thuộc danh sách năm theme cố định, kiểu hiển thị logo hợp lệ, ảnh tồn tại trong Media,
      favicon là ảnh vuông đủ lớn (FR23.3), chuỗi bản quyền và tên site đúng giới hạn độ dài, và chỉ là văn bản thuần (FR25.4). Ngưỡng cụ thể chốt ở Functional Design.
      Ảnh logo và favicon được đăng ký là đang dùng với Media trong cùng giao dịch với lần lưu; đổi hoặc gỡ ảnh hủy đăng ký ảnh cũ (FR22.5).
      Đọc công khai không cần đăng nhập: trả giá trị đã quyết (đường dẫn ảnh logo theo site và theo giao diện sáng/tối kèm chiều rộng, chiều cao và chữ thay thế của từng ảnh, đường dẫn favicon kèm kích thước, mã theme của từng site,
      kiểu hiển thị logo, tên site, chuỗi bản quyền) với giá trị mặc định cho nhóm chưa đặt (FR21.3); logo riêng của từng site thắng logo chung (FR22.1). Chiều rộng và chiều cao lấy từ MediaAsset để Public site giữ chỗ cho logo, không xê dịch bố cục (FR22.7, NFR21).
      Chỉ trả giá trị hiển thị, không trả định danh nội bộ ngoài những gì cần cho hiển thị (NFR23). Endpoint đọc công khai có tiêu đề cache, giới hạn tần suất và thời hạn xử lý phía API; con số cụ thể chốt ở NFR Requirements (NFR22, NFR23).
      Chỉ có một bản ghi SiteSettings: id cố định kèm ràng buộc để không thể có bản ghi thứ hai; chưa có bản ghi nào thì đọc trả toàn bộ mặc định với số phiên bản 0, và lần lưu đầu tạo bản ghi ở số phiên bản 1 (nếu hai lần lưu đầu chạy song song, lần sau bị từ chối như xung đột phiên bản).
      Favicon là một ảnh vuông WebP duy nhất do Media phục vụ; U11 không sinh các kích thước khác (ADR-U11-007).
      Sau khi lưu thành công báo CacheRefresh làm mới tag của cài đặt để Public site hiện giá trị mới trong ≤ 10 giây (FR21.4, NFR2). Mất tín hiệu làm mới không làm mất bản lưu (như CacheRefresh của U6).
      Tên site là trường riêng của SiteSettings, một chuỗi chung cho hai ngôn ngữ [Q2]; để trống thì dùng tên đầy đủ trong Hồ sơ như hiện nay (FR21.3, không đổi giao diện khi chưa cấu hình).
    responsibilities:
      - Lưu và đọc bản cài đặt giao diện, khóa phiên bản
      - Kiểm tra hợp lệ trước khi lưu và giữ danh sách năm theme
      - Phục vụ giá trị đã quyết cho đọc công khai, kèm giá trị mặc định
      - Đăng ký và hủy đăng ký ảnh logo và favicon với Media
      - Báo CacheRefresh sau khi lưu
    depends_on:
      - component: Media
        interaction: Kiểm tra ảnh tồn tại và kích thước favicon; đăng ký, hủy chỗ dùng ảnh logo và favicon
        style: sync
      - component: Identity
        interaction: Xác thực phiên admin cho endpoint ghi
        style: sync
      - component: CacheRefresh
        interaction: Báo cài đặt vừa đổi để làm mới cache Public site
        style: event
    dependents:
      - component: PublicSite
        interaction: Đọc giá trị đã quyết cho header, footer, theme, favicon
      - component: AdminApp
        interaction: Đọc và ghi cài đặt ở màn hình Cài đặt; đọc công khai cho trang đăng nhập, thanh bên
    external_dependencies:
      - name: PostgreSQL 17 (host)
        kind: database
        purpose: Lưu một bản ghi SiteSettings
    entities:
      - name: SiteSettings
        identifier: id
        attributes: [version, siteName, copyrightText, logoDisplayMode, publicThemeId, adminThemeId, sharedLogoMediaId, sharedLogoDarkMediaId, publicLogoMediaId, publicLogoDarkMediaId, adminLogoMediaId, adminLogoDarkMediaId, faviconMediaId, updatedAt]
        references:
          - entity: MediaAsset
            owned_by: Media
            relationship: mỗi trường ảnh (logo chung, logo riêng Public, logo riêng Admin, bản tối của từng logo, favicon) trỏ tới tối đa một ảnh trong thư viện

  - name: PublicSite
    summary: Trang công khai (Next.js); U11 thêm logo, theme, favicon và dòng bản quyền do Branding cấp.
    behaviour: >
      Dựng header (logo cạnh tên site, logo thay tên site, hoặc tên site bằng chữ), footer (bản quyền với năm và tên site được thay vào), theme và favicon từ giá trị đã quyết của Branding (FR22–FR25).
      Theme đi cùng HTML đầu tiên nên khách không thấy một khoảnh khắc sai theme (FR24.5): thuộc tính theme được đặt trên phần tử `<html>` ở layout gốc (`app/layout.tsx`, đã dựng theo từng yêu cầu), không phải ở layout theo ngôn ngữ. Favicon được khai báo bằng một thẻ liên kết tới ảnh vuông do Media phục vụ (ADR-U11-007).
      Khi không đọc được cài đặt, trang vẫn dựng với giá trị mặc định, không lỗi và không xê dịch (NFR22); kết quả mặc định do lỗi tạo ra không được lưu cache dưới tag của cài đặt, để lần đọc thành công kế tiếp thay được nó (ADR-U11-004).
      Bảng màu năm theme và bộ kiểm tra tương phản nằm trong gói mã dùng chung `packages/design-tokens` (thư viện mã của kho, không phải thành phần); PublicSite áp chúng và là nơi kiểm tra Lighthouse và a11y chạy (FR24.3, FR24.4, NFR21).
      Cache của phần này gắn tag riêng của cài đặt và bị làm mới khi CacheRefresh gửi tag đó; hợp đồng tag và chữ ký (C8 của chương trình) được mở rộng thêm một tag, chi tiết thuộc Contract Design.
    responsibilities:
      - Dựng logo, theme, favicon và bản quyền của trang công khai
      - Dùng giá trị mặc định khi cài đặt không đọc được
    depends_on:
      - component: Content
        interaction: Đọc nội dung đã xuất bản (không đổi)
        style: sync
      - component: Branding
        interaction: Đọc giá trị giao diện đã quyết
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: AdminApp
    summary: Ứng dụng quản trị (Vite + React); U11 thêm màn hình Cài đặt giao diện và áp logo, theme, bản quyền lên khung Admin và trang đăng nhập.
    behaviour: >
      Màn hình Cài đặt (S1) là một biểu mẫu bốn nhóm với một nút Lưu, khung xem trước dựng ngay trong trang, hộp xung đột, hộp xác nhận (mockups S1–S5).
      Áp logo, theme, tên site và bản quyền lên thanh bên, ngăn kéo và trang đăng nhập (S6). Trang đăng nhập đọc công khai của Branding và dùng giao diện mặc định khi lỗi hoặc chậm, không chặn đăng nhập (FR27, NFR22).
      Danh sách theme dùng để vẽ thẻ chọn và xem trước nằm trong gói token dùng chung với Public site.
    responsibilities:
      - Màn hình Cài đặt giao diện và khung xem trước
      - Áp logo, theme, bản quyền lên khung Admin và trang đăng nhập
    depends_on:
      - component: Branding
        interaction: Đọc và ghi cài đặt; đọc công khai cho trang đăng nhập
        style: sync
      - component: Media
        interaction: Chọn ảnh logo và favicon từ thư viện
        style: sync
      - component: Content
        interaction: Các màn hình nội dung của U6 (không đổi)
        style: sync
      - component: Identity
        interaction: Phiên admin
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: Content
    summary: Nội dung song ngữ của site (Hồ sơ, Kinh nghiệm, Kỹ năng, Dự án, Bài viết, trang chính sách); không đổi trong U11.
    behaviour: >
      Giữ nguyên hành vi đã chốt ở các Unit trước. U11 không thêm gì vào Content: cài đặt giao diện không phải nội dung song ngữ nên thuộc Branding [Q1].
    responsibilities:
      - Mọi quy tắc ghi, xuất bản, xóa, slug của nội dung (không đổi)
    depends_on:
      - component: Media
        interaction: Đăng ký, hủy chỗ dùng ảnh (không đổi)
        style: sync
      - component: Identity
        interaction: Xác thực phiên admin (không đổi)
        style: sync
      - component: CacheRefresh
        interaction: Báo nội dung vừa đổi (không đổi)
        style: event
    dependents:
      - component: PublicSite
        interaction: Đọc nội dung đã xuất bản
      - component: AdminApp
        interaction: Đọc và ghi nội dung
    external_dependencies:
      - name: PostgreSQL 17 (host)
        kind: database
        purpose: Lưu nội dung
    entities:
      - name: Profile
        identifier: id
        attributes: [fullName, headline, summary, links, avatarMediaId, version]
        references:
          - entity: MediaAsset
            owned_by: Media
            relationship: ảnh đại diện tối đa một ảnh
      - name: Experience
        identifier: id
        attributes: [kind, organisation, title, period, displayOrder, version]
      - name: Skill
        identifier: id
        attributes: [name, category, level, version]
      - name: Project
        identifier: id
        attributes: [slug, title, summary, body, status, coverMediaId, version]
        references:
          - entity: MediaAsset
            owned_by: Media
            relationship: ảnh bìa tối đa một ảnh
      - name: Post
        identifier: id
        attributes: [slug, title, body, status, publishedAt, version]
      - name: SitePage
        identifier: id
        attributes: [slug, title, body, status, version]

  - name: CacheRefresh
    summary: Nhận tín hiệu "đã đổi" và làm mới cache trang công khai; U11 thêm một nguồn tín hiệu là Branding.
    behaviour: >
      Hành vi của U6 giữ nguyên (gửi có ký tới đường làm mới của site web, thử tối đa 3 lần, thất bại chỉ ghi cảnh báo). U11 thêm tag của cài đặt giao diện vào tập tag được phép; Branding gọi như Content.
    responsibilities:
      - Dựng tag làm mới và gửi có ký, thử lại, ghi cảnh báo khi thất bại
    depends_on: []
    dependents:
      - component: Content
        interaction: Báo nội dung vừa đổi
      - component: Branding
        interaction: Báo cài đặt vừa đổi
    external_dependencies:
      - name: Đường làm mới có ký của site web
        kind: other
        purpose: Làm mới cache của trang công khai theo tag, trong ≤ 10 giây (NFR2)
    entities: []

  - name: Media
    summary: Sở hữu ảnh và theo dõi chỗ dùng; U11 thêm Branding làm một nơi dùng ảnh.
    behaviour: >
      Hành vi đã chốt ở U5 và U6 giữ nguyên. U11 thêm một loại chỗ dùng cho cài đặt giao diện (ảnh logo và ảnh favicon) để ảnh đang dùng bị chặn xóa (FR22.5, FR7.4); Branding đăng ký và hủy, Media không gọi ngược Branding.
      Thông báo chặn xóa ở trang Media nêu tên chỗ dùng là Cài đặt giao diện (mockups S2).
    responsibilities:
      - Theo dõi chỗ dùng ảnh, thêm loại chỗ dùng cho cài đặt giao diện
      - Chặn xóa ảnh còn chỗ dùng và trả danh sách nơi dùng
    depends_on:
      - component: Identity
        interaction: Xác thực phiên admin cho endpoint quản trị
        style: sync
    dependents:
      - component: AdminApp
        interaction: Liệt kê ảnh để chọn, xem nơi dùng
      - component: Content
        interaction: Đăng ký, hủy chỗ dùng; kiểm tra ảnh tồn tại
      - component: Branding
        interaction: Đăng ký, hủy chỗ dùng ảnh logo và favicon; kiểm tra ảnh tồn tại và kích thước
    external_dependencies:
      - name: PostgreSQL 17 (host)
        kind: database
        purpose: Lưu metadata ảnh và bảng chỗ dùng
      - name: RustFS
        kind: object-store
        purpose: Lưu file ảnh đã xử lý
    entities:
      - name: MediaAsset
        identifier: id
        attributes: [fileName, storageKey, publicPath, contentType, sizeBytes, width, height, altVi, altEn, uploadedAt]
      - name: MediaUsage
        identifier: khóa ghép (mediaId, usedByKind, usedById, role)
        attributes: [mediaId, usedByKind, usedById, role]
        references:
          - entity: MediaAsset
            owned_by: Media
            relationship: mỗi bản ghi chỗ dùng trỏ tới một ảnh
          - entity: Project
            owned_by: Content
            relationship: chỗ dùng do Dự án đăng ký (chỉ giữ định danh, không đổi)
          - entity: SitePage
            owned_by: Content
            relationship: chỗ dùng do trang chính sách đăng ký (chỉ giữ định danh, không đổi)
          - entity: Profile
            owned_by: Content
            relationship: chỗ dùng do Hồ sơ đăng ký cho ảnh đại diện (chỉ giữ định danh, không đổi)
          - entity: SiteSettings
            owned_by: Branding
            relationship: chỗ dùng do cài đặt giao diện đăng ký cho logo và favicon (chỉ giữ định danh, không gọi ngược Branding)

  - name: Identity
    summary: Xác thực phiên admin; không đổi trong U11.
    behaviour: >
      Không đổi; endpoint ghi của Branding dùng chính sách quản trị hiện có (NFR23). Endpoint đọc công khai của Branding không cần phiên.
    responsibilities:
      - Xác thực phiên admin
    depends_on: []
    dependents:
      - component: AdminApp
        interaction: Phiên admin
      - component: Content
        interaction: Xác thực phiên admin cho endpoint ghi và xem trước
      - component: Media
        interaction: Xác thực phiên admin
      - component: Branding
        interaction: Xác thực phiên admin cho endpoint ghi
    external_dependencies: []
    entities: []
```

## Component Diagram

```mermaid
flowchart LR
    PublicSite -->|đọc nội dung đã xuất bản| Content
    PublicSite -->|đọc giao diện đã quyết| Branding
    AdminApp -->|đọc, ghi nội dung| Content
    AdminApp -->|đọc, ghi cài đặt giao diện; đọc công khai| Branding
    AdminApp -->|chọn ảnh logo, favicon| Media
    AdminApp -->|phiên admin| Identity
    Branding -->|kiểm tra ảnh, đăng ký chỗ dùng| Media
    Branding -->|xác thực phiên| Identity
    Branding -.->|báo cài đặt vừa đổi| CacheRefresh
    Content -->|đăng ký, hủy chỗ dùng| Media
    Content -->|xác thực phiên| Identity
    Content -.->|báo nội dung vừa đổi| CacheRefresh
    Media -->|xác thực phiên| Identity
```
<!-- Text fallback: PublicSite gọi Content và Branding. AdminApp gọi Content, Branding, Media và Identity. Branding gọi Media, Identity và (bằng sự kiện) CacheRefresh. Content gọi Media, Identity và (bằng sự kiện) CacheRefresh. Media gọi Identity. CacheRefresh và Identity không gọi thành phần nào; đồ thị không có vòng. -->

## Component Summary

| Component | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|
| Branding | Cài đặt giao diện: logo, favicon, theme, tên site, bản quyền; đọc công khai và ghi của admin | Media, Identity, CacheRefresh | PublicSite, AdminApp | SiteSettings |
| PublicSite | Trang công khai; U11 thêm logo, theme, favicon, bản quyền | Content, Branding | – | – |
| AdminApp | Màn hình Cài đặt và giao diện Admin | Branding, Media, Content, Identity | – | – |
| Content | Nội dung song ngữ (không đổi) | Media, Identity, CacheRefresh | PublicSite, AdminApp | Profile, Experience, Skill, Project, Post, SitePage |
| CacheRefresh | Làm mới cache Public site | – | Content, Branding | – |
| Media | Ảnh và chỗ dùng; thêm loại chỗ dùng cho cài đặt | Identity | AdminApp, Content, Branding | MediaAsset, MediaUsage |
| Identity | Phiên admin (không đổi) | – | AdminApp, Content, Media, Branding | – |

## Entity Ownership

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| SiteSettings | Branding | id | version, siteName, copyrightText, logoDisplayMode, publicThemeId, adminThemeId, sharedLogoMediaId, sharedLogoDarkMediaId, publicLogoMediaId, publicLogoDarkMediaId, adminLogoMediaId, adminLogoDarkMediaId, faviconMediaId, updatedAt | MediaAsset (Media) |
| MediaUsage | Media | khóa ghép (mediaId, usedByKind, usedById, role) | mediaId, usedByKind, usedById, role | MediaAsset (Media), Project, SitePage, Profile (Content), SiteSettings (Branding), chỉ định danh |
| MediaAsset | Media | id | fileName, storageKey, publicPath, contentType, sizeBytes, width, height, altVi, altEn, uploadedAt | – |
| Profile, Experience, Skill, Project, Post, SitePage | Content | id | không đổi | MediaAsset (ảnh đại diện, ảnh bìa) |

`MediaAsset` đã lưu `width` và `height` (1 đến 2000 px). Branding cần một truy vấn mới của Media trả kích thước theo mã ảnh để kiểm tra favicon vuông (FR23.3) và lấy kích thước logo cho đọc công khai, vì hợp đồng đăng ký chỗ dùng hiện chỉ trả danh sách mã ảnh thiếu (chi tiết ở Contract Design).

## External Dependencies

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| Branding | PostgreSQL 17 (host) | database | Lưu một bản ghi SiteSettings |
| Media | PostgreSQL 17 (host), RustFS | database, object-store | Metadata ảnh, chỗ dùng; file ảnh |
| CacheRefresh | Đường làm mới có ký của site web | other | Làm mới cache theo tag trong ≤ 10 giây |
| Content | PostgreSQL 17 (host) | database | Lưu nội dung (không đổi) |

## Rationale

| Component | Vì sao là khối riêng |
|---|---|
| Branding | Vòng đời riêng (một bản ghi, không ngôn ngữ, không nháp hay xuất bản), mối quan tâm riêng (giao diện chứ không phải nội dung), nhịp đổi khác nội dung (vài lần mỗi năm) và dữ liệu riêng (SiteSettings); được đọc công khai không cần đăng nhập, khác endpoint của Content |
| CacheRefresh | Dùng lại nguyên khối của U6; chỉ thêm một nguồn tín hiệu |
| Media, Identity, Content, PublicSite, AdminApp | Đã có; giữ ranh giới của chương trình, U5 và U6 |

**Alternatives Rejected:** đặt SiteSettings trong `Content` [Q1]: ít thành phần hơn nhưng Content đã rất lớn và sẽ lẫn một việc không phải nội dung song ngữ (không ngôn ngữ, không nháp, endpoint đọc công khai khác); khó tách lại sau. Đồ thị không có vòng: Branding chỉ gọi Media, Identity và CacheRefresh; Media không gọi ngược Branding, chỉ giữ định danh trong MediaUsage.

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

- **OQ-U11-1** đến **OQ-U11-4** (khóa phiên bản và hợp đồng lưu, kích thước tối thiểu favicon, giới hạn chuỗi bản quyền, bảng màu và tương phản): giữ nguyên từ Requirements Analysis, chốt ở Functional Design và Code Generation như đã ghi.
- **OQ-U11-5** Cú pháp chỗ chèn `{year}` và `{name}` trong chuỗi bản quyền và hành vi khi gõ sai hoặc xóa chỗ chèn: nguồn tên site đã chốt ([Q2]: trường "Tên site" riêng); cú pháp còn lại chốt ở Functional Design.
- **OQ-U11-6** Đã trả lời: `MediaAsset` có `width` và `height`. Việc còn lại là một truy vấn kích thước theo mã ảnh ở Media (Contract Design).
- **OQ-U11-7** Yêu cầu mở rộng do [Q2]: FR21.1 nay gồm thêm trường "Tên site" (một chuỗi chung hai ngôn ngữ, để trống thì dùng tên trong Hồ sơ). `requirements.md` đã duyệt không được sửa; Functional Design và Contract Design mang trường này. Ô "Tên site" chưa có trong mockups S1 và S6 đã duyệt: chủ dự án sẽ duyệt vị trí ô này (nhóm Bản quyền hoặc một nhóm riêng) ở Functional Design, nơi bố cục màn hình được xác nhận lại; không mở lại Refined Mockups.
- **OQ-U11-8** FR23.1 yêu cầu "tự sinh các kích thước biểu tượng" nhưng thiết kế dùng một ảnh vuông duy nhất để trình duyệt tự co (ADR-U11-007), nên FR23.1 được hiểu hẹp hơn: U11 không sinh bản phái sinh. Chủ dự án xác nhận ở gate Domain Design; nếu cần bản phái sinh thật (ví dụ 180 px cho màn hình chính iOS) thì thêm vào Media ở một Unit sau.
