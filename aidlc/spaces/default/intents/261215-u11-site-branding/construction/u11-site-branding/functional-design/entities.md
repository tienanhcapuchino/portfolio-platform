# Entities – u11-site-branding

Đầu vào: `unit-of-work.md`, `unit-of-work-story-map.md`, `requirements.md` (FR21 đến FR27), `components.md` và `decisions.md` (ADR-U11-001 đến ADR-U11-007), `contract-summary.md` và [Q1]–[Q5] trong `functional-design-questions.md`. Mô hình dữ liệu nêu thuộc tính và ràng buộc, không nêu công nghệ.

```yaml
entities:
  - name: SiteSettings
    description: Bản cài đặt giao diện duy nhất của site (logo, favicon, theme, tên site, bản quyền). Chỉ có một bản ghi, id cố định (ADR-U11-003). Mới trong U11; thuộc thành phần Branding.
    attributes:
      - { name: id, type: identifier, required: true, unique: true, constraints: "Giá trị cố định; ràng buộc ở cơ sở dữ liệu để không có bản ghi thứ hai" }
      - { name: version, type: integer, required: true, min: 1, default: 1, constraints: "Chưa có bản ghi thì đọc thấy 0 (không lưu); lần lưu đầu tạo bản ghi ở 1; mỗi lần lưu thành công sau đó tăng đúng một (BR21.1)" }
      - { name: siteName, type: text, required: false, max: 120, constraints: "Một chuỗi chung hai ngôn ngữ; rỗng hoặc null thì dùng tên đầy đủ trong Hồ sơ (BR21.4)" }
      - { name: copyrightText, type: text, required: false, max: 500, constraints: "Chuỗi mẫu thô, văn bản thuần, một chuỗi chung hai ngôn ngữ; chỉ cho phép chỗ chèn {year} và {name} (BR25.1); rỗng hoặc null thì dùng mẫu mặc định" }
      - { name: logoDisplayMode, type: text, required: true, allowed: [besideName, replacesName], default: besideName }
      - { name: publicThemeId, type: text, required: true, allowed: [claude, ocean, forest, violet, slate], default: claude }
      - { name: adminThemeId, type: text, required: true, allowed: [claude, ocean, forest, violet, slate], default: claude }
      - { name: sharedLogoMediaId, type: reference, required: false, references: MediaAsset.id, constraints: "Logo chung, bản cho giao diện sáng" }
      - { name: sharedLogoDarkMediaId, type: reference, required: false, references: MediaAsset.id, constraints: "Chỉ có khi sharedLogoMediaId có (BR22.3)" }
      - { name: publicLogoMediaId, type: reference, required: false, references: MediaAsset.id, constraints: "Logo riêng của Public site, thắng logo chung" }
      - { name: publicLogoDarkMediaId, type: reference, required: false, references: MediaAsset.id, constraints: "Chỉ có khi publicLogoMediaId có" }
      - { name: adminLogoMediaId, type: reference, required: false, references: MediaAsset.id, constraints: "Logo riêng của Admin, thắng logo chung" }
      - { name: adminLogoDarkMediaId, type: reference, required: false, references: MediaAsset.id, constraints: "Chỉ có khi adminLogoMediaId có" }
      - { name: faviconMediaId, type: reference, required: false, references: MediaAsset.id, constraints: "Ảnh vuông, cạnh tối thiểu 256 px (BR23.1)" }
      - { name: updatedAt, type: instant, required: false, constraints: "Do interceptor ghi; null khi chưa có bản ghi" }
    constraints:
      - Chỉ có một bản ghi; chưa có bản ghi thì đọc trả toàn bộ mặc định với version 0.
      - Mỗi mã ảnh trỏ tới ảnh còn trong thư viện; xóa ảnh đang dùng bị chặn bởi MediaUsage (BR22.5).
      - Không có xóa mềm và không có xóa; khôi phục mặc định là ghi lại các nhóm về giá trị mặc định chứ không xóa bản ghi.
  - name: BrandingGroup
    description: Khái niệm của màn hình Cài đặt, không phải bảng riêng. Bốn nhóm độc lập về đặt và khôi phục (FR26.2, Q4 = A): Logo (ba bộ logo và kiểu hiển thị), Favicon, Theme (hai theme), Tên site và bản quyền (siteName và copyrightText).
    attributes:
      - { name: group, type: text, required: true, allowed: [logo, favicon, theme, textAndCopyright] }
      - { name: defaultValue, type: group, required: true, constraints: "Logo: không logo, kiểu besideName; Favicon: không có; Theme: claude cho cả hai; Tên site và bản quyền: để trống" }
    constraints:
      - Khôi phục một nhóm đưa các trường của nhóm đó về mặc định trong biểu mẫu và chỉ có hiệu lực khi lưu (BR26.2).
  - name: ThemeCatalog
    description: Danh sách năm theme cố định nằm trong mã (ADR-U11-005, C13), không có bảng. Mỗi theme có đủ bộ màu cho chế độ sáng và tối.
    attributes:
      - { name: themeId, type: text, required: true, unique: true, allowed: [claude, ocean, forest, violet, slate] }
      - { name: lightTokens, type: map, required: true, constraints: "Giá trị màu cho chế độ sáng; mọi cặp chữ và nền đạt tương phản tối thiểu (BR24.3)" }
      - { name: darkTokens, type: map, required: true, constraints: "Như lightTokens cho chế độ tối" }
    constraints:
      - Theme claude sinh đúng giá trị của giao diện hiện tại (BR24.1).
      - Theme chỉ đổi giá trị màu của token, không có CSS hay phông chữ tùy ý (BR24.4).
  - name: MediaUsage
    description: Một chỗ đang dùng ảnh (đã có từ U5 và U6; U11 thêm một loại và hai vai trò).
    attributes:
      - { name: mediaId, type: reference, required: true, references: MediaAsset.id }
      - { name: usedByKind, type: text, required: true, allowed: [project, sitepage, profile, sitesettings] }
      - { name: usedById, type: identifier, required: true, constraints: "Với sitesettings là id cố định của bản ghi SiteSettings" }
      - { name: role, type: text, required: true, allowed: [cover, body, avatar, logo, favicon], constraints: "logo: mọi ảnh logo (chung, riêng Public, riêng Admin, bản tối); favicon: ảnh favicon" }
    constraints:
      - Khóa chính (mediaId, usedByKind, usedById, role); cùng một ảnh dùng làm nhiều logo vẫn chỉ có một dòng role logo.
      - Chỉ mục duy nhất từng phần một dòng role cover cho mỗi (usedByKind, usedById) giữ nguyên và không áp cho logo hay favicon.
      - Mỗi thao tác chỉ thay các dòng thuộc role của nó (BR22.5).
      - Migration có thể nới ràng buộc kiểm tra của cột loại và vai trò (CHECK) để nhận giá trị mới; tương thích ngược với image trước (NFR25).
  - name: MediaAsset
    description: Ảnh trong thư viện (thuộc Media, đã có); U11 chỉ tham chiếu và đọc `width`, `height`, đường dẫn công khai và chữ thay thế.
    attributes:
      - { name: id, type: identifier, required: true, unique: true }
      - { name: width, type: integer, required: true }
      - { name: height, type: integer, required: true }
      - { name: altVi, type: text, required: false }
      - { name: altEn, type: text, required: false }
  - name: Profile
    description: Chủ site (đã có); U11 chỉ đọc tên đầy đủ để làm tên site khi Tên site để trống.
    attributes:
      - { name: fullName, type: localized-text, required: true }
relationships:
  - { from: SiteSettings, to: MediaAsset, cardinality: "0..1 cho mỗi trường ảnh; một ảnh có thể được nhiều trường dùng", direction: "SiteSettings tham chiếu MediaAsset" }
  - { from: SiteSettings, to: MediaUsage, cardinality: "1..n, một dòng cho mỗi (ảnh, vai trò) đang dùng", direction: "MediaUsage tham chiếu SiteSettings qua usedById" }
  - { from: MediaUsage, to: MediaAsset, cardinality: "n..1", direction: "MediaUsage tham chiếu MediaAsset" }
  - { from: SiteSettings, to: Profile, cardinality: "0..1 theo giá trị: siteName rỗng thì đọc tên từ Profile", direction: "đọc, không có khóa ngoại" }
```

## Sources

- `unit-of-work.md` (U11); `requirements.md` FR21.1, FR21.3, FR21.5, FR22.1 đến FR22.7, FR23.1 đến FR23.3, FR24.1 đến FR24.6, FR25.1 đến FR25.5.
- `decisions.md` ADR-U11-002, ADR-U11-003, ADR-U11-005, ADR-U11-006, ADR-U11-007; `contract-summary.md` C9b, C11, C12, C13.
- `functional-design-questions.md` [Q2] (giới hạn độ dài), [Q3] (favicon 256 px), [Q4] (nhóm Tên site và bản quyền).

## Assumptions & Open Questions

None.
