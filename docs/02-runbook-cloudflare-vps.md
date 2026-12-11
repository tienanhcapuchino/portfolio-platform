# Runbook: Cloudflare Tunnel & khóa VPS – tienanh2709.id.vn

Thực hiện: 01/12/2026. Không ghi IP VPS và tunnel token vào tài liệu này.

## Trạng thái hiện tại

VPS không mở port web nào, chỉ còn SSH; Nginx, Odoo và PostgreSQL chỉ nghe nội bộ.

```mermaid
flowchart TB
    users["Người dùng<br/>3 hostname qua HTTPS"] --> cf["Cloudflare<br/>DNS CNAME · SSL Full · WAF"] --> tunnel["Tunnel vps-portfolio<br/>VPS chủ động kết nối ra"]
    owner["Bạn (quản trị)<br/>SSH port 22"] --> ufw["UFW<br/>chỉ 22/tcp LIMIT · chặn 80, 443"]
    subgraph VPS["VPS Ubuntu 26.04 · vpssieutoc"]
        cfd["cloudflared<br/>systemd service"] --> nginx["Nginx<br/>127.0.0.1:80 · 127.0.0.1:443"]
        nginx --> site["Site chính<br/>tienanh2709.id.vn · www"]
        nginx --> odoo["Odoo (Docker, --network host)<br/>127.0.0.1:8069"] --> pg[("PostgreSQL<br/>localhost (+172.17.0.1 nếu cần)")]
        sshd["sshd<br/>0.0.0.0:22"]
    end
    tunnel --> cfd
    ufw --> sshd
```

## Thông tin hệ thống

| Hạng mục | Giá trị |
| --- | --- |
| OS | Ubuntu 26.04.1 LTS, kernel 7.0.0-14, x86_64 (amd64) |
| Hostname | `vpssieutoc` |
| Domain | `tienanh2709.id.vn` (DNS trên Cloudflare) |
| Cloudflare Zero Trust | Gói Free ($0, tối đa 50 seat) |
| Tunnel | `vps-portfolio`, connector `cloudflared` 2026.11.2 chạy dạng systemd service |
| Site 1 | `tienanh2709.id.vn` và `www.tienanh2709.id.vn` (Nginx) |
| Site 2 | `odoo-platform.tienanh2709.id.vn` (Nginx → Odoo container `odoo-school`, `--network host`) |
| Nginx config | `/etc/nginx/sites-enabled/`: `00-default.conf`, `tienanh2709.id.vn.conf`, `odoo-school.tienanh2709.id.vn.conf` |
| Backup config Nginx | `/root/nginx-backup-<ngày>` |

| Dịch vụ | Địa chỉ | Công khai? |
| --- | --- | --- |
| sshd | `0.0.0.0:22`, `[::]:22` | Có (UFW LIMIT) |
| Nginx | `127.0.0.1:80`, `127.0.0.1:443` | Không |
| Odoo | `127.0.0.1:8069` | Không |
| cloudflared (metrics) | `127.0.0.1:20241` | Không |
| PostgreSQL | `localhost:5432` (+ `172.17.0.1:5432` nếu bật cho Docker bridge) | Không |

## Bước 1–2: Zero Trust và tạo Tunnel

Tunnel tạo ở dashboard chính, **Networking → Tunnels** (cùng tunnel với Zero Trust → Networks → Connectors).

1. Kích hoạt Zero Trust, chọn **Zero Trust Free** (có thể đòi phương thức thanh toán để xác minh, không bị trừ tiền).
2. **Networking → Tunnels → Create Tunnel**, tên `vps-portfolio`.
3. Setup Environment: **Debian** (Ubuntu dùng chung `.deb`), **64-bit**.
4. Chạy lệnh **Install cloudflared**, rồi **Install as service** (`sudo cloudflared service install <TOKEN>`).
5. Kiểm tra `systemctl status cloudflared` → `active (running)`; dashboard **Healthy**.

Nếu `apt update` lỗi repo:

```bash
curl -L -o cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
dpkg -i cloudflared.deb
cloudflared --version
```

Token có quyền kết nối vào tài khoản Cloudflare: không chia sẻ, không commit; lộ thì rotate.

## Bước 3: Dọn DNS records

| Bản ghi | Xử lý | Lý do |
| --- | --- | --- |
| `odoo-school` · A | Đã xóa | Thay bằng route Tunnel |
| `tienanh2709.id.vn` · A | Đã xóa | Thay bằng route Tunnel |
| `www` · CNAME → `tienanh2709.id.vn` | Đã xóa | Thay bằng route `www` riêng |
| `autodiscover` · CNAME → `autodiscover.outlook.com` | Giữ | Email Outlook; nên chuyển **DNS only** |
| MX, 2 bản ghi TXT | Giữ | Email và xác minh domain |

Sau khi thêm route: 3 CNAME (`@`, `www`, `odoo-school`) trỏ về tunnel, không còn A record lộ IP. **SSL/TLS → Overview:** mode **Full**.

