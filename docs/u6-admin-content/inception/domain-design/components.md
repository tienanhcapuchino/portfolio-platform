# Components – U6 Admin Content

Đầu vào: `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md`, codekb `architecture.md` và `component-inventory.md`, và [Q1]–[Q5] trong `domain-design-questions.md`. Thiết kế chung của chương trình (`docs/inception/domain-design/components.md`, ADR-001 và ADR-006 đến ADR-009 của chương trình) và Domain Design của U5 (`docs/u5-media/inception/domain-design/`) được dùng lại; tài liệu này chỉ liệt kê các component mà U6 chạm tới, thêm một component mới (`CacheRefresh`) và chi tiết hóa phần Content. Entity của component khác không thuộc U6 (ví dụ Post của U7, Contact, Analytics) được bỏ qua. Catalogue chỉ chốt sở hữu và hình dạng của entity; kiểu dữ liệu, ràng buộc, cách lưu trạng thái xuất bản theo từng ngôn ngữ và khóa phiên bản của Hồ sơ, Kinh nghiệm, Kỹ năng thuộc Functional Design. Danh mục được ghi sau khi chủ site xác nhận tóm tắt quyết định.

## Component Catalogue

```yaml
components:
  - name: PublicSite
    summary: Trang công khai (Next.js) hiển thị nội dung đã xuất bản do chủ site soạn ở U6.
    behaviour: >
      Dựng trang dự án, trang chủ (Hồ sơ, Kinh nghiệm, Kỹ năng) và trang chính sách từ dữ liệu đã xuất bản; nội dung Markdown được dựng và làm sạch bằng mã dựng riêng của PublicSite (Next.js), chỉ với các thành phần có sẵn mà Content cho phép [Q1].
      Nội dung nháp, dự án trong thùng rác và trang chính sách chưa có ngôn ngữ nào đủ điều kiện không bao giờ hiện (FR8.2).
      Bản ngôn ngữ chưa có hiện thông báo thay vì 404 (FR1.2). Nội dung mới hiện trong ≤ 10 giây sau khi lưu (NFR2) nhờ cache bị làm mới theo tag.
      PublicSite phục vụ đường làm mới có ký mà CacheRefresh gọi; hợp đồng tag và chữ ký (contract C8 của chương trình, đã có từ các Unit trước) thuộc chương trình và PublicSite là bên cung cấp, U6 dùng lại nguyên vẹn, không đổi. Đây là phụ thuộc ngoài của CacheRefresh, nên PublicSite không khai cạnh gọi nào về CacheRefresh hay Content.
    responsibilities:
      - Phục vụ đường làm mới có ký (hợp đồng C8 của chương trình)
      - Dựng trang công khai từ dữ liệu đã xuất bản
      - Dựng và làm sạch Markdown cho trang công khai
      - Hiển thị thông báo thiếu ngôn ngữ và ẩn nội dung nháp
    depends_on:
      - component: Content
        interaction: Đọc nội dung đã xuất bản
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: AdminApp
    summary: Ứng dụng quản trị (Vite + React) có các màn hình soạn nội dung của U6.
    behaviour: >
      Màn hình Hồ sơ, danh sách và hộp thoại Kinh nghiệm, Kỹ năng, danh sách Dự án (có tab thùng rác) và trình sửa Dự án, danh sách và trình sửa trang chính sách.
      Mọi màn hình soạn dùng một module nội bộ dùng chung (tab ngôn ngữ, ô slug, hộp xung đột phiên bản, banner bản chưa lưu, hộp chọn ảnh, xác nhận xóa) [Q4].
      Giữ chữ chưa lưu ở trình duyệt khi phiên hết hạn hoặc đóng tab và khôi phục sau khi đăng nhập lại; bản giữ chỉ chứa chữ nội dung (FR6G, NFR19).
      Xem trước Markdown lấy HTML từ endpoint xem trước của Content, không tự dựng [Q1].
      Mọi thông báo theo ngôn ngữ admin đang chọn (FR6.6).
    responsibilities:
      - Các màn hình và hộp thoại soạn nội dung của U6
      - Module dùng chung cho màn hình soạn
      - Giữ bản chưa lưu ở trình duyệt
      - Hiển thị xem trước Markdown do Content trả về
    depends_on:
      - component: Content
        interaction: Đọc và ghi nội dung, xem trước Markdown, xuất bản, xóa mềm, khôi phục, đổi thứ tự
        style: sync
      - component: Media
        interaction: Liệt kê ảnh trong hộp chọn ảnh, xem danh sách nơi dùng khi chặn xóa
        style: sync
      - component: Identity
        interaction: Phiên admin
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: Content
    summary: Sở hữu mọi nội dung song ngữ của site mà U6 cho soạn (Hồ sơ, Kinh nghiệm, Kỹ năng, Dự án, trang chính sách), việc ghi, xuất bản, xóa và việc dựng, làm sạch Markdown ở phía máy chủ.
    behaviour: >
      Mọi lần ghi (lưu, xuất bản, gỡ xuất bản, xóa mềm, khôi phục, xóa hẳn, đổi thứ tự) mang số phiên bản; bản cũ bị từ chối, bản mới tăng phiên bản đúng một (FR6B, ADR-006 của chương trình); áp dụng cho cả năm loại.
      Dự án và trang chính sách có slug, nháp, xuất bản theo từng ngôn ngữ; Hồ sơ, Kinh nghiệm, Kỹ năng không có slug và không có nháp, lưu thành công là hiện trên site (FR6C.1). Trang chính sách là một tập cố định có slug đặt sẵn và bất biến, chỉ sửa, không tạo hay xóa (FR6D.3).
      Slug của Dự án: sinh từ tiêu đề, khóa sau lần xuất bản đầu, duy nhất kể cả thùng rác, trùng thì từ chối kèm thông tin nội dung đang giữ slug (FR6A.3, FR6A.4).
      Điều kiện xuất bản từng ngôn ngữ: Dự án cần tiêu đề, tóm tắt, nội dung; trang chính sách cần tiêu đề, nội dung (FR6C.2). Gỡ xuất bản đưa cả nội dung về nháp (FR6C.4).
      Dự án xóa mềm, khôi phục, xóa hẳn sau xác nhận (giải phóng slug và chỗ dùng ảnh); Kinh nghiệm và Kỹ năng xóa hẳn (FR6D).
      Dựng và làm sạch Markdown phía máy chủ, và kiểm tra thành phần Markdown theo danh sách cho phép khi lưu, từ chối kèm vị trí (FR6E.2, FR6E.3); cung cấp endpoint xem trước cho AdminApp dùng cùng bộ dựng với bước kiểm tra lúc lưu [Q1]. Danh sách thành phần được phép do Content định nghĩa; cách PublicSite biết cùng danh sách chốt ở Functional Design (OQ-U6-6).
      Khi lưu trong cùng một giao dịch: đăng ký và hủy đăng ký mọi ảnh đang dùng (ảnh bìa và ảnh trong nội dung của Dự án, ảnh trong trang chính sách, ảnh đại diện Hồ sơ) với Media; đăng ký thất bại thì không lưu (FR6F.2). Đặt ảnh bìa qua endpoint của U5 và qua form Dự án cho cùng kết quả (FR6F.3, NFR18).
      Giới hạn kích thước: thân yêu cầu ≤ 1 MiB (413), mỗi trường dài ≤ 100.000 ký tự mỗi ngôn ngữ (422) (NFR17).
      Sau khi lưu xong, phát tín hiệu cho CacheRefresh để làm mới trang công khai bị ảnh hưởng; lỗi làm mới không làm mất bản lưu (FR6H.1).
      Dữ liệu nguồn cũng cho CV PDF của chương trình (Hồ sơ, Kinh nghiệm, Kỹ năng); endpoint ghi chỉ cho quản trị (NFR6).
    responsibilities:
      - Ghi, xuất bản, xóa mềm, khôi phục, xóa hẳn và đổi thứ tự cho Hồ sơ, Kinh nghiệm, Kỹ năng, Dự án, trang chính sách
      - Khóa phiên bản, quy tắc slug, điều kiện xuất bản từng ngôn ngữ
      - Dựng, làm sạch và kiểm tra Markdown phía máy chủ, endpoint xem trước, định nghĩa danh sách thành phần được phép
      - Đăng ký và hủy đăng ký ảnh đang dùng với Media trong cùng giao dịch
      - Phát tín hiệu làm mới trang công khai sau khi lưu
    depends_on:
      - component: Media
        interaction: Đăng ký, hủy đăng ký chỗ dùng ảnh; kiểm tra ảnh tồn tại
        style: sync
      - component: Identity
        interaction: Xác thực phiên admin cho endpoint ghi và xem trước
        style: sync
      - component: CacheRefresh
        interaction: Báo các nội dung vừa đổi để làm mới trang công khai
        style: event
    dependents:
      - component: PublicSite
        interaction: Đọc nội dung đã xuất bản
      - component: AdminApp
        interaction: Đọc, ghi nội dung và xem trước Markdown
    external_dependencies:
      - name: PostgreSQL 17 (host)
        kind: database
        purpose: Lưu nội dung, số phiên bản, trạng thái; chung giao dịch với chỗ dùng ảnh
    entities:
      - name: Profile
        identifier: id
        attributes: [name, headline, summary, links, avatarMediaId, version]
        references:
          - entity: MediaAsset
            owned_by: Media
            relationship: mỗi Hồ sơ có thể có một ảnh đại diện
      - name: Experience
        identifier: id
        attributes: [kind, organization, role, period, description, displayOrder, version]
      - name: Skill
        identifier: id
        attributes: [name, group, displayOrder, version]
      - name: Project
        identifier: id
        attributes: [slug, publicationState, title, summary, body, tags, coverMediaId, deletedAt, version]
        references:
          - entity: MediaAsset
            owned_by: Media
            relationship: mỗi Dự án có thể có một ảnh bìa và dùng nhiều ảnh trong nội dung
      - name: SitePage
        identifier: id
        attributes: [slug, publicationState, title, body, version]
        references:
          - entity: MediaAsset
            owned_by: Media
            relationship: mỗi trang chính sách có thể dùng nhiều ảnh trong nội dung

  - name: CacheRefresh
    summary: Nhận tín hiệu "nội dung vừa đổi" từ Content và làm mới cache trang công khai.
    behaviour: >
      Chỉ chạy sau khi Content đã lưu xong; dựng tag làm mới theo loại nội dung và slug (kể cả slug cũ khi đổi) và gửi tới đường làm mới có ký của site web; thử tối đa 3 lần (FR6H.1).
      Tín hiệu từ Content nằm trong tiến trình, không qua hàng đợi bền: nếu tiến trình dừng sau khi lưu nhưng trước khi làm mới, trang công khai có thể giữ nội dung cũ quá 10 giây; rủi ro này được chấp nhận ở U6 và cách bù (ví dụ hết hạn cache theo thời gian) chốt ở NFR Design (OQ-U6-7).
      Thất bại sau các lần thử chỉ ghi cảnh báo vào nhật ký ứng dụng kèm loại nội dung và slug, không kèm dữ liệu nhạy cảm; không làm mất bản lưu và không báo lên giao diện admin (NFR6, [Q14] của Requirements Analysis).
      Đường làm mới của site web là phụ thuộc ngoài, không phải cạnh gọi tới PublicSite, nên đồ thị component không có vòng [Q5]. U7 (lịch xuất bản) sẽ gọi CacheRefresh từ job hẹn giờ mà không cần một lần lưu nào kích hoạt.
    responsibilities:
      - Dựng tag làm mới theo loại nội dung và slug
      - Gửi yêu cầu làm mới có ký, thử lại, ghi cảnh báo khi thất bại
    depends_on: []
    dependents:
      - component: Content
        interaction: Báo nội dung vừa đổi
    external_dependencies:
      - name: Đường làm mới có ký của site web
        kind: other
        purpose: Làm mới cache của trang công khai theo tag, trong ≤ 10 giây (NFR2)
    entities: []

  - name: Media
    summary: Sở hữu ảnh và theo dõi chỗ dùng; U6 mở rộng các nơi dùng ảnh ngoài ảnh bìa dự án.
    behaviour: >
      Hành vi đã chốt ở U5 giữ nguyên (xử lý ảnh, đường dẫn bất biến, chặn xóa ảnh còn chỗ dùng, danh sách nơi dùng kể cả Dự án trong thùng rác).
      U6 thêm các loại chỗ dùng: ảnh trong nội dung Dự án, ảnh trong trang chính sách, ảnh đại diện Hồ sơ; Content đăng ký và hủy đăng ký, Media không gọi ngược Content. Cách mở rộng loại chỗ dùng chốt ở Functional Design (OQ-U6-2).
      Hộp chọn ảnh của admin chỉ liệt kê ảnh có trong thư viện (FR6E.4).
    responsibilities:
      - Theo dõi chỗ dùng ảnh cho mọi nơi nội dung dùng ảnh
      - Chặn xóa ảnh còn chỗ dùng và trả danh sách nơi dùng
    depends_on:
      - component: Identity
        interaction: Xác thực phiên admin cho endpoint quản trị
        style: sync
    dependents:
      - component: AdminApp
        interaction: Liệt kê ảnh để chọn, xem nơi dùng
      - component: Content
        interaction: Đăng ký, hủy đăng ký chỗ dùng; kiểm tra ảnh tồn tại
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
        attributes: [fileName, storageKey, publicPath, contentType, sizeBytes, altVi, altEn, uploadedAt]
      - name: MediaUsage
        identifier: id
        attributes: [usedByKind, usedById, registeredAt]
        references:
          - entity: MediaAsset
            owned_by: Media
            relationship: mỗi bản ghi chỗ dùng trỏ tới một ảnh
          - entity: Project
            owned_by: Content
            relationship: chỗ dùng do Dự án đăng ký (chỉ giữ định danh, không gọi ngược Content)
          - entity: SitePage
            owned_by: Content
            relationship: chỗ dùng do trang chính sách đăng ký (chỉ giữ định danh bất biến)
          - entity: Profile
            owned_by: Content
            relationship: chỗ dùng do Hồ sơ đăng ký cho ảnh đại diện (chỉ giữ định danh)

  - name: Identity
    summary: Xác thực phiên admin cho các endpoint ghi của Content và Media.
    behaviour: >
      Không đổi trong U6; U6 chỉ dùng chính sách quản trị hiện có cho mọi endpoint ghi và xem trước nội dung (NFR6).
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
    external_dependencies: []
    entities: []
```

