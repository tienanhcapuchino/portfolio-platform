# Components – Giao diện public site (`apps/web`)

Các khối xây dựng là mã giao diện được viết hoặc sửa trong `apps/web`. Dữ liệu (hồ sơ, dự án, CV) thuộc API và không đổi, nên không có thực thể dữ liệu mới và khối nào cũng có `entities: []`. Cách ghép khối thành đơn vị công việc thuộc Units Generation.

```yaml
components:
  - name: WebThemeLayer
    summary: Lớp màu và kiểu riêng của apps/web (tệp web-theme.css), ghi đè --pf-* và thêm primary-soft, radius-pill
    behaviour: >
      Ghi đè biến --pf-* dưới :root, @media (prefers-color-scheme: dark) và .dark/.light cho màu trung tính cộng màu nhấn xanh dương.
      Không sửa gói @portfolio/design-tokens nên admin không đổi. Chứa luôn nền lưới chấm của hero.
    responsibilities:
      - Giá trị token sáng/tối của web
      - Nền trang trí lưới chấm bằng CSS
    depends_on: []
    dependents:
      - component: RevealEffect
        interaction: dùng màu và biến chung
      - component: MediaPlaceholder
        interaction: dùng gradient từ primary-soft
      - component: TagFilter
        interaction: dùng màu chip
      - component: FloatingDock
        interaction: dùng màu, bo viên thuốc, bóng
      - component: SiteFooter
        interaction: dùng màu và đệm dưới
      - component: ErrorPages
        interaction: dùng màu
    external_dependencies: []
    entities: []

  - name: RevealEffect
    summary: Class CSS .reveal cho blur-fade khi cuộn
    behaviour: >
      Chỉ là CSS, không có component React. Dùng animation-timeline: view() trong @supports; ngoài @supports hoặc khi
      prefers-reduced-motion thì nội dung hiện ngay. Áp dụng cho khối cấp h2 và thẻ dự án, không cho hero và dock.
    responsibilities:
      - Hiệu ứng blur-fade và khoảng animation-range
    depends_on:
      - component: WebThemeLayer
        interaction: dùng chung stylesheet và biến thời lượng
        style: sync
    dependents:
      - component: ProjectCard
        interaction: thẻ có class .reveal
      - component: HomeSections
        interaction: các khối cấp h2 có class .reveal
      - component: ProjectPages
        interaction: thẻ và khối có class .reveal
    external_dependencies: []
    entities: []

  - name: MediaPlaceholder
    summary: Khung giữ chỗ dùng chung cho ảnh đại diện và ảnh bìa
    behaviour: >
      Nhận ảnh (publicPath, alt) hoặc không có. Có ảnh thì hiện ảnh /media/...; không có hoặc ảnh lỗi thì hiện vòng tròn chữ cái đầu
      (avatar, aria-hidden) hoặc khung 16:9 gradient nhạt (ảnh bìa). Không tải ảnh ngoài nguồn gốc (CSP).
    responsibilities:
      - Trạng thái có ảnh, thiếu ảnh và ảnh tải lỗi
    depends_on:
      - component: WebThemeLayer
        interaction: gradient từ primary-soft sang muted
        style: sync
    dependents:
      - component: ProjectCard
        interaction: ảnh bìa
      - component: HomeSections
        interaction: avatar ở hero
    external_dependencies: []
    entities: []

  - name: ProjectCard
    summary: Thẻ dự án với ảnh bìa, tên, mô tả, tag và tối đa 3 số liệu
    behaviour: >
      Một liên kết phủ cả thẻ ở tên; tên, tag và mô tả tự xuống dòng. Ẩn dòng tag hoặc khối số liệu khi rỗng. Hover nâng nhẹ,
      tắt khi giảm chuyển động.
    responsibilities:
      - Trình bày một dự án ở trang chủ và trang danh sách
    depends_on:
      - component: MediaPlaceholder
        interaction: ảnh bìa hoặc khung giữ chỗ
        style: sync
      - component: RevealEffect
        interaction: hiệu ứng vào khung nhìn
        style: sync
    dependents:
      - component: HomeSections
        interaction: dự án nổi bật
      - component: ProjectPages
        interaction: lưới danh sách
    external_dependencies: []
    entities: []

  - name: TagFilter
    summary: Bộ lọc tag dạng chip viên thuốc
    behaviour: >
      Giữ hành vi lọc hiện có; chip đã chọn có dấu tích và aria-pressed, không chỉ dựa vào màu.
    responsibilities:
      - Giao diện chọn tag ở trang danh sách
    depends_on:
      - component: WebThemeLayer
        interaction: màu và bo viên thuốc
        style: sync
    dependents:
      - component: ProjectPages
        interaction: bộ lọc ở trang danh sách
    external_dependencies: []
    entities: []

  - name: DockAutoHide
    summary: Script nhỏ có nonce đặt data-hidden cho dock theo hướng cuộn
    behaviour: >
      Tích lũy cuộn ≥ 8 px cùng chiều để ẩn hoặc hiện; luôn hiện khi scrollY nhỏ hơn chiều cao dock, ở cuối trang, khi focusin,
      khi prefers-reduced-motion và khi không có JavaScript. Khi ẩn, dock bị inert sau khi trượt xong. Không thư viện, không nới CSP.
    responsibilities:
      - Hành vi tự ẩn của dock
    depends_on: []
    dependents:
      - component: FloatingDock
        interaction: dock mang thuộc tính data-hidden
    external_dependencies: []
    entities: []

  - name: FloatingDock
    summary: Thanh điều hướng nổi cố định ở cạnh dưới, thay SiteHeader và SiteNav
    behaviour: >
      Nhận navItems(locale) giữ nguyên và lọc bỏ mục blog khi render; Liên hệ chỉ khi FEATURE_CONTACT. Chứa tên site, Dự án, CV,
      ThemeToggle và LanguageSwitch hiện có. Mỗi mục ≥ 44 px, nhãn nav, aria-current. Nằm sau footer trong DOM để thứ tự Tab là
      nội dung, footer rồi dock. Hiển thị đầy đủ khi không có JavaScript.
    responsibilities:
      - Điều hướng chính và công cụ sáng/tối, ngôn ngữ
    depends_on:
      - component: DockAutoHide
        interaction: tự ẩn khi cuộn
        style: sync
      - component: WebThemeLayer
        interaction: kiểu kính mờ, viên thuốc, bóng
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: SiteFooter
    summary: Footer trên mọi trang, giữ liên kết Chính sách riêng tư
    behaviour: >
      Chịu đệm dưới (chiều cao dock + 24 px + vùng an toàn) để dock không che liên kết cuối.
    responsibilities:
      - Footer và đệm dưới cho dock
    depends_on:
      - component: WebThemeLayer
        interaction: màu và đệm
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: HomeSections
    summary: Các khối trang chủ (Hero, MetricsStrip, ProductionSystem, FeaturedProjects, ExperienceTimeline, SkillGroups)
    behaviour: >
      Giữ nguồn dữ liệu và logic hiện có. Hero có avatar tròn, nút Tải CV, Liên hệ (theo FEATURE_CONTACT), GitHub, LinkedIn theo thứ tự
      DOM hiện tại. Ẩn khối rỗng (số liệu, dự án nổi bật, timeline). Nếu profile null thì dùng tên site làm h1.
    responsibilities:
      - Trình bày trang chủ EN và VI
    depends_on:
      - component: MediaPlaceholder
        interaction: avatar ở hero
        style: sync
      - component: ProjectCard
        interaction: dự án nổi bật
        style: sync
      - component: RevealEffect
        interaction: blur-fade cho từng khối
        style: sync
    dependents: []
    external_dependencies:
      - name: Portfolio API (ProfilePage, ProjectSummary)
        kind: other
        purpose: nguồn dữ liệu hiện có, không đổi
    entities: []

  - name: ProjectPages
    summary: Trang danh sách dự án và trang chi tiết dự án
    behaviour: >
      Danh sách: lưới 1/2/3 cột, TagFilter. Chi tiết: tiêu đề, 3 số liệu, tag, ảnh bìa nếu có, nội dung Markdown trong cột đọc hẹp,
      liên kết quay lại. Danh sách rỗng thì giữ h1 và bộ lọc.
    responsibilities:
      - Hai trang dự án và trạng thái dữ liệu thiếu của chúng
    depends_on:
      - component: ProjectCard
        interaction: thẻ trong lưới
        style: sync
      - component: TagFilter
        interaction: lọc tag
        style: sync
      - component: RevealEffect
        interaction: blur-fade
        style: sync
    dependents: []
    external_dependencies:
      - name: Portfolio API (projects)
        kind: other
        purpose: nguồn dữ liệu hiện có, không đổi
    entities: []

  - name: ErrorPages
    summary: Trang lỗi và ba ca 404 (404 trong locale, 404 gốc, lỗi vận hành)
    behaviour: >
      Dùng cùng ngôn ngữ thị giác. 404 trong locale và lỗi vận hành có dock và footer; 404 gốc ngoài cây ngôn ngữ chỉ có h1, mô tả
      và liên kết về trang chủ.
    responsibilities:
      - Giao diện các trạng thái lỗi
    depends_on:
      - component: WebThemeLayer
        interaction: màu và kiểu
        style: sync
    dependents: []
    external_dependencies: []
    entities: []
```

