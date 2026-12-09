# Hướng dẫn cài đặt production (VPS, Cloudflare, GitHub)

Đây là quy trình đã chạy thật ngày 08/12/2026 và đã sửa cho khớp thực tế. Trạng thái hiện tại và việc còn lại: [trang-thai-trien-khai.md](trang-thai-trien-khai.md). Nguồn chuẩn về cấu hình: `deploy/README.md` mục 3. Làm theo thứ tự; mỗi bước có phần **Kiểm**. Tên menu Cloudflare và GitHub đôi khi đổi chút. **Không dán secret** (khóa riêng, token, mật khẩu, khóa API) vào chat, issue hay file được commit.

Ký hiệu: **[máy bạn]** = PowerShell trên Windows; **[VPS]** = SSH vào VPS bằng tài khoản quản trị (root hoặc sudo); **[CF]** = dashboard Cloudflare; **[GH]** = trang GitHub.

Quy tắc an toàn: VPS dùng chung với Odoo `odoo-school` (tên miền Odoo thật: `odoo-platform.tienanh2709.id.vn`). Chỉ làm các lệnh trong hướng dẫn; không sửa Nginx, không đụng site cũ cho đến khi chuyển apex, không tắt `PermitRootLogin` hay `PasswordAuthentication`, chưa chạy `ufw delete allow OpenSSH`.

Lưu ý chung về file ẩn: `.env` và `.env.cloudflared` bắt đầu bằng dấu chấm, `ls -l` **không hiện**; dùng `ls -la`.

## Bước 0. Merge PR

Nút Run workflow chỉ có khi `deploy.yml`, `rollback.yml`, `test.yml` đã nằm trên `main`, và `deploy.yml` chỉ chạy từ `main`. Merge PR bằng merge commit khi `ci.yml` xanh.

## Bước 1. VPS: user `deploy`, khóa SSH, thư mục

1. **Tạo cặp khóa SSH cho CI.** Làm ở nơi bạn lưu được khóa riêng (đã làm trên VPS: `ssh-keygen -t ed25519 -f ~/.ssh/portfolio_deploy -C portfolio-deploy-ci -N ''`). Dùng đường dẫn đúng cú pháp của máy đang chạy lệnh (trên Linux là `~/.ssh/...`, không dùng `$HOME\.ssh`).
2. **User `deploy`:** nếu chưa có, `sudo adduser --disabled-password --gecos "" deploy`; luôn `sudo usermod -aG docker deploy`. Nhóm `docker` tương đương quyền root trên máy, vì vậy khóa riêng chỉ nằm trong secret của Environment có người duyệt.
3. **Thêm khóa công khai vào `/home/deploy/.ssh/authorized_keys` bằng cách NỐI THÊM (`>>`), không ghi đè** (user `deploy` có thể đã được dùng cho việc khác, ví dụ CI GitLab của Odoo). Giữ `chmod 700` cho thư mục `.ssh` và `chmod 600` cho `authorized_keys`, chủ `deploy`.
4. **Thư mục:** `sudo install -d -m 755 -o deploy -g deploy /opt/portfolio`, `sudo install -d -m 700 -o deploy -g deploy /opt/portfolio/shared`.
5. **Dòng host key cho `SSH_KNOWN_HOSTS`:** `echo "ssh.tienanh2709.id.vn $(cut -d' ' -f1,2 /etc/ssh/ssh_host_ed25519_key.pub)"`. Ra **một dòng** `ssh.tienanh2709.id.vn ssh-ed25519 AAAA...`.

**Kiểm:** `id deploy` có nhóm `docker`; `ls -ld /opt/portfolio /opt/portfolio/shared` chủ `deploy`.

## Bước 2. Cloudflare: SSH qua Access cho CI

1. **[CF] Route SSH** trên tunnel có sẵn `vps-portfolio`: Subdomain `ssh`, Domain `tienanh2709.id.vn`, Service type SSH, URL `ssh://localhost:22` (phải có `ssh://`). Route này **phải ở tunnel cài trên VPS** vì chỉ nó tới được cổng 22 của máy; đừng chuyển sang tunnel `portfolio`.
2. **[CF] Service token** `portfolio-ci-deploy` (Access → Service credentials), hạn 1 năm (ghi lịch gia hạn). Client ID và Client Secret chỉ hiện một lần: cất vào trình quản lý mật khẩu.
3. **[CF] Ứng dụng Access** self-hosted cho `ssh.tienanh2709.id.vn` với hai policy: `owner` (Allow, Include Emails = email của bạn) và `ci` (Action **Service Auth**, Include Service Token = `portfolio-ci-deploy`). Identity provider: chỉ có "Cloudflare" (mặc định), giữ "Accept all available identity providers".

