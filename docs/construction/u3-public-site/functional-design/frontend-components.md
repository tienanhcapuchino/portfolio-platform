# Thành phần giao diện – u3-public-site

Đầu vào: `functional-spec.md` (cùng thư mục; mã `PS`, `D`, `W`), `mockups.md`, `interaction-spec.md`, `design-system-mapping.md`, `accessibility-checklist.md`, và hình dạng phản hồi C1 của `u2-content-api`. Tài liệu này mô tả cây thành phần, props, trạng thái, luồng tương tác và điểm tích hợp API; không có mã cài đặt.

## Cây thành phần

```mermaid
flowchart TD
  Root["RootLayout (html lang, theme script, Umami)"] --> Skip[SkipLink]
  Root --> Header[SiteHeader]
  Root --> Main["main (trang)"]
  Root --> Footer[SiteFooter]
  Header --> Nav[PrimaryNav]
  Header --> HC[HeaderControls]
  HC --> LS[LanguageSwitch]
  HC --> TT[ThemeToggle]
  HC --> MB[MenuButton]
  Header --> Drawer[MobileDrawer]
  Main --> Home[HomePage]
  Main --> PL[ProjectsPage]
  Main --> PD[ProjectDetailPage]
  Main --> Cv[CvPage]
  Main --> Pol[PolicyPage]
  Main --> LN[LanguageNotice]
  Main --> Err[ErrorPage 404 / 503]
  Home --> Hero
  Home --> MetricsStrip
  Home --> ProductionSystem
  Home --> Featured["FeaturedProjects (ProjectCard)"]
  Home --> Exp[ExperienceTimeline]
  Home --> Skills[SkillGroups]
  PL --> TagFilter
  PL --> Grid["ProjectGrid (ProjectCard)"]
  PD --> PHead[ProjectHeader]
  PD --> MList[MetricList]
  PD --> Sec[ContentSection]
  PD --> Toc[TableOfContents]
  PD --> Md[MarkdownContent]
  Cv --> CvBtn[CvDownloadButton]
  Cv --> Md
  Pol --> Md
```

<!-- Text fallback: RootLayout chứa SkipLink, SiteHeader (PrimaryNav, HeaderControls gồm LanguageSwitch, ThemeToggle, MenuButton, và MobileDrawer), vùng main và SiteFooter. Vùng main là một trong các trang: HomePage (Hero, MetricsStrip, ProductionSystem, FeaturedProjects, ExperienceTimeline, SkillGroups), ProjectsPage (TagFilter, ProjectGrid), ProjectDetailPage (ProjectHeader, MetricList, ContentSection, TableOfContents, MarkdownContent), CvPage (CvDownloadButton, MarkdownContent), PolicyPage (MarkdownContent), LanguageNotice hoặc ErrorPage. -->

Phần lớn thành phần là thành phần máy chủ (không gửi JavaScript xuống trình duyệt). Chỉ các thành phần tương tác dưới đây chạy ở trình duyệt: `ThemeToggle`, `MenuButton` và `MobileDrawer`, `CvDownloadButton`, `TagFilter`, và đoạn chạy sớm đặt chế độ sáng/tối (PS7, PS30).

## Thành phần dùng chung

### RootLayout

| Mục | Mô tả |
|---|---|
| Props | `locale` (`en` hoặc `vi`, bắt buộc) lấy từ đoạn đường dẫn, `children` |
| Trách nhiệm | đặt `<html lang>` (PS1), nạp bộ chuỗi đúng ngôn ngữ (PS2), đoạn đặt chế độ sáng/tối trước khi vẽ (PS7), script Umami khi cấu hình đủ (PS27), thẻ meta chung (PS26) |
| Trạng thái | không có |

### SiteHeader, PrimaryNav, MobileDrawer, MenuButton

| Mục | Mô tả |
|---|---|
| Props | `locale`, `items` (danh sách `{ labelKey, path }` đã lọc theo tính năng bật, PS16), `currentPath` |
| Trạng thái `MobileDrawer` | `closed` (mặc định), `open` |
| Chuyển trạng thái | bấm `MenuButton` → `open`; `Esc`, bấm ngoài hoặc chọn một mục → `closed` |
| Hành vi | `open`: focus vào ngăn, nền không cuộn; `closed`: trả focus về `MenuButton` (PS10). Từ 1024 px menu hiện ngang và `MenuButton` ẩn |
| Trợ năng | `aria-expanded` và `aria-controls` ở nút; ngăn có nhãn; vùng chạm ≥ 44×44 px; liên kết trang hiện tại có `aria-current="page"` |
| Không JavaScript | menu hiển thị dạng danh sách liên kết, không có ngăn |