## Component Diagram

```mermaid
flowchart LR
    PublicSite -->|đọc nội dung đã xuất bản| Content
    AdminApp -->|đọc, ghi nội dung, xem trước Markdown| Content
    AdminApp -->|chọn ảnh, xem nơi dùng| Media
    AdminApp -->|phiên admin| Identity
    Content -->|đăng ký, hủy chỗ dùng| Media
    Content -->|xác thực phiên| Identity
    Content -.->|báo nội dung vừa đổi| CacheRefresh
    Media -->|xác thực phiên| Identity
```
<!-- Text fallback: PublicSite gọi Content. AdminApp gọi Content, Media và Identity. Content gọi Media, Identity và (bằng sự kiện) CacheRefresh. Media gọi Identity. CacheRefresh không gọi component nào; đường làm mới của site web là phụ thuộc ngoài. Không có vòng. -->

## Component Summary

| Component | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|
| PublicSite | Trang công khai hiển thị nội dung đã xuất bản, tự dựng Markdown | Content | – | – |
| AdminApp | Màn hình soạn nội dung của U6 | Content, Media, Identity | – | – |
| Content | Ghi, xuất bản, xóa, khóa phiên bản, slug, dựng và kiểm tra Markdown | Media, Identity, CacheRefresh | PublicSite, AdminApp | Profile, Experience, Skill, Project, SitePage |
| CacheRefresh | Làm mới cache trang công khai sau khi lưu | – | Content | – |
| Media | Ảnh, chỗ dùng, chặn xóa | Identity | AdminApp, Content | MediaAsset, MediaUsage |
| Identity | Xác thực phiên admin | – | AdminApp, Content, Media | – |

