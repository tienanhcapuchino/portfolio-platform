# Infrastructure Specification – u2-two-factor

Đầu vào: các tài liệu NFR Design của Unit này, `components.md`, `functional-spec.md`, `contract-summary.md`, [Q1] trong `infrastructure-design-questions.md`, `infrastructure-specification.md` của U1, và hạ tầng hiện có (`deploy/docker-compose.yml`, `deploy/docker-compose.e2e.yml`, `deploy/README.md`, `deploy/remote/release.sh`, `scripts/lib/compose-rules.ps1`). U2 không thêm dịch vụ, cổng hay container; nó thêm một biến bí mật, hai lệnh con của `release.sh`, ba bảng và một cột, và gỡ một cờ.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute | Dùng lại container `api` và `admin` (`read_only`, `/tmp` ghi được); `api` nhận thêm một biến môi trường bí mật | NFR3.2: khóa từ biến môi trường, không ghi tệp |
| Đường vào | Không đổi so với U1: route Tunnel 4 `^/api/admin/` → api và route 5 → admin, Cloudflare Access đứng trước; các endpoint `2fa/*` nằm dưới `/api/admin/auth/` nên đã được route 4 bao | Không thêm route |
| Lưu trữ | PostgreSQL 17 của VPS; migrator thêm `totp_credentials`, `recovery_codes`, `pending_logins` và cột `admin_session.used_recovery_code` (mặc định false) trước khi API khởi động | NFR8.7: additive, image SHA trước vẫn chạy |
| Mạng | Mạng `portfolio` hiện có, không publish port | Quy tắc dự án |
| Cờ Secure của cookie | `AdminAuth__SecureCookie` (`ADMIN_SECURE_COOKIE`, mặc định true) áp dụng cho cả `pf_pending`; overlay E2E đặt false | NFR1.16 |
| Idempotence khi reset | `reset-admin-2fa` đọc trước, không có 2FA thì không ghi gì (NFR8.12) | Đã thiết kế ở NFR Design |
| Môi trường | Một production (VPS), cục bộ và E2E; không staging. `AdminAuth__Enabled` giữ tắt ở production tới khi U3 xong | NFR1.20, cổng deploy |
| IaC | Docker Compose và tệp cấu hình trong repo | Quy tắc dự án |
| Kích thước | `api` 448m/2 CPU giữ nguyên; AES-GCM và HMAC không đáng kể | NFR9.11 |

## Cấu hình và bí mật

| Biến (Compose) | Cấu hình API | Bí mật | Mặc định | Ghi chú |
|---|---|---|---|---|
| `ADMIN_ENCRYPTION_KEY` | `AdminAuth__EncryptionKey` | **Có** | rỗng | Base64 của 32 byte. Bắt buộc khi `AdminAuth__Enabled` bật (thiếu hoặc sai thì API không khởi động, NFR1.11); khi tắt thì rỗng được. Thêm vào `SecretVariables` của `scripts/lib/compose-rules.ps1` cùng test của luật. `SecretVariables` cần danh sách service: chỉ `api`. Compose E2E không chứa chuỗi khóa nào trong repo: overlay dùng `${ADMIN_ENCRYPTION_KEY:?}` và script chạy E2E (và `test.yml`) sinh một khóa ngẫu nhiên mới cho mỗi lần chạy (`openssl rand -base64 32` hoặc tương đương PowerShell) rồi xuất vào môi trường, nên quét secret (gitleaks `generic-api-key`, GitGuardian) không có gì để báo, tránh lặp lại sự cố của U1 |
| `ADMIN_TWO_FACTOR_REQUIRED` | (gỡ) | Không | — | Bỏ khỏi `docker-compose.yml`, `PlainVariables`, chú thích trong `.env.example`, `deploy/README.md` và các tài liệu U1 đã duyệt đã sao chép dưới `docs/admin-auth-shell/construction/u1-password-login/` (infrastructure-specification, functional-spec, rules, nfr-design); sửa đồng bộ cả bản `aidlc/` và `docs/` ở Code Generation, theo [Q1] của Functional Design (BR19.1) |

