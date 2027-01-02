# deploy/ – chạy cục bộ, PostgreSQL và branch protection

Mọi lệnh chạy từ gốc repo bằng PowerShell 7 (`pwsh`).

Tài liệu này chỉ giữ phần chạy cục bộ và cấu hình repo. Các bước trên máy chủ production (bố cục thư mục, tài khoản, tạo và đặt lại khóa, route Cloudflare Tunnel, checklist deploy lần đầu, rollback, kiểm tra tài nguyên) nằm trong repo private `portfolio-runbook` của chủ dự án, không trong repo public.

Quy tắc không đổi: không service nào publish port; không commit secret; mọi lệnh Compose dùng tên project `portfolio`; không chạy `docker system prune` hay prune không có bộ lọc; trên VPS chỉ thêm cấu hình cho portfolio, không sửa gì của `odoo-school` và site cũ.

## Nội dung thư mục

| File | Dùng để |
| --- | --- |
| `docker-compose.yml` | Stack `portfolio`; `cloudflared` thuộc profile `edge`; `db-isolation-check`, `smoke` (profile `checks`) và `lighthouse` chạy theo yêu cầu |
| `docker-compose.e2e.yml` | Phần ghi đè cho E2E (Playwright chạy trong mạng Compose) |
| `docker-compose.e2e-baselines.yml`, `docker-compose.load.yml` | Ghi đè để chụp lại ảnh chuẩn và để đo tải |
| `*.Dockerfile` | Image `web`, `admin`, `api`, `migrator`, `backup`, và image công cụ (`tools`, `lighthouse`, `e2e`) |
| `backup/` | Script của service `backup` (profile `backup`): backup, kiểm đĩa, khôi phục (mục 1.15) |
| `.env.example`, `.env.cloudflared.example` | File mẫu, chỉ có giá trị giữ chỗ |
| `admin/` | Cấu hình nginx và script ghi `/config.js` lúc container khởi động |
| `smoke/`, `seq/`, `lighthouse/`, `load/` | Script chạy trong container kiểm chứng |
| `remote/release.sh` | Script `bash` chạy trên máy chủ production; `deploy.yml` và `rollback.yml` chép nó lên máy chủ mỗi lần chạy |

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

Gồm: cài package theo lock file, luật Compose, quét secret, build `-warnaserror`, kiểm hợp đồng API, test backend (Testcontainers), test script, lint, format, typecheck, test UI, coverage ≥ 80% cho từng phần backend, web, admin và giới hạn kích thước bundle. Một bước đỏ không làm dừng các bước khác; kết quả ở `.verify-tmp/verify/summary.md` (`-Only`, `-From`, `-Skip` để chạy lại một phần). Vòng nhanh chỉ trên file đổi: `pwsh -File scripts/quick.ps1`.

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

Chạy `verify.ps1`, build image, `up` (migrator, seq, api, web, admin), đặt retention Seq 7 ngày, smoke test (health, readiness, trang chủ "operational", tìm log theo `traceId` trong Seq, p95), phép thử cách ly và Lighthouse (mỗi trang một lượt làm nóng không tính rồi 5 lượt, trung vị của cả bốn hạng mục phải ≥ 95). Thêm `-SkipVerify` nếu vừa chạy `verify.ps1`. Stack tiếp tục chạy sau khi script xong.

E2E (Playwright và axe, trên chính image đã build):

```powershell
pwsh -File scripts/e2e.ps1
```

Báo cáo và trace nằm trong `test-results/e2e/`; `summary.md` ở đó liệt kê từng test đỏ.

Chạy một phần: `-Spec <file> -Isolated` (chỉ spec đó), `-LastFailed`, `-NoBuild` (khi chỉ đổi spec).

Ảnh giao diện public (`web-visual.spec.ts`, [ADR-0046](../docs/adr/0046-visual-snapshots.md)) chỉ đúng trên database chỉ có dữ liệu `seed-sample`. Database dev có nội dung khác thì tạo database riêng cho e2e và trỏ tới bằng `-EnvFile <file env>`. Giao diện đổi có chủ ý: xem ảnh khác, rồi thêm `-UpdateSnapshots` và commit ảnh mới.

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
| `FEATURE_BLOG`, `FEATURE_CONTACT`, `FEATURE_RSS` | web (`FEATURE_CONTACT` cả api, xem 1.11) | Mặc định `false`. `FEATURE_CONTACT` bật form liên hệ (U8, đã làm); blog và RSS chờ U7. |
| `TURNSTILE_SITE_KEY` | web, admin, api | Khóa công khai. Trang liên hệ của web chỉ bật khi `FEATURE_CONTACT=true` **và** có khóa này (xem 1.11). |

