# Interaction Spec – Giao diện public site

Đặc tả theo mẫu thành phần (component-spec-template). Chỉ ghi thay đổi so với hiện trạng; hành vi lấy dữ liệu, lọc, ngôn ngữ và sáng/tối giữ nguyên. [NFR5]

## Dock nổi (`FloatingDock`)

| Field | Value |
|---|---|
| Component | FloatingDock |
| Description | Điều hướng cố định ở cạnh dưới, thay menu ngang |
| Category | navigation |

### States

| State | Description | Trigger |
|---|---|---|
| default | Hiện, căn giữa, cách đáy 16 px | tải trang |
| hidden | Trượt xuống ngoài màn hình (`transform`); khi hidden, dock có `inert`/`visibility: hidden` sau khi trượt xong để không nhận Tab và không bị trình đọc màn hình đọc | tích lũy cuộn xuống ≥ 8 px cùng chiều (đảo chiều thì đặt lại bộ đếm), khi JavaScript chạy |
| visible | Trượt lại vị trí | tích lũy cuộn lên ≥ 8 px, `scrollY` < chiều cao dock (đầu trang), tới cuối trang (bỏ qua nảy overscroll iOS), hoặc `focusin` vào dock |
| current | Mục của trang hiện tại có dấu nhấn, `aria-current="page"` | route khớp |
| hover/focus | Nền nhạt; vòng focus 2 px | chuột / Tab |

Dock luôn hiện (không bao giờ hidden) khi: có focus bên trong; `prefers-reduced-motion: reduce`; JavaScript không chạy (dock hiển thị mặc định, script chỉ thêm `data-hidden`). [FR5.2; NFR7]

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| items | NavItem[] | yes | — | từ `navItems(locale)` giữ nguyên (test hiện có vẫn xanh); dock lọc bỏ mục `id === 'blog'` khi render vì chưa có route blog, kể cả khi `FEATURE_BLOG` bật; Liên hệ chỉ khi `FEATURE_CONTACT`. Khi route blog được thêm sau này thì bỏ bộ lọc. [R-01] |
| locale | Locale | yes | — | ngôn ngữ hiện tại |
| siteName | string | yes | — | tên site, nhãn của mục đầu |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| mobile (< 640px) | Biểu tượng trên nhãn; tên site rút thành biểu tượng Home với `aria-label` tên site; mỗi mục ≥ 44 × 44 px |
| tablet (640–1024px) | Biểu tượng cạnh nhãn |
| desktop (> 1024px) | Như tablet, khoảng cách rộng hơn |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `<nav aria-label>` (landmark) |
| Keyboard interaction | Tab theo nội dung rồi tới dock; Enter kích hoạt; không bẫy focus |
| Label | Nhãn chữ hiển thị; mục chỉ có biểu tượng có `aria-label` |
| Contrast | 4.5:1 chữ, 3:1 thành phần giao diện, sáng và tối |
| Screen reader | Đọc tên mục và "trang hiện tại" |
| Focus management | Focus vào dock luôn đưa dock về `visible` |

Vì dock hidden không nhận Tab, người dùng bàn phím đi Tab tới dock bằng cách cuộn tới cuối trang (dock hiện ở cuối) hoặc khi dock đang hiện; để Tab từ footer luôn tới được dock, `focusin` lên footer cũng đưa dock về `visible`.

Cách test (Playwright): kiểm `data-hidden` sau cuộn xuống, sau cuộn lên, sau `focusin`, với `reducedMotion: 'reduce'` (không bao giờ hidden), và với JavaScript tắt (không bao giờ hidden). [R-06]

Cách làm: script nhỏ (nonce hiện có, không thư viện) lắng nghe `scroll` thụ động, so `scrollY` với lần trước, đặt `data-hidden` trên dock; `focusin` xóa nó.

## Blur-fade (`BlurFade`, CSS)

| State | Description | Trigger |
|---|---|---|
| pending | `opacity: 0`, `blur(8px)`, dịch xuống 8 px | phần tử chưa vào khung nhìn, chỉ khi `@supports (animation-timeline: view())` |
| done | Đầy đủ | vào khung nhìn |
| none | Hiện ngay, không animation | trình duyệt không hỗ trợ, hoặc `prefers-reduced-motion: reduce` |

Thời lượng 0.4–0.6 s; áp dụng cho phần tử có class `.reveal` (khối cấp h2 ở trang chủ và thẻ dự án), không cho hero (hero hiện ngay để tối ưu LCP). [NFR1]

Kiểm chứng: vì khối chưa vào khung nhìn có `opacity: 0`, ảnh chụp toàn trang, axe và đo tương phản chạy với Playwright `reducedMotion: 'reduce'` (khi đó mọi khối hiện đầy đủ). Thêm một ca riêng không dùng reduced-motion, cuộn tới một khối `.reveal` và xác nhận `opacity` tăng lên 1 (chỉ ở trình duyệt hỗ trợ `animation-timeline`). [R-03]

## Thẻ dự án (`ProjectCard`)

| State | Description | Trigger |
|---|---|---|
| default | Ảnh bìa 16:9, tên (h3), mô tả, tag, ≤ 3 số liệu | tải |
| no-cover | Khung gradient nhạt cùng tỉ lệ | `project.cover` rỗng |
| hover | Nâng nhẹ 2 px, viền màu nhấn (tắt khi giảm chuyển động) | chuột |
| focus | Vòng focus quanh thẻ khi liên kết tên có focus | Tab |

Toàn thẻ bấm được qua liên kết ở tên (phủ cả thẻ bằng `::after`), chỉ một điểm dừng Tab mỗi thẻ. Tên, tag và mô tả tự xuống dòng (`overflow-wrap: anywhere` cho tên). [FR6.2]

## Bộ lọc tag (`TagFilter`)

Chip viên thuốc; chọn: nền nhạt màu nhấn, viền nhấn, dấu tích; `aria-pressed` giữ như hiện tại. Hành vi lọc không đổi.

## Hero

Ảnh tròn 112 px (360) tới 128 px (1280) hoặc vòng chữ cái đầu (`aria-hidden`, tên đã có trong h1); nút xếp dọc trên 360 px, ngang từ 640 px.

## Trang lỗi và 404

Một h1, mô tả, nút "Về trang chủ"; trang lỗi có thêm "Thử lại" (giữ logic `error.tsx`).

## Sources

- [Q1] Dock viên thuốc, tự ẩn khi cuộn.
- [Q3] Khung giữ chỗ gradient + chữ cái đầu.
- [Q7] Blog không hiển thị; Liên hệ theo `FEATURE_CONTACT`.
- [scope] Workflow-selected scope: feature.
- [Q5] Tiêu chí đạt theo màn hình nằm ở `mockups.md`.

## Assumptions & Open Questions

None.