## Bước 4: Published application routes

Nginx có `return 301` sang HTTPS nên route phải trỏ `https://localhost:443` (trỏ port 80 sẽ lỗi `ERR_TOO_MANY_REDIRECTS`).

| Thứ tự | Hostname | Service URL | HTTP Host Header | Origin Server Name | No TLS Verify |
| --- | --- | --- | --- | --- | --- |
| 1 | `odoo-platform.tienanh2709.id.vn` | `https://localhost:443` | `odoo-platform.tienanh2709.id.vn` | `odoo-platform.tienanh2709.id.vn` | Bật |
| 2 | `tienanh2709.id.vn` | `https://localhost:443` | `tienanh2709.id.vn` | `tienanh2709.id.vn` | Bật |
| 3 | `www.tienanh2709.id.vn` | `https://localhost:443` | `tienanh2709.id.vn` | `tienanh2709.id.vn` | Bật |

- **Origin Server Name:** Nginx chọn site theo SNI; thiếu thì rơi vào `00-default.conf`.
- **HTTP Host Header:** Nginx/Odoo nhận đúng tên miền.
- **No TLS Verify:** port 80 đóng nên Certbot không gia hạn được; site vẫn chạy khi cert gốc hết hạn.
- Odoo dùng websocket; Tunnel hỗ trợ sẵn.

## Bước 5–6: Khóa Nginx và PostgreSQL

```bash
cp -a /etc/nginx /root/nginx-backup-$(date +%F)
sed -i --follow-symlinks -E \
  -e 's/^(\s*)listen 80/\1listen 127.0.0.1:80/' \
  -e 's/^(\s*)listen 443/\1listen 127.0.0.1:443/' \
  -e '/listen \[::\]/d' \
  /etc/nginx/sites-enabled/*.conf
grep -Rn "listen" /etc/nginx/ --include=*.conf | grep -v "127.0.0.1"   # phải rỗng
nginx -t && systemctl restart nginx      # restart, KHÔNG reload (reload giữ socket 0.0.0.0)
ss -tlnp | grep nginx
```

**PostgreSQL** (`/etc/postgresql/*/main/postgresql.conf`):

- Container Odoo hiện chạy `--network host` → kết nối `127.0.0.1`, nên chỉ cần `listen_addresses = 'localhost'`.
- Chỉ khi có container **bridge** cần DB của host: `listen_addresses = 'localhost,172.17.0.1'` + trong `pg_hba.conf` thêm `host all all 172.16.0.0/12 scram-sha-256` (đặt trên khối replication) + `ufw allow from 172.16.0.0/12 to any port 5432 proto tcp` + override systemd:

```bash
mkdir -p /etc/systemd/system/postgresql@.service.d
printf '[Unit]\nAfter=docker.service\nWants=docker.service\n' > /etc/systemd/system/postgresql@.service.d/after-docker.conf
systemctl daemon-reload && systemctl restart postgresql
ss -tlnp | grep 5432
```

Dòng `host replication all 172.16.0.0/12` nên comment nếu không có replica.

**Certbot:** `certbot.timer` không tồn tại; kiểm tra `systemctl list-timers | grep -i certbot`, `/etc/cron.d/`; nếu là snap: `systemctl disable --now snap.certbot.renew.timer`.

## Bước 7: Dọn UFW

```bash
ufw delete allow 'Nginx Full'
ufw delete allow 443/tcp
ufw delete allow 80/tcp     # "non-existent rule" cho IPv4 là bình thường
ufw delete allow 22/tcp     # trùng OpenSSH
ufw limit OpenSSH
ufw default deny incoming
ufw status verbose
```

Kết quả: chỉ `22/tcp (OpenSSH)` và `(v6)` — LIMIT IN. **Docker publish port bỏ qua UFW**: không khai báo `ports`, hoặc bind `127.0.0.1`. Container gọi vào dịch vụ trên host thì vẫn bị UFW chặn (cần rule riêng như trên).

## GitLab CI (odoo-school): SSH vào VPS sau khi bật UFW LIMIT

`ufw limit` REJECT một IP mở ≥ 6 kết nối SSH trong 30 giây. Pipeline cũ chạy `ssh-keyscan -H` (5 kết nối) rồi `ssh` → `Connection refused` (exit 255). Xác nhận: `journalctl -k --since "10 min ago" | grep -i "UFW LIMIT"`.

**Cách sửa:** bỏ `ssh-keyscan`, lưu host key cố định, dùng chung một kết nối.

1. Trên máy cá nhân: `ssh-keyscan -t ed25519 <IP-VPS> 2>/dev/null`.
2. GitLab → Settings → CI/CD → Variables: `SSH_KNOWN_HOSTS` = **chỉ một dòng** `<IP-VPS> ssh-ed25519 AAAA...` (không copy dòng banner `#`). Bỏ Protect nếu branch không protect.
3. Phần đầu dòng phải khớp `DEPLOY_HOST`.
4. Xác nhận fingerprint: VPS `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` = máy cá nhân `ssh-keyscan -t ed25519 <IP> 2>/dev/null | ssh-keygen -lf -`.

