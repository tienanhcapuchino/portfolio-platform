# Feasibility Assessment – Portfolio cá nhân

Đầu vào: `ideation/intent-capture/intent-statement.md` (mục tiêu, tiêu chí thành công, phạm vi bản đầu), `ideation/market-research/competitive-analysis.md`, `ideation/market-research/market-trends.md`, `ideation/market-research/build-vs-buy.md`, và `feasibility-questions.md` (Q1–Q10).

## Kết luận

**Khả thi về kỹ thuật và chi phí. Rủi ro chính là thời gian**, không phải công nghệ: dưới 5 giờ/tuần (Q7) cho cả nền tảng và 10 bài nội dung song ngữ tự viết (Q8) dẫn tới thời gian ước tính 8–12 tháng trở lên; chủ site đã chấp nhận điều này và giữ nguyên tiêu chí ra mắt (Q10).

| Khía cạnh | Đánh giá | Ghi chú |
| --- | --- | --- |
| Kỹ thuật | Khả thi | Stack đã chốt, chủ site thành thạo cả .NET lẫn React/Next.js (Q6) |
| Tài nguyên VPS | Khả thi | VPS thực tế 4 vCPU / 8 GB (Q2), gấp đôi RAM so với giả định trong vision.md |
| Chi phí | Khả thi | Gói miễn phí Cloudflare, GitHub Actions/GHCR; chỉ trả VPS và domain (build-vs-buy.md) |
| Tích hợp với hệ thống sẵn có | Khả thi, cần cẩn trọng | Dùng chung PostgreSQL 17 host và tunnel với Odoo (Q3, Q9) |
| Tuân thủ | Khả thi | Trang chính sách riêng tư song ngữ (Q4); NDA xét từng case study (Q5) |
| Thời gian | Rủi ro cao, đã chấp nhận | 150–250 giờ ước tính ở nhịp dưới 5 giờ/tuần (Q7, Q10) |

## Phân tích tài nguyên

- Portfolio thêm khoảng 7–8 container (web, admin, api, Umami, Seq, RustFS, có thể cloudflared) bên cạnh Odoo, Nginx host và PostgreSQL host (Q1). Không còn container PostgreSQL riêng vì dùng PostgreSQL host (Q3).
- Với 8 GB RAM (Q2), rủi ro thiếu RAM nêu trong build-vs-buy.md giảm từ trung bình xuống thấp. Vẫn nên đặt giới hạn RAM từng container để một dịch vụ không làm ảnh hưởng Odoo. [assumption]

## Điểm tích hợp nhạy cảm

| Điểm | Vì sao nhạy cảm | Hướng xử lý cần thiết kế |
| --- | --- | --- |
| PostgreSQL host dùng chung với Odoo | Container cần kết nối được vào host; runbook ghi cần mở PostgreSQL cho Docker bridge, `pg_hba`, rule UFW riêng; sai cấu hình có thể làm gián đoạn Odoo | Database và user riêng, quyền tối thiểu; thay đổi cấu hình host phải kiểm tra lại Odoo (02-runbook-cloudflare-vps.md, Bước 5–6) |
| Backup PostgreSQL | Backup portfolio không được khóa hay làm chậm database Odoo | Chỉ dump database của portfolio |
| `cloudflared` đang chạy dạng systemd trên host | Container không publish port, nên host connector không tự tới được container | Chốt ở Infrastructure Design: bind `127.0.0.1` cho từng container, hoặc chuyển sang container `cloudflared` (01-guideline-ky-thuat.md, mục 10) |
| Apex `tienanh2709.id.vn` | Đang trỏ Nginx host phục vụ site cũ không dùng; portfolio lấy apex từ bolt đầu (intent-statement) | Đổi route tunnel cho apex và `www`, giữ nguyên route Odoo |

## Sai lệch so với tài liệu đã chốt

| Tài liệu ghi | Thực tế đã xác nhận | Nguồn |
| --- | --- | --- |
| VPS 2 vCPU / 4 GB (vision.md) | 4 vCPU / 8 GB | Q2 |
| Container `postgres:17` riêng (01-guideline-ky-thuat.md, mục 10) | PostgreSQL 17 trên host, database riêng | Q3, Q9 |

Các tài liệu trong `docs/` chưa được cập nhật theo hai điểm này; đề xuất cập nhật khi chủ site commit.

## Assumptions & Open Questions

- Giới hạn RAM từng container vẫn cần dù VPS có 8 GB, để bảo vệ Odoo. [assumption]
- Ước tính 150–250 giờ là ước lượng thô cho một người, chưa có số liệu thực; sẽ hiệu chỉnh ở Delivery Planning. [assumption]
- Cách `cloudflared` tới các container (bind localhost hay container riêng) chưa chốt; quyết định ở Infrastructure Design.
