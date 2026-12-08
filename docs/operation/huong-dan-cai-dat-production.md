# Hướng dẫn cài đặt production (VPS, Cloudflare, GitHub)

Làm theo thứ tự; mỗi bước có phần **Kiểm** để biết đã đúng trước khi sang bước sau. Tên menu của Cloudflare và GitHub đôi khi đổi chút; ý nghĩa giữ nguyên. Nguồn chuẩn: `deploy/README.md` mục 3. Không dán secret (khóa riêng, token, mật khẩu) vào chat, issue hay file được commit.

Ký hiệu: **[máy bạn]** = PowerShell trên Windows; **[VPS]** = SSH vào VPS bằng tài khoản quản trị hiện có (root hoặc sudo); **[CF]** = dashboard Cloudflare; **[GH]** = trang GitHub.

Quy tắc an toàn: VPS dùng chung với Odoo `odoo-school`. Chỉ làm đúng các lệnh trong hướng dẫn; không sửa Nginx, không đụng site cũ, không tắt `PermitRootLogin`/`PasswordAuthentication` trong lúc này.

## Bước 0. Merge PR

Nút Run workflow chỉ xuất hiện khi `deploy.yml`, `rollback.yml`, `test.yml` đã nằm trên `main`, và `deploy.yml` chỉ chạy được khi khởi chạy từ `main`. Merge PR (merge commit, `ci-gate` xanh) trước khi sang Bước 5.

## Bước 1. VPS: user `deploy`, khóa SSH, thư mục

### 1.1. Tạo cặp khóa SSH riêng cho CI **[máy bạn]**

```powershell
ssh-keygen -t ed25519 -f "$HOME\.ssh\portfolio_deploy" -C "portfolio-deploy-ci" -N '""'
```

(`-N '""'` = không đặt passphrase, vì CI không nhập được.) Có hai file: `portfolio_deploy` (khóa **riêng**, chỉ dùng ở Bước 3) và `portfolio_deploy.pub` (khóa công khai). Xem khóa công khai:

```powershell
Get-Content "$HOME\.ssh\portfolio_deploy.pub"
```

### 1.2. Tạo user `deploy` và cho phép khóa **[VPS]**

```bash
sudo adduser --disabled-password --gecos "" deploy
sudo usermod -aG docker deploy
sudo install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
echo 'DÁN-NGUYÊN-DÒNG-KHÓA-CÔNG-KHAI-Ở-1.1' | sudo tee /home/deploy/.ssh/authorized_keys
sudo chown deploy:deploy /home/deploy/.ssh/authorized_keys
sudo chmod 600 /home/deploy/.ssh/authorized_keys
```

Lưu ý: nhóm `docker` tương đương quyền root trên máy. Thiết kế chấp nhận điều này; vì vậy khóa riêng chỉ nằm trong secret của GitHub Environment có người duyệt.

### 1.3. Thư mục cho portfolio **[VPS]**

```bash
sudo install -d -m 755 -o deploy -g deploy /opt/portfolio
sudo install -d -m 700 -o deploy -g deploy /opt/portfolio/shared
```

### 1.4. Lấy dòng host key cho `SSH_KNOWN_HOSTS` **[VPS]**

```bash
cut -d' ' -f1,2 /etc/ssh/ssh_host_ed25519_key.pub
```

Ra một dòng dạng `ssh-ed25519 AAAA...`. Dòng cuối cùng để đặt vào secret (Bước 3) là: `ssh.tienanh2709.id.vn ssh-ed25519 AAAA...` (thêm tên máy phía trước, **một dòng**, không có dòng bắt đầu bằng `#`). Đối chiếu dấu vân tay nếu muốn chắc: trên VPS `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`.

### Kiểm

**[VPS]** `id deploy` (có nhóm `docker`), `ls -ld /opt/portfolio /opt/portfolio/shared` (chủ `deploy`, `shared` là `drwx------`). **[máy bạn]** (tạm thời, qua IP nếu SSH còn mở): `ssh -i "$HOME\.ssh\portfolio_deploy" deploy@<IP-VPS> docker ps` phải chạy được và không hỏi mật khẩu.