Tải CV đi thẳng từ trình duyệt tới api qua route tunnel hiện có `^/api/public/` (không có route `/cv.pdf` trong web). Stack e2e, Lighthouse và đo tải không có tunnel, nên `docker-compose.e2e.yml` đặt `PROXY_PUBLIC_API=1` cho web để nó chuyển `/api/public/*` sang api; production không đặt biến này. Route `/internal/revalidate` của web chỉ nhận từ mạng Compose (host nằm trong `INTERNAL_HOSTS`, không có header `CF-*`), mọi truy cập qua tunnel nhận 404.

`scripts/e2e.ps1` và `scripts/lighthouse.ps1` tự đặt một **hằng số kiểm thử** cho `REVALIDATE_SECRET` khi shell chưa có (không phải bí mật, chỉ cho stack không có dữ liệu thật) rồi gỡ đi sau khi chạy. Lighthouse đo 7 trang (trang chủ en và vi, danh sách dự án, một case study, CV, trang liên hệ en và vi), mỗi hạng mục trung vị phải ≥ 95.

Đo tải trang công khai (chỉ máy dev):

```powershell
pwsh -File scripts/measure-web.ps1
```

Cùng vòng bảo vệ và cách dọn dẹp như `measure-read-latency.ps1`: 50 yêu cầu/giây trong 60 giây vào các trang song ngữ, p95 không quá 200 ms, chỉ 200, bộ nhớ đỉnh của web không quá 80% giới hạn, không khởi động lại. `scripts/check-bundle-size.ps1` (nằm trong `verify.ps1`) build web và yêu cầu JavaScript mỗi trang web không quá 150 KB, admin không quá 250 KB (gzip).

### 1.8. Đăng nhập admin bằng mật khẩu (u1-password-login)

API có nhóm route `/api/admin` (đăng nhập, đăng xuất, trạng thái phiên) nhưng **mặc định tắt**: khi `ADMIN_AUTH_ENABLED` không phải `true`, mọi đường dẫn dưới `/api/admin` trả `404` JSON (`not_found`) và admin hiện màn "chưa bật đăng nhập". Các biến (không biến nào là bí mật; mật khẩu admin không bao giờ nằm trong `.env`):

| Biến Compose | Cấu hình của api | Mặc định | Ghi chú |
| --- | --- | --- | --- |
| `ADMIN_AUTH_ENABLED` | `AdminAuth__Enabled` | `false` | Bật nhóm route `/api/admin`. Lệnh `seed-admin` chạy được cả khi cờ tắt |
| `ADMIN_PASSWORD_ITERATIONS` | `AdminAuth__PasswordIterations` | `210000` | Số vòng PBKDF2, từ 210000 đến 5000000; ngoài khoảng thì api và `seed-admin` từ chối khởi động |
| `ADMIN_SECURE_COOKIE` | `AdminAuth__SecureCookie` | `true` | Chỉ stack e2e (chạy HTTP) đặt `false` |
| `ADMIN_ENCRYPTION_KEY` | `AdminAuth__EncryptionKey` | rỗng | **Bí mật** (u2-two-factor): base64 của đúng 32 byte, mã hóa khóa TOTP (AES-256-GCM) và dẫn xuất khóa HMAC của mã khôi phục. Bắt buộc khi cờ bật: thiếu, sai base64 hoặc sai độ dài thì api không khởi động (thông báo không chứa giá trị khóa). Chỉ service `api` nhận biến này |

Từ u2-two-factor không còn đường đăng nhập chỉ bằng mật khẩu: biến `ADMIN_TWO_FACTOR_REQUIRED` đã bị gỡ khỏi Compose và `.env.example`. `login` luôn chỉ cấp vé chờ (cookie `pf_pending`), phiên (`pf_session`) chỉ do bước 2 hoặc hoàn tất thiết lập tạo ra.

**Khóa mã hóa `ADMIN_ENCRYPTION_KEY`:**