## Entity Ownership

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| Profile | Content | id | name, headline, summary, links, avatarMediaId, version | MediaAsset (Media) |
| Experience | Content | id | kind, organization, role, period, description, displayOrder, version | – |
| Skill | Content | id | name, group, displayOrder, version | – |
| Project | Content | id | slug, publicationState, title, summary, body, tags, coverMediaId, deletedAt, version | MediaAsset (Media) |
| SitePage | Content | id | slug, publicationState, title, body, version | MediaAsset (Media) |
| MediaAsset | Media | id | fileName, storageKey, publicPath, contentType, sizeBytes, altVi, altEn, uploadedAt | – |
| MediaUsage | Media | id | usedByKind, usedById, registeredAt | MediaAsset (Media); Project, SitePage, Profile (Content, chỉ giữ định danh) |

## External Dependencies

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| Content | PostgreSQL 17 (host) | database | Nội dung, phiên bản, trạng thái, cùng giao dịch với chỗ dùng ảnh |
| CacheRefresh | Đường làm mới có ký của site web | other | Làm mới cache trang công khai theo tag trong ≤ 10 giây |
| Media | PostgreSQL 17 (host) | database | Metadata ảnh và chỗ dùng |
| Media | RustFS | object-store | Lưu file ảnh đã xử lý |