```yaml
.ssh_setup:
  image: alpine:3.20
  before_script:
    - apk add --no-cache openssh-client
    - eval "$(ssh-agent -s)"
    - echo "$SSH_PRIVATE_KEY" | tr -d '\r' | ssh-add -
    - mkdir -p ~/.ssh && chmod 700 ~/.ssh
    - |
      : "${SSH_KNOWN_HOSTS:?SSH_KNOWN_HOSTS is required}"
      printf '%s\n' "$SSH_KNOWN_HOSTS" > ~/.ssh/known_hosts
      chmod 644 ~/.ssh/known_hosts
      cat > ~/.ssh/config <<'EOF'
      Host *
        StrictHostKeyChecking yes
        ControlMaster auto
        ControlPath ~/.ssh/cm-%r@%h:%p
        ControlPersist 120
        ServerAliveInterval 30
      EOF
      chmod 600 ~/.ssh/config
```

File `.gitlab-ci.yml` đầy đủ đã sửa: `extras/odoo-school/.gitlab-ci.yml`. Trong đó: `PROD_DB_HOST` nên là `127.0.0.1` (Odoo `--network host`); environment URL dùng `https://odoo-school.tienanh2709.id.vn`; job log không nên lộ IP nếu project public.

## Kiểm tra, xử lý sự cố, rollback

```bash
for h in odoo-platform.tienanh2709.id.vn tienanh2709.id.vn www.tienanh2709.id.vn; do
  echo "== $h"; curl -sI https://$h | grep -iE "^HTTP|cf-ray|location"
done
systemctl status cloudflared --no-pager
ss -tlnp
ufw status verbose
```

Từ máy cá nhân: `curl -k --max-time 5 https://<IP-VPS>` phải timeout.

| Triệu chứng | Nguyên nhân | Cách sửa |
| --- | --- | --- |
| `ERR_TOO_MANY_REDIRECTS` | Route trỏ `http://localhost:80` khi Nginx redirect HTTPS, hoặc SSL Flexible | `https://localhost:443`; SSL **Full** |
| 502 Bad Gateway | Chưa bật No TLS Verify / Nginx chết | Bật No TLS Verify; `systemctl status nginx` |
| Ra sai site | Thiếu Origin Server Name / Host Header | Điền đúng trong TLS và HTTP |
| Error 1033 | `cloudflared` không chạy | `systemctl restart cloudflared`; `journalctl -u cloudflared -n 50` |
| Lỗi trùng bản ghi khi thêm route | Còn A/CNAME cũ | Xóa bản ghi cũ |
| Nginx vẫn nghe `0.0.0.0` | Dùng `reload` | `systemctl restart nginx` |
| `apt update` lỗi repo cloudflared | Ubuntu quá mới | Cài `.deb` từ GitHub |
| CI `Connection refused` port 22 | UFW LIMIT | Bỏ `ssh-keyscan`, dùng `SSH_KNOWN_HOSTS` + ControlMaster, đợi 30 giây |
| Container không tới được Postgres host | `listen_addresses` / UFW / pg_hba | Xem Bước 5–6 |

**Rollback Nginx:** `cp -a /root/nginx-backup-*/sites-available/* /etc/nginx/sites-available/ && nginx -t && systemctl restart nginx`.

**Rollback khẩn cấp về trỏ IP:** `ufw allow 'Nginx Full'`, khôi phục Nginx, xóa route Tunnel, tạo lại A record `@`, `odoo-school` (Proxied) và CNAME `www`.

## Việc còn lại

- [ ] Xác nhận PostgreSQL đã restart, `ss -tlnp | grep 5432` đúng như kỳ vọng; Odoo vẫn chạy
- [ ] Quyết định `listen_addresses`: quay về `'localhost'` (đủ cho Odoo `--network host`) hay giữ `172.17.0.1`; nếu quay về thì bỏ rule UFW 172.16.0.0/12 và override systemd
- [ ] Từ máy cá nhân: `curl -k --max-time 5 https://<IP-VPS>` timeout
- [ ] Tắt timer/cron Certbot nếu có
- [ ] `autodiscover` → DNS only
- [ ] Redirect Rule `www` → apex (301)
- [ ] User `deploy` + SSH key; tắt `PermitRootLogin`, `PasswordAuthentication`
- [ ] `fail2ban`, `unattended-upgrades`
- [ ] Biến `SSH_KNOWN_HOSTS` trong GitLab, chạy lại pipeline odoo-school
- [ ] SSH qua Cloudflare Access (`ssh.tienanh2709.id.vn` → `ssh://localhost:22`, `ProxyCommand cloudflared access ssh --hostname %h`), thử OK rồi mới `ufw delete allow OpenSSH`
- [ ] Service token cho CI deploy qua SSH (policy Service Auth)
- [ ] Access application cho admin/stats/logs/storage của portfolio (Include Emails, không Everyone)
