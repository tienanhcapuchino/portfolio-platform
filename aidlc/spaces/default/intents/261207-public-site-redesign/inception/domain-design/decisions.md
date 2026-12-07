# Architecture Decision Records – Giao diện public site

## ADR-001: Tách script tự ẩn khỏi FloatingDock

- **Context** — Dock cần tự ẩn khi cuộn (FR5.2) nhưng phải dùng được khi JavaScript không chạy (NFR7) và không nới CSP (NFR4).
- **Decision** — `FloatingDock` là server component chứa điều hướng; `DockAutoHide` là script nhỏ có nonce chỉ đặt `data-hidden`. [Q1]
- **Consequences** — Điều hướng không phụ thuộc hydrate; tốn thêm một khối nhỏ và một ca test (`data-hidden`, `inert`).
- **Alternatives Rejected** — Một client component duy nhất làm cả điều hướng và tự ẩn: đơn giản hơn nhưng điều hướng phụ thuộc JavaScript hydrate.

## ADR-002: Blur-fade chỉ là CSS

- **Context** — Hiệu ứng phải nhẹ, không thư viện, tắt khi giảm chuyển động (FR5.1, NFR1).
- **Decision** — Class `.reveal` trong stylesheet web, không component React. [Q2]
- **Consequences** — Không thêm JavaScript hay lớp component; khối chưa vào khung nhìn có `opacity: 0` nên test hình ảnh chạy với `reducedMotion: 'reduce'`.
- **Alternatives Rejected** — Component `BlurFade` bọc từng khối: tiện dùng lại nhưng thêm lớp component và có thể kéo theo JavaScript.

## ADR-003: Lớp màu riêng trong web-theme.css

- **Context** — Gói `@portfolio/design-tokens` dùng chung với admin; đổi màu nhấn không được làm đổi admin (FR7.2).
- **Decision** — Tệp `web-theme.css` trong `apps/web`, nạp sau gói token, ghi đè `--pf-*` ở cả ba chỗ (`:root`, dark theo hệ điều hành, `.dark`/`.light`). [Q3]
- **Consequences** — Gói token và admin không đổi; phải giữ ba chỗ ghi đè đồng bộ.
- **Alternatives Rejected** — Đặt trong `globals.css`: ít tệp hơn nhưng trộn với CSS bố cục, khó thấy phạm vi ghi đè.

## ADR-004: MediaPlaceholder dùng chung

- **Context** — Avatar ở hero và ảnh bìa ở thẻ cùng cần xử lý thiếu ảnh và ảnh lỗi (FR6.1).
- **Decision** — Một khối `MediaPlaceholder` cho cả hai. [Q4]
- **Consequences** — Một chỗ sửa; khối nhận hai chế độ (avatar tròn, ảnh bìa 16:9).
- **Alternatives Rejected** — Viết riêng trong Hero và `ProjectCard`: không thêm khối nhưng lặp logic và dễ lệch nhau.

## ADR-005: Ba ca lỗi/404 có cấu trúc khác nhau

- **Context** — `app/not-found.tsx` gốc nằm ngoài layout locale nên không có dock hay footer, trong khi `[locale]/not-found.tsx` và `error.tsx` có.
- **Decision** — `ErrorPages` giữ ba ca; 404 gốc chỉ có h1, mô tả và liên kết về trang chủ, không thêm dock độc lập.
- **Consequences** — Một ngoại lệ có chủ ý của yêu cầu landmark (đã ghi ở A2 và được chủ dự án xác nhận khi duyệt Refined Mockups); không thêm dock thứ hai ngoài layout.
- **Alternatives Rejected** — Thêm dock độc lập vào 404 gốc: đúng yêu cầu hơn nhưng nhân đôi mã dock và cần ngôn ngữ mặc định cho trang không có locale.

## Sources

- [Q1] [Q2] [Q3] [Q4] trong `domain-design-questions.md`.
- [scope] Workflow-selected scope: feature.

## Assumptions & Open Questions

None.