**Kiểm [máy bạn]** (cần `cloudflared`): đặt `TUNNEL_SERVICE_TOKEN_ID` và `TUNNEL_SERVICE_TOKEN_SECRET` trong phiên shell rồi `ssh -i <khóa> -o ProxyCommand="cloudflared access ssh --hostname ssh.tienanh2709.id.vn" deploy@ssh.tienanh2709.id.vn id`; ra `uid=...(deploy)` là đạt. Lỗi 403 = policy sai (phải là Service Auth); lỗi 1033 = tunnel không chạy.

## Bước 3. GitHub: Environment `production`

**[GH]** Settings → Environments → New environment → `production`; Required reviewers = bạn (bỏ *Prevent self-review*); deployment branches = `main`. **Environment secrets** (không phải Repository secrets), 5 cái:

| Tên | Giá trị |
| --- | --- |
| `SSH_PRIVATE_KEY` | Toàn bộ khóa riêng, gồm dòng `BEGIN` và `END`, giữ xuống dòng |
| `SSH_KNOWN_HOSTS` | Một dòng ở bước 1.5 |
| `DEPLOY_HOST` | `ssh.tienanh2709.id.vn` |
| `CF_ACCESS_CLIENT_ID` | Client ID của token |
| `CF_ACCESS_CLIENT_SECRET` | Client Secret của token |

Chưa thêm `PUBLIC_BASE_URL` (thêm ở Bước 11). Kiểm ở Settings của repo: Actions → Workflow permissions = Read; Code security bật secret scanning và push protection. Sau khi lưu secret, xóa khóa riêng còn lại trên VPS và máy (`shred -u`), cất bản lưu ở trình quản lý mật khẩu.

## Bước 4. VPS: `shared/.env`

Tạo bằng root hoặc `deploy`, **nhưng file cuối cùng phải thuộc `deploy` với quyền 600** (nếu sửa bằng `sudo nano` thì chủ thành `root` và CI báo `permission denied`; `release.sh preflight` giờ cũng phát hiện lỗi này). Nội dung (giá trị ngẫu nhiên dùng `openssl rand -hex`; mật khẩu chỉ chữ và số vì chuỗi kết nối dùng dấu `;`):

```text
ASPNETCORE_ENVIRONMENT=Production
PORTFOLIO_CONNECTION_STRING=Host=host.docker.internal;Port=5432;Database=portfolio;Username=portfolio;Password=<mật khẩu database>
SEQ_NO_AUTH=false
SEQ_ADMIN_PASSWORD=<mật khẩu Seq>
SEQ_INGEST_API_KEY=
SEQ_READ_API_KEY=
REVALIDATE_SECRET=<chuỗi ngẫu nhiên dài>
SITE_URL=https://tienanh2709.id.vn
SITE_NAME=Tien Anh
COMPOSE_PROFILES=edge
```

Mật khẩu database phải trùng với mật khẩu role ở Bước 6. Hai khóa Seq điền ở Bước 9. `GHCR_OWNER` và `TAG` do từng release đặt.

**Kiểm:** `ls -la /opt/portfolio/shared/` cho `-rw------- deploy deploy` ở `.env`.

## Bước 5. Chạy `deploy.yml` mode `prepare`, mở công khai gói GHCR

1. **[GH]** Actions → **deploy** → Run workflow: Branch `main`, `ref` = `main`, mode `prepare`, `skip_tests` tắt. Job `tests` chạy test, build, quét Trivy và đẩy ảnh; job `release` chờ duyệt (**Review deployments → production → Approve**) rồi đặt `releases/<sha>` lên VPS (chưa pull, chưa chạy).
2. Lần đầu cần ảnh chuẩn cho test chụp màn hình: chạy workflow **test** với `update_snapshots` bật, tải artifact `e2e-baselines`, chép vào `tests/e2e/specs/` (giữ cấu trúc `*-snapshots/`), commit và merge; rồi chạy lại `prepare`.
3. **[GH]** Sau lần chạy đầu mới có package: Packages → từng gói `portfolio-platform-web`, `-admin`, `-api`, `-migrator`, `-tools` → Package settings → Change visibility → **Public** (VPS pull không cần đăng nhập; ảnh không chứa secret).

**Kiểm [VPS]:** `ls /opt/portfolio/releases/`; lấy một dòng `IMAGE_WEB=` trong `release.env` rồi `docker pull <giá trị>` (không đăng nhập) phải tải được.

