# Design System Mapping – Portfolio cá nhân

Đầu vào: `mockups.md`, `interaction-spec.md` (cùng thư mục), `stories.md`, `requirements.md`, `team-practices.md`, `wireframes.md` (nay ở `docs/ideation/rough-mockups/`), và [Q1]–[Q8] trong `refined-mockups-questions.md`.

## Quyết định

- **Thư viện:** shadcn/ui + Tailwind CSS ở cả web (Next.js) và admin (Vite + React), theo quy tắc dự án "UI shadcn/ui" và [Q4].
- **Chia sẻ:** dùng chung **một gói design token** trong monorepo (màu, cỡ chữ, khoảng cách, bo góc, bóng, breakpoint). Thành phần shadcn/ui được **sao vào từng ứng dụng** (không có package `ui` dùng chung) để web chỉ nạp thành phần mình dùng, phục vụ Lighthouse Performance ≥ 95 (NFR1).
- **Nguyên tắc:** web và admin cùng ngôn ngữ thị giác nhưng hai ứng dụng độc lập; sửa thành phần ở một bên không buộc phải sửa bên kia.

## Design token (gói dùng chung)

| Nhóm | Token | Ghi chú |
|---|---|---|
| Breakpoint | `xs` 0, `sm` 480, `md` 768, `lg` 1024, `xl` 1280 (px) | [Q1]; cấu hình Tailwind `screens` đọc từ gói token |
| Màu theo vai trò | `background`, `foreground`, `muted`, `muted-foreground`, `primary`, `primary-foreground`, `accent`, `border`, `ring` (focus), `destructive`, `success`, `warning` | Mỗi token có giá trị sáng và tối; giá trị cụ thể do bước thiết kế token chốt khi cài đặt, phải qua kiểm tra tương phản bên dưới |
| Kiểu chữ | Cỡ `xs` đến `4xl` theo thang tỷ lệ; hai họ chữ: sans cho nội dung, mono cho khối mã | Phải hiển thị đủ dấu tiếng Việt |
| Khoảng cách | Thang 4 px (4, 8, 12, 16, 24, 32, 48, 64) | Lề trang 16 px ở `xs`–`sm` |
| Bo góc, bóng | `radius-sm/md/lg`, `shadow-sm/md` | Bóng không được là cách duy nhất thể hiện trạng thái |
| Vùng chạm | `target-min` = 44 px | [Q2]; áp bằng chiều cao/rộng tối thiểu của nút, link menu, ô form |
| Chuyển động | `duration-fast` 150 ms, `duration-base` 250 ms; giảm về 0 khi `prefers-reduced-motion` | |
| Chế độ | `data-theme` / lớp `dark` trên `html`; token tối khai báo trong `:root.dark` | [Q5] |

**Tương phản bắt buộc (cả sáng và tối):** chữ thường ≥ 4.5:1, chữ lớn và thành phần giao diện ≥ 3:1, vòng focus ≥ 3:1 so với nền (NFR8, AC1.3.3). Cặp màu chỉ được đưa vào gói token sau khi đo.

## Ánh xạ thành phần

| Nhu cầu trong mockup | Thành phần shadcn/ui | Ứng dụng | Tùy biến cần làm |
|---|---|---|---|
| Nút, nút biểu tượng | `Button` | web, admin | Chiều cao tối thiểu 44 px; biến thể `destructive` |
| Ô nhập, vùng văn bản, nhãn | `Input`, `Textarea`, `Label`, `Form` (react-hook-form + zod) | web (liên hệ), admin | Lỗi bằng chữ dưới ô; `aria-invalid`, `aria-describedby` |
| Menu điều hướng, ngăn trên di động | `NavigationMenu` (từ `lg`), `Sheet` (dưới `lg`) | web, admin (sidebar dưới `lg` là `Sheet`) | Khóa cuộn nền, trả focus về nút |
| Nút chuyển sáng/tối, nút `[EN|VI]` | `Button` + `ToggleGroup` | web | `aria-pressed`, nhãn nêu chế độ sẽ đổi tới |
| Tab ngôn ngữ, tab Soạn/Xem trước | `Tabs` | admin | Dấu "!" + chữ cho tab thiếu nội dung |
| Hộp xác nhận xóa | `AlertDialog` | admin | Mặc định focus nút Hủy; nội dung nêu tên mục |
| Thông báo | `Sonner` (toast) hoặc `Alert` | web, admin | Lỗi không tự ẩn; vùng `aria-live` |
| Bảng dữ liệu (danh sách, tin nhắn) | `Table` | admin | Dưới `lg` hiển thị dạng thẻ |
| Thẻ dự án, bài viết | `Card` | web | Ảnh giữ tỷ lệ cố định, khung giữ chỗ khi lỗi |
| Bộ lọc tag | `ToggleGroup` / `Badge` | web, admin | Trạng thái chọn bằng chữ/dấu tích |
| Chọn trạng thái, lọc | `Select` | admin | Có thể dùng bằng bàn phím |
| Công tắc ẩn/hiện, Nổi bật | `Switch` | admin | Nhãn hiển thị cạnh công tắc |
| Chọn ngày xuất bản | `Popover` + `Calendar` | admin | Nhập tay được, không chỉ chọn |
| Tiến độ tải lên | `Progress` | admin | `aria-valuenow`, nhãn tên file |
| Danh sách kéo thả | thư viện kéo thả có hỗ trợ bàn phím (ví dụ dnd-kit) + `Button` Lên/Xuống | admin | Thông báo `aria-live` khi đổi vị trí |
| Khối mã, MDX | Trình dựng MDX riêng của web; Shiki hoặc tương đương cho tô màu | web, admin (xem trước) | Khối mã cuộn ngang trong khung; nhãn ngôn ngữ |
| Skeleton tải | `Skeleton` | web, admin | Cùng kích thước nội dung thật để tránh nhảy bố cục |
| Xác minh bot | Widget Cloudflare Turnstile | web | Dùng được bằng bàn phím; tải lại khi thất bại |

