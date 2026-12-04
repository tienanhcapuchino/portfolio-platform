# Approval & Handoff – Câu hỏi duyệt

Đầu vào: toàn bộ artifact Ideation — `intent-capture/intent-statement.md`, `intent-capture/stakeholder-map.md`, `market-research/competitive-analysis.md`, `feasibility/feasibility-assessment.md`, `feasibility/constraint-register.md`, `feasibility/raid-log.md`, `scope-definition/scope-document.md`, `scope-definition/intent-backlog.md`, `rough-mockups/wireframes.md`. Team Formation được bỏ qua (dự án một người).

## Q1. [Chủ sản phẩm] Đồng thuận về ý định và phạm vi

Bạn là bên liên quan duy nhất có quyền quyết định (stakeholder-map). Phạm vi bản đầu: public song ngữ + admin + dashboard cơ bản + chống bot/rate limit; để sau: tìm kiếm toàn văn, OG, trang Cài đặt, email báo tin nhắn, analytics nâng cao, OpenTelemetry, WCAG đầy đủ.

A. Đồng ý ý định và phạm vi như đã duyệt ở từng bước
B. Muốn điều chỉnh (nói rõ)
C. Not yet defined
X. Other (please specify)

[Answer]: A. Đồng ý ý định và phạm vi như đã duyệt ở từng bước

## Q2. [Chủ sản phẩm] Rủi ro và phát hiện review mang sang Inception

Rủi ro chính: thời gian 8–12 tháng trở lên (R1), cấu hình PostgreSQL host dùng chung Odoo (R2), RustFS còn mới (R3), khối lượng nội dung song ngữ (R4). Các phát hiện review đã chấp nhận là rủi ro: ý nghĩa "ra mắt" khi apex dùng từ bolt đầu, chỉ số backup/UTM chưa đo được, trạng thái bị chặn trên mọi trang, slug song ngữ, thiết lập/khôi phục 2FA, quy ước `utm_campaign`.

A. Chấp nhận các rủi ro; các phát hiện review chuyển thành câu hỏi mở cho Inception (Requirements, Refined Mockups, Domain Design)
B. Muốn xử lý một số phát hiện ngay ở Ideation (nói rõ)
C. Not yet defined
X. Other (please specify)

[Answer]: A. Chấp nhận các rủi ro; các phát hiện review chuyển thành câu hỏi mở cho Inception (Requirements, Refined Mockups, Domain Design)

## Q3. [Chủ sản phẩm] Điểm khác biệt chính trên trang chủ

Ở Market Research bạn để "điểm khác biệt chính" chưa rõ; ở Rough Mockups bạn chọn trang chủ "case study lên trước + khối Site này là hệ thống production".

A. Coi như đã chốt: điểm khác biệt chính là case study có số liệu và chính site là hệ thống production
B. Vẫn để mở, chốt ở Refined Mockups
C. Not yet defined
X. Other (please specify)

[Answer]: A. Coi như đã chốt: điểm khác biệt chính là case study có số liệu và chính site là hệ thống production

## Q4. [Chủ sản phẩm] Cập nhật tài liệu `docs/` theo các quyết định mới

Ideation đã đổi một số điểm so với tài liệu đã chốt: VPS 4 vCPU / 8 GB, dùng PostgreSQL 17 host, song ngữ đầy đủ ở bản đầu, portfolio dùng apex từ bolt đầu, repo private.

A. Để AI cập nhật `docs/vision.md` và `docs/technical-environment.md` ngay ở bước này (bạn xem diff trước khi commit)
B. Tự cập nhật sau
C. Không cập nhật; record AI-DLC là nguồn sự thật
D. Not yet defined
X. Other (please specify)

[Answer]: A. Để AI cập nhật `docs/vision.md` và `docs/technical-environment.md` ngay ở bước này (bạn xem diff trước khi commit)

## Q5. [Chủ sản phẩm] Quyết định đi tiếp

A. Go: chuyển sang Inception (Practices Discovery tiếp theo)
B. No-go: dừng lại để xem xét
C. Not yet defined
X. Other (please specify)

[Answer]: A. Go: chuyển sang Inception (Practices Discovery tiếp theo)

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
