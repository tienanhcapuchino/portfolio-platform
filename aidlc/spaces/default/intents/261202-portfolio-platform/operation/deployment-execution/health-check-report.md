# Báo cáo kiểm tra sức khỏe

Căn cứ: `environment-inventory.md`, `cd-config.md`, `deployment-strategy.md`. Không có `build-test-results` (Construction bỏ qua trong workflow này).

## Container (project `portfolio`, kiểm bằng `docker ps`)

| Container | Trạng thái | Ghi chú |
| --- | --- | --- |
| `portfolio-api-1` | Up, healthy | Cổng 8080 chỉ trong mạng Docker |
| `portfolio-web-1` | Up, healthy | Cổng 3000 chỉ trong mạng Docker |
| `portfolio-admin-1` | Up, healthy | Khung quản trị của U1; chưa mở ra ngoài |
| `portfolio-seq-1` | Up, healthy | Truy cập qua Access `portfolio-logs` |
| `portfolio-cloudflared-1` | Up | Tunnel `portfolio` Healthy |
| `odoo-school` | Up | Không bị ảnh hưởng |

Không container nào publish cổng ra host.

## Cơ sở dữ liệu

- PostgreSQL 17 của host; role `portfolio` không đặc quyền, giới hạn 25 kết nối; database `portfolio`.
- Phép thử cách ly đạt: 5 database khác (gồm của Odoo) bị từ chối với role `portfolio`.
- Migration chạy thành công. Chưa kiểm thay đổi schema tiếp theo và chưa thử rollback trên schema mới.

## Quan sát và biên

- Seq nhận log (khóa ingest), `seq-init` thoát 0; log API không chứa địa chỉ máy chủ database.
- Cloudflare: tunnel `portfolio` Healthy; Bot Fight Mode, WAF managed rules và rate limit đã bật ngày 09/12/2026.

## Việc theo dõi

- Giám sát uptime ngoài VPS cho `/health/ready` (chưa có).
- `.trivyignore` hết hạn 22/12/2026 (4 CVE nginx của ảnh admin).
- Service token `portfolio-ci-deploy` hết hạn sau 1 năm.
