# Frontend Components – u3-pages-and-states

Cấu trúc component, props và trạng thái của Unit. Hành vi chi tiết và tiêu chí đạt nằm ở `functional-spec.md`. Công nghệ: Next.js (App Router), React 19, CSS thuần trong `apps/web`; không thêm thư viện.

## Cây component (phần Unit này chạm)

```text
app/[locale]/projects/page.tsx (server)                      [kiểu thông báo rỗng]
├─ h1
├─ TagFilter                nav.tag-filter                     [sửa class tag-clear, kiểu chip]
└─ div.project-grid
    └─ ProjectCard ×n       article.project-card (reveal mặc định) [U2, dùng lại]

app/[locale]/projects/[slug]/page.tsx (server)               [sửa]
└─ article.page.project
    ├─ a.back-link[data-testid=project-back]                   [mới]
    ├─ h1, p.lead, ul.tags (ẩn khi rỗng), img.project-cover, section metrics, .project-links, nav.toc
    └─ section.reading ×n   MarkdownContent                    [thêm class reading]

app/[locale]/cv/page.tsx (server)                            [sửa]
└─ div.page
    ├─ header.page-header                                      [mới, bọc]
    │   ├─ h1, p.muted
    │   └─ CvAction                                            [U1, không đổi]
    └─ section.reveal ×4  (Summary, Experience, Education, Skills)  [thêm reveal]
        └─ ol.timeline / ul.tags                               [U2, dùng lại]

app/[locale]/privacy/page.tsx (server)                       [sửa]
└─ article.page: h1, p.muted, div.reading > MarkdownContent    [bọc mới; MarkdownContent không đổi]

components/layout/ErrorPage.tsx (server)                     [sửa kiểu]
└─ section.error-page: p.error-code, h1, p, ul > li > a.button
   dùng bởi [locale]/not-found.tsx, app/not-found.tsx, [locale]/error.tsx (client)
```

Tất cả là server component trừ `[locale]/error.tsx` (client, đã có). Không có state, effect hay client component mới. Không có lời gọi API mới.

## Props và trạng thái

| Component | Props (không đổi) | Trả `null` / ẩn khi | Thay đổi |
|---|---|---|---|
| `TagFilter` | `locale`, `tags`, `selected` | không có tag | `tag-clear` có class chip; kiểu chọn mới ở CSS |
| `ErrorPage` | `locale`, `kind` (`not-found` \| `unavailable`) | không bao giờ | class `button` cho liên kết 404; kiểu mã lỗi |
| `ProjectPage` (page) | `params` | thiếu tên: `LanguageNotice`; không tồn tại: `notFound()` | liên kết quay lại, `reading`, ẩn `ul.tags` rỗng |
| `CvPage` (page) | `params` | không có hồ sơ: `ErrorPage` | `header.page-header`, `reveal` cho section |
| `PrivacyPage` (page) | `params` | thiếu tên: `LanguageNotice` | `reading` cho nội dung |

## Trang chi tiết dự án

| Mục | Giá trị |
|---|---|
| Liên kết quay lại | `<a className="back-link" href={localizedPath(locale, '/projects')} data-testid="project-back">{t('project.back')}</a>`; mũi tên trang trí bằng CSS `::before` (`aria-hidden` không cần vì là nội dung CSS) |
| Cột đọc | `className="reading"` trên `<section>` Markdown; `max-width: 44rem` |
| Tag | `project.tags.length > 0 ? <ul className="tags">…</ul> : null` |
| Khóa i18n mới | `project.back`: EN "Projects", VI "Dự án" (cả hai tệp cùng lúc) |

## Trang CV

| Mục | Giá trị |
|---|---|
| Header | `<header className="page-header">` bọc `h1`, `p.muted` (chỉ khi có tên) và `CvAction`; CSS: dưới 640 px xếp dọc, từ 640 px lưới 2 cột (`1fr auto`, `align-items: center`) |
| Section | thêm `reveal` vào class của mỗi `<section>`; `aria-labelledby` giữ nguyên |
| Tên rỗng | không render `p.muted` rỗng (hiện luôn render, có thể rỗng); `pick(...)` null thì bỏ |

## CSS (trong `globals.css`)

Lớp mới hoặc đổi: `.back-link` (+ `::before` mũi tên), `.reading` (cột đọc), `.page-header`, `.tag-filter a` (chip), `.tag-filter a[data-active='true']` (nền nhạt, viền, `::before` dấu tích), `a[data-testid='tag-clear']` hoặc class chip cho "Clear filter", `.error-page` và `.error-code` (mã lỗi màu nhấn), `.error-page ul` (hàng nút). Gỡ kiểu cũ không còn dùng (nền đặc `--pf-primary` của chip chọn) sau khi tìm kiếm xác nhận.

## Tích hợp API và tương tác

- Không có lời gọi API mới. Dữ liệu đến từ `getProject`, `getProjects`, `getProfilePage`, `getCvAvailability` và hàm trong `lib/content/localized.ts` như hiện nay.
- Tương tác là điều hướng bằng liên kết thường (chip lọc, liên kết quay lại, nút trang lỗi) và nút Tải CV của `CvDownloadButton` (không đổi); không có biểu mẫu nên không có quy tắc kiểm tra nhập liệu.

## Sources

- [scope] Workflow-selected scope: feature.
- Unit: `unit-of-work.md` (U3).
- Requirements: `requirements.md` (FR2.1, FR2.2, FR3.6, FR4.1, FR4.2, FR5.1, FR6.1, FR6.2).
- Components: `components.md` ở `inception/domain-design/`.
- Mockups: `mockups.md`, `design-system-mapping.md` ở `inception/refined-mockups/`.
- Code hiện có: `app/[locale]/projects/**`, `cv/page.tsx`, `privacy/page.tsx`, `components/pages/TagFilter.tsx`, `components/layout/ErrorPage.tsx`, `app/globals.css`.

## Assumptions & Open Questions

None.
