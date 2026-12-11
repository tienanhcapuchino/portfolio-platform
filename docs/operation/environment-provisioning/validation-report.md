# Báo cáo kiểm chứng – Environment Provisioning

Đầu vào: `infrastructure-specification.md` của U1, `cd-config.md` của stage Deployment Pipeline, `environment-inventory.md` của stage này, [Q2] (chỉ danh mục và báo cáo) và [Q3] (chưa provision gì). Không có môi trường nào được tạo hay đụng tới trong stage này.

## Kết luận

Môi trường production **chưa được provision** và chưa thể kiểm chứng trực tiếp. Chỉ phần cấu hình nằm trong repo được kiểm (tĩnh, trên máy dev). Không có kết quả nào dưới đây chứng minh VPS, Cloudflare hay GitHub đã đúng.

## Đã kiểm (trong repo, trên máy dev)

| Hạng mục | Cách kiểm | Kết quả |
|---|---|---|
| Quy tắc Compose (không `ports`, không `network_mode: host`, không privileged, không docker socket, đường tới host đúng ba service, giới hạn tài nguyên, tổng RAM ≤ 2.560 MB) | `scripts/checks/compose-rules.ps1`, trong `verify.ps1` | Đạt |
| IP cố định và proxy tin cậy (`.10` cloudflared, `.11` api, `.12` migrator, `.13` db-isolation-check) | `scripts/tests/u1-repo-rules.tests.ps1` | Đạt |
| Quét secret trong repo (gồm workflow mới) | `scripts/checks/secret-scan.ps1` | Không có rò rỉ |
| Script nhận, đổi con trỏ, khôi phục, dọn release trên VPS (với docker giả) | `scripts/tests/deployment-pipeline.tests.ps1` | Đạt; phần nhận release (symlink) chỉ chạy được trên Linux |
| Workflow chạy tay, ghim SHA, quyền tối thiểu, không đưa giá trị người dùng vào lệnh shell | cùng file test | Đạt |
| Cổng chất lượng tổng | `pwsh -File scripts/verify.ps1` | Xanh |

## Chưa kiểm được (chờ chủ dự án; tôi không đụng VPS, Cloudflare, GitHub)

Mỗi lệnh dưới đây chỉ đọc. Khi chủ dự án chạy xong và báo kết quả, báo cáo này được cập nhật.

| # | Cần xác nhận | Lệnh kiểm chỉ đọc | Đạt khi |
|---|---|---|---|
| 1 | User `deploy`, quyền thư mục | VPS: `id deploy; ls -ld /opt/portfolio /opt/portfolio/shared` | Chủ `deploy`; `shared` có |
| 2 | File secret trên VPS | VPS: `stat -c '%a %U %n' /opt/portfolio/shared/.env /opt/portfolio/shared/.env.cloudflared` | Cả hai `600 deploy` |
| 3 | PostgreSQL 17 và số kết nối trống | VPS: `sudo -u postgres psql -Atc "select version()"`; `show max_connections;` và số kết nối đang dùng | Bản 17; trống lớn hơn 25 cộng dự phòng |
| 4 | Cấu hình PostgreSQL không lỗi | `select * from pg_hba_file_rules where error is not null;` và `select name,error from pg_file_settings where error is not null;` | Rỗng (riêng dòng `listen_addresses` có thể báo cần khởi động lại) |
| 5 | Subnet 172.30.0.0/24 chưa bị dùng | VPS: `docker network ls` và `docker network inspect` các mạng khác; `ip route` | Không mạng nào khác dùng |
| 6 | Tường lửa | VPS: `ufw status verbose` | Chỉ 22/tcp (LIMIT) cộng các dòng `.11`–`.13` tới địa chỉ bridge cổng 5432 |
| 7 | Odoo còn chạy | `docker ps --filter name=odoo-school`; `curl -sI https://odoo-platform.tienanh2709.id.vn` | Container chạy; trả HTTP hợp lệ |
| 8 | GHCR công khai | VPS: `docker pull` một dòng `IMAGE_*` trong `releases/<sha>/release.env` mà không đăng nhập | Pull được |
| 9 | Environment `production` | GitHub → Settings → Environments | Có người duyệt, chỉ nhánh `main`, đủ 5 secret |
| 10 | Tunnel `portfolio` và Access | Cloudflare dashboard | Tunnel Healthy; ứng dụng Access có trước route tương ứng |
| 11 | Cách ly database | VPS: `... --profile checks run --rm --no-deps db-isolation-check` (sau khi có mạng và image) | Đạt |
| 12 | Phiên bản Docker Compose | VPS: `docker compose version` | Hỗ trợ `up --wait` và `--pull never` |

Mục 12 cần cho giả định của `deploy.yml`; các mục 3–7 trả lời các câu hỏi còn mở của `infrastructure-specification.md`.

## Sources

- [Q2], [Q3] phạm vi và hiện trạng. `infrastructure-specification.md` (U1): điều kiện từng bước và các câu hỏi còn mở. `cd-config.md`: secret, biến, giả định về Compose. `environment-inventory.md`: các tài nguyên cần kiểm.

## Assumptions & Open Questions

### Assumptions

- Báo cáo này không thay cho việc kiểm thật: một mục chưa có kết quả được coi là chưa đạt. [assumption]

### Open questions

- Chủ dự án chạy các lệnh kiểm ở trên khi nào, và có muốn dán kết quả để cập nhật báo cáo không.
