# Infrastructure Specification – u1-password-login

> **Cập nhật bởi u2-two-factor (2026-12-09):** cờ `ADMIN_TWO_FACTOR_REQUIRED` / `AdminAuth__TwoFactorRequired` và đường đăng nhập chỉ bằng mật khẩu mà tài liệu này mô tả **đã bị thay thế bởi U2**: `login` luôn chỉ cấp vé chờ (`pf_pending`), phiên chỉ do bước 2 hoặc thiết lập 2FA tạo ra. Biến mới là `ADMIN_ENCRYPTION_KEY` (bí mật). Xem `construction/u2-two-factor/` và `deploy/README.md` mục 1.8. Phần còn lại của tài liệu giữ nguyên là bản ghi của U1.

Đầu vào: các tài liệu NFR Design của Unit này, `components.md`, `functional-spec.md`, `contract-summary.md`, [Q1]–[Q3] trong `infrastructure-design-questions.md`, và hạ tầng hiện có (`deploy/docker-compose.yml`, `deploy/docker-compose.e2e.yml`, `deploy/admin/nginx.conf`, `deploy/README.md` mục 3.4, `deploy/remote/`). U1 không thêm dịch vụ, cổng hay container; nó thêm route Tunnel, ba biến cấu hình, hai bảng, một script vận hành và một cấu hình nginx cho E2E.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute | Dùng lại container `api` (.NET 10) và `admin` (nginx-unprivileged phục vụ SPA); cả hai `read_only` với `/tmp` ghi được | NFR3.1, NFR9.6: không dịch vụ mới |
| Đường vào production | Giống site public [Q1]: Cloudflare Tunnel tách theo đường dẫn. Route 4 `portfolio-admin.tienanh2709.id.vn` `^/api/admin/` → `http://api:8080`; route 5 cùng hostname → `http://admin:8080`; Cloudflare Access đứng trước cả hai. Route 4 phải đứng trước route 5 | Cùng cách site public tách `/api/public/` (route 8) và `web` (route 9); IP thật đã đi qua cloudflared đã được API tin cậy (172.30.0.10), nên không cần IP cố định cho admin hay chuyển tiếp header |
| nginx admin ở production | Giữ nguyên là static thuần: không `location /api/`; `container-files.test.ts` và CSP không đổi | Giảm bề mặt thay đổi; không có header trùng |
| Local và E2E | Không có Tunnel, nên `docker-compose.e2e.yml` mount `deploy/admin/nginx.e2e.conf` thay `default.conf` của admin: giống `nginx.conf` thêm `location /api/` chuyển tiếp tới `http://api:8080` cùng `proxy_set_header Host $host` và `X-Forwarded-*`; để không có `Cache-Control` trùng với `no-store` của API (BR4.3), `map $cache_control` của tệp này thêm nhánh `~^/api/ ""` (nginx bỏ header có giá trị rỗng). Chỉ dùng cho E2E và local, giống mẫu `PROXY_PUBLIC_API` của web. Giới hạn đã biết: không test nào chạy `nginx.e2e.conf` hay đường Tunnel thật, nên E2E không kiểm cấu hình nginx production hay route 4 (kiểm bằng smoke thủ công khi bật, xem `monitoring-design.md`); và request E2E đi qua container `admin` (không nằm trong `ClientAddress__TrustedProxies`) nên các chính sách giới hạn tần suất ở U3 không kiểm được bằng stack E2E này; U3 xử lý (ví dụ thêm địa chỉ admin vào danh sách proxy tin cậy của overlay E2E) | Trình duyệt E2E cần một origin; production vẫn do Tunnel làm việc này |
| Mạng | Mạng `portfolio` hiện có, không publish port; không đổi địa chỉ cố định | Tuân thủ quy tắc không publish port |
| Lưu trữ | PostgreSQL 17 của VPS (đã có); thêm hai bảng bằng migrator trước khi API khởi động | NFR8.1 |
| Môi trường | Một production (VPS, `/opt/portfolio`), cục bộ và E2E; không staging | `team.md` |
| IaC | Docker Compose và file cấu hình trong repo; route Tunnel tạo tay theo runbook (đã vậy) | Tuân thủ quy tắc dự án |
| Kích thước | `api` 448m/2 CPU và `admin` 64m/0,25 CPU giữ nguyên; PBKDF2 dùng CPU của `api` | NFR9.5 |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| PostgreSQL 17 (host) | Database | Thêm bảng `AdminAccount` (khóa duy nhất cố định một bản ghi) và `AdminSession` (chỉ mục duy nhất theo hash mã, chỉ mục theo hạn); migration chỉ thêm | Dùng chung với site công khai |
| Cloudflare Tunnel (`cloudflared`) | Ingress, DNS | Route 4 và 5 như trên; Access `portfolio-admin` có trước route | Tạo ở lần mở admin, theo runbook mục 3.3 và 3.4 |
| Cloudflare Access | Lớp bảo vệ thứ nhất | Include Emails = email chủ site, đã có cho `portfolio-admin` | Môi trường test không có Access |
| Seq | Log có cấu trúc | Dùng lại; thuộc tính mới `EventCode` | Không dịch vụ mới |