## Bước 6. VPS: PostgreSQL 17 của host

Chỉ **thêm** role, database và luật; không khởi động lại PostgreSQL nếu `listen_addresses` đã có `172.17.0.1` (kiểm bằng `SHOW listen_addresses;`).

1. **Kiểm chỉ đọc:** phiên bản 17; `portfolio` chưa có; `max_connections` trừ kết nối đang dùng còn hơn 25; `pg_hba.conf` hiện tại; mạng Docker (subnet `172.30.0.0/24` chưa bị dùng); `ufw status numbered`; Odoo trả 200.
2. **Sao lưu** `postgresql.conf` và `pg_hba.conf` (`cp -a` vào `/root/pg-backup-<ngày>/`).
3. **Role và database** (trong `sudo -u postgres psql`; mật khẩu nhập bằng `\password portfolio`, trùng `.env`):

```sql
SET password_encryption = 'scram-sha-256';
CREATE ROLE portfolio LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS CONNECTION LIMIT 25;
\password portfolio
CREATE DATABASE portfolio OWNER portfolio;
REVOKE CONNECT, TEMPORARY ON DATABASE portfolio FROM PUBLIC;
```

4. **Chèn 7 dòng lên trước luật đầu tiên của `pg_hba.conf`** (giữ chủ sở hữu và quyền file; bọc giữa `# >>> portfolio` và `# <<< portfolio`):

```text
host    portfolio   portfolio   172.30.0.11/32   scram-sha-256
host    portfolio   portfolio   172.30.0.12/32   scram-sha-256
host    portfolio   portfolio   172.30.0.13/32   scram-sha-256
host    all         portfolio   0.0.0.0/0        reject
host    all         portfolio   ::/0             reject
local   all         portfolio                    reject
host    all         all         172.30.0.0/24    reject
```

5. **Trước khi áp:** `SELECT line_number, error FROM pg_hba_file_rules WHERE error IS NOT NULL;` và `SELECT name, error FROM pg_file_settings WHERE error IS NOT NULL;` phải rỗng. Rồi `SELECT pg_reload_conf();` và kiểm Odoo trả 200.
6. **UFW:** trên VPS này đã có `5432/tcp` từ `172.16.0.0/12` (bao gồm `172.30.0.x`) nên không thêm gì. Không gỡ rule rộng đó và luật rộng `172.16.0.0/12` trong `pg_hba.conf` khi chưa chắc không gì dùng.

**Kiểm:** nối thử từ mạng tạm có đúng subnet và IP (`docker network create --subnet 172.30.0.0/24 pf-test`, chạy `psql` từ `172.30.0.12` vào `portfolio` thì thành công, vào database khác và từ `172.30.0.14` thì bị từ chối), xóa mạng tạm sau đó. Quay lại: chép lại bản sao lưu `pg_hba.conf` và `SELECT pg_reload_conf();`.

## Bước 7. Cloudflare: tunnel `portfolio` và `.env.cloudflared`

1. **[CF]** Networks → Tunnels → Create a tunnel → Cloudflared → tên `portfolio` → Save tunnel. Ở trang hướng dẫn cài chỉ **sao chép token** (chuỗi `eyJ...`); **không chạy lệnh cài trên VPS**. Nút Continue bị khóa vì chưa có connector: bỏ qua, đóng trang (tunnel nằm ở trạng thái Inactive cho đến Bước 8). Lấy lại token: vào tunnel → Edit/Configure → Overview.
2. **[VPS]** Tạo `/opt/portfolio/shared/.env.cloudflared` với đúng một dòng `TUNNEL_TOKEN=<token>`, bằng `nano` (dán token ngay sau dấu `=`, một dòng). Rồi `chown deploy:deploy` và `chmod 600`. Dán vào lệnh `read -s` có thể không hoạt động trong một số terminal (Termius).

**Kiểm:** `stat -c '%a %U'` ra `600 deploy`; kích thước hơn 150 byte; `cut -c1-17` ra `TUNNEL_TOKEN=eyJ`; `wc -l` ra 1. Lộ token thì Refresh token trong Cloudflare.

## Bước 8. Phép thử cách ly và khởi động `seq`, `cloudflared`

**[VPS]**, user `deploy`:

```bash
SHA=$(ls -t /opt/portfolio/releases | head -1)
/opt/portfolio/bin/release.sh preflight $SHA
/opt/portfolio/bin/release.sh pull $SHA
cd /opt/portfolio/releases/$SHA
set -a; . ./release.env; set +a
C="docker compose --project-name portfolio --env-file /opt/portfolio/shared/.env --file docker-compose.yml"
$C --profile checks run --rm --no-deps db-isolation-check
$C up --detach --wait --wait-timeout 240 --pull never seq cloudflared
```

