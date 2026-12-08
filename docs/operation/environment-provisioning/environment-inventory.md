# Danh mục môi trường – Environment Provisioning

Đầu vào: `infrastructure-specification.md` của U1 (bản duyệt trong `docs/construction/u1-skeleton/infrastructure-design/`), `cd-config.md` của stage Deployment Pipeline, `deploy/README.md` mục 3, [Q1]–[Q3] trong `environment-provisioning-questions.md`. Phạm vi [Q2]: chỉ lập danh mục; chủ dự án tự thực hiện các bước trên VPS, Cloudflare, GitHub. Trạng thái hiện tại [Q3]: chưa làm mục nào của checklist `deploy/README.md` mục 3. Dịch vụ AWS không dùng (`project.md` Forbidden).

## Môi trường

Chỉ có một môi trường production. Máy dev (Windows, Docker Desktop) và runner GitHub (E2E) là nơi test, không phải môi trường deploy.

## Danh mục tài nguyên production

| # | Tài nguyên | Nơi | Cấu hình lấy từ | Người làm | Trạng thái |
|---|---|---|---|---|---|
| 1 | User `deploy`, khóa SSH, `/opt/portfolio` thuộc `deploy` (thư mục `shared/`) | VPS | `deploy/README.md` 3.1 | Chủ dự án | Chưa tạo |
| 2 | Ứng dụng Access cho SSH (`ssh.tienanh2709.id.vn` → `ssh://localhost:22`) và service token | Cloudflare | Runbook, "Việc còn lại" | Chủ dự án | Chưa tạo |
| 3 | GitHub Environment `production`: người duyệt = chủ dự án, nhánh cho phép = `main`; secret `SSH_PRIVATE_KEY`, `SSH_KNOWN_HOSTS`, `DEPLOY_HOST`, `CF_ACCESS_CLIENT_ID`, `CF_ACCESS_CLIENT_SECRET`; biến `PUBLIC_BASE_URL` (trống đến khi chuyển apex) | GitHub | `cd-config.md` | Chủ dự án | Chưa tạo |
| 4 | Package GHCR `portfolio-platform-{web,admin,api,migrator,tools}` ở chế độ công khai | GitHub | `deploy/README.md` 3.1 | Chủ dự án (sau lần `prepare` đầu) | Chưa có (package chỉ có sau lần đẩy đầu) |
| 5 | `shared/.env` (quyền 600) và `shared/.env.cloudflared` (quyền 600) | VPS | `deploy/.env.example`; 3.1 | Chủ dự án | Chưa tạo |
| 6 | Tunnel Cloudflare mới `portfolio` (không dùng token của `vps-portfolio`) | Cloudflare | 3.1, 3.4 | Chủ dự án | Chưa tạo |
| 7 | Role và database `portfolio` trên PostgreSQL 17 của host; `pg_hba.conf` (cho phép `.11`, `.12`, `.13`, `reject` còn lại); UFW cho `.11`–`.13` tới địa chỉ bridge cổng 5432; `listen_addresses` có địa chỉ bridge | VPS | 3.2 | Chủ dự án (chọn lúc khởi động lại PostgreSQL) | Chưa làm; cấu hình hiện tại chưa kiểm |
| 8 | Ứng dụng Access `portfolio-logs`, `portfolio-admin`, `portfolio-preview` (Include Emails = email chủ site) rồi mới tạo route | Cloudflare | 3.3, 3.4 | Chủ dự án | Chưa tạo |
| 9 | Khóa Seq (ghi, đọc) và đổi mật khẩu quản trị lần đầu | Seq (giao diện) | 3.3 | Chủ dự án | Chưa làm |
| 10 | Route tunnel `portfolio` theo bảng 3.4; chuyển apex ở lần deploy thật đầu | Cloudflare | 3.4, 3.5 | Chủ dự án | Chưa làm |

Tài nguyên do workflow tạo (không phải việc của chủ dự án): `/opt/portfolio/{bin,incoming,releases}`, `releases/<sha>/`, `current`, `previous`, mạng `portfolio` và volume `portfolio_seqdata` của Compose.

## Thứ tự

1 → 2 → 3 → chạy `deploy.yml` chế độ `prepare` → 4 → 5, 6, 7 → chạy phép thử cách ly (`db-isolation-check`) → khởi động `seq`, `cloudflared` → 8 → 9 → `deploy.yml` bình thường → 10. Chi tiết từng bước ở `deploy/README.md` mục 3.1–3.5.

## Ràng buộc với VPS dùng chung

Chỉ thêm cấu hình cho portfolio. Không sửa Nginx, site cũ và `odoo-school`; thay đổi PostgreSQL chỉ thêm dòng khớp user `portfolio` hoặc mạng 172.30.0.0/24; lần khởi động lại PostgreSQL (nếu cần) do chủ dự án chọn thời điểm, vì Odoo gián đoạn ngắn.

## Sources

- [Q1] Tương đương của các mục AWS (mạng Compose + UFW + pg_hba, secret GitHub/`shared/.env`, không cross-account).
- [Q2] Phạm vi: danh mục và báo cáo, chủ dự án tự thực hiện.
- [Q3] Hiện chưa làm gì trong checklist.
- `infrastructure-specification.md` (U1): bảng route, bố cục VPS, thay đổi PostgreSQL, trình tự lần deploy đầu. `cd-config.md`: danh sách secret, biến và tài nguyên do workflow tạo.

## Assumptions & Open Questions

### Assumptions

- Tên hostname của route SSH qua Access là `ssh.tienanh2709.id.vn` (theo runbook "Việc còn lại"); giá trị thật nằm trong secret `DEPLOY_HOST`. [assumption]

### Open questions

- Cấu hình hiện tại của PostgreSQL trên VPS (đã nghe địa chỉ bridge chưa, rule rộng `172.16.0.0/12` còn không) chưa được kiểm; xem `validation-report.md`.
