# Scope Document – Portfolio cá nhân

Đầu vào: `ideation/intent-capture/intent-statement.md` (mục tiêu, tiêu chí thành công), `ideation/feasibility/feasibility-assessment.md` (rủi ro thời gian, điểm tích hợp), `ideation/feasibility/constraint-register.md` (ràng buộc), `scope-definition-questions.md` (Q1–Q5).

## Mục tiêu của bản đầu

Ra mắt một portfolio song ngữ Việt/Anh đầy đủ, chủ site tự cập nhật nội dung qua admin, đạt các tiêu chí thành công trong intent-statement.md: Lighthouse ≥ 95, nội dung hiện trên trang public ≤ 10 giây sau khi lưu, biết công ty nào đã mở link UTM, ≥ 3 case study + 2 blog mỗi ngôn ngữ, uptime ≥ 99.5%, backup hằng ngày có kiểm tra restore.

## Trong phạm vi (bản đầu)

**Người xem (public):**

- Trang chủ, danh sách và chi tiết case study, danh sách và chi tiết blog, trang CV có nút tải PDF, trang liên hệ có chống spam, RSS, sitemap, robots. (Q1)
- Toàn bộ trang và nội dung có tiếng Việt và tiếng Anh ngay từ bolt đầu. (Q3; intent-statement)
- Trang chính sách riêng tư song ngữ. (constraint-register C-R1)
- Lịch xuất bản bài blog. (Q4: không chọn để sau)

**Chủ site (admin, sau hai lớp bảo vệ):**

- Đăng nhập có xác thực hai bước, đứng sau Cloudflare Access. (Q1)
- Quản lý Profile, Kinh nghiệm & học vấn (có kéo thả sắp xếp), Kỹ năng, Dự án (case study), Blog (editor Markdown/MDX có preview), Media, Tin nhắn liên hệ. (Q1, Q4)
- Dashboard cơ bản: lượt xem, trang/bài xem nhiều, lượt tải CV, UTM theo công ty. (Q2)

**Vận hành:**

- Chạy trên VPS dùng chung, qua Cloudflare Tunnel, dùng domain `tienanh2709.id.vn` từ bolt đầu. (intent-statement; feasibility-assessment)
- Backup database và media hằng ngày ra ngoài VPS, có kiểm tra restore; theo dõi uptime từ ngoài VPS. (intent-statement; constraint-register C-T10)

## Ngoài bản đầu

| Hạng mục | Phân loại | Nguồn |
| --- | --- | --- |
| Tìm kiếm toàn văn trong blog | Để sau ra mắt (Could) | Q4 |
| Ảnh OG tự sinh từng bài, trang Cài đặt trong admin | Để sau ra mắt (Could) | Q4 |
| Email báo tin nhắn liên hệ mới | Để sau ra mắt (Should) | Q5 |
| Dashboard analytics nâng cao | Để sau | Q1; Q2 |
| OpenTelemetry + Grafana | Để sau | Q1 |
| Đăng lại blog lên nền tảng khác | Quyết định sau ra mắt | competitive-analysis.md (market research Q5) |
| Đa người dùng, đăng ký, bình luận, thương mại điện tử, ứng dụng di động | Won't (ngoài phạm vi) | Q1; intent-statement |

## Ràng buộc chi phối phạm vi

- Một người, dưới 5 giờ/tuần, không hạn cứng; chấp nhận thời gian dài (feasibility-assessment; constraint-register C-O1, C-O2).
- Không AWS; không ảnh hưởng Odoo `odoo-school`; PostgreSQL 17 host dùng chung (constraint-register C-T1, C-O4, C-T6).

## Trình tự

Ưu tiên theo phụ thuộc, Unit đầu là walking skeleton chạy được end-to-end trên domain thật; 5 bolt theo `intent-backlog.md`. (Q1)

## Value stream

```mermaid
flowchart LR
    A["Chủ site viết nội dung song ngữ trong admin"] --> B["Lưu, trang public cập nhật trong 10 giây"]
    B --> C["Gửi CV kèm link UTM theo công ty"]
    C --> D["Recruiter / Tech lead đọc CV, case study, blog"]
    D --> E["Dashboard cho biết công ty nào đã xem, tải CV"]
    D --> F["Gửi tin nhắn liên hệ"]
```

<!-- Text fallback: Chủ site viết nội dung song ngữ trong admin, lưu và trang public cập nhật trong 10 giây; gửi CV kèm link UTM theo công ty; recruiter hoặc tech lead đọc CV, case study, blog; dashboard cho biết công ty nào đã xem và tải CV; người xem có thể gửi tin nhắn liên hệ. -->

## Assumptions & Open Questions

- Điểm khác biệt chính trên trang chủ chưa chốt (competitive-analysis.md); cần chốt trước Rough Mockups.