Biến mới liệt kê cho service `api` với mặc định rỗng (`${ADMIN_ENCRYPTION_KEY:-}`), nên `docker compose config` hợp lệ khi chưa đặt. Giá trị không bao giờ nằm trong ảnh Docker, repo hay log.

## Quản lý khóa mã hóa [Q1]

| Mục | Thiết kế |
|---|---|
| Nơi lưu | `$ROOT/shared/.env` = `/opt/portfolio/shared/.env` (quyền 600, user `deploy`), đúng tệp `release.sh` truyền bằng `--env-file` cho Compose, và `cmd_preflight` cùng README đã kiểm; **không** phải `/opt/portfolio/.env`; không vào GitHub Environments, không đi qua CI hay gói deploy; `deploy.yml` và `release.env` không đổi |
| Tạo khóa | **Lệnh con mới `release.sh gen-admin-key`**: chạy với `umask 077`; tệp `.env` thiếu hoặc quyền khác 600 thì dừng với lỗi (thoát 1) thay vì tự tạo; nếu không có dòng `ADMIN_ENCRYPTION_KEY=` có giá trị thì sinh 32 byte ngẫu nhiên (`openssl rand -base64 32`), đảm bảo tệp kết thúc bằng xuống dòng rồi thêm dòng (dòng `ADMIN_ENCRYPTION_KEY=` rỗng có sẵn được thay, không thêm trùng), giữ quyền 600, và in khóa **một lần** ra terminal của người chạy để chủ site lưu vào trình quản lý mật khẩu (không nằm trong tham số, log hay lịch sử); nếu khóa đã có giá trị thì không làm gì, không in, thoát 0 với dòng "key already exists". Đây là chủ ý lệch khỏi chữ của Q1 ("không in ra màn hình"): khóa phải được in đúng một lần thì chủ site mới sao lưu được; README ghi cách đọc lại khóa (`sudo -u deploy grep ADMIN_ENCRYPTION_KEY /opt/portfolio/shared/.env`) và gate xác nhận điểm này |
| Áp dụng | Sau khi có khóa, `docker compose up -d` (lần deploy kế hoặc `release.sh` hiện có) nạp biến cho `api`; thao tác này chỉ đụng project Compose `portfolio` |
| Sao lưu | Chủ site tự lưu một bản khóa theo hướng dẫn README (mục mới); khóa không nằm trong bản sao lưu CSDL nên mất khóa thì phải `reset-admin-2fa` rồi thiết lập lại |
| Đổi khóa | Chưa có quy trình đổi; đổi khóa vô hiệu mọi khóa TOTP và mã khôi phục đã lưu, chỉ cách `reset-admin-2fa` rồi thiết lập lại (NFR8.10) |
| Khóa con cho mã khôi phục | API tự dẫn xuất bằng HKDF-SHA256 từ cùng `ADMIN_ENCRYPTION_KEY` (NFR1.12); không có biến hay khóa thứ hai để quản lý |
| Container chỉ đọc | Khóa là biến môi trường nên không cần ghi tệp hay key ring (NFR3.2) |

## Lệnh vận hành: reset-admin-2fa

