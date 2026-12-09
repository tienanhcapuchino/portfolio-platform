# Deployment Execution – câu hỏi

Ngữ cảnh: site đã chạy production từ 08/12/2026 (`https://tienanh2709.id.vn`), qua `deploy.yml` mode `prepare` rồi `deploy`. Các câu dưới đây xác nhận kết quả thật để ghi vào nhật ký.

## Q1. [Vận hành] Các kiểm tra trước deploy đã đạt chưa?
Gồm: `verify.ps1` xanh, `test.yml` xanh (unit, e2e, Lighthouse), Trivy sạch (có `.trivyignore` đến 22/12/2026), phép thử cách ly PostgreSQL đạt, `seq` và `cloudflared` healthy.

- A. Đã đạt hết, deploy thành công
- B. Đạt nhưng còn việc phải theo dõi (nêu rõ)
- C. Chưa đạt
- X. Other (please specify)

[Answer]: A. Đã đạt hết, deploy thành công

## Q2. [Cơ sở dữ liệu] Migration đã chạy và kiểm chưa?
Migrator đã chạy trong lần deploy; database `portfolio` có bảng nhưng chưa có nội dung (nạp bằng `seed-cv` sau).

- A. Migration đã chạy thành công, tương thích ngược để rollback được
- B. Có vấn đề với migration (nêu rõ)
- X. Other (please specify)

[Answer]: X. Migration chỉ mới chạy thành công; chưa kiểm khi có thay đổi database tiếp theo và chưa thử rollback trên schema mới

## Q3. [Vận hành] Các dịch vụ phụ thuộc có khỏe không?
Gồm: PostgreSQL 17 của host (role `portfolio`), Seq, tunnel `portfolio`, và Odoo `odoo-school` vẫn chạy bình thường.

- A. Tất cả khỏe, Odoo không bị ảnh hưởng
- B. Có dịch vụ lỗi hoặc Odoo bị ảnh hưởng (nêu rõ)
- X. Other (please specify)

[Answer]: A. Tất cả khỏe, Odoo không bị ảnh hưởng

## Q4. [Vận hành] Khung giờ deploy và kết quả smoke test thế nào?
Một môi trường production duy nhất, deploy tay có duyệt; smoke gồm `/health/ready`, trang chủ, `www` 301 về apex.

- A. Deploy ngày 08/12/2026 không có khung giờ cố định; smoke đạt (200, 200, 301)
- B. Smoke có lỗi hoặc phải restore (nêu rõ)
- X. Other (please specify)

[Answer]: A. Deploy ngày 08/12/2026 không có khung giờ cố định; smoke đạt (200, 200, 301)

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
