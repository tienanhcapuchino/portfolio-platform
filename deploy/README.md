# deploy/ – chạy cục bộ, PostgreSQL, branch protection và checklist VPS

Mọi lệnh chạy từ gốc repo bằng PowerShell 7 (`pwsh`), trừ các khối `bash`/`sql` ghi rõ là chạy trên VPS.

Quy tắc không đổi: không service nào publish port; không commit secret; mọi lệnh Compose dùng tên project `portfolio`; không chạy `docker system prune` hay prune không có bộ lọc; trên VPS chỉ thêm cấu hình cho portfolio, không sửa gì của `odoo-school` và site cũ.

## Nội dung thư mục

| File | Dùng để |
| --- | --- |
| `docker-compose.yml` | Stack `portfolio`; `cloudflared` thuộc profile `edge`; `db-isolation-check`, `smoke` (profile `checks`) và `lighthouse` chạy theo yêu cầu |
| `docker-compose.e2e.yml` | Phần ghi đè cho E2E (Playwright chạy trong mạng Compose) |
| `*.Dockerfile` | Image `web`, `admin`, `api`, `migrator`, và image công cụ (`tools`, `lighthouse`, `e2e`) |
| `.env.example`, `.env.cloudflared.example` | File mẫu, chỉ có giá trị giữ chỗ |
| `admin/` | Cấu hình nginx và script ghi `/config.js` lúc container khởi động |
| `smoke/`, `seq/`, `lighthouse/` | Script chạy trong container kiểm chứng |
| `remote/release.sh` | Script `bash` chạy trên VPS (nhận release, pull, migrate, up, smoke, promote, restore, prune); `deploy.yml` và `rollback.yml` chép nó lên `/opt/portfolio/bin/` |

## 1. Chạy cục bộ trên Windows

### 1.1. Cần có

- .NET SDK theo `global.json`, Node.js theo `.nvmrc`, pnpm theo `packageManager` trong `package.json`, PowerShell 7.
- Docker Desktop đang chạy.
- Gốc dự án là git repository (quét secret cần danh sách file của git).
- PostgreSQL 17 cài trên Windows (chỉ cần cho Compose, smoke, E2E và phép thử cách ly; build và test không cần).

### 1.2. Cổng chất lượng

```powershell
pwsh -File scripts/verify.ps1
```

Gồm: cài package theo lock file, luật Compose, quét secret, build `-warnaserror`, kiểm hợp đồng API, test backend (Testcontainers), test script, lint, format, typecheck, test UI và coverage ≥ 80% cho từng phần backend, web, admin. Dừng ở lỗi đầu tiên.

Sau khi đổi API: `pwsh -File scripts/update-contract.ps1`, xem lại thay đổi trong `packages/api-client`.

### 1.3. Chuẩn bị PostgreSQL (làm một lần)

PostgreSQL mặc định cho mọi user `CONNECT` vào database khác, nên cách ly nằm ở `pg_hba.conf`. Chỉ thêm dòng khớp user `portfolio`; các database khác trên máy không bị sửa.

1. Sao lưu `pg_hba.conf` (đường dẫn: `SHOW hba_file;`).
2. Thêm **lên đầu** file, đúng thứ tự (cho phép trước, `reject` sau):

   ```text
   # portfolio: chỉ vào database portfolio
   host    portfolio   portfolio   127.0.0.1/32   scram-sha-256
   host    portfolio   portfolio   ::1/128        scram-sha-256
   host    all         portfolio   0.0.0.0/0      reject
   host    all         portfolio   ::/0           reject
   ```

   Địa chỉ nguồn mà PostgreSQL trên Windows nhìn thấy khi container nối tới `host.docker.internal` phụ thuộc Docker Desktop. Nếu phép thử cách ly hoặc migrator báo bị `reject`, đọc địa chỉ ghi trong log của PostgreSQL (`pg_hba.conf rejects connection for host "..."`) và thêm một dòng cho phép `/32` (hoặc `/128`) cho đúng địa chỉ đó, đặt trên các dòng `reject`.
3. Kiểm file không có lỗi rồi nạp lại:

   ```sql
   SELECT line_number, error FROM pg_hba_file_rules WHERE error IS NOT NULL;  -- phải rỗng
   SELECT pg_reload_conf();
   ```

