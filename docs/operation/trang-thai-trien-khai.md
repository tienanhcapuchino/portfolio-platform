# Trạng thái triển khai production (cập nhật 19/12/2026)

Tài liệu này là điểm vào để làm tiếp. Nó không chứa secret. Cách cài từng bước: [huong-dan-cai-dat-production.md](huong-dan-cai-dat-production.md). Nguồn chuẩn về cấu hình: `deploy/README.md` mục 3.

## Tóm tắt

**Website portfolio đang chạy production tại `https://tienanh2709.id.vn`** (đã thay site cũ; `www` chuyển hướng 301 về apex). Chạy trên VPS dùng chung với Odoo `odoo-school`, bằng Docker Compose project `portfolio` tại `/opt/portfolio`, ra internet qua Cloudflare Tunnel `portfolio`. Odoo và các route khác không bị ảnh hưởng.

| Hạng mục | Trạng thái |
| --- | --- |
| Pipeline `test.yml`, `deploy.yml`, `rollback.yml` (chỉ chạy tay) | Xong, đã chạy thật (prepare và deploy) |
| Workflow `prune-packages.yml` (dọn package GHCR, giữ 2 version mới nhất) | Đã viết, chỉ chạy tay (không có lịch); đã chạy thật (chủ site xác nhận 15/12/2026). Lần sau nên chạy với `dry_run` bật trước và kiểm quyền Write của repo ở từng package |
| User `deploy`, SSH qua Cloudflare Access cho CI | Xong |
| GitHub Environment `production` (5 secret, người duyệt) | Xong |
| PostgreSQL: role và database `portfolio`, `pg_hba.conf`, phép thử cách ly | Xong, đạt (5 database khác bị từ chối) |
| Tunnel `portfolio`, `seq`, `cloudflared` | Xong, Healthy |
| Seq (Access `portfolio-logs`, đổi mật khẩu, khóa ingest và read, `seq-init`) | Xong |
| Deploy bình thường (migrator, api, web, admin, smoke, promote) | Xong |
| Chuyển apex và `www` sang tunnel `portfolio` | Xong |
| Redirect Rule `www` → apex | Xong (điều kiện Hostname = `www.tienanh2709.id.vn`) |
| Bảo vệ ở biên Cloudflare: Bot Fight Mode, WAF managed rules, rate limit `portfolio-public-per-ip` (Bước 12) | Đã bật ngày 09/12; kiểm rate limit bằng test song song chưa có kết quả ghi lại |
| Biến `PUBLIC_BASE_URL` trong Environment `production` | **Chưa đặt** (Bot Fight Mode có thể chặn bước kiểm của runner; nếu bị chặn thì để trống) |
| Trang admin (`portfolio-admin`): đăng nhập | **Xong ngày 10/12/2026**: U1–U3 (mật khẩu, 2FA, mã khôi phục, khóa tài khoản sau 5 lần sai, giới hạn tần suất) đã deploy; Access `portfolio-admin` và hai route trong tunnel `portfolio` đã tạo (route `^/api/admin/` → `http://api:8080` đứng trước route `http://admin:8080`); `gen-admin-key`, `seed-admin` đã chạy; `ADMIN_AUTH_ENABLED=true`; chủ site đã thiết lập 2FA và đăng nhập được. **U4 (khung quản trị và Turnstile) đã deploy ngày 11/12/2026**: đăng nhập có widget Cloudflare Turnstile ở bước 1; sau đăng nhập có khung quản trị (thanh bên 8 mục còn mờ, ô Security status gồm trạng thái 2FA và số mã khôi phục còn lại, đổi ngôn ngữ VI/EN, đổi giao diện sáng/tối), đã kiểm tay trên production. Các màn nhập nội dung (Profile, Projects, Blog…) chưa xây |
| Form liên hệ (U8) | **Xong, đã deploy ngày 11/12/2026** (PR 27, SHA `4d1f0d3`): trang `/contact`, `/vi/contact` và màn Tin nhắn trong admin; `FEATURE_CONTACT=true`, `CONTACT_TURNSTILE_HOSTNAME=tienanh2709.id.vn`; dùng chung khóa Turnstile với trang đăng nhập. Chủ site đã kiểm trên production |
| Giao diện site cấu hình từ admin (U11) | **Xong, đã deploy và kiểm trên production ngày 19/12/2026**: màn "Cài đặt giao diện" (logo, favicon, 5 theme, tên site, bản quyền song ngữ), `GET /api/public/branding`, bảng `site_settings` (migration chỉ thêm, rollback về image cũ chạy được với giao diện mặc định). Route 4 của tunnel `portfolio-admin.tienanh2709.id.vn` đã mở rộng thành `^/api/(admin\|public/(media\|branding))/` → `http://api:8080` trước deploy; biểu thức cũ `^/api/(admin\|public/media)/`. Quy trình: `deploy/README.md` mục 3.8. Chưa làm: hai tìm kiếm đã lưu ở Seq (mục 1.14) |
| Nội dung site | Lệnh `seed-cv` đã merge vào `main` (PR 14) và nằm trong các bản deploy sau đó; **đã chạy trên production** (chủ site xác nhận 15/12/2026). Chạy lại an toàn vì lệnh chỉ tạo mới (xem `deploy/README.md`). Image cũ không có lệnh này và sẽ báo `address already in use` |
| Giám sát uptime ngoài VPS | **Chưa làm** |
| AI-DLC: giai đoạn Operation | Intent gốc `261202-portfolio-platform`: Deployment Pipeline, Environment Provisioning, Deployment Execution đã duyệt; bốn stage sau (Observability Setup, Incident Response, Performance Validation, Feedback & Optimization) chưa làm, sẽ làm khi các Unit U5–U10 xong. Intent `261209-admin-auth-shell` (U4) đã hoàn tất: các stage Operation bị bỏ qua vì deploy đã làm và ghi ở đây. Intent `261211-contact-form` (U8): **đã hoàn tất** ngày 11/12/2026 (Build and Test đã duyệt; CI, deploy làm ngoài quy trình nên các stage đó đánh dấu bỏ qua; Observability, Incident Response, Performance Validation, Feedback & Optimization chưa làm, gộp vào giai đoạn Operation của intent gốc) |