`pull` (bản mới) tải cả `seq` và `cloudflared`; với bản `release.sh` cũ phải `docker pull` tay hai ảnh có digest trong `docker-compose.yml`. Phép thử cách ly phải ra "Isolation check passed for N other databases".

**Kiểm:** `docker ps` (cột cổng trống, `odoo-school` vẫn `Up`), log `cloudflared` có `Registered tunnel connection`, tunnel `portfolio` là Healthy trên Cloudflare, Odoo trả 200.

## Bước 9. Access, route và khóa cho Seq

1. **[CF]** Access → Applications → Self-hosted `portfolio-logs` (hostname `portfolio-logs.tienanh2709.id.vn`), policy `owner` (Allow, Include Emails = email của bạn).
2. **[CF]** Tunnel `portfolio` → Published application routes → `portfolio-logs.tienanh2709.id.vn` → `http://seq:80`. **Access tạo trước, route sau.**
3. **Kiểm (cửa sổ ẩn danh):** phải qua trang đăng nhập của Access (email, mã PIN) rồi mới thấy Seq. Vào thẳng Seq mà không qua Access thì xóa route ngay.
4. **Seq:** đăng nhập `admin` bằng `SEQ_ADMIN_PASSWORD`, đổi mật khẩu lần đầu. Settings → API Keys: tạo `portfolio-ingest` (chỉ quyền Ingest) và `portfolio-read` (chỉ quyền Read), sao chép token (chỉ hiện một lần).
5. **[VPS]** Sửa `shared/.env` bằng `nano` dưới user `deploy` (không `sudo`): `SEQ_ADMIN_PASSWORD` (mật khẩu mới), `SEQ_INGEST_API_KEY`, `SEQ_READ_API_KEY`.
6. **Kiểm:** `$C run --rm --no-deps -T seq-init` (như Bước 8) thoát 0.

Cloudflare: chỉ cache `/_next/static/*` và ảnh; tắt tự chèn script Web Analytics; không bật HSTS cấp zone.

## Bước 10. Deploy bình thường

**[GH]** Actions → deploy → mode `deploy`, `ref` = `main`, `skip_tests` tắt; duyệt ở Review deployments. Trình tự: pull, preflight, migrate, up, seq-init, smoke, promote, prune; lỗi từ `up` trở đi thì tự `restore`.

**Kiểm [VPS]:** `/opt/portfolio/bin/release.sh status`; `docker ps` (web, admin, api, seq, cloudflared đều `Up`, cổng trống, `odoo-school` vẫn `Up`).

## Bước 11. Chuyển apex và đặt `PUBLIC_BASE_URL`

1. **Redirect Rule** (Cloudflare → Rules → Redirect Rules, mẫu "Redirect from WWW to root"): chọn **Custom filter expression** với điều kiện Hostname equals `www.tienanh2709.id.vn`; đích Dynamic `concat("https://tienanh2709.id.vn", http.request.uri.path)`, 301, giữ query string. **Không** để "All incoming requests" (sẽ gây vòng lặp ở apex).
2. **Ghi lại cấu hình route cũ** của `tienanh2709.id.vn` và `www` ở tunnel `vps-portfolio` (Service URL `https://localhost:443`, HTTP Host Header và Origin Server Name `tienanh2709.id.vn`, No TLS Verify bật) để quay lại được.
3. **Gỡ hai route đó khỏi `vps-portfolio`** và xóa CNAME cũ còn sót (DNS → Records). **Giữ** `ssh.`, `odoo-platform.` và `portfolio-admin.` ở tunnel này. Site cũ ngừng từ đây.
4. **Thêm vào tunnel `portfolio`, đúng thứ tự** (route có Path trước route chung của cùng hostname): apex `^/internal/` → `http_status:404`; apex `^/health/ready$` → `http://api:8080`; apex `^/api/public/` → `http://api:8080`; apex → `http://web:3000`; `www` `^/internal/` → `http_status:404`; `www` → `http://web:3000`. Các mục "Additional application settings" để mặc định.
5. **Kiểm:** `curl.exe` (có thể dùng `--resolve tienanh2709.id.vn:443:<IP Cloudflare>` khi DNS máy bạn còn giữ bản ghi cũ): trang chủ 200, `/health/ready` 200, `/internal/revalidate` 404, `www` trả 301 về apex; Odoo vẫn vào được.
6. **[GH]** Environment `production` → Variables → `PUBLIC_BASE_URL` = `https://tienanh2709.id.vn`.

