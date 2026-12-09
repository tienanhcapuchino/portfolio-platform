# Nhật ký deploy

Nguồn đối chiếu: `cd-config.md` và `deployment-strategy.md` (deployment-pipeline), `environment-inventory.md` (environment-provisioning). `build-test-results` (Build and Test) không có vì giai đoạn Construction của workflow này được đánh dấu bỏ qua; kết quả kiểm thử nằm ở các lần chạy `test.yml` trên GitHub Actions.

## Tóm tắt

- Môi trường: production duy nhất, VPS Ubuntu dùng chung với Odoo `odoo-school`, Docker Compose project `portfolio` tại `/opt/portfolio`.
- Kết quả: **thành công**. Site chạy tại `https://tienanh2709.id.vn` từ 08/12/2026, `www` chuyển hướng 301 về apex, thay site nginx cũ.
- Quy trình: `deploy.yml` chạy tay, mode `prepare` (lần đầu) rồi mode `deploy`, qua Environment `production` có người duyệt.

## Trình tự đã thực hiện

| Bước | Nội dung | Kết quả |
| --- | --- | --- |
| 1 | VPS: user `deploy`, khóa SSH, `/opt/portfolio` | Xong |
| 2 | Cloudflare: SSH qua Access cho CI (service token `portfolio-ci-deploy`) | Xong |
| 3 | GitHub Environment `production`: 5 secret, người duyệt | Xong |
| 4 | `shared/.env` và `shared/.env.cloudflared` (quyền 600, chủ `deploy`) | Xong |
| 5 | `deploy.yml` mode `prepare`, mở công khai gói GHCR | Xong |
| 6 | PostgreSQL 17 của host: role và database `portfolio`, `pg_hba.conf` | Xong; phép thử cách ly đạt |
| 7 | Tunnel `portfolio`, `cloudflared`, `seq` | Xong, Healthy |
| 8 | Access, route, khóa cho Seq | Xong |
| 9 | `deploy.yml` mode `deploy` (pull, preflight, migrate, up, seq-init, smoke, promote, prune) | Xong, xanh |
| 10 | Chuyển apex và `www` sang tunnel `portfolio`, Redirect Rule `www` về apex | Xong |
| 11 | Bảo vệ biên Cloudflare (Bot Fight Mode, WAF, rate limit) | Bật 09/12/2026 |

## Sự cố gặp phải và cách xử lý (đã sửa trong repo)

- Log API lộ địa chỉ máy chủ database: tắt nguồn log `Microsoft.EntityFrameworkCore.Database.Connection`.
- Stack kiểm thử dùng role PostgreSQL superuser (migrator từ chối): role không đặc quyền, thêm `REVALIDATE_SECRET` vào `.env` của stack CI.
- Trivy báo 4 CVE nginx của ảnh admin: nâng `brotli-libs`, cho qua có hạn đến 22/12/2026 trong `.trivyignore`.
- Thiếu ảnh chuẩn chụp màn hình: tạo trên runner bằng tham số `update_snapshots`.
- Biến PowerShell trùng tên (không phân biệt hoa thường) ghi đè đường dẫn scp: đổi tên, có test chặn tái diễn.
- `release.sh pull` không tải ảnh bên thứ ba (`seq`, `cloudflared`), `.env` thuộc root: sửa `pull`, thêm kiểm quyền đọc ở `preflight`.

## Rủi ro còn mở

- Migration mới chỉ được chạy thành công một lần. Chưa kiểm khi có thay đổi database tiếp theo và chưa thử `rollback.yml` trên schema mới (xem `rollback-runbook.md`). Cần thử trước khi tin vào rollback.
- Database `portfolio` chỉ có bảng; nội dung nạp bằng lệnh `seed-cv` sau.
- Biến `PUBLIC_BASE_URL` chưa đặt; Bot Fight Mode có thể chặn bước kiểm của runner.