## Rationale

| Component | Vì sao là khối riêng |
|---|---|
| Content | Sở hữu năm loại nội dung và mọi quy tắc ghi, kể cả dựng và kiểm tra Markdown phía máy chủ, để xem trước và bước kiểm tra lúc lưu dùng cùng một bộ dựng; một nguồn dữ liệu, một khóa phiên bản và một đường làm mới cho cả CV PDF [Q1] [Q3] |
| CacheRefresh | Một mối quan tâm riêng (dựng tag, gửi có ký, thử lại, ghi cảnh báo), đổi theo cách site web làm mới cache chứ không theo quy tắc nội dung; U7 (lịch xuất bản) sẽ dùng lại [Q2] |
| Media, Identity, PublicSite, AdminApp | Đã có; giữ ranh giới của chương trình và U5 |

**Alternatives Rejected:** (1) khối dùng chung `ContentRendering` giữa web, admin và Content [Q1]: Content là mã .NET còn khối này là mã TypeScript nên chỉ dùng chung được dữ liệu, không dùng chung được bộ dựng; (2) hai thư viện dựng Markdown riêng cho xem trước và trang công khai [Q1]: dễ lệch đầu ra; (3) tách Content thành PublishedContent và ProfileContent [Q3]: hai nhóm quy tắc dùng chung khóa phiên bản, nguồn dữ liệu CV và đường làm mới, tách thêm một ranh giới mà chưa có thay đổi độc lập nào đòi hỏi; (4) package dùng chung cho phần soạn của AdminApp [Q4]: chương trình đã chốt không có package `ui` dùng chung và chỉ AdminApp dùng các phần này; (5) CacheRefresh gọi PublicSite như một component [Q5]: tạo vòng PublicSite, Content, CacheRefresh.

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