### HeaderControls: LanguageSwitch và ThemeToggle

| Thành phần | Props | Trạng thái | Hành vi |
|---|---|---|---|
| `LanguageSwitch` | `locale`, `currentPath` | không có | liên kết `<a hreflang>` tới cùng đường dẫn ngôn ngữ kia (PS6); nhãn nêu ngôn ngữ đích ("Tiếng Việt" hoặc "English") |
| `ThemeToggle` | `initial` (`light`, `dark` hoặc `system`) | `light`, `dark`; có hay chưa có lựa chọn thủ công | bấm đổi ngay và lưu lựa chọn; `aria-pressed` và nhãn nêu chế độ sẽ đổi tới; theo hệ điều hành khi chưa chọn (PS7) |

Mỗi nút ≥ 44×44 px, khoảng cách ≥ 8 px (PS9).

### SiteFooter

Props: `locale`, `features` (blog, liên hệ, RSS bật hay tắt). Hiện liên kết Chính sách riêng tư (PS17), RSS khi bật, dòng bản quyền. Xếp dọc dưới 1024 px.

### MarkdownContent

| Mục | Mô tả |
|---|---|
| Props | `source` (chuỗi Markdown, bắt buộc), `headingOffset` (số bậc hạ tiêu đề, mặc định để chỉ còn một `h1` cho cả trang) |
| Quy tắc | PS11: GFM, không HTML thô, MDX hiển thị như chữ, ảnh chỉ nhận đường dẫn Media hoặc `https`, liên kết ngoài `rel="noopener noreferrer"`, khối mã có nhãn ngôn ngữ và cuộn ngang trong khung |
| Đầu ra phụ | danh sách tiêu đề `h2` (id duy nhất) cho `TableOfContents` |
| Lỗi | nguồn rỗng hoặc chỉ khoảng trắng → không dựng gì (mục bị ẩn, PS12) |

### LanguageNotice (P9)

Props: `locale` (ngôn ngữ đang xem), `otherLocale` (ngôn ngữ còn có), `otherPath`, `listPath`. Hiện thông báo "Mục này chưa có bản <ngôn ngữ>", nút "Quay lại bản <ngôn ngữ còn có>" và nút "Về danh sách" (PS4). `role="status"`, HTTP 200, `noindex`.

### ErrorPage

| Biến thể | Khi nào | Nội dung |
|---|---|---|
| 404 | slug không tồn tại, nháp, chưa tới lịch, tính năng tắt | thông báo chỉ bằng ngôn ngữ của đường dẫn (không có tiền tố `/vi` thì tiếng Anh), liên kết về danh sách hoặc trang chủ |
| 503 | API không phản hồi và chưa có cache (PS20) | "Trang tạm thời không tải được, thử lại sau" song ngữ; không lưu cache; `noindex` |

## Trang

### HomePage (P1)

Props: dữ liệu `profile`, `experiences`, `skills`, `featuredProjects` (đã lọc theo ngôn ngữ, tối đa 3), `features`.

| Khối | Điều kiện hiện | Ghi chú |
|---|---|---|
| Hero | luôn; thiếu Profile hoặc thiếu `fullName`/`headline` của ngôn ngữ thì khung tối thiểu | `h1` là `fullName`; nút CV là `CvDownloadButton` thật (theo mockup, cùng hành vi W4); nút Liên hệ khi bật |
| MetricsStrip | có ít nhất một số liệu có nhãn ngôn ngữ (PS18) | tối đa 3 số, mỗi số có liên kết tới case study |
| ProductionSystem | luôn (PS19) | chữ cố định song ngữ, sơ đồ rút gọn có mô tả chữ, "Đang cập nhật" cho uptime; nút case study ẩn khi case study chưa sẵn sàng |
| FeaturedProjects | có dự án nổi bật có ngôn ngữ của trang | thẻ `ProjectCard` |
| ExperienceTimeline, SkillGroups | có dữ liệu | mục thiếu ngôn ngữ bị bỏ; kỹ năng gom nhóm theo thứ tự xuất hiện |
| Bài viết mới, Liên hệ ngắn | tính năng bật | tắt mặc định (PS16) |

Responsive theo `mockups.md`: `xs`–`sm` một cột và nút Hero rộng hết chiều ngang; `md` thẻ dự án 2 cột; `lg`–`xl` thẻ 3 cột và Kinh nghiệm cạnh Kỹ năng.

### ProjectsPage (P2) và TagFilter

