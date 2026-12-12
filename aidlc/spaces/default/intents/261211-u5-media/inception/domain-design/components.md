# Components – U5 Media

Đầu vào: `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md`, codekb `architecture.md` và `component-inventory.md`, và [Q1]–[Q2] trong `domain-design-questions.md`. Thiết kế chung của chương trình ở `docs/inception/domain-design/components.md` (ADR-009) được dùng lại; tài liệu này chỉ liệt kê các component mà U5 chạm tới và chi tiết hóa phần Media và ảnh bìa. Entity của component khác không thuộc U5 được bỏ qua ở đây. Danh mục này được ghi sau khi chủ site xác nhận tóm tắt quyết định.

## Catalogue

```yaml
components:
  - name: PublicSite
    summary: Trang public (Next.js) hiển thị dự án kèm ảnh bìa.
    behaviour: >
      Thẻ dự án và trang chi tiết hiển thị ảnh bìa tỷ lệ 16:9 qua đường dẫn công khai của ảnh; dự án chưa có ảnh bìa thì bố cục không ảnh; ảnh lỗi thì nền trung tính giữ chiều cao.
      Alt của ảnh bìa theo ngôn ngữ trang, mặc định tên dự án (FR7C.4, FR7C.5, FR7C.6).
    responsibilities:
      - Hiển thị ảnh bìa dự án ở thẻ và trang chi tiết
    depends_on:
      - component: Content
        interaction: Đọc dự án đã xuất bản kèm đường dẫn ảnh bìa
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: AdminApp
    summary: Ứng dụng quản trị (Vite + React) có màn hình Media và hộp thoại ảnh bìa.
    behaviour: >
      Màn hình Media tải ảnh, xem lưới, sao chép URL, xóa; hộp thoại đặt ảnh bìa và gỡ ảnh bìa mở từ menu của ảnh.
      Hiển thị danh sách dự án đang dùng ảnh khi bị chặn xóa; không có hộp thoại lồng nhau (mockups).
    responsibilities:
      - Màn hình Media, MediaUploader, MediaGrid, hộp thoại đặt và gỡ ảnh bìa
    depends_on:
      - component: Media
        interaction: Tải ảnh, xem lưới, xóa ảnh
        style: sync
      - component: Content
        interaction: Đặt và gỡ ảnh bìa dự án, lấy danh sách dự án
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: Content
    summary: Sở hữu dự án và việc đặt, gỡ ảnh bìa của dự án.
    behaviour: >
      Đặt ảnh bìa: trong một giao dịch, kiểm tra ảnh còn tồn tại, ghi `Project.CoverMediaId`, hủy đăng ký ảnh cũ và đăng ký ảnh mới với Media. Ảnh vừa bị xóa thì từ chối (AC7.4.5).
      Gỡ ảnh bìa: trong một giao dịch, bỏ `CoverMediaId` và hủy đăng ký chỗ dùng (FR7C.3).
      Dự án xóa mềm giữ nguyên `CoverMediaId` và chỗ dùng, nên ảnh vẫn bị chặn xóa (FR7.12).
      Đặt hoặc gỡ ảnh bìa phát tín hiệu làm mới cache trang public để cập nhật trong ≤ 10 giây (NFR2).
      Endpoint ghi chỉ cho quản trị.
    responsibilities:
      - Hành vi đặt và gỡ ảnh bìa của Project
      - Đăng ký và hủy đăng ký chỗ dùng ảnh với Media
      - Phát tín hiệu làm mới cache sau khi đổi ảnh bìa
    depends_on:
      - component: Media
        interaction: Đăng ký, hủy đăng ký chỗ dùng ảnh; kiểm tra ảnh tồn tại
        style: sync
      - component: Identity
        interaction: Xác thực phiên admin cho endpoint ghi
        style: sync
    dependents:
      - component: PublicSite
        interaction: Đọc dự án kèm ảnh bìa
      - component: AdminApp
        interaction: Đặt và gỡ ảnh bìa
    external_dependencies:
      - name: PostgreSQL 17 (host)
        kind: database
        purpose: Lưu dự án và ảnh bìa; chung giao dịch với chỗ dùng ảnh
    entities:
      - name: Project
        identifier: id
        attributes: [slug, status, title, coverMediaId, deletedAt]
        references:
          - entity: MediaAsset
            owned_by: Media
            relationship: mỗi dự án có tối đa một ảnh bìa

  - name: Media
    summary: Sở hữu ảnh đã tải lên, xử lý ảnh, đường dẫn công khai ổn định và theo dõi chỗ dùng.
    behaviour: >
      Nhận ảnh JPEG, PNG, WebP, GIF tối đa 5 MB, kiểm tra loại bằng nội dung, từ chối SVG và loại khác (FR7.1, FR7.2, FR7.6).
      Giải mã trong giới hạn kích thước và số điểm ảnh; ảnh vượt giới hạn bị từ chối với lỗi rõ ràng (NFR13).
      Nén, chuyển WebP và xóa EXIF; chỉ ảnh đã xử lý được lưu và phục vụ, file gốc không phục vụ (FR7.3, FR7.5).
      Mỗi lần tải sinh một ảnh mới với định danh và đường dẫn riêng, không khử trùng lặp; đường dẫn không đổi sau khi đặt, gỡ ảnh bìa hay deploy (FR7.7).
      Tải nhiều ảnh: xử lý từng ảnh độc lập, ảnh lỗi không ảnh hưởng ảnh hợp lệ (FR7.8).
      Xóa ảnh: trong giao dịch có khóa dòng ảnh, nếu còn chỗ dùng thì từ chối và trả danh sách nơi dùng (kể cả dự án xóa mềm); nếu không thì xóa bản ghi rồi xóa file (FR7.10 đến FR7.12).
      Endpoint quản trị yêu cầu phiên hợp lệ của Identity.
    responsibilities:
      - Kiểm tra, xử lý và lưu ảnh
      - Đường dẫn công khai ổn định
      - Theo dõi chỗ dùng và chặn xóa
      - Giữ nhất quán giữa việc xóa ảnh và đăng ký chỗ dùng
    depends_on:
      - component: Identity
        interaction: Xác thực phiên admin cho endpoint quản trị
        style: sync
    dependents:
      - component: AdminApp
        interaction: Tải ảnh, xem lưới, xóa ảnh
      - component: Content
        interaction: Đăng ký, hủy đăng ký chỗ dùng; kiểm tra ảnh tồn tại
    external_dependencies:
      - name: PostgreSQL 17 (host)
        kind: database
        purpose: Lưu metadata ảnh và bảng chỗ dùng
      - name: RustFS
        kind: object-store
        purpose: Lưu file ảnh đã xử lý
      - name: Thư viện xử lý ảnh
        kind: other
        purpose: Giải mã, nén, chuyển WebP, xóa EXIF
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
            relationship: bản ghi chỗ dùng do Project đăng ký (chỉ giữ định danh, không gọi ngược Content)

  - name: Identity
    summary: Xác thực phiên admin cho các endpoint ghi của Media và Content.
    behaviour: >
      Không đổi trong U5; U5 chỉ dùng chính sách quản trị hiện có cho endpoint tải, xóa, đặt và gỡ ảnh bìa (NFR6).
    responsibilities:
      - Xác thực phiên admin
    depends_on: []
    dependents:
      - component: Media
        interaction: Xác thực phiên admin
      - component: Content
        interaction: Xác thực phiên admin cho endpoint ghi
    external_dependencies: []
    entities: []
```