## Cấu hình và bí mật

| Biến (Compose) | Cấu hình API | Bí mật | Mặc định | Ghi chú |
|---|---|---|---|---|
| `ADMIN_AUTH_ENABLED` | `AdminAuth__Enabled` | Không | `false` | Khi tắt [Q3], API không ánh xạ nhóm `/api/admin`: trả `404` với thân ProblemDetails JSON (`not_found`). Admin nhận biết bằng phản hồi, không bằng cấu hình: gọi `GET /api/admin/auth/session` và thấy `404` có `Content-Type` JSON thì hiện màn "chưa bật" (BR6.5 trong `rules.md`); phản hồi `200` HTML (route Tunnel 4 thiếu, `index.html` trả về) hoặc lỗi mạng thì hiện lỗi "không kết nối API" kèm Thử lại. Chỉ bật ở local, E2E và sau khi U3 xong. Lệnh `seed-admin` chạy được cả khi cờ tắt |
| `ADMIN_TWO_FACTOR_REQUIRED` | `AdminAuth__TwoFactorRequired` | Không | `false` | Cờ của Functional Design (BR2.1) mà U2 bật rồi gỡ; có mặt ở U1 để khớp `functional-spec.md` và hợp đồng C6; production không cần đặt ở U1 vì chưa bật được đăng nhập |
| `ADMIN_ALLOWED_ORIGIN` | `AdminAuth__AllowedOrigin` | Không | rỗng | Bắt buộc khi `Enabled=true` ngoài môi trường Development (tinh chỉnh NFR1.7: chỉ bắt buộc khi bật); production: `https://portfolio-admin.tienanh2709.id.vn`; E2E: origin HTTP của admin trong stack E2E |
| `ADMIN_PASSWORD_ITERATIONS` | `AdminAuth__PasswordIterations` | Không | 210000 | Sàn 210.000, trần 5.000.000 |
| `ADMIN_SECURE_COOKIE` | `AdminAuth__SecureCookie` | Không | `true` | Chỉ overlay E2E đặt `false` |
| `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD` | Chỉ của lệnh seed | Mật khẩu: có | Không có | Không nằm trong `.env`; chỉ có trong tiến trình của script seed (xem dưới) |

Các biến `ADMIN_*` được liệt kê trong `docker-compose.yml` cho đúng service `api` (mỗi service nêu chính xác biến nó nhận) với giá trị mặc định ở trên (cú pháp `:-`), nên `docker compose config` vẫn hợp lệ khi chưa đặt. `scripts/lib/compose-rules.ps1` chỉ cho phép biến nằm trong `PlainVariables` hoặc `SecretVariables`, nên **năm biến không bí mật (`ADMIN_AUTH_ENABLED`, `ADMIN_TWO_FACTOR_REQUIRED`, `ADMIN_ALLOWED_ORIGIN`, `ADMIN_PASSWORD_ITERATIONS`, `ADMIN_SECURE_COOKIE`) phải được thêm vào `PlainVariables`** cùng test của luật; thiếu thì mọi tổ hợp Compose (kể cả `verify.ps1`) báo "unclassified variable". `ADMIN_SEED_*` không vào Compose (chỉ truyền qua `docker exec -e`).

## Lệnh vận hành: seed-admin [Q2]

| Mục | Thiết kế |
|---|---|
| Tệp | **Lệnh con mới `release.sh seed-admin`** trong `deploy/remote/release.sh` (không thêm tệp mới), vì gói deploy chỉ chứa đúng `docker-compose.yml`, `release.env`, `release.sh` (`scripts/deploy/invoke-release.ps1`; `release.sh receive` từ chối tệp lạ và `deployment-pipeline.tests.ps1` ghim danh sách); `release.sh` được workflow chép lên `/opt/portfolio/bin/release.sh` ở mỗi lần deploy nên lệnh con có mặt trên VPS mà không đổi gói. Không có lệnh `.ps1` vì chạy trên VPS |
| Hành vi | Hỏi email bằng `read` và mật khẩu bằng `read -s` (hai lần để nhập đúng), `export` vào môi trường của chính lệnh, gọi `docker exec -e ADMIN_SEED_EMAIL -e ADMIN_SEED_PASSWORD portfolio-api-1 dotnet Portfolio.Api.dll seed-admin` (chỉ truyền tên biến, nên giá trị không nằm trong dòng lệnh, danh sách tiến trình hay lịch sử), rồi `unset`. Lệnh con tuân theo mọi ràng buộc đầu file `release.sh` (chỉ đụng project Compose `portfolio`) |
| Quy ước | Không in mật khẩu; chuyển mã thoát của lệnh (0, 1, 2, 3); chạy dưới user `deploy`; không đụng Odoo `odoo-school`; chạy được khi `ADMIN_AUTH_ENABLED=false` (lệnh không phụ thuộc cờ) |
| Tài liệu | `deploy/README.md` thêm mục seed tài khoản admin (`/opt/portfolio/bin/release.sh seed-admin`) và cách bật `ADMIN_AUTH_ENABLED` |
| Kiểm | Cập nhật `deployment-pipeline.tests.ps1` (danh sách lệnh con của `release.sh`), kiểm `release.sh` dùng LF, và một test khẳng định lệnh con không nhận mật khẩu qua tham số dòng lệnh |