| Thành phần | Props | Trạng thái | Hành vi |
|---|---|---|---|
| `ProjectsPage` | `projects` (đã lọc theo ngôn ngữ, PS5), `locale` | `empty` khi không có dự án | rỗng → "Case study đang được viết" |
| `TagFilter` | `tags` (duy nhất, theo thứ tự xuất hiện), `selected` | `none`, `selected(tag)` | bấm tag lọc ngay ở trình duyệt, đồng bộ `?tag=` bằng thay thế lịch sử; chọn lại hoặc "Bỏ lọc" để bỏ; kết quả rỗng → "Không có dự án với tag này" và nút bỏ lọc; chọn thể hiện bằng chữ và dấu tích; nhóm nút có nhãn, mỗi nút ≥ 44 px |
| `ProjectGrid` | `projects` | – | lưới 1 cột (`xs`–`sm`), 2 cột (`md`), 3 cột (`lg`–`xl`) |

Không có JavaScript: hiện toàn bộ dự án, `TagFilter` ẩn.

### ProjectCard

Props: `project` (slug, title, summary, tags, metrics, cover), `locale`. Hiện tên (liên kết tới chi tiết), tóm tắt nếu có, tối đa 3 số liệu, tag. Ảnh bìa null → khung giữ chỗ cùng tỷ lệ (không nhảy bố cục).

### ProjectDetailPage (P3)

| Thành phần | Props | Hành vi |
|---|---|---|
| `ProjectHeader` | `title`, `tags`, `repositoryUrl`, `demoUrl` | `h1` tên; liên kết Repo/Demo nếu có |
| `MetricList` | `metrics` | ẩn khi rỗng |
| `ContentSection` | `headingKey`, `source` | hiện tiêu đề `h2` và `MarkdownContent`; `source` null hoặc rỗng → không dựng cả tiêu đề (PS12) |
| `TableOfContents` | `headings` | từ `lg` ở bên phải, dưới `lg` là nút "Mục lục" mở danh sách; mỗi liên kết nhảy tới `id` của `h2` |

Thứ tự mục: Bối cảnh, Quy mô, Kiến trúc, Trade-off, Kết quả đo được (PS12). Thiếu ngôn ngữ của trang → thay cả trang bằng `LanguageNotice`.

### CvPage (P6) và CvDownloadButton

`CvPage` props: `profile`, `experiences`, `skills`, `locale`, `available` (`{ en, vi }` lấy từ `GET /api/public/cv/availability`, PS36). Hiện nút tải ngôn ngữ đang xem (khi sinh được), link nhỏ ngôn ngữ kia, rồi tóm tắt, kinh nghiệm kèm thành tựu, học vấn, kỹ năng (PS15).

`CvDownloadButton`:

| Mục | Mô tả |
|---|---|
| Props | `language` (`en` hoặc `vi`, bắt buộc), `fileUrl` (đường dẫn API, bắt buộc), `fallbackLink` (ngôn ngữ kia, tùy chọn). Khi bấm, lấy `utm_campaign` từ URL của trang, không có thì từ bộ nhớ phiên (PS28); đoạn ghi `utm_campaign` hợp lệ vào bộ nhớ phiên ở lần vào đầu chạy trong `RootLayout` |
| Trạng thái | `default`, `loading`, `rate-limited`, `error`, `unavailable` (theo `interaction-spec.md`) |
| Responsive | `xs`–`sm` rộng hết chiều ngang; từ `md` theo nội dung; cao ≥ 44 px |
| Trợ năng | nhãn nêu ngôn ngữ và định dạng ("Tải CV (PDF, tiếng Việt)"); thông báo giới hạn và lỗi dùng `role="status"`; hết thời gian chờ không cướp focus |

```mermaid
stateDiagram-v2
  [*] --> default
  default --> loading: bấm
  loading --> default: 200 (đã lưu tệp)
  loading --> rate_limited: 429
  loading --> unavailable: 404 cv_unavailable
  loading --> error: lỗi mạng hoặc 5xx
  rate_limited --> default: hết Retry-After
  error --> loading: Thử lại
```

<!-- Text fallback: Nút bắt đầu ở default. Bấm thì sang loading. Thành công (200) quay về default sau khi lưu tệp. 429 sang rate-limited, hết thời gian chờ từ Retry-After thì về default. 404 cv_unavailable sang unavailable. Lỗi mạng hoặc 5xx sang error, bấm Thử lại thì về loading. -->

### PolicyPage (P8)

