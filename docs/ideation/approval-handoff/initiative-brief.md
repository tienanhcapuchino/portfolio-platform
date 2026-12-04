# Initiative Brief – Portfolio cá nhân cho Senior Backend Dev

Nguồn: `intent-capture/intent-statement.md`, `intent-capture/stakeholder-map.md`, `market-research/competitive-analysis.md`, `feasibility/feasibility-assessment.md`, `feasibility/constraint-register.md`, `scope-definition/scope-document.md`, `scope-definition/intent-backlog.md`, `rough-mockups/wireframes.md`, `approval-handoff-questions.md`. Team Formation bỏ qua vì dự án một người, nên không có team-assessment.

## Ý định và vấn đề

CV PDF/LinkedIn không cho thấy năng lực thiết kế và vận hành hệ thống. Portfolio song ngữ Việt/Anh của Nguyễn Hữu Tiến Anh trên `tienanh2709.id.vn` sẽ gồm CV, case study có số liệu và blog kỹ thuật; bản thân site là một case study đang chạy production; chủ site tự cập nhật qua admin không cần deploy. (intent-statement)

**Tiêu chí thành công:** Lighthouse ≥ 95 (Performance, Accessibility, Best Practices, SEO); nội dung hiện trên public ≤ 10 giây sau khi lưu; biết công ty nào mở link UTM; ≥ 3 case study + 2 blog mỗi ngôn ngữ khi ra mắt; uptime ≥ 99.5% (30 ngày); backup hằng ngày có kiểm tra restore.

## Thị trường

Nhà tuyển dụng trong nước và nước ngoài/remote ngang nhau; portfolio cạnh tranh với LinkedIn/GitHub, blog trên nền tảng có sẵn và portfolio từ template. **Điểm khác biệt đã chốt:** case study có số liệu và chính site là hệ thống production (competitive-analysis; Q3). Source code giữ private.

## Khả thi và rủi ro

Khả thi về kỹ thuật và chi phí trên VPS 4 vCPU / 8 GB dùng chung Odoo, PostgreSQL 17 host, Cloudflare Free, GitHub Actions (feasibility-assessment; constraint-register). Rủi ro đã chấp nhận (Q2):

| Rủi ro | Giảm thiểu |
| --- | --- |
| Thời gian 8–12 tháng trở lên (dưới 5 giờ/tuần) | Bolt nhỏ có kết quả nhìn thấy; ghi chú sau mỗi bolt |
| Cấu hình PostgreSQL host ảnh hưởng Odoo | Database/user riêng; kiểm tra Odoo sau mỗi thay đổi |
| RustFS còn mới | Bản sao R2 bắt buộc; S3 API chuẩn |
| Khối lượng nội dung song ngữ tự viết | Viết song song với các bolt |

## Phạm vi

- **Bản đầu:** 8 trang public song ngữ (EN ở `/`, VI ở `/vi`), trang chính sách riêng tư, admin sau Access + 2FA (Profile, Kinh nghiệm/học vấn, Kỹ năng, Dự án, Blog có lịch xuất bản, Media, Tin nhắn, Dashboard cơ bản), chống bot + rate limit trên mọi trang public, tải CV PDF theo ngôn ngữ, sáng/tối. (scope-document; wireframes)
- **Sau ra mắt:** email báo tin nhắn, tìm kiếm toàn văn, OG tự sinh, trang Cài đặt, analytics nâng cao, OpenTelemetry, WCAG đầy đủ.
- **Không làm:** đa người dùng, đăng ký, bình luận, thương mại điện tử, mobile app.
- **Backlog:** 9 proto-Unit U1–U9 trong 5 bolt, U1 walking skeleton trên domain thật (intent-backlog).

## Hình dung khái niệm

Trang chủ: Hero → Dự án nổi bật có số liệu → "Site này là hệ thống production" → Kinh nghiệm → Kỹ năng → Bài mới → Liên hệ. Admin: sidebar + bảng dữ liệu + trình sửa song ngữ hai tab (wireframes, user-flow).

## Đội

Một người (chủ site) kiêm product, architect, developer; AI (Claude Code + AI-DLC) đảm nhận các vai còn lại; chủ site duyệt ở mọi gate (stakeholder-map).

## Câu hỏi mở chuyển sang Inception

- Ý nghĩa "ra mắt" khi apex dùng từ bolt đầu (site có công khai trước khi đủ nội dung không).
- Chỉ số backup và UTM đo được dạng pass/fail; quy ước `utm_campaign`.
- Trạng thái bị chặn/vượt giới hạn dùng chung cho mọi trang public.
- Slug dùng chung hay riêng từng ngôn ngữ.
- Thiết lập 2FA lần đầu, khôi phục khi mất thiết bị, phiên hết hạn khi đang sửa.
- Cách `cloudflared` tới container (bind localhost hay container riêng).

## Khuyến nghị

**Go** — chuyển sang Inception, bắt đầu từ Practices Discovery. (Q5)

## Assumptions & Open Questions

- Các câu hỏi mở ở mục trên được trả lời trong Inception; chưa có câu trả lời nào được coi là đã chốt.
