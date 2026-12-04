# Câu hỏi Infrastructure Design – u1-skeleton

## Q1. [Vận hành] Cloudflare Tunnel đi vào container portfolio bằng cách nào?

Trên VPS, `cloudflared` đang chạy dạng systemd service trên host và phục vụ Odoo cùng site cũ. Portfolio không publish port, nên tunnel cần một đường khác để tới container.

A. Tạo tunnel mới `portfolio`, `cloudflared` chạy trong container cùng mạng Compose của portfolio; tunnel cũ và Odoo giữ nguyên; route apex được chuyển sang tunnel mới ở lần deploy thật đầu tiên (đề xuất)
B. Giữ `cloudflared` trên host và tunnel cũ; mạng portfolio dùng subnet và IP cố định, route trỏ thẳng tới IP container
X. Other (please specify)

[Answer]: A

## Q2. [Vận hành] Container nối tới PostgreSQL của host trên VPS bằng đường nào?

PostgreSQL này đang phục vụ Odoo. Đường TCP qua Docker bridge có thể đòi khởi động lại PostgreSQL một lần nếu nó chưa nghe trên địa chỉ bridge (runbook còn để ngỏ việc này).

A. TCP qua Docker bridge như runbook, giống máy dev và E2E; chấp nhận một lần khởi động lại PostgreSQL (Odoo gián đoạn ngắn) vào lúc bạn chọn, nếu cần
B. Mount Unix socket của PostgreSQL vào api và migrator; chỉ cần reload, không khởi động lại, không đổi tường lửa; khác với máy dev và E2E
X. Other (please specify)

[Answer]: A

## Q3. [Vận hành] Giám sát uptime ngoài VPS kiểm tra readiness bằng cách nào?

API không có hostname công khai riêng. Tài liệu kỹ thuật muốn giám sát trang chủ và `/health/ready`.

A. Route đúng một đường dẫn `/health/ready` trên host public tới api; phản hồi chỉ có trạng thái (đề xuất)
B. Không mở đường dẫn nào; giám sát trang chủ tìm chữ "operational", smoke khi deploy chạy bên trong mạng của VPS
X. Other (please specify)

[Answer]: A

## Q4. [Phát triển] Repository GitHub để công khai hay riêng tư?

Quy trình đã chốt yêu cầu `main` có branch protection bắt buộc `ci.yml` xanh. Với GitHub Free, repository riêng tư không bật được branch protection.

A. Công khai: có branch protection, Actions và GHCR miễn phí (đề xuất)
B. Riêng tư, dùng gói trả phí để có branch protection
C. Riêng tư, gói miễn phí; tự giữ kỷ luật chỉ merge khi `ci.yml` xanh
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: tunnel Cloudflare mới `portfolio`, `cloudflared` chạy trong container; tunnel cũ và Odoo giữ nguyên; route apex chuyển ở lần deploy thật đầu tiên.
- Q2: container nối PostgreSQL của host qua TCP trên Docker bridge; chấp nhận một lần khởi động lại PostgreSQL vào lúc bạn chọn, nếu cần.
- Q3: mở đúng một đường dẫn `/health/ready` trên host public cho giám sát uptime.
- Q4: repository GitHub công khai.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