- **OQ-U6-1** đến **OQ-U6-4** (điều kiện lưu của Hồ sơ, Kinh nghiệm, Kỹ năng; khóa phiên bản và loại chỗ dùng ảnh mới; danh sách thành phần Markdown; giới hạn trường ngắn) và **OQ-U6-5** (cách lưu trạng thái xuất bản theo từng ngôn ngữ) giữ nguyên từ các stage trước; chốt ở Functional Design.
- **OQ-U6-6** Vì xem trước và kiểm tra khi lưu do bộ dựng .NET của Content xử lý còn trang công khai do Next.js dựng, cần chốt ở Functional Design hoặc NFR Design: (a) cách PublicSite và Content dùng chung một danh sách thành phần được phép (ví dụ một tệp dữ liệu trong monorepo cả hai cùng đọc), và (b) ràng buộc kiểm thử bảo đảm cùng một bộ mẫu Markdown cho cùng kết quả chấp nhận hoặc từ chối và cùng cấu trúc HTML ở cả hai phía (AC2.1.3, FR6E.3). Chặn: US2.1, US2.2.
- **OQ-U6-7** Cách bù khi tín hiệu làm mới cache bị mất lúc tiến trình dừng (ví dụ hết hạn cache theo thời gian) chốt ở NFR Design. Chặn: NFR2, US10.1.
- **OQ-U6-8** Ngưỡng độ trễ và giới hạn tần suất của endpoint xem trước Markdown (người dùng gõ liên tục), và xác nhận endpoint này dùng chung giới hạn kích thước của endpoint lưu (thân yêu cầu ≤ 1 MiB, mỗi trường ≤ 100.000 ký tự, NFR17), chốt ở NFR Design. Chặn: US2.1, US12.1.

## Sources

- `inception/requirements-analysis/requirements.md`
- `inception/user-stories/stories.md`
- `inception/domain-design/domain-design-questions.md` ([Q1]–[Q5])
- `aidlc/spaces/default/codekb/portfolio-platform/architecture.md`, `component-inventory.md`
- `docs/inception/domain-design/components.md`, `docs/inception/domain-design/decisions.md`
- `docs/u5-media/inception/domain-design/components.md`, `docs/u5-media/inception/domain-design/decisions.md`