**Không dùng:** thành phần cần cookie của bên thứ ba; thư viện icon tải toàn bộ bộ (chỉ nhập icon cần dùng).

## Thành phần riêng của dự án (không có sẵn trong shadcn/ui)

| Thành phần | Dùng ở | Chi tiết |
|---|---|---|
| `CvDownloadButton`, `ContactForm`, `HeaderControls` | web | Xem `interaction-spec.md` |
| `BilingualEditor`, `SortableList`, `ConfirmDeleteDialog`, `MediaUploader` | admin | Xem `interaction-spec.md` |
| `ProductionSystemBlock` | web | Khối "Site này là hệ thống production": sơ đồ rút gọn, uptime 30 ngày, nút đọc case study; trạng thái "Đang cập nhật" khi không có số |
| `ProjectMetrics` | web | Hiển thị 3 số liệu của dự án trên thẻ và đầu trang chi tiết |
| `LaunchChecklist` | admin | Danh sách Đạt/Thiếu với số hiện có (ví dụ "2/3 case study") |

## Hành vi responsive theo breakpoint

| Breakpoint | Public | Admin |
|---|---|---|
| `xs` (< 480) | Một cột; menu ngăn; nút Hero rộng hết chiều ngang | Một cột; sidebar là ngăn; bảng thành thẻ; editor dạng tab |
| `sm` (480–767) | Một cột; khoảng cách rộng hơn | Như `xs` |
| `md` (768–1023) | Lưới 2 cột; menu vẫn dạng ngăn | Như `xs`, lưới thẻ 2 cột; editor dạng tab |
| `lg` (1024–1279) | Menu ngang; lưới 3 cột; mục lục bên phải ở trang chi tiết | Sidebar cố định; bảng đầy đủ; editor hai cột |
| `xl` (≥ 1280) | Nội dung rộng tối đa 1120 px, căn giữa | Như `lg`, vùng nội dung rộng hơn |

Không trang nào có thanh cuộn ngang ở mọi breakpoint trong khoảng 360–1920 px (AC1.4.1); khối mã và bảng cuộn trong khung riêng.

## Phạm vi và việc để sau

- Tải font: chỉ nạp các kiểu cần thiết, có `font-display: swap`; chi tiết do Code Generation của U1 chốt cùng với Lighthouse.
- Giá trị màu, họ chữ cụ thể: chốt khi tạo gói token ở Construction, theo ràng buộc tương phản ở trên.
- Kiểm thử hình ảnh: ảnh chụp so sánh `toHaveScreenshot()` theo ma trận trình duyệt ở [Q3], chạy trong `test.yml` (xem `team-practices.md`).

## Assumptions & Open Questions

### Assumptions

- Tên thành phần shadcn/ui, việc dùng `Sonner`, dnd-kit, `react-hook-form` + `zod`, Shiki và thang khoảng cách 4 px là đề xuất của bước này dựa trên quy tắc "UI shadcn/ui"; chưa được chủ site xác nhận riêng. [assumption]
- Hai họ chữ (sans, mono) và thang tỷ lệ chữ chưa chọn cụ thể. [assumption]

### Open questions

- **OQ-DS1** Giá trị màu và họ chữ cụ thể chốt khi tạo gói token (U1 hoặc Unit đầu có giao diện), kèm số đo tương phản.
- **OQ-DS2** Cách đo 80% line coverage cho UI (OQ2 của `requirements.md`) chốt ở Code Generation; không thuộc bước này.

## Sources

- `inception/user-stories/stories.md`
- `inception/requirements-analysis/requirements.md`
- `inception/practices-discovery/team-practices.md`
- `inception/refined-mockups/mockups.md`
- `inception/refined-mockups/interaction-spec.md`
- `docs/ideation/rough-mockups/wireframes.md`
- `docs/03-quy-trinh-ai-dlc.md` (quy tắc dự án "UI shadcn/ui")
- `inception/refined-mockups/refined-mockups-questions.md` ([Q1]–[Q8])