- **Sao lưu**: cất khóa cùng nơi cất bản sao lưu của `.env` (trình quản lý mật khẩu), tách khỏi bản sao lưu cơ sở dữ liệu. Khóa và dữ liệu mã hóa nằm ở hai nơi nên một bản sao rò rỉ của cơ sở dữ liệu không đủ để dò khóa TOTP hay mã khôi phục.

### 1.9. Khóa tài khoản và giới hạn tần suất (u3-lockout-limits)

- **Quy tắc**: sai liên tiếp 5 lần (mật khẩu, kể cả email lạ; mã TOTP; mã khôi phục; mã xác nhận ở thiết lập 2FA) thì tài khoản bị khóa 60 phút, `423 account_locked` kèm `Retry-After`. Bộ đếm là một cho cả tài khoản, chỉ về 0 khi một phiên được cấp, và không giảm theo thời gian. Năm endpoint đăng nhập còn bị giới hạn 10 yêu cầu mỗi phút mỗi endpoint mỗi địa chỉ (`429 rate_limited`, chính sách `admin-login` trong `appsettings.json`).
- **Cấu hình** (không phải bí mật, không cần đặt ở production): `AdminAuth__MaxFailedAttempts` (mặc định 5, từ 1 đến 20) và `AdminAuth__LockDuration` (mặc định `01:00:00`, từ 1 phút đến 24 giờ) chỉ được kiểm khi bật đăng nhập; giá trị sai làm api không khởi động. `docker-compose.e2e.yml` đặt `RateLimiting__Policies__admin-login__PermitLimit: '1000'` và `AdminAuth__LockDuration: '00:01:00'` cho E2E; `docker-compose.yml` production không đặt hai biến đó.
- **Tra lại sự kiện bảo mật**: bảng `security_events` chỉ có `type` (`account_locked`, `admin_seeded`, `two_factor_reset`), `occurred_at` và `account_id`, không có email, địa chỉ hay bí mật.

### 1.10. Xác minh bot Turnstile (u4-admin-shell)

- **Cục bộ và E2E**: stack e2e dùng khóa thử Cloudflare công bố (site key `1x00000000000000000000AA`, secret key thử), api chỉ chấp nhận khóa thử ở môi trường `E2E`/`Testing`; `scripts/e2e.ps1` cần mạng tới `challenges.cloudflare.com`. Lighthouse hiện chỉ đo các trang web công khai; trang đăng nhập admin chưa được đo (hoãn đến sau khi hoàn thành admin page).

### 1.11. Form liên hệ công khai (u1-contact-api)

- **Tác dụng**: `POST /api/public/contact` nhận tin nhắn từ trang liên hệ. Mặc định **tắt**: khi `FEATURE_CONTACT` không phải `true`, api trả `404 not_found` trước mọi kiểm tra khác và không đếm gì. `docker-compose.yml` nối `FEATURE_CONTACT` thành `Contact__Enabled` của api (web đọc cùng cờ).
- **Biến `Contact__*` của api** (không biến nào là bí mật; chỉ `Contact__Enabled` và `Contact__ExpectedHostname` có biến Compose, các biến còn lại để mặc định):

| Cấu hình | Mặc định | Ghi chú |
|---|---|---|
| `Contact__Enabled` | `false` | Từ `FEATURE_CONTACT`. Bật mà thiếu `Turnstile__SecretKey` thì api không khởi động (ngoại trừ môi trường Development). Ở production, bật mà dùng khóa thử Cloudflare công bố cũng không khởi động. |
| `Contact__PermitLimit` | `3` | Số yêu cầu mỗi giờ cho mỗi IP (IPv6 gộp theo /64). Production từ chối khởi động nếu khác 3. |
| `Contact__Window` | `01:00:00` | Cửa sổ cố định bắt đầu ở yêu cầu đầu tiên của IP. Production từ chối khởi động nếu khác 1 giờ. |
| `Contact__MaxTrackedClients` | `100000` | Trần số IP bộ đếm trong bộ nhớ; đầy thì bỏ cửa sổ cũ nhất, không từ chối IP mới. |
| `Contact__TurnstileConcurrency` | `10` | Số lệnh gọi Turnstile cùng lúc của form (1 đến 20); nhỏ hơn trần 20 dùng chung với đăng nhập admin. |