Trang CV và Chính sách riêng tư chỉ đổi kiểu (CSS trong WebThemeLayer và bố cục hiện có), không có khối mới. Markdown renderer hiện có chỉ đổi kiểu tiêu đề, khối mã và liên kết trong cột đọc.

## Component Diagram

```mermaid
graph TD
  FloatingDock -->|tự ẩn| DockAutoHide
  FloatingDock -->|kiểu| WebThemeLayer
  SiteFooter -->|kiểu| WebThemeLayer
  ErrorPages -->|kiểu| WebThemeLayer
  TagFilter -->|kiểu| WebThemeLayer
  MediaPlaceholder -->|gradient| WebThemeLayer
  RevealEffect -->|biến| WebThemeLayer
  ProjectCard -->|ảnh bìa| MediaPlaceholder
  ProjectCard -->|hiệu ứng| RevealEffect
  HomeSections -->|avatar| MediaPlaceholder
  HomeSections -->|dự án nổi bật| ProjectCard
  HomeSections -->|hiệu ứng| RevealEffect
  ProjectPages -->|thẻ| ProjectCard
  ProjectPages -->|lọc| TagFilter
  ProjectPages -->|hiệu ứng| RevealEffect
```

## Component Summary

| Component | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|
| WebThemeLayer | Lớp màu và kiểu của web | — | RevealEffect, MediaPlaceholder, TagFilter, FloatingDock, SiteFooter, ErrorPages | — |
| RevealEffect | Blur-fade bằng CSS | WebThemeLayer | ProjectCard, HomeSections, ProjectPages | — |
| MediaPlaceholder | Khung giữ chỗ ảnh | WebThemeLayer | ProjectCard, HomeSections | — |
| ProjectCard | Thẻ dự án | MediaPlaceholder, RevealEffect | HomeSections, ProjectPages | — |
| TagFilter | Chip lọc tag | WebThemeLayer | ProjectPages | — |
| DockAutoHide | Script tự ẩn dock | — | FloatingDock | — |
| FloatingDock | Dock điều hướng nổi | DockAutoHide, WebThemeLayer | — | — |
| SiteFooter | Footer, đệm cho dock | WebThemeLayer | — | — |
| HomeSections | Các khối trang chủ | MediaPlaceholder, ProjectCard, RevealEffect | — | — |
| ProjectPages | Danh sách và chi tiết dự án | ProjectCard, TagFilter, RevealEffect | — | — |
| ErrorPages | Trang lỗi và 404 | WebThemeLayer | — | — |

