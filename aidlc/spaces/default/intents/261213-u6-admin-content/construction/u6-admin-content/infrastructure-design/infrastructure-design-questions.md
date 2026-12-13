# Câu hỏi Infrastructure Design – U6 Admin Content

Đầu vào: các tài liệu `nfr-design/`, `deploy/docker-compose.yml`, `deploy/admin/nginx.conf`, `apps/web/src/proxy.ts`. U6 không thêm dịch vụ; hạ tầng là Docker Compose, Cloudflare Tunnel và Access, GitHub Actions, không dùng AWS. Hai điều còn cần bạn chọn.

## Q1. [Tài nguyên] Giới hạn bộ nhớ của container `api` (hiện 448 MiB)?

Lý do hỏi: Markdig và tối đa 5 yêu cầu xem trước hoặc lưu cùng lúc (mỗi yêu cầu có thể giữ vài chục MiB khi nội dung 1 MiB) là điểm tiêu thụ bộ nhớ mới; VPS dùng chung với Odoo.

A. Giữ 448 MiB, đo khi Build and Test; chỉ nâng khi đo cho thấy vượt 80%
B. Nâng ngay lên 640 MiB để có dư địa, và kiểm tra tổng bộ nhớ VPS còn đủ cho Odoo trước khi deploy
X. Other (please specify)

[Answer]: B

## Q2. [Quan sát] CSP báo vi phạm về đâu?

Lý do hỏi: cần thấy vi phạm để biết CSP bắt buộc có làm vỡ trang không (Q1 của NFR Design); admin và web ở hai tên miền khác nhau.

A. Một tuyến báo cáo trên web nhận vi phạm của cả hai bên, ghi sự kiện mức thông tin vào Seq, có giới hạn kích thước và tần suất; không lưu nội dung trang
B. Mỗi bên báo về tuyến riêng của chính nó (web ở web, admin ở API): hai tuyến cần giữ, nhưng không phụ thuộc chéo tên miền
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Nâng giới hạn bộ nhớ của container `api` từ 448 MiB lên 640 MiB ngay; trước khi deploy kiểm tra tổng bộ nhớ VPS còn đủ cho Odoo `odoo-school`.
- Q2: Một tuyến báo cáo CSP trên web nhận vi phạm của cả web và admin, ghi sự kiện mức thông tin vào Seq, có giới hạn kích thước và tần suất, không lưu nội dung trang.
- Mọi thứ khác không đổi: không dịch vụ mới, không publish port, không bí mật mới, không AWS; migration cộng thêm do `migrator` chạy; quy trình `ci.yml`, `test.yml`, `deploy.yml`, `rollback.yml` hiện có thêm các bước kiểm tra của U6.

- Looks correct
- Request changes

[Answer]: Looks correct