- **IP**: bộ đếm dùng `CF-Connecting-IP`, chỉ tin khi kết nối đến từ proxy tin cậy (`ClientAddress__TrustedProxies`, ở đây là cloudflared). Không có IP tin cậy trả `400 untrusted_client`.
- **Dữ liệu**: bảng `contact_messages` (migration `AddContactMessages`, chỉ thêm bảng nên tương thích ngược: image của SHA trước vẫn chạy). Không lưu IP thô, chỉ `ip_hash` (SHA-256 của salt riêng và IP) và `ip_salt`. Tác vụ nền trong api xóa tin quá 6 tháng lịch mỗi ngày lúc 18:00 UTC (01:00 UTC+7), không chạy khi khởi động; chỉ log số tin đã xóa. Bản sao lưu cơ sở dữ liệu có thể giữ tin lâu hơn 6 tháng theo vòng đời sao lưu.

**Trang liên hệ trên web (u3-contact-page)**

- **Riêng tư**: trang không dùng cookie hay localStorage cho form, không ghi gì vào console; script của Cloudflare chỉ được tải khi người xem bắt đầu nhập hoặc bấm Gửi.

### 1.12. Thư viện ảnh và ảnh bìa dự án (u5-media)

- **Tác dụng**: admin tải ảnh lên (JPEG, PNG, WebP, GIF, tối đa 5 MB), api đổi thành một file WebP (cạnh dài tối đa 2000 px, chất lượng 80, bỏ EXIF) rồi lưu vào RustFS. Ảnh mở công khai ở `GET /api/public/media/{id}.webp` (`Cache-Control: public, max-age=31536000, immutable`), đặt làm ảnh bìa của dự án qua `PUT /api/admin/projects/{id}/cover`. Không có đường nào phục vụ file gốc.
- **Service `rustfs`** (`docker-compose.yml`): image `rustfs/rustfs:1.1.0` ghim theo tag và digest `sha256:2b7ab5b97481d4670de29826b09999ec809ad94e1825cec39642023477742620` (không dùng `latest`; đổi phiên bản là một thay đổi có chủ đích, kiểm lại cổng, đường dẫn dữ liệu và điểm sức khỏe). Địa chỉ 172.30.0.14, không publish port (S3 ở cổng 9000 trong mạng Compose; console cổng 9001 tắt bằng `RUSTFS_CONSOLE_ENABLE=false`), người dùng của image (uid 10001, không phải root), `read_only` với tmpfs cho `/tmp` và `/logs`, dữ liệu ở volume `portfolio_mediadata` (`/data`), `mem_limit: 192m`, healthcheck `wget http://127.0.0.1:9000/health`. Truy cập ẩn danh bị từ chối (403): chỉ api có khóa.
- **Api không chờ RustFS** (không `depends_on`): khi kho ảnh chưa sẵn sàng, tải ảnh lên trả `503 storage_unavailable` và mọi phần khác vẫn chạy. Ở production, api không khởi động nếu thiếu `Media__Endpoint`, `Media__AccessKey` hoặc `Media__SecretKey` (thông báo chỉ nêu tên biến). Api tự tạo bucket khi khởi động (thử lại mỗi 10 giây).
- **Dọn file mồ côi**: tác vụ nền xóa file trong kho không có bản ghi trong database và cũ hơn 24 giờ (mỗi ngày lúc 03:00 UTC). Một file xóa dở khi xóa ảnh cũng thành mồ côi và được dọn ở lượt sau.
- **Hạn mức và RAM**: kho tối đa 2 GB (vượt thì tải lên trả `422 storage_quota_exceeded`); api đổi từng ảnh một (`MEDIA_MAX_CONCURRENT_PROCESSING=1`), ảnh rất lớn (tối đa 40 triệu điểm ảnh) cần tới khoảng 200 MB RAM tạm thời. RustFS nghỉ dùng khoảng 33 đến 42 MiB.
- **Dữ liệu**: migration `AddMedia` thêm bảng `media` và `media_usages`, và khóa ngoại `projects.cover_media_id` tới `media` (RESTRICT). Vì bảng `media` mới rỗng nên migration đặt `cover_media_id` đang có về NULL trước khi thêm khóa ngoại. Cột và bảng chỉ thêm nên image của SHA trước vẫn chạy trên schema mới khi rollback (nó không đọc bảng mới).
- **Quay lui**: bỏ `rustfs` khỏi stack thì ảnh công khai trả 503 và thẻ dự án hiện khối trung tính; dữ liệu trong volume `portfolio_mediadata` vẫn còn.
- **Ảnh thu nhỏ**: web có route `apps/web/src/app/api/public/media/[file]/route.ts` chỉ để phục vụ bộ thu nhỏ ảnh của Next (`/_next/image`). Nó gọi api nội bộ theo `API_INTERNAL_URL`, timeout 4,5 s, và chỉ nhận tên file WebP dạng id của thư viện. Ở production, người xem gọi `/api/public/media/...` vẫn đi thẳng tới api qua tunnel. Điều kiện chạy: image web phải có `sharp` (đi theo `next` vào bản `standalone` của `deploy/web.Dockerfile`, không khai riêng trong `apps/web/package.json`); ảnh vẫn to thì kiểm `sharp`, ảnh trả 404 hoặc 503 thì kiểm đường web → api.

