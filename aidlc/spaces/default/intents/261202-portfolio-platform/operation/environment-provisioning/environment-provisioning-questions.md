# Environment Provisioning – câu hỏi

Đầu vào đã đọc: `infrastructure-specification.md` và `cicd-pipeline.md` của U1 (`docs/construction/u1-skeleton/infrastructure-design/`), `cd-config.md` của stage Deployment Pipeline, `deploy/README.md` mục 3, runbook Cloudflare/VPS. Mẫu câu hỏi của framework nói về VPC, subnet, Secrets Manager, cross-account: đó là AWS nên bị loại (`project.md` Forbidden); phần tương đương của dự án này được ghi ở Q1.

## Q1. What your documents already answer

- "Môi trường" cần provision: chỉ một production là VPS Ubuntu dùng chung với Odoo (Docker Compose tại `/opt/portfolio`), tunnel `portfolio` và các ứng dụng Cloudflare Access, GitHub Environment `production`, database `portfolio` trên PostgreSQL 17 của host (`infrastructure-specification.md`).
- Tương đương VPC, subnet, security group: mạng bridge `portfolio` 172.30.0.0/24 với IP cố định, UFW chỉ cho `.11`, `.12`, `.13` tới địa chỉ bridge cổng 5432, `pg_hba.conf` cho phép/`reject` theo user `portfolio`.
- Tương đương Secrets Manager/Parameter Store: secret của GitHub Environment `production` (SSH, service token Access) và `shared/.env`, `shared/.env.cloudflared` quyền 600 trên VPS.
- Kết nối cross-account/cross-VPC: không có.
- Cách làm: IaC là file Compose và script trong repo; route Cloudflare, Access và cấu hình host làm theo checklist `deploy/README.md` mục 3.1–3.5.

- A. All correct
- B. Some need changing (say which and how)
- X. Other (please specify)

[Answer]: A

## Q2. [Hạ tầng] Stage này làm đến đâu?

Các bước provision đều chạm VPS dùng chung với Odoo, Cloudflare hoặc GitHub của bạn; tôi không thể tự làm và quy tắc dự án cấm đụng `odoo-school`.

- A. Chỉ lập danh mục môi trường (cái gì phải có, ở đâu, trạng thái) và báo cáo kiểm chứng ghi rõ cái gì đã kiểm được, cái gì chờ bạn. Bạn tự làm các bước trên VPS/Cloudflare/GitHub sau.
- B. Như A, nhưng tôi đưa từng lệnh kiểm chỉ đọc cho bạn chạy trên VPS và dán kết quả; tôi ghi kết quả vào báo cáo.
- X. Other (please specify)

[Answer]: A

## Q3. [Hạ tầng] Hiện đã làm được những gì? (chọn tất cả đúng)

- A. Chưa làm gì trong checklist mục 3
- B. User `deploy` và SSH qua Cloudflare Access (service token)
- C. GitHub Environment `production` với secret và người duyệt
- D. Tunnel `portfolio`, `shared/.env`, `shared/.env.cloudflared`
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