## Các phần việc đã làm xong

**Hạ tầng VPS và Cloudflare**
- User `deploy` và SSH qua Cloudflare Access cho CI; GitHub Environment `production` (5 secret, người duyệt).
- PostgreSQL: role và database `portfolio`, `pg_hba.conf`, phép thử cách ly đạt (5 database khác bị từ chối).
- Tunnel `portfolio` (Healthy), `cloudflared`, Seq (Access `portfolio-logs`, mật khẩu, khóa ingest và read).
- Chuyển apex `tienanh2709.id.vn` và `www` sang tunnel `portfolio`; Redirect Rule `www` → apex.
- Bảo vệ ở biên (đã bật 09/12): Bot Fight Mode, WAF managed rules, rate limit `portfolio-public-per-ip`.

**CI/CD**
- `test.yml`, `deploy.yml`, `rollback.yml` (chạy tay) đã chạy thật; deploy gồm migrator, api, web, admin, smoke test và promote.

**Site công khai**
- Site portfolio chạy production tại `https://tienanh2709.id.vn`, đã thay site cũ.

**Trang admin (`portfolio-admin.tienanh2709.id.vn`)**
- U1: đăng nhập bằng mật khẩu.
- U2: 2FA (TOTP) và mã khôi phục.
- U3: khóa tài khoản sau 5 lần sai, giới hạn tần suất.
- U4 (deploy 11/12/2026): widget Cloudflare Turnstile ở bước 1 đăng nhập; khung quản trị (thanh bên 8 mục còn mờ, Security status, nhắc mã khôi phục, VI/EN, sáng/tối, ngăn kéo trên màn hẹp). Đã kiểm tay trên production: đăng nhập qua widget và vào được trang chủ admin.
- Cấu hình đi kèm: Access `portfolio-admin`; hai route tunnel (`^/api/admin/` → `http://api:8080` đứng trước `http://admin:8080`); `gen-admin-key`, `seed-admin` đã chạy; `ADMIN_AUTH_ENABLED=true`; widget Turnstile và hai khóa trong `/opt/portfolio/shared/.env`; chủ site đã thiết lập 2FA.

**Form liên hệ (U8, deploy 11/12/2026)**
- `POST /api/public/contact` (Turnstile, 3 tin mỗi giờ mỗi IP, honeypot, tự xóa tin sau 6 tháng), màn Tin nhắn trong admin (nhãn số tin chưa đọc), trang liên hệ song ngữ. Bật và tắt bằng `FEATURE_CONTACT`; chi tiết ở `deploy/README.md` mục 1.11.
- Hai migration: bảng `contact_messages` và chỉ mục tin chưa đọc (chỉ thêm, rollback về image cũ vẫn chạy).

**Chưa làm** (xem bảng ở đầu): các màn nhập nội dung của admin, giám sát uptime ngoài VPS, `PUBLIC_BASE_URL`, kiểm rate limit bằng test song song, ghi kết quả Deployment Execution vào AI-DLC.

## Cấu hình đang chạy

**Cloudflare, tunnel `portfolio`** (container `cloudflared`, mạng Compose; thứ tự route quan trọng, route có Path đứng trước route chung):