### 1.13. Nội dung quản trị (u6-admin-content)

- **Tác dụng**: admin soạn dự án, trang chính sách, hồ sơ, kinh nghiệm và kỹ năng bằng hai ngôn ngữ; xuất bản và gỡ **theo từng ngôn ngữ**; trang công khai chỉ hiện ngôn ngữ đã xuất bản. Markdown có ba thành phần (note, warning, figure), xem trước chạy qua `POST /api/admin/content/preview` rồi hiện trong `iframe sandbox`. Thân của các endpoint ghi nội dung và xem trước tối đa 1 MiB (các endpoint khác của nhóm admin vẫn 4 KB).
- **Bộ nhớ**: `api` tăng `mem_limit` từ 448m lên **640m** (Markdig và tối đa 5 bản xem trước đồng thời). Tổng `mem_limit` của stack lúc đó vẫn bị chặn ở 2560 MB (nay 2816 MB, ADR-0049); để không nâng trần, `ReservedMemoryMb` trong `scripts/lib/compose-rules.ps1` giảm từ 256 xuống 128 (phần dành cho Umami của Unit sau; Unit đó phải tính lại ngân sách).
- **Dữ liệu và rollback**: migration chỉ thêm cột và chỉ mục, nên image của SHA trước vẫn chạy trên schema mới. **Cảnh báo**: image cũ không biết cột trạng thái theo ngôn ngữ; sau rollback, một mục đã xuất bản ở một ngôn ngữ có thể hiện ra ở cả hai (làm lộ bản nháp của ngôn ngữ còn lại) cho đến khi API mới đồng bộ lại lúc khởi động. Trước khi rollback, kiểm các mục đang là nháp ở một ngôn ngữ; nếu có, gỡ xuất bản chúng hoặc chấp nhận rủi ro có chủ đích.
- **Mục đang xuất bản thiếu tóm tắt**: dự án đã xuất bản mà chưa có tóm tắt ở một ngôn ngữ phải được bổ sung trước khi lưu lần đầu bằng giao diện mới (tóm tắt tối đa 300 ký tự).
- **Smoke test** (`deploy/smoke/smoke.mjs`) kiểm thêm: `GET /api/public/projects` trả mảng mà mỗi mục có `availableLanguages` (chỉ `en` hoặc `vi`). Api cũ sau rollback không có trường này nên smoke báo lỗi: đó là dấu hiệu cần biết, không phải lỗi của smoke.
- **Giấy phép thư viện mới**: Markdig (BSD-2-Clause, api) và remark-directive (MIT, web).

### 1.14. Giao diện site (u11-site-branding)

- **Tác dụng**: màn A7 `/branding` của admin lưu một bản ghi cài đặt giao diện (logo sáng/tối, favicon, theme của Public site và Admin, tên site, dòng bản quyền). Api đọc công khai ở `GET /api/public/branding?lang=` (không cần đăng nhập, có giới hạn tần suất `public-read`); web đọc nó bằng `fetch` với thẻ `branding` và `profile`, tối đa 1 giây, lỗi thì dùng mặc định; admin đọc nó cho thanh bên và trang đăng nhập (không gửi cookie, tối đa 1,5 giây). Lưu cài đặt làm mới thẻ `branding` của web qua `/internal/revalidate`.
- **Không có biến môi trường, port, bí mật hay thay đổi tài nguyên mới.** `docker-compose.e2e.yml` không đổi. Migration chỉ thêm bảng `site_settings` và nới hai ràng buộc của `media_usages`, tương thích ngược.
  Log không bao giờ chứa tên site hay nội dung dòng bản quyền.