## Entity Ownership

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| (không có) | — | — | — | Dữ liệu hồ sơ và dự án thuộc API, không đổi |

## External Dependencies

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| HomeSections | Portfolio API (ProfilePage, ProjectSummary) | other | Nguồn dữ liệu hiện có |
| ProjectPages | Portfolio API (projects) | other | Nguồn dữ liệu hiện có |

## Rationale

| Component | Why a separate building block |
|---|---|
| WebThemeLayer | Một chỗ duy nhất ghi đè token của web; tách khỏi gói token để admin không đổi (ADR-003) |
| RevealEffect | Hiệu ứng dùng chung, thay đổi riêng (khoảng animation-range, thời lượng) |
| MediaPlaceholder | Cùng logic thiếu ảnh cho avatar và ảnh bìa; một chỗ sửa (ADR-004) |
| ProjectCard | Có ở hai trang, vòng đời riêng |
| TagFilter | Có hành vi riêng (chọn tag) |
| DockAutoHide | Phần duy nhất cần JavaScript; tách để điều hướng vẫn dùng được khi không có JS (ADR-001) |
| FloatingDock | Thay SiteHeader và SiteNav; tập trung nav, nút sáng/tối và ngôn ngữ |
| SiteFooter | Có đệm dưới riêng cho dock; có trên mọi trang |
| HomeSections | Khối của riêng trang chủ, thay đổi cùng nhau |
| ProjectPages | Hai trang dự án cùng dùng thẻ và bộ lọc |
| ErrorPages | Ba ca lỗi khác nhau về dock/footer (ADR-005) |

Alternatives Rejected: xem `decisions.md` (ADR-001 đến ADR-005).

## Sources

- [desc] Initial description: làm lại public site kiểu Magic UI.
- [scope] Workflow-selected scope: feature.
- Requirements: `requirements.md` (FR1–FR7, NFR1–NFR7) ở `inception/requirements-analysis/`; ánh xạ từng FR vào khối nằm ở `traceability.json`.
- [Q1] FloatingDock cộng DockAutoHide.
- [Q2] Blur-fade chỉ là class CSS `.reveal`.
- [Q3] Lớp màu riêng `web-theme.css`.
- [Q4] MediaPlaceholder dùng chung.

## Assumptions & Open Questions

None.