## Bước 2. Cloudflare: SSH qua Access cho CI

### 2.1. Route SSH trên tunnel hiện có **[CF]**

Zero Trust → **Networks → Tunnels** → tunnel `vps-portfolio` → **Published application routes → Add**: Subdomain `ssh`, Domain `tienanh2709.id.vn`, Service type **SSH**, URL `localhost:22` (tức `ssh://localhost:22`). Lưu. Cloudflare tự tạo bản ghi CNAME.

### 2.2. Service token **[CF]**

Zero Trust → **Access → Service credentials → Service Tokens → Create Service Token**: tên `portfolio-ci-deploy`, thời hạn 1 năm (ghi lịch gia hạn). **Client ID** và **Client Secret** chỉ hiện một lần: lưu vào trình quản lý mật khẩu ngay (dùng ở Bước 3).

### 2.3. Ứng dụng Access cho SSH **[CF]**

Zero Trust → **Access → Applications → Add an application → Self-hosted**: tên `portfolio-ssh`; Application domain `ssh.tienanh2709.id.vn`. Hai policy:

1. `owner`: Action **Allow**, Include → Emails = email của bạn.
2. `ci`: Action **Service Auth** (không phải Allow), Include → Service Token = `portfolio-ci-deploy`.

### Kiểm **[máy bạn]**

Cần `cloudflared` trên Windows (`winget install Cloudflare.cloudflared`). Đặt biến trong phiên shell rồi thử:

```powershell
$env:TUNNEL_SERVICE_TOKEN_ID = '<Client ID>'
$env:TUNNEL_SERVICE_TOKEN_SECRET = '<Client Secret>'
ssh -i "$HOME\.ssh\portfolio_deploy" -o ProxyCommand="cloudflared access ssh --hostname ssh.tienanh2709.id.vn" deploy@ssh.tienanh2709.id.vn "id"
```

Lần đầu hỏi xác nhận host key: đối chiếu với dấu vân tay ở 1.4 rồi gõ `yes`. Ra `uid=...(deploy)` là đạt. Lỗi 403 = sai policy (phải là Service Auth); lỗi 1033 = tunnel không chạy. **Chưa** chạy `ufw delete allow OpenSSH`: giữ SSH trực tiếp cho tới khi cả CI chạy ổn.

## Bước 3. GitHub: Environment `production`

**[GH]** Repo → **Settings → Environments → New environment** → `production`.

- **Required reviewers**: thêm tài khoản của bạn. Bỏ chọn *Prevent self-review* (nếu có) vì bạn là người duy nhất.
- **Deployment branches and tags** → *Selected branches and tags* → thêm `main`.
- **Environment secrets → Add secret** (5 cái, tên đúng từng ký tự):

| Tên | Giá trị |
|---|---|
| `SSH_PRIVATE_KEY` | Toàn bộ file `portfolio_deploy` (mở bằng Notepad, chép từ `-----BEGIN` đến `-----END ...-----`) |
| `SSH_KNOWN_HOSTS` | Dòng ở 1.4: `ssh.tienanh2709.id.vn ssh-ed25519 AAAA...` |
| `DEPLOY_HOST` | `ssh.tienanh2709.id.vn` |
| `CF_ACCESS_CLIENT_ID` | Client ID ở 2.2 |
| `CF_ACCESS_CLIENT_SECRET` | Client Secret ở 2.2 |

- **Environment variables**: chưa thêm `PUBLIC_BASE_URL` (chỉ thêm sau khi chuyển apex, Bước 11).

Kiểm tra thêm ở **Settings** của repo (nếu chưa làm, `deploy/README.md` mục 2): *Actions → General → Workflow permissions = Read repository contents*; *Code security* bật secret scanning và push protection.

Sau khi xong, xóa file khóa riêng trên máy nếu không cần giữ: `Remove-Item "$HOME\.ssh\portfolio_deploy"` (hoặc cất vào trình quản lý mật khẩu).

## Bước 4. VPS: file cấu hình `shared/.env`

**[VPS]**, với user `deploy` (`sudo -iu deploy`). Tạo giá trị ngẫu nhiên:

```bash
openssl rand -hex 32     # REVALIDATE_SECRET
openssl rand -hex 12     # mật khẩu database portfolio (chỉ chữ và số)
openssl rand -hex 12     # SEQ_ADMIN_PASSWORD
```

Tạo `/opt/portfolio/shared/.env` (dùng `nano`), nội dung:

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

Rồi `chmod 600 /opt/portfolio/shared/.env`. Hai khóa Seq để trống tới Bước 9. `GHCR_OWNER` và `TAG` do từng release đặt, không cần ghi ở đây.

### Kiểm
`stat -c '%a %U' /opt/portfolio/shared/.env` → `600 deploy`.

## Bước 5. Chạy `deploy.yml` chế độ `prepare`, rồi mở công khai gói GHCR

**[GH]** **Actions → deploy → Run workflow**: Branch `main`, ref `main`, mode `prepare`, skip_tests tắt. Job `tests` chạy test, build, quét, rồi đẩy ảnh; job `release` chờ bạn duyệt (**Review deployments → production → Approve**). Kết quả: `releases/<sha>` nằm trên VPS, chưa pull, chưa chạy gì.

Sau lần chạy này mới có package. **[GH]** trang cá nhân (hoặc tổ chức) → **Packages** → từng package `portfolio-platform-web`, `-admin`, `-api`, `-migrator`, `-tools` → **Package settings → Danger Zone → Change visibility → Public**.

### Kiểm **[VPS]**
`cat /opt/portfolio/releases/*/release.env` lấy một dòng `IMAGE_WEB=...`, rồi `docker pull <giá trị đó>` (không đăng nhập) phải tải được.

## Bước 6. VPS: PostgreSQL 17 của host

Đây là bước duy nhất có thể làm Odoo gián đoạn ngắn (nếu phải khởi động lại PostgreSQL). Làm khi bạn chọn được thời điểm. Làm đúng `deploy/README.md` mục 3.2: **sao lưu `postgresql.conf` và `pg_hba.conf`**, chạy các lệnh kiểm chỉ đọc mục 3–7 của `docs/operation/environment-provisioning/validation-report.md`, tạo role/database `portfolio`, thêm các dòng `pg_hba.conf` lên đầu, UFW cho `.11`–`.13`, kiểm `pg_hba_file_rules` và `pg_file_settings` rỗng lỗi, reload, kiểm Odoo. Gửi tôi kết quả các lệnh kiểm trước khi bạn sửa file: tôi sẽ đối chiếu với trạng thái thật.

## Bước 7. Cloudflare: tunnel `portfolio` và `.env.cloudflared`

**[CF]** Networks → Tunnels → **Create a tunnel** → Cloudflared → tên `portfolio`. Ở trang hướng dẫn cài, **chỉ sao chép token** (chuỗi sau `cloudflared service install`); **không chạy lệnh cài trên VPS** (container Compose sẽ chạy tunnel). Không dùng token của `vps-portfolio`.

**[VPS]** (user `deploy`): tạo `/opt/portfolio/shared/.env.cloudflared` với một dòng `TUNNEL_TOKEN=<token>`, `chmod 600`.

## Bước 8. Phép thử cách ly và khởi động `seq`, `cloudflared`

Theo `deploy/README.md` mục 3.3. Tôi sẽ hướng dẫn chi tiết khi bạn xong Bước 1–7.

## Bước 9. Access và route cho `portfolio-logs`, `portfolio-admin`, `portfolio-preview`; khóa Seq

Theo `deploy/README.md` mục 3.3–3.4 (tạo Access **trước**, route **sau**; route `^/internal/` trả 404 phải đứng trước route tới `web`).

## Bước 10. Deploy bình thường

`deploy.yml` mode `deploy` cho cùng SHA (pull, migrate, up, smoke, promote).

## Bước 11. Chuyển apex và thêm `PUBLIC_BASE_URL`

Theo `deploy/README.md` mục 3.5, sau đó **[GH]** Environment `production` → Variables → `PUBLIC_BASE_URL` = `https://tienanh2709.id.vn`.