| # | Hostname và Path | Đích |
| --- | --- | --- |
| 1 | `portfolio-logs.tienanh2709.id.vn` (có Access, chỉ email chủ site) | `http://seq:80` |
| 2 | `tienanh2709.id.vn` `^/internal/` | `http_status:404` |
| 3 | `tienanh2709.id.vn` `^/health/ready$` | `http://api:8080` |
| 4 | `tienanh2709.id.vn` `^/api/public/` | `http://api:8080` |
| 5 | `tienanh2709.id.vn` | `http://web:3000` |
| 6 | `www.tienanh2709.id.vn` `^/internal/` | `http_status:404` |
| 7 | `www.tienanh2709.id.vn` | `http://web:3000` |

**Cloudflare, tunnel `vps-portfolio`** (cloudflared cài trên VPS, **giữ nguyên, không xóa**): `ssh.tienanh2709.id.vn` (SSH, dùng cho CI và chủ dự án, có Access với service token), `odoo-platform.tienanh2709.id.vn` (Odoo; tên thật, các tài liệu cũ ghi `odoo-school.`), `portfolio-admin.tienanh2709.id.vn` (route cũ, đã gỡ khi chuyển sang tunnel `portfolio` ngày 10/12/2026).

**VPS** (`/opt/portfolio`, chủ `deploy`):
- `shared/.env` và `shared/.env.cloudflared`: quyền `600`, **chủ phải là `deploy`** (file ẩn: dùng `ls -la`).
- `bin/release.sh`, `incoming/`, `releases/<sha>/`, `current` và `previous` (file chứa SHA). Xem bản đang chạy: `/opt/portfolio/bin/release.sh status`.
- Không container nào publish cổng.

**Thay đổi đã làm trên VPS dùng chung** (để biết khi cần quay lại hoặc kiểm tra):
- User `deploy` (nhóm `docker`), thư mục `/opt/portfolio`.
- PostgreSQL 17: role `portfolio` (không quyền đặc biệt, giới hạn 25 kết nối) và database `portfolio`; `pg_hba.conf` có thêm khối 7 dòng giữa `# >>> portfolio` và `# <<< portfolio` đặt trên mọi luật khác; bản sao lưu ở `/root/pg-backup-2026-12-08/` (`pg_hba.conf`, `postgresql.conf`); file nguồn `/root/portfolio-hba.txt`. `listen_addresses` đã có sẵn `172.17.0.1`; không khởi động lại PostgreSQL.
- UFW: **không đổi gì** (rule có sẵn `5432/tcp` từ `172.16.0.0/12` đã bao gồm `172.30.0.0/24`).
- Mạng Docker `portfolio` (172.30.0.0/24), volume `portfolio_seqdata`.

**GitHub:** Environment `production` (người duyệt = chủ dự án, nhánh `main`), secret `SSH_PRIVATE_KEY`, `SSH_KNOWN_HOSTS`, `DEPLOY_HOST`, `CF_ACCESS_CLIENT_ID`, `CF_ACCESS_CLIENT_SECRET`. Service token Cloudflare `portfolio-ci-deploy` hết hạn sau 1 năm: **gia hạn trước 12/2027**.

## Việc còn lại (theo thứ tự gợi ý)