## Thay đổi so với hợp đồng đã duyệt

| Hợp đồng | Thay đổi | Cách ghi nhận |
|---|---|---|
| C2 (nginx admin chuyển tiếp `/api/`) | Production không dùng nginx chuyển tiếp mà route Tunnel 4 [Q1]; nginx chuyển tiếp chỉ ở E2E và local; không còn yêu cầu IP cố định cho admin, danh sách proxy tin cậy mới, chuyển tiếp `CF-Connecting-IP`, map `Cache-Control` và `proxy_hide_header` của production | Ghi ở `Assumptions` dưới; `contract-summary.md` (đã duyệt) cần cập nhật C2 khi Contract Design được mở lại hoặc ở cuối Construction; NFR5.3 và `logical-components.md` đã được chỉnh theo |
| C6 (cấu hình) | Thêm `AdminAuth__Enabled`, `AdminAuth__AllowedOrigin`, `AdminAuth__PasswordIterations`, `AdminAuth__SecureCookie`; `AdminAuth__TwoFactorRequired` giữ như hợp đồng (mặc định false ở U1) | Như trên |
| C5 (lệnh VPS) | Thêm mã thoát 1; gọi qua `release.sh seed-admin` thay vì gọi trực tiếp `docker exec` | Như trên |

## Bảng theo dõi

| Yêu cầu | Tài nguyên hay cấu hình |
|---|---|
| NFR1.1 | Lệnh con `release.sh seed-admin` chỉ truyền tên biến; không bí mật trong `.env` |
| NFR1.4 | `ADMIN_SECURE_COOKIE` mặc định true; chỉ E2E đặt false |
| NFR1.7 | `ADMIN_ALLOWED_ORIGIN` bắt buộc khi bật ngoài Development |
| NFR3.1, NFR3.2 | `api` và `admin` giữ `read_only` với `/tmp` |
| NFR5.1 | Overlay E2E và `nginx.e2e.conf` cho luồng E2E |
| NFR5.3 | Production dùng route Tunnel 4; nginx chuyển tiếp chỉ ở E2E |
| NFR5.4 | Overlay E2E đặt `ADMIN_AUTH_ENABLED=true`, `ADMIN_ALLOWED_ORIGIN`, `ADMIN_SECURE_COOKIE=false` |
| NFR6.3 | CSP và `nginx.conf` của production không đổi |
| NFR8.1 | Migrator thêm hai bảng trước khi API khởi động |
| NFR8.3 | `/health/ready` và smoke test hiện có |
| NFR9.6 | Không dịch vụ, cổng hay container mới |

## Assumptions & Open Questions

### Assumptions

- Route 4 và 5 được tạo tay trong Cloudflare theo runbook, sau khi Access `portfolio-admin` có; nếu đã tạo thì chỉ kiểm thứ tự. [assumption]
- Đường dẫn mount `deploy/admin/nginx.e2e.conf` và tên biến Compose `ADMIN_*` là đề xuất, chốt ở Code Generation. [assumption]
- Các điểm khác `contract-summary.md` được cập nhật ở lần mở lại hợp đồng, không sửa bản đã duyệt ở stage này. [assumption]

### Open questions

None.

## Sources

- `construction/u1-password-login/nfr-design/security-design.md`
- `construction/u1-password-login/nfr-design/logical-components.md`
- `construction/u1-password-login/nfr-design/reliability-design.md`
- `construction/u1-password-login/functional-design/functional-spec.md`
- `inception/contract-design/contract-summary.md`
- `inception/domain-design/components.md`
- `construction/u1-password-login/infrastructure-design/infrastructure-design-questions.md` ([Q1]–[Q3])
- `deploy/docker-compose.yml`, `deploy/docker-compose.e2e.yml`, `deploy/admin/nginx.conf`, `deploy/README.md`
