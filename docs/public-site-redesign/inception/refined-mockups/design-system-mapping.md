# Design System Mapping – Giao diện public site

Ánh xạ phong cách mới vào hệ token hiện có (`@portfolio/design-tokens`, biến `--pf-*`). Gói token giữ nguyên để admin không đổi; `apps/web` ghi đè biến cần thiết. [Q4]

## Cách áp dụng

Một khối ghi đè trong `apps/web/src/app/globals.css` (hoặc tệp CSS riêng của web) đặt lại các biến `--pf-*` dưới `:root` và dưới cơ chế tối hiện có (`prefers-color-scheme: dark` và lớp chọn chế độ), không sửa `packages/design-tokens`. Giá trị dưới đây là điểm xuất phát; tương phản được đo lại ở Code Generation và chỉnh nếu không đạt. [NFR3]

## Màu

| Biến `--pf-*` | Sáng | Tối | Ghi chú |
|---|---|---|---|
| `background` | `#fafafa` | `#0a0a0a` | nền trung tính [FR7.1] |
| `foreground` | `#0a0a0a` | `#fafafa` | chữ chính |
| `card` | `#ffffff` | `#141414` | thẻ, dock |
| `muted` | `#f4f4f5` | `#1c1c1e` | nền chip, khung giữ chỗ |
| `muted-foreground` | `#52525b` | `#a1a1aa` | chữ phụ, đạt ≥ 4.5:1 trên nền |
| `border` | `#e4e4e7` | `#27272a` | viền mảnh 1 px |
| `primary` | `#1d4ed8` | `#60a5fa` | màu nhấn xanh dương duy nhất [Q7 của Requirements] |
| `primary-foreground` | `#ffffff` | `#0a0a0a` | chữ trên nút chính |
| `accent` | `#1e40af` | `#93c5fd` | hover/viền nhấn |
| `focus-ring` | `#1d4ed8` | `#93c5fd` | vòng focus 2 px, cách 2 px |
| `accent-foreground` | `#ffffff` | `#0a0a0a` | chữ trên nền `accent` |
| `secondary` / `secondary-foreground` | `#f4f4f5` / `#0a0a0a` | `#1c1c1e` / `#fafafa` | nút phụ, giống `muted` |
| `input` | `#71717a` | `#8a8a93` | viền ô nhập, thành phần giao diện ≥ 3:1 |
| `primary-soft` (biến mới, chỉ trong web) | `#eff6ff` | `#172554` | nền nhạt màu nhấn: chip lọc đã chọn, khung giữ chỗ gradient (từ `primary-soft` sang `muted`) |
| `radius-pill` (biến mới, chỉ trong web) | `9999px` | `9999px` | dock, chip |

Thứ tự ưu tiên chế độ màu giữ như hiện tại: khối ghi đè phải lặp đủ ba chỗ của tokens.css (`:root`, `@media (prefers-color-scheme: dark)` và `.dark`/`.light` theo lựa chọn người dùng) để lựa chọn thủ công thắng hệ điều hành. Tiêu chí: admin không đổi (ảnh chụp trang admin hoặc kiểm `git diff packages/design-tokens` rỗng và `apps/admin` không đổi). [R-09]

Biến `success` và `danger` giữ giá trị hiện có. Màu nhấn dùng cho: nút chính, liên kết, chấm timeline, trạng thái chọn của chip, mục hiện tại trong dock, vòng focus. Không dùng làm nền cả khối lớn.

## Kiểu chữ, khoảng cách, bo góc, bóng

| Hạng mục | Quyết định |
|---|---|
| Phông | Giữ `--pf-font-sans` (Geist, tự host) cho mọi chữ; `--pf-font-mono` cho số liệu. Không dùng phông serif của token hiện có trên web. Không tải phông từ ngoài. [NFR4] |
| Cỡ chữ | h1 hero 32 px (360) tới 56 px (1280) dùng `clamp`; h2 24–32 px; thân 16 px; độ cao dòng 1.6 |
| Khoảng cách | Dùng thang `--pf-space-*`; khoảng cách giữa các khối chính 64–96 px |
| Bo góc | Thẻ `--pf-radius-xl`; nút và chip `--pf-radius-md`; dock và chip lọc dạng viên thuốc (bo tối đa) |
| Bóng/viền | Thẻ viền 1 px `border` và bóng `--pf-shadow-sm`; dock dùng `--pf-shadow-md` |

## Ánh xạ thành phần

| Thành phần hiện có | Thay đổi |
|---|---|
| `SiteHeader` + `SiteNav` | Thay bằng dock nổi dùng `navItems` giữ nguyên; dock lọc bỏ mục Blog khi render vì chưa có route (test hiện có không đổi); nhãn `nav` giữ qua `aria-label` [R-01] |
| `app/not-found.tsx` gốc | Restyle, không có dock/footer (ngoài layout locale) [R-04] |
| `ThemeToggle`, `LanguageSwitch` | Giữ hành vi; chuyển vào dock, kích thước ≥ 44 px |
| `SkipLink` | Giữ ở đầu mọi trang |
| `SiteFooter` | Restyle, giữ liên kết Chính sách riêng tư |
| `Hero` (HomeSections) | Thêm ảnh tròn/chữ cái đầu và nền lưới chấm; giữ nút hiện có |
| `MetricsStrip`, `ProductionSystem`, `FeaturedProjects`, `ExperienceTimeline`, `SkillGroups` | Restyle; không đổi dữ liệu |
| `ProjectCard` | Thêm khung giữ chỗ ảnh bìa; tag hiện ở mọi nơi dùng thẻ; số liệu tối đa 3 |
| `TagFilter` | Chip viên thuốc có dấu tích khi chọn; hành vi giữ nguyên |
| `ErrorPage`, `not-found` | Dùng cùng phong cách |
| Markdown renderer | Restyle tiêu đề, khối mã, liên kết trong cột đọc hẹp |

## Hiệu ứng (CSS thuần) [FR5]

- Blur-fade: `@keyframes` với `opacity` và `filter: blur()` kết hợp `animation-timeline: view()` trong `@supports`; ngoài `@supports` nội dung hiện ngay. Trong `prefers-reduced-motion: reduce` không có animation.
- Nền lưới chấm: `radial-gradient` lặp, che bằng `mask-image` mờ dần; không dùng ảnh.
- Dock tự ẩn: một đoạn script nhỏ có nonce đổi thuộc tính `data-hidden` theo hướng cuộn; xem `interaction-spec.md`.

## Sources

- [Q4] Ghi đè `--pf-*` chỉ trong `apps/web`.
- [Q2] Nền lưới chấm mờ.
- [Q6] Điểm ngắt và độ rộng nội dung.
- [desc] Initial description: làm lại public site kiểu Magic UI.
- [Q3] Khung giữ chỗ gradient nhạt theo màu nhấn.

## Assumptions & Open Questions

None.