- **Lighthouse** đo bảy trang ở giao diện mặc định, chế độ sáng, thẳng vào container web ([ADR-0047](../docs/adr/0047-lighthouse-measurement.md)): mỗi trang một lượt đầy đủ bỏ đi rồi 5 lượt tính. Trên CI nó chạy ở job `lighthouse` riêng của `test.yml` và chưa chặn publish; `summary.md` (artifact `lighthouse-summary`) ghi thêm `benchmarkIndex` và số từng lượt. `lighthouse.ps1 -Quick` (3 trang, 3 lượt) chỉ để tham khảo. Màu của các theme được kiểm ở `packages/design-tokens` và axe trong e2e.

### 1.15. Backup ra ngoài VPS (ADR-0049)

Service `backup` chạy thường trực khi `COMPOSE_PROFILES` trong `shared/.env` có `backup` (`edge,backup`); không có thì deploy như cũ. Địa chỉ 172.30.0.15, không publish port, đọc volume ảnh ở chế độ chỉ đọc.

- **02:30 giờ VN mỗi đêm**: `pg_dump` database portfolio, `manifest.json` (số dòng từng bảng lấy cùng snapshot với dump), đẩy dump (tag `db`) và ảnh (tag `media`) bằng restic lên R2, giữ mọi bản trong 7 ngày, `restic check`, kiểm đĩa, gọi heartbeat.
- **Mỗi giờ**: kiểm đĩa; quá `BACKUP_DISK_MAX_PERCENT` thì gọi `DISK_PING_URL/fail`.
- Thiếu biến thì container dừng và log nêu tên biến còn thiếu.

| Biến trong `shared/.env` | Bí mật | Ghi chú |
| --- | --- | --- |
| `BACKUP_REPOSITORY` | không | `s3:https://<account-id>.r2.cloudflarestorage.com/<bucket>`, bucket không public |
| `BACKUP_S3_ACCESS_KEY`, `BACKUP_S3_SECRET_KEY` | có | Token R2 **Object Read & Write** chỉ cho bucket backup |
| `RESTIC_PASSWORD` | có | Ngẫu nhiên, từ 32 ký tự. Cất thêm trong trình quản lý mật khẩu; mất là không đọc lại được backup |
| `BACKUP_PING_URL` | có | Heartbeat chu kỳ 1 ngày, ân hạn 2 giờ |
| `DISK_PING_URL` | có | Heartbeat chu kỳ 1 giờ; để trống thì không gọi |
| `BACKUP_DISK_MAX_PERCENT` | không | Mặc định 85 |

`.env` không đi cùng backup: khóa và dữ liệu ở hai nơi (mục 1.8).

**PostgreSQL**: nếu `pg_hba.conf` của máy chủ cho phép từng địa chỉ container thì thêm một dòng `host portfolio portfolio 172.30.0.15/32 scram-sha-256` đặt trên các dòng `reject`, theo đúng các bước của mục 1.3 (sao lưu file, kiểm `pg_hba_file_rules`, `pg_reload_conf()`).

**Lệnh trên máy chủ** (`/opt/portfolio/bin/release.sh`, user `deploy`, chạy tay trên release đang chạy):

| Lệnh | Việc |
| --- | --- |
| `backup-init` | Một lần duy nhất: tạo repo restic trong bucket |
| `backup-now` | Chạy một lượt backup ngay |
| `backup-list` | Liệt kê snapshot (tag `db` và `media`) |
| `restore-db <id>` | Dừng web, admin, api; thay toàn bộ bảng của database portfolio bằng snapshot `db` trong một transaction; xóa phiên đăng nhập; chạy lại site và smoke |
| `restore-media <id>` | Như trên với volume `portfolio_mediadata` và snapshot `media`; dừng cả rustfs |

`<id>` lấy từ `backup-list` hoặc `latest`. Hai lệnh restore hỏi gõ chữ `restore`. Nên chạy `backup-now` trước để giữ trạng thái hiện tại. Snapshot không đọc được thì site không bị dừng. Nếu lệnh bị ngắt giữa chừng (Ctrl+C, mất SSH), script tự bật lại site và ghi vào `/opt/portfolio/restore.log`; khi đó kiểm dữ liệu rồi chạy restore lại. Trong lúc restore, deploy và rollback bị từ chối ở bước `migrate`/`up`. Khôi phục ảnh cần đúng phiên bản RustFS ghi trong `manifest.json` (lệnh `restore-db` in ra khi kiểm). Khi `COMPOSE_PROFILES` có `backup`, preflight dừng nếu thiếu biến.

