# Frontend Components – u2-home-and-cards

Cấu trúc component, props và trạng thái của Unit. Hành vi chi tiết và tiêu chí đạt nằm ở `functional-spec.md`. Công nghệ: Next.js (App Router), React 19, CSS thuần trong `apps/web`; không thêm thư viện.

## Cây component (phần Unit này chạm)

```text
app/[locale]/page.tsx (server)                                  [không đổi]
└─ main#content
    ├─ Hero                                                     [U1]
    ├─ MetricsStrip            section.reveal                   [sửa]
    ├─ ProductionSystem        section.reveal                   [sửa]
    ├─ FeaturedProjects        section.reveal                   [sửa]
    │   └─ ProjectCard ×≤3     article.project-card (reveal={false}) [sửa]
    │       └─ MediaPlaceholder variant="cover"                 [U1, dùng lại]
    ├─ ExperienceTimeline      section.reveal                   [sửa]
    └─ SkillGroups             section.reveal                   [sửa]
```

Tất cả là server component; không có state, effect hay client component mới. Không có lời gọi API mới.

## Props và trạng thái

| Component | Props (không đổi) | Trả `null` khi | Thay đổi |
|---|---|---|---|
| `MetricsStrip` | `locale`, `projects` | `stripMetrics` rỗng | thêm `reveal`; lưới `auto-fit`; giá trị monospace |
| `ProductionSystem` | `locale`, `projects` | không bao giờ | thêm `reveal`; khung viền, chấm trang trí `aria-hidden`; nút case study `.button` khi dự án tồn tại |
| `FeaturedProjects` | `locale`, `projects` | danh sách nổi bật rỗng | thêm `reveal`; nút "Xem tất cả" `.button`; không truyền `priority` (khối nằm dưới hero) |
| `ProjectCard` | `project`, `locale`, `priority?`, `reveal?` (mặc định `true`; `FeaturedProjects` truyền `false`) | `pick(title)` null | cover qua `MediaPlaceholder`, `reveal` có điều kiện, trạng thái hover/focus; `FeaturedProjects` không truyền `priority` |
| `ExperienceTimeline` | `locale`, `page` | không có mốc `work` | thêm `reveal`; đường dọc và chấm bằng CSS |
| `SkillGroups` | `locale`, `page` | không có nhóm | thêm `reveal`; nhóm dạng thẻ nhỏ + chip |

## ProjectCard

| Mục | Giá trị |
|---|---|
| Render | `article.project-card[.reveal khi reveal=true][data-testid=project-card-<slug>]`: `MediaPlaceholder` (cover), `h3 > a[data-testid=project-link-<slug>]`, mô tả, `dl.metrics` (≤ 3), `ul.tags` |
| Ảnh | có `cover`: `image={{ publicPath, alt: pick(cover.alt, locale) ?? '' }}`, `priority`; không có: `image={null}` (khung giữ chỗ 16:9) |
| Lỗi/Trống | thiếu tên không render; thiếu summary, số liệu, tag thì bỏ phần tương ứng |
| Truy cập | vòng focus của liên kết tiêu đề không bị cắt; hover đổi viền, không chỉ dựa vào màu |

## CSS (trong `globals.css`)

Lớp mới hoặc đổi: `.metrics-strip` (lưới `auto-fit`), `.metric-source`, `.production` (khung, chấm trang trí), `.project-grid` (1/2/3 cột), `.project-card` (hover/focus-within), `.timeline` (đường và chấm bằng `::before`), `.skill-group` (thẻ nhỏ), `.tags li`. Gỡ kiểu cũ không còn dùng sau khi tìm kiếm xác nhận.

## Tích hợp API và tương tác

- Không có lời gọi API mới. Dữ liệu đến từ `profileOrNull`, danh sách dự án và các hàm trong `lib/content/localized.ts` như hiện nay.
- Tương tác duy nhất là điều hướng bằng liên kết thường; không có biểu mẫu nên không có quy tắc kiểm tra nhập liệu.

## Sources

- [scope] Workflow-selected scope: feature.
- Unit: `unit-of-work.md` (U2).
- Requirements: `requirements.md` (FR1.2–FR1.6, FR2.3, FR5.1, FR6.1, FR6.2).
- Components: `components.md` ở `inception/domain-design/`.
- Mockups: `mockups.md`, `design-system-mapping.md` ở `inception/refined-mockups/`.
- Code hiện có: `components/pages/HomeSections.tsx`, `ProjectCard.tsx`, `MediaPlaceholder.tsx`, `app/globals.css`.

## Assumptions & Open Questions

None.