**Quay lại:** xóa hai hostname khỏi tunnel `portfolio` và CNAME còn sót; thêm lại vào `vps-portfolio` đúng cấu hình đã ghi ở mục 2. Nginx và site cũ không bị sửa nên chỉ cần đổi route. Việc không cần: sửa hay reload Nginx (traffic của portfolio không đi qua Nginx).

## Bước 12. Cloudflare: bảo vệ public site (Bot Fight Mode, rate limit, WAF)

Yêu cầu nằm ở `docs/technical-environment.md` mục "Bảo vệ public site". Các thiết lập này áp ở **zone** `tienanh2709.id.vn`, nên cũng chạm tới Odoo (`odoo-platform.`), `ssh.` và `portfolio-logs.`: kiểm lại chúng sau mỗi mục. Tên menu và giới hạn của gói Free có thể khác chút so với mô tả; theo giao diện thật và ghi lại chỗ khác vào đây.

**Trước khi bật, ghi mốc:** `curl.exe -s -o NUL -w "%{http_code}\n" https://tienanh2709.id.vn/`, `/health/ready` và Odoo đều trả 200 (hoặc trang đăng nhập đối với Odoo).

1. **WAF managed rules.** Cloudflare → zone → Security → Security rules (hoặc WAF → Managed rules): kiểm bộ **Cloudflare Managed Ruleset** (gói Free) đang **Enabled**. Thường đã bật sẵn; không cần sửa.
2. **Bot Fight Mode.** Security → Bots → **Bot Fight Mode** → On. Tác động: yêu cầu giống bot bị thử thách hoặc chặn, kể cả cuộc gọi từ GitHub Actions và công cụ giám sát uptime, và áp cho cả Odoo. Kiểm: mở trang bằng trình duyệt thường vẫn vào bình thường; Odoo vẫn đăng nhập được.
3. **Rate limiting rule cho trang public.** Security → Security rules → Create rule → **Rate limiting rule**:
   - Tên: `portfolio-public-per-ip`.
   - Điều kiện (Custom filter, Edit expression): `(http.host eq "tienanh2709.id.vn" and not starts_with(http.request.uri.path, "/_next/static/") and http.request.uri.path ne "/health/ready")`.
   - Đếm theo: **IP**. Ngưỡng và chu kỳ: gói Free thường chỉ cho chu kỳ 10 giây; đặt khoảng **40 yêu cầu / 10 giây**, hành động **Block**, thời gian chặn mức tối thiểu cho phép. Giá trị này cao hơn một lần tải trang bình thường; hạ dần nếu cần, nhưng đừng đặt thấp tới mức chặn người dùng thật.
   - Giới hạn chi tiết hơn (`/api/public/contact`, `/api/auth/*`) do ứng dụng làm ở lớp API (đã có `public-read`); rule riêng cho form liên hệ thêm khi xây unit U8.
4. **Kiểm sau khi bật:**
   - Trang chủ, `/vi`, `/health/ready` vẫn 200 bằng trình duyệt; Odoo và `portfolio-logs.` (qua Access) vẫn vào được.
   - Thử rate limit: `1..60 | % { curl.exe -s -o NUL -w "%{http_code} " https://tienanh2709.id.vn/ }` phải thấy mã 429 hoặc 403 sau một số lượt; chờ vài chục giây thì trở lại 200.
   - Security → Events: thấy sự kiện của rule vừa thử.
5. **Tác động lên CI và giám sát:** nếu bước kiểm `PUBLIC_BASE_URL` của deploy bị chặn vì Bot Fight Mode (HTTP 403 hoặc trang thử thách), **gỡ biến `PUBLIC_BASE_URL`** (xem `deployment-strategy.md`). Giám sát uptime ngoài VPS nên dùng dịch vụ không bị Bot Fight Mode chặn, hoặc kiểm `/health/ready` và chấp nhận rủi ro báo nhầm.

**Quay lại:** Security → Bots → Bot Fight Mode → Off; xóa hoặc tắt rule `portfolio-public-per-ip`. Không đổi gì ở VPS hay tunnel.

**Còn lại, thuộc unit U8 (`u8-contact`):** Turnstile cho form liên hệ (widget ở trình duyệt, xác minh ở máy chủ) và rate limit 5 lần/giờ/IP cho `/api/public/contact`. Chưa làm vì form chưa tồn tại.