4. Tạo role và database. Script chỉ tạo hoặc sửa role `portfolio` (không đặc quyền, `CONNECTION LIMIT 25`, `scram-sha-256`) và database `portfolio`; mật khẩu hỏi tương tác (hoặc đọc `PORTFOLIO_DB_PASSWORD`), `psql` tự hỏi mật khẩu quản trị. Mật khẩu ít nhất 12 ký tự; dùng chữ và số để không phải thoát ký tự trong chuỗi kết nối và trong Compose (tránh `;`, `'`, `"`, `$`, `\`).

   ```powershell
   pwsh -File scripts/db/prepare-database.ps1
   ```

   Lần đầu chưa có `deploy/.env` thì script thoát mã 2 và báo phép thử cách ly **chưa** chạy.
5. Tạo `deploy/.env` từ file mẫu rồi điền mật khẩu vào `PORTFOLIO_CONNECTION_STRING`:

   ```powershell
   Copy-Item deploy/.env.example deploy/.env
   ```

6. Chạy lại script ở bước 4 để chạy phép thử cách ly từ container trong mạng `portfolio`. Phép thử chỉ đạt khi mọi database khác đều từ chối đăng nhập vì quy tắc xác thực; lỗi mạng hay quá giờ cũng tính là trượt.

### 1.4. Kiểm tra walking skeleton

```powershell
pwsh -File scripts/skeleton-check.ps1
```

Chạy `verify.ps1`, build image, `up` (migrator, seq, api, web, admin), đặt retention Seq 7 ngày, smoke test (health, readiness, trang chủ "operational", tìm log theo `traceId` trong Seq, p95), phép thử cách ly và Lighthouse (làm nóng trang một lần, đo 3 lượt, trung vị của cả bốn hạng mục phải ≥ 95). Thêm `-SkipVerify` nếu vừa chạy `verify.ps1`. Stack tiếp tục chạy sau khi script xong.

E2E (Playwright và axe, trên chính image đã build):

```powershell
pwsh -File scripts/e2e.ps1
```

Báo cáo và trace nằm trong `test-results/e2e/`.

Dừng stack (chỉ project `portfolio`, giữ volume log):

```powershell
docker compose --project-name portfolio down
```

Sau khi chạy E2E, `api` đang dùng môi trường `E2E`; chạy lại `skeleton-check.ps1` để tạo lại container với cấu hình của `deploy/.env`.

### 1.5. Phát triển giao diện

Không port nào được publish, nên trình duyệt trên Windows không mở được stack Compose (kể cả Seq). Khi phát triển:

```powershell
pnpm --filter ./apps/web dev
pnpm --filter ./apps/admin dev
```

Muốn trang chủ báo "operational", chạy api ngoài Docker cùng database. Đặt biến trong phiên shell (không ghi vào file được commit):

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:ConnectionStrings__Portfolio = 'Host=localhost;Database=portfolio;Username=portfolio;Password=<mật khẩu>'
dotnet run --project src/Portfolio.Api --no-launch-profile
```

api nghe ở `http://localhost:5000` (mặc định mà web dùng khi không có `API_INTERNAL_URL`). Database chưa có migration thì readiness là 503; chạy stack Compose một lần để `migrator` áp migration.

### 1.6. Dữ liệu mẫu và đo độ trễ đọc (U2)

Lệnh `seed-sample` của api nạp dữ liệu mẫu song ngữ vào database của stack. Nó chỉ chạy khi `ASPNETCORE_ENVIRONMENT` đúng bằng `Development`, `Testing` hoặc `E2E` (phân biệt hoa thường); môi trường khác thì từ chối với mã thoát 1. Chạy lại không tạo trùng (khóa là slug). `scripts/e2e.ps1` tự gọi lệnh này sau khi stack khỏe.

Bộ mặc định (không có `--scale`) còn tạo 23 tin nhắn liên hệ giả cho màn Tin nhắn của admin (người gửi `sample-sender-NN@example.com`, 5 tin mới nhất chưa đọc, một tin chứa chuỗi giống HTML). Khóa của tin là email người gửi: chạy lại không tạo trùng và không đổi trạng thái đã đọc; tin đã xóa được tạo lại. Production bị từ chối như trên, nên không có tin mẫu ở production.

Lệnh `seed-cv` của api nạp nội dung thật từ CV của chủ site (hồ sơ, kinh nghiệm, kỹ năng, 3 dự án và trang chính sách riêng tư `privacy` ở dạng **nháp** cả hai ngôn ngữ, để chủ site đọc lại trong admin rồi xuất bản từng ngôn ngữ; nguồn: `src/Portfolio.Infrastructure/Content/Seeding/CvContent.cs`). Khác `seed-sample`, nó dùng được trên production và chỉ chạy khi người dùng gọi tay (api, migrator và deploy không bao giờ gọi). Nó chỉ tạo mới: bản ghi đã tồn tại (khóa là slug hoặc id cố định) được giữ nguyên, nên chạy lại hoặc chạy sau khi đã sửa trong admin không ghi đè gì. Hồ sơ chỉ được tạo khi bảng `profile` còn trống. Trên VPS, dưới user `deploy`:

```bash
docker exec portfolio-api-1 dotnet Portfolio.Api.dll seed-cv
```

Lệnh chạy trong container `api` đang chạy (đã có sẵn chuỗi kết nối database), nên không cần đường dẫn release hay file compose. Kiểm tên container bằng `docker ps`. Thành công thì log in `CV content written: N created, M skipped`; mã thoát 0.
Sau khi nạp, web đọc dữ liệu qua API công khai; nếu trang chưa đổi, chờ hết thời gian cache hoặc kích hoạt revalidate như khi sửa nội dung.

Cả `scripts/e2e.ps1` và `scripts/measure-read-latency.ps1` chạy **vòng bảo vệ** (`scripts/lib/stack-guard.ps1`) trước mọi thao tác. Vòng bảo vệ từ chối khi: môi trường không phải ba giá trị trên (hoặc không khai báo); profile `edge` đang bật; có container `cloudflared` của project `portfolio` ở bất kỳ trạng thái nào; container `api` đang có là `Production`. Khi từ chối, không có container nào bị khởi động, dừng hay xóa. Đừng tìm cách vượt qua: sửa điều kiện rồi chạy lại.

Đo độ trễ đọc của các API công khai (chỉ trên máy dev, không nằm trong `verify.ps1` vì số đo phụ thuộc máy):

```powershell
pwsh -File scripts/measure-read-latency.ps1
```

Script dựng một PostgreSQL tạm (service `loaddb`, dữ liệu trong bộ nhớ, không publish port, profile `load`) cùng migrator, seq và api, kiểm tra api thật sự trỏ vào `loaddb`, nạp bộ dữ liệu lớn (`seed-sample --scale`: 50 dự án, 200 bài viết, 50 kinh nghiệm, 200 kỹ năng), rồi bắn 50 yêu cầu/giây trong 60 giây sau 10 giây khởi động. p95 lấy từ nhật ký yêu cầu của api. Ngưỡng: p95 mỗi endpoint không quá 300 ms, danh sách lớn nhất không quá 1.000.000 byte, bộ nhớ đỉnh của api không quá 80% giới hạn, không khởi động lại, không có phản hồi ngoài 2xx. Không đạt thì thoát với mã 1; không hạ ngưỡng. Cuối cùng script chạy `down` (không bao giờ `-v`) và trả lại hai biến tiến trình đã đặt. Không bao giờ dùng `down -v` hay `prune` trên máy dev dùng chung.

### 1.7. Trang công khai (U3): biến môi trường, e2e, Lighthouse và đo tải

Biến mới của `deploy/.env` (xem `.env.example`):

| Biến | Dùng bởi | Ghi chú |
|---|---|---|
| `REVALIDATE_SECRET` | api, web | Bắt buộc, từ 32 ký tự, ngẫu nhiên (`openssl rand -hex 32`). Api ký thông báo "nội dung đã đổi", web kiểm tra. Production không khởi động nếu thiếu. Không đưa vào repo. |
| `SITE_URL`, `SITE_NAME` | web | Địa chỉ công khai (canonical, sitemap) và tên dự phòng. |
| `UMAMI_WEBSITE_ID`, `UMAMI_SCRIPT_ORIGIN` | web | Bật Umami chỉ khi có cả hai; mặc định tắt. **Khi bật, sửa và đăng lại trang chính sách `privacy` trong admin**: bản seed nói "không dùng phân tích của bên thứ ba", câu đó không còn đúng. |
| `PRODUCTION_CASE_STUDY_SLUG` | web | Slug case study "trang này là một hệ thống production". |
| `STATUS_PAGE_URL` | web | Địa chỉ trang trạng thái công khai (chỉ https). Để trống thì trang chủ không hiện dòng uptime; có giá trị thì hiện link tới trang đó. |
| `FEATURE_BLOG`, `FEATURE_CONTACT`, `FEATURE_RSS` | web (`FEATURE_CONTACT` cả api, xem 1.11) | Mặc định `false`; U7 và U8 bật. |
| `TURNSTILE_SITE_KEY` | web, admin, api | Khóa công khai. Trang liên hệ của web chỉ bật khi `FEATURE_CONTACT=true` **và** có khóa này (xem 1.11). |

Tải CV đi thẳng từ trình duyệt tới api qua route tunnel hiện có `^/api/public/` (không có route `/cv.pdf` trong web). Stack e2e, Lighthouse và đo tải không có tunnel, nên `docker-compose.e2e.yml` đặt `PROXY_PUBLIC_API=1` cho web để nó chuyển `/api/public/*` sang api; production không đặt biến này. Route `/internal/revalidate` của web chỉ nhận từ mạng Compose (host nằm trong `INTERNAL_HOSTS`, không có header `CF-*`), mọi truy cập qua tunnel nhận 404.

`scripts/e2e.ps1` và `scripts/lighthouse.ps1` tự đặt một **hằng số kiểm thử** cho `REVALIDATE_SECRET` khi shell chưa có (không phải bí mật, chỉ cho stack không có dữ liệu thật) rồi gỡ đi sau khi chạy. Lighthouse đo 7 trang (trang chủ en và vi, danh sách dự án, một case study, CV, trang liên hệ en và vi), mỗi hạng mục trung vị phải ≥ 95.

Đo tải trang công khai (chỉ máy dev):

```powershell
pwsh -File scripts/measure-web.ps1
```

Cùng vòng bảo vệ và cách dọn dẹp như `measure-read-latency.ps1`: 50 yêu cầu/giây trong 60 giây vào các trang song ngữ, p95 không quá 200 ms, chỉ 200, bộ nhớ đỉnh của web không quá 80% giới hạn, không khởi động lại. `scripts/check-bundle-size.ps1` (nằm trong `verify.ps1`) build web và yêu cầu JavaScript mỗi trang không quá 150 KB gzip.

### 1.8. Đăng nhập admin bằng mật khẩu (u1-password-login)

API có nhóm route `/api/admin` (đăng nhập, đăng xuất, trạng thái phiên) nhưng **mặc định tắt**: khi `ADMIN_AUTH_ENABLED` không phải `true`, mọi đường dẫn dưới `/api/admin` trả `404` JSON (`not_found`) và admin hiện màn "chưa bật đăng nhập". Các biến (không biến nào là bí mật; mật khẩu admin không bao giờ nằm trong `.env`):

| Biến Compose | Cấu hình của api | Mặc định | Ghi chú |
| --- | --- | --- | --- |
| `ADMIN_AUTH_ENABLED` | `AdminAuth__Enabled` | `false` | Bật nhóm route `/api/admin`. Lệnh `seed-admin` chạy được cả khi cờ tắt |
| `ADMIN_ALLOWED_ORIGIN` | `AdminAuth__AllowedOrigin` | rỗng | Origin của trang admin đúng như trình duyệt gửi (ví dụ `https://portfolio-admin.tienanh2709.id.vn`, không có đường dẫn). Bắt buộc khi cờ bật ngoài môi trường Development, thiếu thì api không khởi động |
| `ADMIN_PASSWORD_ITERATIONS` | `AdminAuth__PasswordIterations` | `210000` | Số vòng PBKDF2, từ 210000 đến 5000000; ngoài khoảng thì api và `seed-admin` từ chối khởi động |
| `ADMIN_SECURE_COOKIE` | `AdminAuth__SecureCookie` | `true` | Chỉ stack e2e (chạy HTTP) đặt `false` |
| `ADMIN_ENCRYPTION_KEY` | `AdminAuth__EncryptionKey` | rỗng | **Bí mật** (u2-two-factor): base64 của đúng 32 byte, mã hóa khóa TOTP (AES-256-GCM) và dẫn xuất khóa HMAC của mã khôi phục. Bắt buộc khi cờ bật: thiếu, sai base64 hoặc sai độ dài thì api không khởi động (thông báo không chứa giá trị khóa). Chỉ service `api` nhận biến này |

Từ u2-two-factor không còn đường đăng nhập chỉ bằng mật khẩu: biến `ADMIN_TWO_FACTOR_REQUIRED` đã bị gỡ khỏi Compose và `.env.example`. `login` luôn chỉ cấp vé chờ (cookie `pf_pending`), phiên (`pf_session`) chỉ do bước 2 hoặc hoàn tất thiết lập tạo ra.

**Khóa mã hóa `ADMIN_ENCRYPTION_KEY` (tạo, sao lưu, đọc lại, mất khóa):**

- **Tạo** (một lần, trên VPS, user `deploy`): `/opt/portfolio/bin/release.sh gen-admin-key`. Lệnh ghi khóa vào `/opt/portfolio/shared/.env` (quyền 600) **chỉ khi chưa có giá trị**, in khóa **một lần** ra terminal rồi không bao giờ in lại; chạy lần hai khi đã có khóa thì không đổi gì. Cục bộ: `openssl rand -base64 32` hoặc `[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))`, đặt vào `deploy/.env`. Khóa không bao giờ được commit, không nằm trong ảnh Docker hay cơ sở dữ liệu.
- **Sao lưu**: cất khóa cùng nơi cất bản sao lưu của `.env` (trình quản lý mật khẩu), tách khỏi bản sao lưu cơ sở dữ liệu. Khóa và dữ liệu mã hóa nằm ở hai nơi nên một bản sao rò rỉ của cơ sở dữ liệu không đủ để dò khóa TOTP hay mã khôi phục.
- **Đọc lại**: `grep '^ADMIN_ENCRYPTION_KEY=' /opt/portfolio/shared/.env` trong phiên SSH của `deploy` (chỉ người có quyền đọc `.env`). Không đưa khóa vào dòng lệnh, log hay ticket.
- **Mất hoặc đổi khóa**: chưa có quy trình đổi khóa. Khóa TOTP và mã khôi phục đã lưu không dùng được nữa; `2fa/verify` với mã ứng dụng trả `500` (lỗi hệ thống, không phải "mã sai") và log ghi một dòng cố định. Cách duy nhất là `/opt/portfolio/bin/release.sh reset-admin-2fa`, rồi đăng nhập lại và thiết lập 2FA với khóa mới.
- **Đặt lại 2FA** (mất ứng dụng xác thực và hết mã khôi phục, hoặc mất khóa mã hóa): `/opt/portfolio/bin/release.sh reset-admin-2fa` xóa khóa TOTP, mã khôi phục, vé chờ và hủy mọi phiên; không cần khóa mã hóa và chạy được cả khi đăng nhập đang tắt. In `2FA reset` hoặc `2FA was not enabled` (mã thoát `0`); `3` chưa có tài khoản admin; `1` lỗi bất ngờ; `2` đầu vào sai.
- **Không rollback về SHA của U1 sau khi bật 2FA**: image U1 không biết bảng 2FA và có đường đăng nhập chỉ-mật-khẩu cũ (cờ `TwoFactorRequired`), nên chạy lại nó trên cơ sở dữ liệu đã bật 2FA là hạ bảo vệ. Migration của U2 tương thích ngược về mặt kỹ thuật (image cũ vẫn chạy trên schema mới) nhưng quy tắc này là của vận hành. Muốn đóng đăng nhập khẩn cấp: đặt `ADMIN_AUTH_ENABLED=false` hoặc gỡ route 4 của tunnel. `ADMIN_AUTH_ENABLED` giữ `false` ở production tới khi U3 (khóa tài khoản, giới hạn tần suất) xong.

**Tạo tài khoản admin (một lần, trên VPS, dưới user `deploy`, trong phiên SSH có terminal):**

```bash
/opt/portfolio/bin/release.sh seed-admin
```

Lệnh hỏi email, rồi mật khẩu hai lần (không hiện ra). Giá trị chỉ đi vào container `api` qua biến môi trường của `docker exec` (dòng lệnh chỉ có tên biến), không in ra, không ghi log. Mã thoát: `0` đã tạo hoặc đã đổi mật khẩu (in `Admin account created` hoặc `Admin password changed`; đổi mật khẩu hủy mọi phiên đang đăng nhập); `1` lỗi bất ngờ (ví dụ không có database); `2` đầu vào sai (thiếu hoặc rỗng, email không hợp lệ, số vòng ngoài khoảng); `3` đã có tài khoản với email khác (chỉ có một tài khoản admin). Chạy lại với cùng email là cách đổi mật khẩu. Lệnh con có trên VPS sau lần deploy đầu tiên có `release.sh` này (workflow chép nó lên `/opt/portfolio/bin/release.sh`).

**Bật đăng nhập trên VPS** (chỉ sau khi giới hạn tần suất và khóa tài khoản của Unit sau đã xong; chưa có chúng thì mỗi lần đăng nhập tốn một lần băm PBKDF2 và không có giới hạn số lần thử):

1. Đảm bảo hai route của tunnel đã có theo bảng 3.4: route 4 `portfolio-admin.tienanh2709.id.vn` `^/api/admin/` → `http://api:8080` phải đứng **trước** route 5 `portfolio-admin.tienanh2709.id.vn` → `http://admin:8080`, và Access `portfolio-admin` đứng trước cả hai. Thiếu route 4 thì `/api/admin/` rơi vào nginx của admin (trả `index.html`) và admin báo "không kết nối được API".
2. Chạy `seed-admin` như trên, rồi `release.sh gen-admin-key` (nếu `.env` chưa có `ADMIN_ENCRYPTION_KEY`) và sao lưu khóa.
3. Trong `/opt/portfolio/shared/.env` (quyền 600) đặt `ADMIN_AUTH_ENABLED=true` và `ADMIN_ALLOWED_ORIGIN=https://portfolio-admin.tienanh2709.id.vn`, rồi chạy lại `deploy.yml` (hoặc `up` của release hiện tại). `release.sh preflight` cảnh báo nếu cờ bật mà khóa trống.
4. Kiểm: mở `https://portfolio-admin.tienanh2709.id.vn` (qua Access), đăng nhập bằng mật khẩu, thiết lập 2FA lần đầu (quét QR, nhập mã, lưu mười mã khôi phục, Hoàn tất), thấy trang chủ với email; đăng xuất, đăng nhập lại bằng mật khẩu và mã từ ứng dụng. Smoke test của deploy không đụng route này, nên bước kiểm này làm tay.

**Quay lui:** đặt lại `ADMIN_AUTH_ENABLED=false` (hoặc gỡ dòng đó) rồi `up` lại: api trả `404` cho `/api/admin`, các phiên còn trong database nhưng không dùng được. Hai bảng `admin_account` và `admin_session` do migration thêm vào tương thích ngược nên image của SHA trước vẫn chạy; không cần gỡ bảng. Muốn đóng đăng nhập ngay mà không deploy: gỡ route 4 trong Cloudflare.

Cục bộ: đặt `ADMIN_AUTH_ENABLED=true` và `ADMIN_ALLOWED_ORIGIN=<origin của admin>` trong `deploy/.env`; stack e2e (`docker-compose.e2e.yml`) tự bật đăng nhập (`AdminAuth__Enabled=true`), đặt origin `http://admin:8080` (trình duyệt của test chạy trong mạng Compose) và `AdminAuth__SecureCookie=false`, rồi `scripts/e2e.ps1` tạo tài khoản admin thử (giá trị cố định chỉ dùng cho test, không phải bí mật). Admin trong stack e2e đi qua `deploy/admin/nginx.e2e.conf` (chuyển `/api/` sang api); production không có cấu hình đó vì tunnel tách `/api/admin/` ra khỏi nginx.

### 1.9. Khóa tài khoản và giới hạn tần suất (u3-lockout-limits)

- **Quy tắc**: sai liên tiếp 5 lần (mật khẩu, kể cả email lạ; mã TOTP; mã khôi phục; mã xác nhận ở thiết lập 2FA) thì tài khoản bị khóa 60 phút, `423 account_locked` kèm `Retry-After`. Bộ đếm là một cho cả tài khoản, chỉ về 0 khi một phiên được cấp, và không giảm theo thời gian. Năm endpoint đăng nhập còn bị giới hạn 10 yêu cầu mỗi phút mỗi endpoint mỗi địa chỉ (`429 rate_limited`, chính sách `admin-login` trong `appsettings.json`).
- **Cấu hình** (không phải bí mật, không cần đặt ở production): `AdminAuth__MaxFailedAttempts` (mặc định 5, từ 1 đến 20) và `AdminAuth__LockDuration` (mặc định `01:00:00`, từ 1 phút đến 24 giờ) chỉ được kiểm khi bật đăng nhập; giá trị sai làm api không khởi động. `docker-compose.e2e.yml` đặt `RateLimiting__Policies__admin-login__PermitLimit: '1000'` và `AdminAuth__LockDuration: '00:01:00'` cho E2E; `docker-compose.yml` production không đặt hai biến đó.
- **Mở khóa** (khi chủ site bị khóa và không muốn chờ): trên VPS, user `deploy`, chạy lại `/opt/portfolio/bin/release.sh seed-admin` với đúng email (đặt mật khẩu mới hoặc nhập lại chính mật khẩu đó đều được): lệnh đặt bộ đếm về 0, xóa giờ mở khóa và ghi một sự kiện `admin_seeded`. `reset-admin-2fa` không mở khóa.
- **Tra lại sự kiện bảo mật**: bảng `security_events` chỉ có `type` (`account_locked`, `admin_seeded`, `two_factor_reset`), `occurred_at` và `account_id`, không có email, địa chỉ hay bí mật:

```
sudo -u postgres psql -d portfolio -c "SELECT occurred_at, type FROM security_events ORDER BY occurred_at DESC LIMIT 20"
```

  Trong Seq, tìm theo thuộc tính `AdminAuthEvent = 'account_locked'` (kèm `AccountId`). Dòng tóm tắt request của `423` và `429` nằm trong log như mọi request khác.
- **Cảnh báo triển khai**: không rollback về một SHA trước U3 khi `ADMIN_AUTH_ENABLED=true` (image cũ không có khóa và giới hạn tần suất; migration của U3 chỉ thêm nên schema vẫn chạy được), và không bật `ADMIN_AUTH_ENABLED` trước khi U3 đã được triển khai.

### 1.10. Xác minh bot Turnstile (u4-admin-shell)

- **Tác dụng**: trang đăng nhập admin có widget Cloudflare Turnstile; api kiểm token bằng `siteverify` trước khi khóa tài khoản hay băm mật khẩu. Lỗi (token sai, hết hạn, Cloudflare không trả lời) trả `403 turnstile_failed`, không tăng bộ đếm sai và không ghi `security_events`. Chỉ có một cách tắt: `TURNSTILE_ENABLED=false` (không dùng ở production, `release.sh preflight` chặn).
- **Tạo widget** (Cloudflare dashboard, Turnstile): chế độ Managed. Ở ô hostname, nhập tên miền cha `tienanh2709.id.vn` (Cloudflare chỉ nhận tên miền gốc ở đây; widget cũng chạy trên subdomain `portfolio-admin.tienanh2709.id.vn`). Lấy Site key và Secret key.
- **Đặt biến** trong `/opt/portfolio/shared/.env` (quyền 600, không bao giờ commit): `TURNSTILE_SECRET_KEY=<secret key>` và `TURNSTILE_SITE_KEY=<site key>`; tùy chọn `TURNSTILE_EXPECTED_HOSTNAME=portfolio-admin.tienanh2709.id.vn`. Site key đi tới cả admin (`config.js` lúc chạy) và api; secret key chỉ tới api.
- **Thứ tự deploy**: đặt hai khóa vào `.env` trước, rồi mới chạy `deploy.yml`. Khi `ADMIN_AUTH_ENABLED=true`, `release.sh preflight` dừng với thông báo rõ nếu thiếu một khóa, khóa có ký tự lạ hoặc `TURNSTILE_ENABLED=false` (không in giá trị khóa). Rollback về SHA trước U4 không bị chặn.
- **Tra lỗi**: trong Seq tìm theo `Kind` (`turnstile`) và `Result` (`Rejected`, `Unavailable`); log chỉ có mã lỗi đã biết của Cloudflare, không có token. `missing-input-secret` / `invalid-input-secret` nghĩa là secret key sai.
- **Khi Cloudflare ngừng hoạt động**: không ai đăng nhập được qua trang (fail-closed). Lối vào dự phòng: trên VPS chạy `release.sh seed-admin` không giúp vượt bước này; cách xử lý là đặt tạm `TURNSTILE_ENABLED=false` rồi `docker compose up -d api`, bỏ ngay khi Cloudflare hoạt động lại (preflight sẽ chặn lần deploy tiếp theo nếu quên).
- **Rollback về U3**: deploy lại SHA của U3; image cũ bỏ qua các biến Turnstile, trang cũ không có widget.
- **Cục bộ và E2E**: stack e2e dùng khóa thử Cloudflare công bố (site key `1x00000000000000000000AA`, secret key thử), api chỉ chấp nhận khóa thử ở môi trường `E2E`/`Testing`; `scripts/e2e.ps1` cần mạng tới `challenges.cloudflare.com`. Lighthouse hiện chỉ đo các trang web công khai; trang đăng nhập admin chưa được đo (hoãn đến sau khi hoàn thành admin page).

### 1.11. Form liên hệ công khai (u1-contact-api)

- **Tác dụng**: `POST /api/public/contact` nhận tin nhắn từ trang liên hệ. Mặc định **tắt**: khi `FEATURE_CONTACT` không phải `true`, api trả `404 not_found` trước mọi kiểm tra khác và không đếm gì. `docker-compose.yml` nối `FEATURE_CONTACT` thành `Contact__Enabled` của api (web đọc cùng cờ).
- **Biến `Contact__*` của api** (không biến nào là bí mật; chỉ `Contact__Enabled` và `Contact__ExpectedHostname` có biến Compose, các biến còn lại để mặc định):

| Cấu hình | Mặc định | Ghi chú |
|---|---|---|
| `Contact__Enabled` | `false` | Từ `FEATURE_CONTACT`. Bật mà thiếu `Turnstile__SecretKey` thì api không khởi động (ngoại trừ môi trường Development). Ở production, bật mà dùng khóa thử Cloudflare công bố cũng không khởi động. |
| `Contact__ExpectedHostname` | trống | Từ `CONTACT_TURNSTILE_HOSTNAME`. Tên máy của trang liên hệ (site công khai, ví dụ `tienanh2709.id.vn`); api từ chối (403) token tạo trên tên máy khác. Trống thì form không so tên máy. Không dùng chung với `TURNSTILE_EXPECTED_HOSTNAME` của đăng nhập admin. |
| `Contact__PermitLimit` | `3` | Số yêu cầu mỗi giờ cho mỗi IP (IPv6 gộp theo /64). Production từ chối khởi động nếu khác 3. |
| `Contact__Window` | `01:00:00` | Cửa sổ cố định bắt đầu ở yêu cầu đầu tiên của IP. Production từ chối khởi động nếu khác 1 giờ. |
| `Contact__MaxTrackedClients` | `100000` | Trần số IP bộ đếm trong bộ nhớ; đầy thì bỏ cửa sổ cũ nhất, không từ chối IP mới. |
| `Contact__TurnstileConcurrency` | `10` | Số lệnh gọi Turnstile cùng lúc của form (1 đến 20); nhỏ hơn trần 20 dùng chung với đăng nhập admin. |

- **Xác minh bot**: dùng `TURNSTILE_SECRET_KEY` (và widget ở trang liên hệ) như đăng nhập admin; form luôn kiểm token, kể cả khi `TURNSTILE_ENABLED=false`. `TURNSTILE_EXPECTED_HOSTNAME` (mục 1.10) chỉ áp cho đăng nhập admin; tên máy của form là `CONTACT_TURNSTILE_HOSTNAME`, nên đặt `CONTACT_TURNSTILE_HOSTNAME=tienanh2709.id.vn` trong `shared/.env` khi bật form. Api không gửi IP người gửi cho Cloudflare. Hết thời gian chờ 5 giây, Cloudflare báo lỗi hoặc secret key sai trả `503 verification_unavailable` (không lưu tin).
- **IP**: bộ đếm dùng `CF-Connecting-IP`, chỉ tin khi kết nối đến từ proxy tin cậy (`ClientAddress__TrustedProxies`, ở đây là cloudflared). Không có IP tin cậy trả `400 untrusted_client`.
- **Dữ liệu**: bảng `contact_messages` (migration `AddContactMessages`, chỉ thêm bảng nên tương thích ngược: image của SHA trước vẫn chạy). Không lưu IP thô, chỉ `ip_hash` (SHA-256 của salt riêng và IP) và `ip_salt`. Tác vụ nền trong api xóa tin quá 6 tháng lịch mỗi ngày lúc 18:00 UTC (01:00 UTC+7), không chạy khi khởi động; chỉ log số tin đã xóa. Bản sao lưu cơ sở dữ liệu có thể giữ tin lâu hơn 6 tháng theo vòng đời sao lưu.
- **Tra lỗi**: trong Seq lọc theo `EventCode`: `stored`, `honeypot`, `rate_limited`, `validation_failed`, `turnstile_rejected`, `turnstile_unavailable`, `turnstile_capacity`, `storage_unavailable`, `rejected_early` (404 cờ tắt, 413, 400 JSON sai) và `untrusted_client`. Log không bao giờ có tên, email, nội dung hay IP.
- **Quay lui**: đặt `FEATURE_CONTACT=false` rồi `up` lại api: endpoint trả 404, bảng và dữ liệu cũ vẫn còn và tác vụ xóa vẫn chạy.
- **Cục bộ và E2E**: `docker-compose.e2e.yml` bật form cho api (`Contact__Enabled=true`, `Contact__PermitLimit=1000`, `Contact__ExpectedHostname` trống) và cho web (`FEATURE_CONTACT=true`, khóa thử công khai của Cloudflare). Không cần giả lập IP: yêu cầu đi qua web nên api coi địa chỉ của web là người gửi. Mỗi lượt E2E gửi thật một tin vào database của stack.

**Trang liên hệ trên web (u3-contact-page)**

- **Bật khi nào**: `FEATURE_CONTACT=true` **và** `TURNSTILE_SITE_KEY` chỉ gồm `0-9 A-Z a-z _ -`. Một giá trị này quyết định trang `/contact` và `/vi/contact`, mục Liên hệ trên dock, nút "Liên hệ với tôi" ở trang chủ và CV, sitemap, và phần `https://challenges.cloudflare.com` trong `script-src` và `frame-src` của CSP. Thiếu khóa khi cờ bật: web để trang tắt (404) và ghi một lỗi lúc khởi động, chỉ nêu tên biến.
- **Cách bật ở production** (trong `/opt/portfolio/shared/.env`, quyền 600):
  1. Kiểm trang `/privacy` (nội dung do chủ site soạn, lưu trong database) **đã nói về tin nhắn liên hệ**: thu thập tên, email, nội dung; giữ 6 tháng rồi tự xóa; có dùng Cloudflare Turnstile. Làm bước này trước khi bật.
  2. Đảm bảo widget Turnstile (mục 1.10) có tên miền `tienanh2709.id.vn`; đặt `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` và `CONTACT_TURNSTILE_HOSTNAME=tienanh2709.id.vn`.
  3. Đặt `FEATURE_CONTACT=true` rồi chạy lại `deploy.yml` (hoặc `up` api và web của release hiện tại).
  4. Kiểm tay: mở `/contact`, gửi một tin, xem tin trong hộp thư admin.
- **Quay lui**: `FEATURE_CONTACT=false` rồi `up` api và web: trang trả 404, lối vào ẩn, CSP về như cũ.
- **Riêng tư**: trang không dùng cookie hay localStorage cho form, không ghi gì vào console; script của Cloudflare chỉ được tải khi người xem bắt đầu nhập hoặc bấm Gửi.

### 1.12. Thư viện ảnh và ảnh bìa dự án (u5-media)

- **Tác dụng**: admin tải ảnh lên (JPEG, PNG, WebP, GIF, tối đa 5 MB), api đổi thành một file WebP (cạnh dài tối đa 2000 px, chất lượng 80, bỏ EXIF) rồi lưu vào RustFS. Ảnh mở công khai ở `GET /api/public/media/{id}.webp` (`Cache-Control: public, max-age=31536000, immutable`), đặt làm ảnh bìa của dự án qua `PUT /api/admin/projects/{id}/cover`. Không có đường nào phục vụ file gốc.
- **Service `rustfs`** (`docker-compose.yml`): image `rustfs/rustfs:1.0.7` ghim theo tag và digest `sha256:69bd3c4d8d79b74723bfd68c9fbd9085155d4d4b44a5a136d87502f3075cc68c` (không dùng `latest`; đổi phiên bản là một thay đổi có chủ đích, kiểm lại cổng, đường dẫn dữ liệu và điểm sức khỏe). Địa chỉ 172.30.0.14, không publish port (S3 ở cổng 9000 trong mạng Compose; console cổng 9001 tắt bằng `RUSTFS_CONSOLE_ENABLE=false`), người dùng của image (uid 10001, không phải root), `read_only` với tmpfs cho `/tmp` và `/logs`, dữ liệu ở volume `portfolio_mediadata` (`/data`), `mem_limit: 192m`, healthcheck `wget http://127.0.0.1:9000/health`. Truy cập ẩn danh bị từ chối (403): chỉ api có khóa.
- **Biến môi trường** (`shared/.env`, quyền 600): `RUSTFS_ACCESS_KEY` và `RUSTFS_SECRET_KEY` là **bí mật**, bắt buộc (Compose không chạy khi thiếu; chỉ `rustfs` và `api` nhận). `MEDIA_BUCKET` (mặc định `portfolio-media`) và `MEDIA_MAX_CONCURRENT_PROCESSING` (mặc định 1, tối đa 4) không phải bí mật. **Sao lưu hai khóa cùng `.env`**: đổi khóa sau này thì api mất quyền vào ảnh đã lưu cho tới khi cả hai service nhận khóa mới.
- **Api không chờ RustFS** (không `depends_on`): khi kho ảnh chưa sẵn sàng, tải ảnh lên trả `503 storage_unavailable` và mọi phần khác vẫn chạy. Ở production, api không khởi động nếu thiếu `Media__Endpoint`, `Media__AccessKey` hoặc `Media__SecretKey` (thông báo chỉ nêu tên biến). Api tự tạo bucket khi khởi động (thử lại mỗi 10 giây).
- **Dọn file mồ côi**: tác vụ nền xóa file trong kho không có bản ghi trong database và cũ hơn 24 giờ (mỗi ngày lúc 03:00 UTC). Một file xóa dở khi xóa ảnh cũng thành mồ côi và được dọn ở lượt sau.
- **Hạn mức và RAM**: kho tối đa 2 GB (vượt thì tải lên trả `422 storage_quota_exceeded`); api đổi từng ảnh một (`MEDIA_MAX_CONCURRENT_PROCESSING=1`), ảnh rất lớn (tối đa 40 triệu điểm ảnh) cần tới khoảng 200 MB RAM tạm thời. RustFS nghỉ dùng khoảng 33 đến 42 MiB.
- **Cloudflare**: chủ site thêm Cache Rule cho `/api/public/media/*` (Eligible for cache, tôn trọng `Cache-Control` của origin) khi deploy; rule hiện có chỉ cache `/_next/static/*`. Host `portfolio-preview` không có route `/api/public/` nên **không hiện ảnh** (đã chấp nhận). Trang admin hiện ảnh thu nhỏ qua chính host admin, nên route của `portfolio-admin` tới api phải là `^/api/(admin|public/media)/` (xem mục 3.4).
- **Dữ liệu**: migration `AddMedia` thêm bảng `media` và `media_usages`, và khóa ngoại `projects.cover_media_id` tới `media` (RESTRICT). Vì bảng `media` mới rỗng nên migration đặt `cover_media_id` đang có về NULL trước khi thêm khóa ngoại. Cột và bảng chỉ thêm nên image của SHA trước vẫn chạy trên schema mới khi rollback (nó không đọc bảng mới).
- **Tra lỗi**: trong Seq tìm dòng `Media upload` (kết quả, số byte vào và ra, số điểm ảnh, thời gian xử lý và chờ, `traceId`; không có tên file, nội dung hay khóa). Mỗi 15 phút api ghi tổng dung lượng và số ảnh, và cảnh báo khi dùng từ 80% hạn mức.
- **Quay lui**: bỏ `rustfs` khỏi stack thì ảnh công khai trả 503 và thẻ dự án hiện khối trung tính; dữ liệu trong volume `portfolio_mediadata` vẫn còn.

### 1.13. Nội dung quản trị (u6-admin-content)

- **Tác dụng**: admin soạn dự án, trang chính sách, hồ sơ, kinh nghiệm và kỹ năng bằng hai ngôn ngữ; xuất bản và gỡ **theo từng ngôn ngữ**; trang công khai chỉ hiện ngôn ngữ đã xuất bản. Markdown có ba thành phần (note, warning, figure), xem trước chạy qua `POST /api/admin/content/preview` rồi hiện trong `iframe sandbox`. Thân của các endpoint ghi nội dung và xem trước tối đa 1 MiB (các endpoint khác của nhóm admin vẫn 4 KB).
- **Bộ nhớ**: `api` tăng `mem_limit` từ 448m lên **640m** (Markdig và tối đa 5 bản xem trước đồng thời). Tổng `mem_limit` của stack vẫn bị chặn ở 2560 MB; để không nâng trần, `ReservedMemoryMb` trong `scripts/lib/compose-rules.ps1` giảm từ 256 xuống 128 (phần dành cho Umami của Unit sau; Unit đó phải tính lại ngân sách).
- **Biến môi trường mới**: `CSP_REPORT_URL` (không phải bí mật, mặc định rỗng) chỉ dành cho container `admin`: địa chỉ tuyệt đối của tuyến báo cáo CSP trên web, ví dụ `https://tienanh2709.id.vn/internal/csp-report`. `40-runtime-config.sh` kiểm giá trị (chỉ `http://` hoặc `https://`, ký tự `A-Za-z0-9:/._-`; sai thì container không khởi động) rồi ghi `/tmp/csp-report.conf`; `nginx.conf` (tĩnh) nạp tệp đó và nối `; report-uri <địa chỉ>` vào CSP. Rỗng thì CSP admin không có `report-uri`. Web dùng đường dẫn tương đối `/internal/csp-report`, không cần biến.
- **Tuyến báo cáo CSP** (`POST /internal/csp-report` trên web): nhận `application/csp-report` và `application/reports+json`, trả 204; thân tối đa 8 KiB (quá thì 413), kiểu khác thì 415; tối đa 30 báo cáo mỗi phút mỗi nguồn (phần vượt bị bỏ, không ghi); ghi Seq mức thông tin dòng `csp violation` với chỉ thị bị vi phạm, nguồn bị chặn (chỉ origin) và đường dẫn trang (không query, không đoạn mã mẫu). **Tunnel phải để đường dẫn này đi qua**: thêm route `^/internal/csp-report` kết thúc bằng ký tự `$` tới `http://web:3000` cho apex (và `www`, `portfolio-preview` nếu cần) **đứng trước** rule `^/internal/` trả 404 ở mục 3.4. Mọi đường dẫn `/internal/` khác vẫn trả 404 qua tunnel. Không thêm route này thì báo cáo bị 404 và chỉ mất dữ liệu quan sát, trang vẫn chạy.
- **Kiểm tra trước khi deploy (chủ dự án làm, ghi kết quả vào runbook)**:
  1. Trên VPS chạy `free -m` và `docker stats --no-stream`; ghi tổng RAM, phần của Odoo `odoo-school` và phần của portfolio.
  2. Chỉ deploy khi, sau khi `api` lên 640m, RAM còn trống **ít nhất 256 MiB** cho Odoo.
  3. Xác nhận route Tunnel cho host admin: `^/api/(admin|public/media)/` tới `api`, phần còn lại tới `admin` (mục 3.4). Chưa xác nhận thì chưa tin giới hạn thân 1 MiB qua Cloudflare: thử lưu một thân khoảng 900 KiB qua tên miền thật.
  4. Sau deploy: đo RAM `api` trong lúc xem trước 100.000 ký tự đồng thời (`docker stats`); trên 80% của 640m thì xem lại giới hạn.
- **Dữ liệu và rollback**: migration chỉ thêm cột và chỉ mục, nên image của SHA trước vẫn chạy trên schema mới. **Cảnh báo**: image cũ không biết cột trạng thái theo ngôn ngữ; sau rollback, một mục đã xuất bản ở một ngôn ngữ có thể hiện ra ở cả hai (làm lộ bản nháp của ngôn ngữ còn lại) cho đến khi API mới đồng bộ lại lúc khởi động. Trước khi rollback, kiểm các mục đang là nháp ở một ngôn ngữ; nếu có, gỡ xuất bản chúng hoặc chấp nhận rủi ro có chủ đích.
- **Mục đang xuất bản thiếu tóm tắt**: dự án đã xuất bản mà chưa có tóm tắt ở một ngôn ngữ phải được bổ sung trước khi lưu lần đầu bằng giao diện mới (tóm tắt tối đa 300 ký tự).
- **Smoke test** (`deploy/smoke/smoke.mjs`) kiểm thêm: `GET /api/public/projects` trả mảng mà mỗi mục có `availableLanguages` (chỉ `en` hoặc `vi`). Api cũ sau rollback không có trường này nên smoke báo lỗi: đó là dấu hiệu cần biết, không phải lỗi của smoke.
- **Giấy phép thư viện mới**: Markdig (BSD-2-Clause, api) và remark-directive (MIT, web).

### 1.14. Giao diện site (u11-site-branding)

- **Tác dụng**: màn A7 `/branding` của admin lưu một bản ghi cài đặt giao diện (logo sáng/tối, favicon, theme của Public site và Admin, tên site, dòng bản quyền). Api đọc công khai ở `GET /api/public/branding?lang=` (không cần đăng nhập, có giới hạn tần suất `public-read`); web đọc nó bằng `fetch` với thẻ `branding` và `profile`, tối đa 1 giây, lỗi thì dùng mặc định; admin đọc nó cho thanh bên và trang đăng nhập (không gửi cookie, tối đa 1,5 giây). Lưu cài đặt làm mới thẻ `branding` của web qua `/internal/revalidate`.
- **Không có biến môi trường, port, bí mật hay thay đổi tài nguyên mới.** `docker-compose.e2e.yml` không đổi. Migration chỉ thêm bảng `site_settings` và nới hai ràng buộc của `media_usages`, tương thích ngược.
- **Route 4 của tunnel phải mở rộng trước deploy** (mục 3.4 và 3.8): thiếu nó thì thanh bên và trang đăng nhập của admin dùng mặc định (không lỗi), nhưng trang A7 và hình thu nhỏ vẫn chạy vì chúng đi qua `/api/admin/` và `/api/public/media/`.
- **Hai tìm kiếm Seq cài tay** (lưu tên `branding: dùng mặc định` và `branding: lưu hoặc làm mới lỗi`):
  1. `operation = 'public-read-fallback'`: đếm theo giờ và cộng `suppressedCount`; web chỉ ghi tối đa một dòng cảnh báo mỗi phút. Báo động tay khi có hơn 3 lần liên tiếp trong 10 phút.
  2. `outcome <> 'ok' and (operation = 'save' or operation = 'revalidate')`: nhóm theo thẻ `branding`; hơn 3 cảnh báo làm mới trong 10 phút thì xem tay.
  Log không bao giờ chứa tên site hay nội dung dòng bản quyền.
- **Lighthouse và axe** chạy ma trận 5 theme × 2 chế độ (`claude`, `ocean`, `forest`, `violet`, `slate`; sáng và tối): bảy trang đo ở giao diện mặc định (`claude`, sáng), trang chủ đo thêm ở chín cặp còn lại (16 lượt đo thay vì 7, mỗi lượt 5 lần chạy, nên bước Lighthouse của `test.yml` lâu hơn khoảng hai lần rưỡi). Stack e2e không có admin đã đăng nhập, nên `deploy/lighthouse/run.mjs` đặt theme bằng một proxy nhỏ đứng trước web, đổi `data-theme` ở thẻ `<html>`; chế độ tối dùng cờ Chromium `preferredColorScheme=1`. `pwsh -File scripts/lighthouse.ps1 -Themes ocean -Modes dark` đo một phần khi phát triển (`test.yml` luôn chạy đủ).

## 2. GitHub: branch protection

> Repo dùng object format **sha1** (`git rev-parse --show-object-format`), được chuyển từ sha256 ngày 03/12/2026. Hash commit ghi trong `aidlc/` trước lần chuyển không còn khớp với lịch sử hiện tại.

Trước lần push đầu: rà `docs/` và `aidlc/` vì repo dự kiến công khai (runbook mô tả VPS).

Trong **Settings** của repo:

1. **Rules/Branches** cho `main`: bắt buộc Pull Request; bắt buộc status check **`ci-gate`** (đây là check bắt buộc duy nhất; job bị bỏ qua do lọc thay đổi được tính là đạt); cấm force push và xóa nhánh.
2. **General → Pull Requests**: bật merge commit, tắt squash và rebase.
3. **Code security**: bật secret scanning và push protection; bật Dependabot alerts.
4. **Actions → General**: yêu cầu duyệt trước khi chạy workflow của PR từ fork; quyền mặc định của `GITHUB_TOKEN` là chỉ đọc. Không dùng `pull_request_target`.

Check `ci-gate` chỉ xuất hiện để chọn sau khi `ci.yml` đã chạy ít nhất một lần.

## 3. Checklist deploy lần đầu lên VPS (giai đoạn Operation)

Chưa chạy thật lần nào. `test.yml`, `deploy.yml`, `rollback.yml` (và action `install-cloudflared`) được dựng ở stage Deployment Pipeline; script runner nằm ở `scripts/deploy/`, script chạy trên VPS là `deploy/remote/release.sh`. Nguồn: `infrastructure-specification.md`, `cicd-pipeline.md` và `security-design.md` của U1, runbook `docs/02-runbook-cloudflare-vps.md` và `docs/operation/deployment-pipeline/`.

Bố cục trên VPS, trong `/opt/portfolio` (chủ `deploy`): `bin/release.sh` (workflow chép lên mỗi lần chạy), `incoming/` (gói release đang chép), `releases/<sha>/` (file Compose, `release.env`, bản sao `release.sh`, liên kết `.env.cloudflared` tới `shared/`), hai tệp văn bản `current` và `previous` (mỗi tệp một SHA), `shared/` (`.env`, `.env.cloudflared`, quyền 600, chủ `deploy`).

### 3.1. Chuẩn bị và phát hành ảnh

- [ ] User `deploy`, SSH qua Cloudflare Access (service token), `/opt/portfolio` thuộc user `deploy`. Workflow tự tạo `bin`, `incoming`, `releases`; bạn tạo `shared`.
- [ ] GitHub Environment `production`: **Required reviewers** = chủ dự án; **Deployment branches** = chỉ `main`. Secret: `SSH_PRIVATE_KEY`, `SSH_KNOWN_HOSTS` (đúng một dòng `<DEPLOY_HOST> ssh-ed25519 AAAA...`, phần đầu dòng trùng `DEPLOY_HOST`; không dùng `ssh-keyscan`), `DEPLOY_HOST` (tên máy của route SSH qua Access), `CF_ACCESS_CLIENT_ID`, `CF_ACCESS_CLIENT_SECRET` (service token của Access). Biến `PUBLIC_BASE_URL`: để trống; đặt `https://tienanh2709.id.vn` **sau khi chuyển apex** để mỗi lần deploy kiểm thêm `/` và `/health/ready` qua tên miền (nếu Bot Fight Mode chặn runner thì gỡ biến).
- [ ] Chạy `deploy.yml` chế độ `prepare` (chọn `main`): test, build, quét Trivy, đẩy ảnh lên GHCR, chép `releases/<sha>` lên VPS. Không pull, không khởi động gì.
- [ ] **Trước lần pull đầu:** đặt các package GHCR `portfolio-platform-*` thành **công khai** (package mới tạo là riêng tư; chúng chỉ xuất hiện sau lần đẩy ảnh đầu ở bước trên) và tạo `shared/.env`.
- [ ] `shared/.env` từ `.env.example`: `ASPNETCORE_ENVIRONMENT=Production`, `PORTFOLIO_CONNECTION_STRING`, `SEQ_NO_AUTH=false`, `SEQ_ADMIN_PASSWORD` (đặt trước lần khởi động Seq đầu tiên), `REVALIDATE_SECRET`, `RUSTFS_ACCESS_KEY`, `RUSTFS_SECRET_KEY` (u5-media, bí mật, sao lưu cùng `.env`), `SITE_URL`, `COMPOSE_PROFILES=edge`. `GHCR_OWNER` và `TAG` do `release.env` đặt cho từng release (có trong `.env` cũng không sao). Quyền 600.
- [ ] Tạo tunnel Cloudflare **mới** tên `portfolio`; token vào `shared/.env.cloudflared` (quyền 600). Không bao giờ dùng token của `vps-portfolio`.
- [ ] Kiểm VPS pull được ảnh mà không đăng nhập: `docker pull` một dòng `IMAGE_*` trong `releases/<sha>/release.env`.

### 3.2. PostgreSQL của host (dùng chung với Odoo)

"Địa chỉ bridge" là IPv4 của `docker0` (`ip -4 addr show docker0`, thường `172.17.0.1`).

- [ ] Sao lưu `postgresql.conf`, `pg_hba.conf`; kiểm Odoo đang chạy; kiểm `SELECT version();` là bản 17; kiểm subnet `172.30.0.0/24` chưa bị dùng; kiểm số kết nối còn trống lớn hơn 25 cộng dự phòng.
- [ ] Rule rộng `172.16.0.0/12` trong `pg_hba.conf` và UFW: nếu chủ dự án xác nhận không gì dùng nó (Odoo chạy `--network host`) thì gỡ.
- [ ] **Tạo role và database `portfolio` trước phép thử cách ly** (nếu thiếu, `db-isolation-check` không đăng nhập được). Trên VPS, trong `sudo -u postgres psql` (mật khẩu nhập qua `\password`, không nằm trong lịch sử lệnh):

  ```sql
  SET password_encryption = 'scram-sha-256';
  CREATE ROLE portfolio LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS CONNECTION LIMIT 25;
  \password portfolio
  CREATE DATABASE portfolio OWNER portfolio;
  REVOKE CONNECT, TEMPORARY ON DATABASE portfolio FROM PUBLIC;
  ```

- [ ] Thêm lên **đầu** `pg_hba.conf`, đúng thứ tự:

  ```text
  host    portfolio   portfolio   172.30.0.11/32   scram-sha-256
  host    portfolio   portfolio   172.30.0.12/32   scram-sha-256
  host    portfolio   portfolio   172.30.0.13/32   scram-sha-256
  host    all         portfolio   0.0.0.0/0        reject
  host    all         portfolio   ::/0             reject
  local   all         portfolio                    reject
  host    all         all         172.30.0.0/24    reject
  ```

- [ ] UFW: chỉ `.11`, `.12`, `.13` tới địa chỉ bridge, cổng 5432 (ví dụ `ufw allow from 172.30.0.11 to 172.17.0.1 port 5432 proto tcp`).
- [ ] Trước khi áp: `SELECT * FROM pg_hba_file_rules WHERE error IS NOT NULL;` và `SELECT name, error, sourceline FROM pg_file_settings WHERE error IS NOT NULL;` phải rỗng. Reload.
- [ ] Nếu PostgreSQL chưa nghe địa chỉ bridge: thêm vào `listen_addresses` (giữ giá trị đang có), thêm override khởi động sau Docker (runbook bước 5–6). Chạy lại hai truy vấn trên: **gate `pg_file_settings` chỉ chấp nhận riêng dòng `listen_addresses`** báo chưa áp được vì cần khởi động lại; mọi lỗi khác phải rỗng. Khởi động lại vào lúc chủ dự án chọn (Odoo gián đoạn ngắn), rồi kiểm lại: cột `error` rỗng hoàn toàn.
- [ ] Kiểm Odoo trả lời.
- Quay lại: chép lại hai file đã sao lưu, khôi phục rule UFW (kể cả rule đã gỡ), xóa override, reload hoặc khởi động lại, kiểm Odoo.

### 3.3. Khởi động lần đầu

Trong thư mục release, mọi lệnh theo dạng `docker compose --project-name portfolio --env-file /opt/portfolio/shared/.env ...`.

- [ ] Chạy phép thử cách ly (Compose tạo mạng): `... --profile checks run --rm --no-deps db-isolation-check`. Phải đạt. Chạy lại sau mỗi lần đổi cấu hình database và khi thêm database mới trên instance.
- [ ] Khởi động riêng `seq` và `cloudflared`.
- [ ] Tạo ứng dụng Cloudflare Access `portfolio-logs` (Include Emails = email chủ site), **sau đó** mới tạo route `portfolio-logs.tienanh2709.id.vn` → `http://seq:80`.
- [ ] Trong giao diện Seq: đăng nhập, đổi mật khẩu lần đầu và cập nhật `SEQ_ADMIN_PASSWORD`; tạo khóa ghi (`SEQ_INGEST_API_KEY`) và khóa đọc (`SEQ_READ_API_KEY`) vào `shared/.env`. Đã thử cục bộ ngày 04/12/2026 với Seq 2025.2 bật xác thực: trước khi đổi mật khẩu, `seq-init` thoát 1 và nêu đúng việc cần làm; sau khi đổi, `seq-init` thoát 0 (hai lần) và smoke đạt với khóa đọc, trượt khi thiếu khóa. Lần thử đó đổi mật khẩu và tạo khóa qua API của Seq, nên thao tác trên giao diện và qua Cloudflare Access vẫn cần kiểm ở lần deploy đầu.
- [ ] Chạy `deploy.yml` bình thường cho cùng SHA: pull, migrator (thoát 0), `up -d --wait`, `seq-init` (thoát 0), smoke.
- [ ] Tạo Access cho `portfolio-admin` và `portfolio-preview`, rồi mới tạo route.

### 3.4. Route của tunnel `portfolio` (đúng thứ tự)

**Rule `^/internal/` trả `http_status:404` phải đứng trước mọi route tới `web`** (apex, `www`, `portfolio-preview`): `/internal/revalidate` của U3 chỉ được gọi trong mạng Compose.

| Thứ tự | Hostname và đường dẫn | Đích | Khi nào |
| --- | --- | --- | --- |
| 1 | `portfolio-logs.tienanh2709.id.vn` | `http://seq:80` | Trước lần deploy đầu, sau Access |
| 2 | `portfolio-preview.tienanh2709.id.vn` `^/internal/` | `http_status:404` | Sau Access (u6-admin-content: ngay trước nó thêm route `^/internal/csp-report` kết thúc bằng `$` tới `http://web:3000`, mục 1.13) |
| 3 | `portfolio-preview.tienanh2709.id.vn` | `http://web:3000` | Sau Access; gỡ sau khi chuyển apex đạt |
| 4 | `portfolio-admin.tienanh2709.id.vn` `^/api/(admin\|public/(media\|branding))/` | `http://api:8080` | Lần deploy đầu, sau Access (u5-media thêm `public/media` để trang admin hiện ảnh thu nhỏ; u11-site-branding thêm `public/branding` để sidebar và trang đăng nhập đọc giao diện site; biểu thức cũ là `^/api/(admin\|public/media)/`, mở rộng **trước** deploy U11, xem mục 3.8) |
| 5 | `portfolio-admin.tienanh2709.id.vn` | `http://admin:8080` | Lần deploy đầu, sau Access |
| 6 | `tienanh2709.id.vn` `^/internal/` | `http_status:404` | Chuyển apex |
| 7 | `tienanh2709.id.vn` `^/health/ready$` | `http://api:8080` | Chuyển apex |
| 8 | `tienanh2709.id.vn` `^/api/public/` | `http://api:8080` | Chuyển apex |
| 9 | `tienanh2709.id.vn` | `http://web:3000` | Chuyển apex |
| 10 | `www.tienanh2709.id.vn` `^/internal/` | `http_status:404` | Chuyển apex |
| 11 | `www.tienanh2709.id.vn` | `http://web:3000`, kèm Redirect Rule 301 về apex | Chuyển apex |

Route của `odoo-school` không bị đụng tới.

Cloudflare: chỉ cache `/_next/static/*` và ảnh (không cache HTML vì mang nonce theo request, không cache `/api/*`, `/health/ready`); tắt tự chèn script Web Analytics; không bật HSTS cấp zone (sẽ áp cả `odoo-school`; ứng dụng tự đặt HSTS); kiểm script của Bot Fight Mode không vi phạm CSP và không chặn giám sát uptime.

### 3.5. Chuyển apex và quay lại

| Bước | Chuyển | Quay lại |
| --- | --- | --- |
| 1 | Kiểm qua `portfolio-preview`; ghi lại cấu hình route cũ | – |
| 2 | Gỡ `tienanh2709.id.vn` và `www` khỏi `vps-portfolio`; CNAME cũ còn thì xóa | Gỡ hai hostname khỏi `portfolio`; xóa CNAME còn sót |
| 3 | Thêm hai hostname vào `portfolio` theo bảng route (gồm rule `^/internal/`) | Thêm lại vào `vps-portfolio`: `https://localhost:443`, HTTP Host Header và Origin Server Name `tienanh2709.id.vn`, No TLS Verify bật (runbook bước 4) |
| 4 | Redirect Rule `www` → apex giữ ở cả hai chiều | như bên trái |
| 5 | Kiểm apex, `www`, `/health/ready`, `odoo-school`, và `/internal/revalidate` qua tên miền trả 404 | Kiểm apex, `www`, `odoo-school` |

Nginx và site cũ không bị sửa. Bật giám sát uptime ngoài VPS khi chuyển apex.

### 3.6. Rollback và dọn image

- Lỗi ở `up` hoặc smoke: `up -d --wait` từ release `current` (chưa bị đổi), chạy lại `seq-init` và smoke. Migration phải tương thích ngược nên image cũ chạy được trên schema mới.
- Lần deploy đầu lỗi: chưa chuyển apex, dừng stack `portfolio`. Nếu Odoo bị ảnh hưởng: dừng stack `portfolio` trước rồi mới điều tra.
- Volume `portfolio_seqdata` không có hạn mức cứng; trần 2 GB được giữ bằng retention 7 ngày và cảnh báo ở Observability Setup.

### 3.7. Các điều `deploy.yml` đã làm theo (kiểm ở lần deploy đầu)

- **Không ghi đè `releases/<sha>` đã có.** Chạy lại đúng SHA thì dùng lại `release.env` đầu tiên (digest cũ); `previous` không đổi khi SHA deploy trùng SHA đang chạy. `release.sh promote` kiểm cả hai điều này (`scripts/tests/deployment-pipeline.tests.ps1`).
- **Ảnh chỉ giữ cho bản đang chạy.** Ảnh pull theo digest có hai tham chiếu: tag cục bộ `<sha>` và chính digest; gỡ tag mà còn digest thì ảnh vẫn nằm trên đĩa. `release.sh prune` giữ **thư mục** (vài KB, có `release.env`) của `current`, `previous` và 3 release mới nhất, nhưng chỉ giữ **ảnh** của `current`: mọi tag `<sha>` và mọi tham chiếu digest còn lại của `ghcr.io/*/portfolio-platform-*` bị gỡ, rồi `docker image prune` **có bộ lọc label** `io.portfolio.project=portfolio`; cuối cùng kiểm ảnh của `current` còn tồn tại, nếu mất thì job lỗi. Rollback không cần ảnh cũ trên VPS: `invoke-rollback.ps1` chạy `check`, `pull` (kéo lại từ GHCR theo digest trong `release.env`), rồi `up`. Việc kiểm trên Docker thật của VPS vẫn làm ở lần deploy đầu (xem `docs/operation/deployment-pipeline/rollback-runbook.md`).
- Rollback bằng `rollback.yml` (nhập SHA): chạy script mới nhất của `main` để khởi động release cũ còn trên VPS; hết ảnh thì pull lại theo digest; release đã bị dọn thì workflow báo cách deploy lại SHA đó.
- **Dọn package cũ trên GHCR (`prune-packages.yml`).** Chỉ chạy tay, không có lịch (chỉ từ `main`): với mỗi package `portfolio-platform-{api,web,admin,migrator,tools}` giữ 2 version có tag mới nhất, xóa các version có tag cũ hơn và các version không tag mồ côi (tạo trước version giữ cũ nhất hơn 1 giờ). Mặc định `dry_run` bật (chỉ liệt kê); bỏ chọn `dry_run` để xóa thật. Dùng `GITHUB_TOKEN` với `packages: write`, nên mỗi package phải cho repo này quyền Write ở "Manage Actions access". Hệ quả: release cũ hơn 2 version không còn ảnh trên GHCR, nên rollback xa hơn phải deploy lại SHA đó bằng `deploy.yml` (build lại ảnh). Logic nằm ở `scripts/deploy/prune-ghcr.ps1`.

### 3.8. Deploy u11-site-branding (route 4 phải mở rộng trước)

Thứ tự bắt buộc; route 4 là đường duy nhất đưa `/api/admin/` và `/api/public/media/` của host admin tới `api`, nên bước 1b không được bỏ.

- [x] 0. **Ghi lại biểu thức hiện tại** của route 4 (`^/api/(admin|public/media)/`) vào runbook trước khi sửa.
- [x] 1. Trong Cloudflare, sửa route 4 của `portfolio-admin.tienanh2709.id.vn` thành `^/api/(admin|public/(media|branding))/` tới `http://api:8080` (Access vẫn đứng trước, route 5 `admin` vẫn đứng sau). Làm **trước** `deploy.yml`: trước deploy, đường `public/branding` chỉ cho api cũ trả 404 và admin dùng mặc định, nên an toàn.
- [x] 1b. **Ngay sau khi sửa, trước `deploy.yml`**: đăng nhập qua Access, kiểm tay rằng một yêu cầu quản trị bất kỳ (ví dụ danh sách media) và `/api/public/media/{id}.webp` của một ảnh có sẵn vẫn tới api. **Nếu một trong hai hỏng thì hoàn tác ngay về biểu thức đã ghi ở bước 0.**
- [x] 2. Chạy `deploy.yml` (môi trường `production`).
- [x] 3. Sau deploy, mở `https://portfolio-admin.tienanh2709.id.vn/api/public/branding` (qua Access) và thấy JSON có `siteName`, `public`, `admin`, **không phải** trang HTML của admin. Là HTML thì route 4 chưa nhận biểu thức mới.
- [x] 4. Vào màn "Cài đặt giao diện" của admin, đặt thử logo và theme, lưu, rồi kiểm Public site đổi theo trong vài giây và thanh bên admin đổi ngay.
- [ ] 5. Cài hai tìm kiếm đã lưu ở Seq (mục 1.14).

**Rollback**: `rollback.yml` với SHA trước. Image cũ không biết bảng `site_settings` và đường `public/branding` (404), nên cả site lẫn admin về giao diện mặc định; migration tương thích ngược. Route 4 mở rộng giữ nguyên được; chỉ hoàn tác về biểu thức đã ghi ở bước 0 khi chính biểu thức mới bị gõ sai.