0. Nạp nội dung CV (đã chạy, xác nhận 15/12/2026; chạy lại an toàn): `seed-cv` đã nằm trong image `api` đang chạy; kiểm tag image `api` (`docker ps`), rồi trên VPS dưới user `deploy`: `docker exec portfolio-api-1 dotnet Portfolio.Api.dll seed-cv` (thành công in `CV content written: N created, M skipped`). Từ U6 lệnh này cũng tạo trang chính sách `privacy` ở dạng **nháp** (chỉ tạo khi chưa có): sau đó vào admin, mục Policy pages, đọc lại rồi xuất bản từng ngôn ngữ; phải xong trước khi bật `FEATURE_CONTACT=true`.
1. Đặt biến `PUBLIC_BASE_URL` = `https://tienanh2709.id.vn` trong Environment `production` (GitHub → Settings → Environments → production → Variables). Sau đó mỗi lần deploy tự kiểm trang công khai.
2. Các Unit tiếp theo theo `bolt-plan.md` (cập nhật 19/12): U12 (mẫu CV), U14 (bot verify trang chủ), U7, U10, U9, rồi U13 (đổi mật khẩu admin). U11 (giao diện site), U5 (media), U6 (quản lý nội dung trong admin; bản vá hiển thị trạng thái `Draft` đã deploy 15/12), U8 (liên hệ), U4 (đăng nhập, 2FA, khóa tài khoản, khung quản trị) và hạ tầng admin (Access `portfolio-admin`, hai route trong tunnel `portfolio`) đã xong và đang chạy. Có thể làm `portfolio-preview` theo `deploy/README.md` mục 3.4 nếu cần xem thử.
3. Nhập nội dung site qua admin (database `portfolio` chỉ có bảng).
4. Giám sát uptime ngoài VPS cho `https://tienanh2709.id.vn/health/ready`.
5. Dọn khóa riêng SSH còn trên VPS (`/root/.ssh/portfolio_deploy`) và trên máy chủ dự án.
6. **Trước 22/12/2026:** ảnh admin dùng nginx 1.30.6 có 4 CVE CRITICAL chưa có bản vá trong ảnh nền; `.trivyignore` cho phép đến 22/12. Cập nhật digest `nginxinc/nginx-unprivileged:stable-alpine` trong `deploy/admin.Dockerfile` khi có nginx 1.30.7, rồi xóa 4 dòng trong `.trivyignore`.
7. Chưa trả lời: pipeline GitLab của `odoo-school` còn chạy sau khi `authorized_keys` của user `deploy` bị ghi đè ở bước 1 không? Nếu hỏng, thêm lại khóa công khai cũ vào file đó bằng `>>`.
8. Tùy chọn: nâng ảnh `cloudflared` trong `docker-compose.yml` (đang `2026.11.2`; trình cài ở CI là `2026.12.0`).
9. (Đã xong) Deployment Execution của intent gốc đã được ghi vào AI-DLC; tài liệu đã duyệt đã nằm ở `docs/operation/`.
10. Hostname Odoo thật là `odoo-platform.tienanh2709.id.vn`; đã sửa trong `docs/` (`02-runbook-cloudflare-vps.md`, `rollback-runbook.md`, `validation-report.md`). Còn sót: tên file nginx ở dòng 34 của `docs/02-runbook-cloudflare-vps.md` và `extras/odoo-school/.gitlab-ci.yml` (code, chưa đụng); kiểm tên thật trên VPS rồi sửa.

## Cách vận hành thường ngày

- **Deploy:** GitHub → Actions → **deploy** → Run workflow: `ref` = `main`, mode `deploy`, `skip_tests` tắt. Chờ test và build (khoảng 20 phút), rồi duyệt ở **Review deployments → production**. Bước `release` tự khôi phục nếu lỗi.
- **Rollback:** workflow **rollback** với SHA cũ còn trên VPS.
- **Chỉ gửi release lên VPS, chưa chạy:** deploy mode `prepare`.
- **Tạo lại ảnh chuẩn chụp màn hình (khi giao diện đổi có chủ ý):** workflow **test** với `update_snapshots` bật, tải artifact `e2e-baselines`, chép vào `tests/e2e/specs/`, commit.
- **Kiểm trên VPS:** `/opt/portfolio/bin/release.sh status`, `docker ps`, `docker logs portfolio-cloudflared-1`.

## Bài học đã rút ra (đã sửa trong code)

- Yêu cầu Bot Fight Mode và rate limit ở Cloudflare bị bỏ sót lúc viết hướng dẫn đầu; đã thêm Bước 12. Không bật checkbox xác minh bot cho mọi trang (làm hỏng bản xem trước link, SEO, giám sát uptime); Turnstile chỉ dùng cho form liên hệ (U8).
- Lệnh quản trị trong container (`seed-cv`) chỉ có trong image sau khi deploy; chạy với image cũ sẽ khởi động API lần hai và báo `address already in use` (không ghi gì).
- Test rate limit bằng vòng lặp `curl` tuần tự quá chậm để vượt ngưỡng 40 yêu cầu/10 giây; dùng `ForEach-Object -Parallel`.

- `release.sh pull` phải tải cả `seq` và `cloudflared` (ảnh của bên thứ ba), vì `up` chạy `--pull never`.
- `release.sh preflight` kiểm tra quyền đọc của `.env` và `.env.cloudflared`; chỉnh bằng `nano` dưới user `deploy`, không dùng `sudo`.
- PowerShell không phân biệt hoa thường: biến `$remoteScript` đã ghi đè `$script:RemoteScript`. Có test chặn tái diễn.
- Log của API không được chứa địa chỉ máy chủ database: đã tắt nguồn log `Microsoft.EntityFrameworkCore.Database.Connection`.
- CI tạo role PostgreSQL không có quyền đặc biệt (migrator từ chối superuser) và có `REVALIDATE_SECRET` trong `.env` của stack.
- Ảnh chuẩn của test chụp màn hình phải tạo trên runner (tham số `update_snapshots`), không tạo trên máy Windows.
- Redirect Rule `www` → apex phải có điều kiện Hostname; để "All incoming requests" sẽ gây vòng lặp ở apex.
- Sau khi gỡ route, DNS máy cá nhân có thể giữ kết quả "không có bản ghi" vài phút; kiểm bằng `curl --resolve`.