## Component Diagram

```mermaid
flowchart LR
    PublicSite -->|đọc dự án kèm ảnh bìa| Content
    AdminApp -->|tải, xem, xóa ảnh| Media
    AdminApp -->|đặt, gỡ ảnh bìa| Content
    Content -->|đăng ký, hủy chỗ dùng| Media
    Media -->|xác thực phiên| Identity
    Content -->|xác thực phiên| Identity
```
<!-- Text fallback: PublicSite gọi Content. AdminApp gọi Media và Content. Content gọi Media và Identity. Media gọi Identity. Không có vòng; Media không gọi ngược Content. -->

## Component Summary

| Component | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|
| PublicSite | Hiển thị ảnh bìa dự án | Content | – | – |
| AdminApp | Màn hình Media và hộp thoại ảnh bìa | Media, Content | – | – |
| Content | Dự án và đặt, gỡ ảnh bìa | Media, Identity | PublicSite, AdminApp | Project |
| Media | Ảnh, xử lý, đường dẫn, chỗ dùng | Identity | AdminApp, Content | MediaAsset, MediaUsage |
| Identity | Xác thực phiên admin | – | Media, Content | – |

## Entity Ownership

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| Project | Content | id | slug, status, title, coverMediaId, deletedAt | MediaAsset (Media) |
| MediaAsset | Media | id | fileName, storageKey, publicPath, contentType, sizeBytes, altVi, altEn, uploadedAt | – |
| MediaUsage | Media | id | usedByKind, usedById, registeredAt | MediaAsset (Media); Project (Content, chỉ giữ định danh) |

## External Dependencies

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| Content | PostgreSQL 17 (host) | database | Dự án và ảnh bìa, cùng giao dịch với chỗ dùng |
| Media | PostgreSQL 17 (host) | database | Metadata ảnh và chỗ dùng |
| Media | RustFS | object-store | Lưu file ảnh đã xử lý |
| Media | Thư viện xử lý ảnh | other | Giải mã, nén, WebP, xóa EXIF |

## Rationale

| Component | Vì sao là khối riêng |
|---|---|
| Media | Vòng đời riêng (ảnh sống lâu hơn nội dung dùng nó), dữ liệu riêng, thay đổi theo kho lưu và thư viện ảnh, không theo nội dung |
| Content | Sở hữu `Project.CoverMediaId`; đặt, gỡ ảnh bìa là hành vi của dự án nên U6 dùng lại nguyên vẹn [Q1] |
| AdminApp, PublicSite | Hai ứng dụng độc lập, đã có |

**Alternatives Rejected:** để Media sở hữu việc đặt ảnh bìa, vì sẽ phải gọi ngược Content và phá đồ thị không vòng (ADR-001).

## Assumptions & Open Questions

- Ảnh bìa của bài viết (`Post.CoverMediaId`) và ảnh đại diện của profile nằm ngoài U5 (scope-document: chỉ gắn vào dự án); U5 đăng ký chỗ dùng chỉ với `usedByKind` = dự án. U7 (blog) và U6 mở rộng `usedByKind` khi dùng ảnh; đến lúc đó ảnh đang là bìa bài viết hoặc avatar chưa bị chặn xóa, và U5 chưa gắn ảnh vào chúng nên chưa có tham chiếu như vậy. [assumption]
- Thư viện xử lý ảnh cụ thể chọn ở NFR Design (OQ2 của requirements). [assumption]
- Cách chia sẻ đường dẫn công khai (hostname riêng hay cùng origin) chốt ở Infrastructure Design (OQ1). [assumption]
