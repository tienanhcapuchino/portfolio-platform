# Unit of Work Story Map – Giao diện public site

Không có `stories.md` trong plan này nên mỗi hàng khóa theo `FR{n}.{m}` của `requirements.md`. Cột Units ghi Unit ID và thư mục; nhiều Unit cách nhau bằng `;`.

| ID | Units | Ghi chú |
|---|---|---|
| FR1.1 | U1 u1-theme-dock-hero | Hero: avatar, tên, tagline, nút |
| FR1.2 | U2 u2-home-and-cards | Thanh số liệu |
| FR1.3 | U2 u2-home-and-cards | Khối production |
| FR1.4 | U2 u2-home-and-cards | Dự án nổi bật |
| FR1.5 | U2 u2-home-and-cards | Timeline |
| FR1.6 | U2 u2-home-and-cards | Nhóm kỹ năng |
| FR2.1 | U3 u3-pages-and-states | Danh sách dự án và bộ lọc |
| FR2.2 | U3 u3-pages-and-states | Chi tiết dự án |
| FR2.3 | U2 u2-home-and-cards | Thẻ dự án (ProjectCard) |
| FR3.1 | U1 u1-theme-dock-hero | Dock nổi |
| FR3.2 | U1 u1-theme-dock-hero | Mục trong dock |
| FR3.3 | U1 u1-theme-dock-hero | Footer |
| FR3.4 | U1 u1-theme-dock-hero | Nút sáng/tối, chuyển ngôn ngữ |
| FR3.5 | U1 u1-theme-dock-hero | Liên kết bỏ qua tới nội dung |
| FR3.6 | U3 u3-pages-and-states | Ba ca lỗi/404 |
| FR4.1 | U3 u3-pages-and-states | Trang CV |
| FR4.2 | U3 u3-pages-and-states | Chính sách riêng tư |
| FR5.1 | U1 u1-theme-dock-hero; U2 u2-home-and-cards | Class `.reveal` ở U1, áp dụng cho khối trang chủ ở U2 |
| FR5.2 | U1 u1-theme-dock-hero | Dock tự ẩn |
| FR5.3 | U1 u1-theme-dock-hero | Nền lưới chấm |
| FR6.1 | U1 u1-theme-dock-hero; U2 u2-home-and-cards; U3 u3-pages-and-states | Mỗi Unit xử lý trạng thái thiếu dữ liệu của màn hình mình |
| FR6.2 | U1 u1-theme-dock-hero; U2 u2-home-and-cards; U3 u3-pages-and-states | Văn bản dài không làm vỡ bố cục, ở từng màn hình |
| FR7.1 | U1 u1-theme-dock-hero | Nền trung tính và màu nhấn xanh dương |
| FR7.2 | U1 u1-theme-dock-hero | Màu chỉ áp dụng cho `apps/web` |

Quy ước: khi một hàng nêu nhiều Unit, `target` của ID đó trong `traceability.json` là Unit sở hữu, tức Unit đầu tiên trong cột Units (FR5.1, FR6.1 và FR6.2 có target U1); các Unit còn lại cùng thực hiện phần của mình và kiểm trong test của Unit đó. [R-01]

## Cross-cutting

Các NFR không có hàng riêng ở đây (không phải ID của phần liệt kê): NFR1 (Lighthouse), NFR2 (bố cục), NFR3 (truy cập), NFR5 (không hồi quy) và NFR6 (ảnh chụp) áp dụng cho cả ba Unit; NFR4 (CSP) áp dụng chủ yếu cho U1 (script tự ẩn); NFR7 (không JavaScript) áp dụng cho U1. Lighthouse và độ phủ tổng được xác nhận ở Build and Test.

## Thứ tự trong từng Unit

- U1: lớp màu `web-theme.css` → MediaPlaceholder và `.reveal` → FloatingDock và DockAutoHide → SiteFooter → Hero. Viết test từng tầng ngay sau khi tầng đó xong (test-after theo từng tầng).
- U2: ProjectCard → MetricsStrip và ProductionSystem → FeaturedProjects → ExperienceTimeline → SkillGroups.
- U3: ProjectPages (danh sách, chi tiết) và TagFilter → CV và Chính sách riêng tư → ErrorPages.

## Coverage verification

Cả 24 ID FR có đúng một hàng và đều có Unit; cả ba Unit đều có hàng.

## Sources

- Requirements: `requirements.md` (FR1.1–FR7.2) ở `inception/requirements-analysis/`.
- Components: `components.md` ở `inception/domain-design/`.
- [Q1] [Q2] [Q3] trong `units-generation-questions.md`.
- [scope] Workflow-selected scope: feature.

## Assumptions & Open Questions

None.