| Mục | Thiết kế |
|---|---|
| Tệp | Lệnh con mới `release.sh reset-admin-2fa` trong `deploy/remote/release.sh` (không thêm tệp mới; gói deploy vẫn chỉ gồm `docker-compose.yml`, `release.env`, `release.sh`) |
| Hành vi | Chạy `docker exec portfolio-api-1 dotnet Portfolio.Api.dll reset-admin-2fa`, không có tham số, không cần khóa mã hóa; chuyển mã thoát của lệnh (0 đã đặt lại hoặc chưa bật; 1 lỗi hạ tầng; 3 chưa có tài khoản); mã 2 của lệnh .NET không đạt được qua `release.sh` vì tham số thừa và container không chạy đều đi qua `die` (thoát 1) và in đúng dòng cố định của lệnh (`2FA reset` hoặc `2FA was not enabled`) |
| Quy ước | Chạy dưới user `deploy`; chỉ đụng project Compose `portfolio`, không đụng Odoo `odoo-school`; chạy được khi `ADMIN_AUTH_ENABLED=false` |
| Tài liệu | `deploy/README.md` thêm mục đặt lại 2FA, mục khóa mã hóa (tạo, sao lưu, cách đọc lại, mất khóa) và cách xử lý khi `verify` trả 500; `cmd_preflight` bổ sung cảnh báo (không chặn) khi `ADMIN_AUTH_ENABLED=true` mà khóa trống để lỗi lộ sớm hơn `up --wait` |
| Kiểm | Cập nhật `deployment-pipeline.tests.ps1` (danh sách lệnh con của `release.sh`, gồm `gen-admin-key` và `reset-admin-2fa`), kiểm `release.sh` giữ LF, một test khẳng định `gen-admin-key` không nhận khóa qua tham số và không ghi khóa vào đầu ra khi khóa đã có |

## Cloudflare

Không đổi. Cloudflare Access (Include Emails = email chủ site) vẫn là lớp thứ nhất trước route 4 và 5; 2FA của ứng dụng là lớp thứ hai cho đăng nhập. Môi trường test không có Access.

## Thay đổi so với hợp đồng đã duyệt

| Hợp đồng | Thay đổi | Cách ghi nhận |
|---|---|---|
| C6 (cấu hình) | Thêm `AdminAuth__EncryptionKey` đã có trong hợp đồng, nay xác định nơi lưu (VPS `.env`) và cách tạo (`release.sh gen-admin-key`); `AdminAuth__TwoFactorRequired` bị gỡ | Ghi ở đây; `contract-summary.md` cần cập nhật C2/C5/C6 ở cuối Construction (đã nợ từ U1) |
| C5 (lệnh VPS) | `reset-admin-2fa` thêm mã thoát 1 và 2; gọi qua `release.sh reset-admin-2fa`; thêm lệnh con `gen-admin-key` | Như trên |
| C4 (phiên) | `IAdminSessions.Create(accountId, usedRecoveryCode)` và `PurgeExpiredAsync` tách riêng | `security-design.md` mục 2 của NFR Design |

## Bảng theo dõi

| Mục | Ở đâu |
|---|---|
| Ba bảng và một cột mới | migrator, EF Core migration additive |
| Biến `ADMIN_ENCRYPTION_KEY` | `docker-compose.yml`, `docker-compose.e2e.yml`, `compose-rules.ps1`, `.env.example`, `deploy/README.md` |
| Lệnh con `gen-admin-key`, `reset-admin-2fa` | `deploy/remote/release.sh`, `deployment-pipeline.tests.ps1` |

## Assumptions & Open Questions

### Assumptions

- `openssl` có trên VPS Ubuntu (có sẵn mặc định); nếu không, dùng `head -c 32 /dev/urandom | base64`. [assumption]
- Việc in khóa một lần ra terminal của chủ site là chấp nhận được vì terminal đó là của chính họ và lệnh không đưa khóa vào tham số, log hay lịch sử. [assumption]
- Chủ site tự bảo quản bản sao lưu khóa; Unit này không cung cấp kho khóa. [assumption]

### Open questions

None.

## Sources

- `construction/u2-two-factor/nfr-design/security-design.md`
- `construction/u2-two-factor/nfr-design/reliability-design.md`
- `construction/u2-two-factor/nfr-design/logical-components.md`
- `construction/u1-password-login/infrastructure-design/infrastructure-specification.md`
- `construction/u2-two-factor/infrastructure-design/infrastructure-design-questions.md`
- `inception/contract-design/contract-summary.md`