**Giới hạn cần biết**

- Backup từ chối chạy khi volume ảnh không có file nào hoặc bảng `admin_account` trống (máy mới hoặc khôi phục dở): không đẩy, không dọn, báo `/fail`.
- Rollback về release trước khi có backup: còn `backup` trong `COMPOSE_PROFILES` thì container backup cũ được giữ để vẫn có backup; bỏ profile thì bị gỡ.
- Container backup không khởi động được thì deploy vẫn tiếp tục, chỉ in cảnh báo.

**Lần deploy đầu có image `backup`**: package GHCR mới mặc định private, máy chủ không kéo được. Chạy `deploy.yml` với mode `prepare`, đổi package `portfolio-platform-backup` sang public, rồi mới chạy mode `deploy`.

### 1.16. Mẫu CV (u12-cv-studio)

- **Tác dụng**: màn `/cv-studio` của admin cấu hình bố cục CV PDF theo từng ngôn ngữ: mẫu Classic hoặc Professional, thứ tự và bật tắt mục, dự án, freelance, năm màu và bộ màu; xem trước PDF thật, nháp rồi publish, khôi phục một bước ([ADR-0048](../docs/adr/0048-cv-layout.md)). API: `/api/admin/cv-layout/{lang}` và `/api/admin/cv-palettes`; xem trước giới hạn 30 lần/phút.
- **Không có biến môi trường, port, bí mật hay thay đổi tài nguyên mới.**
- **Dữ liệu và rollback**: migration `AddCvLayouts` chỉ thêm bảng `cv_layouts` và `cv_palettes`, nên image của SHA trước vẫn chạy. Chưa publish thì PDF công khai giữ mẫu Classic như trước. Sau rollback, image cũ bỏ qua hai bảng nên PDF trở về dạng cũ dù đã publish bố cục.
- **Nginx admin** trả `.mjs` (worker của PDF.js) dạng JavaScript; màn xem trước trắng thì kiểm header của file đó.

## 2. GitHub: branch protection

> Repo dùng object format **sha1** (`git rev-parse --show-object-format`), được chuyển từ sha256 ngày 03/12/2026. Hash commit ghi trong bản ghi AI-DLC cũ (tag `aidlc-archive-2026-12`) trước lần chuyển không còn khớp với lịch sử hiện tại.


Trong **Settings** của repo:

1. **Rules/Branches** cho `main`: bắt buộc Pull Request; bắt buộc status check **`ci-gate`** (đây là check bắt buộc duy nhất; job bị bỏ qua do lọc thay đổi được tính là đạt); cấm force push và xóa nhánh.
2. **General → Pull Requests**: bật merge commit, tắt squash và rebase.
3. **Code security**: bật secret scanning và push protection; bật Dependabot alerts.
4. **Actions → General**: yêu cầu duyệt trước khi chạy workflow của PR từ fork; quyền mặc định của `GITHUB_TOKEN` là chỉ đọc. Không dùng `pull_request_target`.

Check `ci-gate` chỉ xuất hiện để chọn sau khi `ci.yml` đã chạy ít nhất một lần.

## 3. Triển khai lên máy chủ production

> **Hai migration không tương thích ngược:** `AddPublicSiteV2` (đã deploy 25/12/2026) và `ShortNameByLanguage`. Cả hai đã chạy trên prod (25 và 26/12/2026); trước khi quay lại image cũ qua một trong hai, làm theo [docs/runbooks/deploy-public-site-v2.md](../docs/runbooks/deploy-public-site-v2.md).

Chạy bằng workflow `deploy.yml` (và `rollback.yml` để quay lại), có bước duyệt của GitHub Environment `production`. Các bước chi tiết trên máy chủ nằm trong repo private `portfolio-runbook` của chủ dự án. Quy tắc áp dụng cho mọi thay đổi: không publish port, không commit secret, secret nằm trong GitHub Environments hoặc file `.env` quyền 600 trên máy chủ, migration tương thích ngược để rollback về SHA trước vẫn chạy, và không được ảnh hưởng tới các dịch vụ khác dùng chung máy chủ.