Props: `page` (title, body, updatedAt), `locale`. `h1` là tiêu đề; thân bằng `MarkdownContent`; hiện ngày cập nhật. Thiếu ngôn ngữ → `LanguageNotice`; API 404 → 404.

## Luồng tương tác chính

| Luồng | Các bước |
|---|---|
| Đổi ngôn ngữ | bấm `[EN|VI]` → tải trang cùng đường dẫn ở ngôn ngữ kia, cuộn về đầu trang → có bản thì hiện trang, chưa có thì `LanguageNotice` (W2) |
| Đổi sáng/tối | bấm `ThemeToggle` → áp chế độ, lưu lựa chọn → lần sau áp trước khi vẽ (W3) |
| Mở menu nhỏ | `MenuButton` → ngăn mở, focus vào ngăn → `Esc` đóng và trả focus (PS10) |
| Tải CV | W4 |
| Lọc dự án | bấm tag → danh sách thu gọn, `?tag=` cập nhật → bỏ lọc khôi phục toàn bộ |

## Xác thực dữ liệu

Unit không có form nhập. Dữ liệu vào từ trình duyệt chỉ gồm `lang`, `utm_campaign` (gửi kèm khi tải CV) và `tag` (lọc phía trình duyệt). `tag` chỉ được so khớp với các tag có trong danh sách; giá trị lạ được coi là không có dự án khớp. `utm_campaign` được API chuẩn hóa theo PS34; web chỉ chuyển tiếp nguyên văn.

## Tích hợp API

| Nơi gọi | Điểm cuối (hợp đồng) | Dùng cho | Lỗi |
|---|---|---|---|
| Máy chủ web | `GET /api/public/profile` (C1) | trang chủ, CV | PS20 |
| Máy chủ web | `GET /api/public/projects` (C1) | trang chủ, danh sách, sitemap | PS20 |
| Máy chủ web | `GET /api/public/projects/{slug}` (C1) | chi tiết dự án | 404 → trang 404; còn lại PS20 |
| Máy chủ web | `GET /api/public/pages/privacy` (C1) | chính sách | 404 → trang 404; còn lại PS20 |
| Máy chủ web | `GET /api/public/cv/availability` (PS36) | cờ CV sinh được của trang chủ và CV | PS20 |
| Trình duyệt | `GET /api/public/cv.pdf` (C3) | tải CV | 429, 404, 422, 5xx theo W4 |
| API → web | `POST /internal/revalidate` (C8) | làm mới cache | 401 sai chữ ký (PS22) |
| API (trong tiến trình) | sự kiện `CvDownloaded` (C11) | gửi cho U9 | lỗi bên nhận chỉ ghi log (PS33) |

Máy chủ web gọi API qua địa chỉ nội bộ trong mạng Compose; trình duyệt dùng đường dẫn cùng nguồn gốc `/api/public/*`. Client TypeScript được sinh từ OpenAPI; lệch hợp đồng làm hỏng `tsc` hoặc `git diff` ở CI.

## Trợ năng

- Một `h1` mỗi trang, các mục `h2`, thân bài hạ cấp tiêu đề (PS11); `lang` đúng; liên kết "Bỏ qua tới nội dung" là điểm vào đầu.
- Mọi thành phần tương tác dùng được bằng bàn phím và thấy rõ focus; vùng chạm ≥ 44×44 px; trạng thái không chỉ bằng màu.
- Thông báo trạng thái (giới hạn tần suất, lỗi, P9) dùng `role="status"` hoặc vùng `aria-live="polite"`.
- Tôn trọng `prefers-reduced-motion`; không có hiệu ứng tự chạy.
- Kiểm tra bằng axe và Lighthouse ở hai chế độ, hai ngôn ngữ (PS30).

## Assumptions & Open Questions

### Assumptions

- Thanh "Mục lục" và các thành phần phụ không có JavaScript hiển thị dưới dạng danh sách liên kết đơn giản. [assumption]

### Open questions

- Chọn thư viện thành phần giao diện cụ thể (shadcn/ui theo `design-system-mapping.md`) và cách tách thành phần dùng chung giữa web và admin chốt ở NFR Design.
- Bộ chuỗi `en` và `vi` nằm ở tệp nào và cách kiểm tập khóa chốt ở Code Generation.

## Sources

- `construction/u3-public-site/functional-design/functional-spec.md`
- `inception/refined-mockups/mockups.md`, `interaction-spec.md`, `design-system-mapping.md`, `accessibility-checklist.md`
- `inception/contract-design/contract-summary.md`
- `construction/u2-content-api/functional-design/functional-spec.md`
