# Infrastructure Specification – u3-lockout-limits

Đầu vào: `nfr-design/*` (U3), `components.md`, `functional-spec.md`, `contract-summary.md`, `infrastructure-specification.md` của U1 và U2, `docs/technical-environment.md`, và [Q1]–[Q2].

U3 không thêm dịch vụ, container, cổng hay bí mật. Thay đổi nằm ở: một migration, một chính sách giới hạn trong cấu hình của API, hai biến của overlay E2E, một dự án Playwright, hợp đồng OpenAPI, và phần hướng dẫn trong `deploy/README.md`.

## 1. Thay đổi theo thành phần

| Thành phần | Thay đổi | Ghi chú |
|---|---|---|
| `src/Portfolio.Api/appsettings.json` | Thêm chính sách `admin-login` vào `RateLimiting:Policies`: `PermitLimit` 10, `Window` `00:01:00`, `Scope` `PerEndpoint`, `Subjects` `All` | Mặc định nằm trong image ([Q1]); không biến mới ở `docker-compose.yml` production. `AdminAuthSettings` được U3 thêm hai thuộc tính `MaxFailedAttempts` (mặc định 5) và `LockDuration` (mặc định 60 phút) kèm kiểm cận lúc khởi động (NFR1.28), không biến Compose |
| `deploy/docker-compose.yml` | Không đổi | `ClientAddress__TrustedProxies: 172.30.0.10` giữ nguyên (cloudflared); có test cấu hình để không bị xóa (NFR1.24) |
| `tests/e2e/playwright.config.ts` | Ba dự án khóa nối chuỗi và sửa `testIgnore` của `chromium` | Mục 3 |
| `deploy/docker-compose.e2e.yml` | Thêm cho `api`: `RateLimiting__Policies__admin-login__PermitLimit: '1000'` ([Q1] của NFR Requirements) và `AdminAuth__LockDuration: '00:01:00'` (cận dưới hợp lệ, có nháy) | Sửa NFR5.7: spec E2E không có quyền docker để chạy `seed-admin`, nên khóa hết bằng thời gian; xem mục 3 |
| Migrator | Migration `AddLockoutAndSecurityEvents`: `admin_account.failed_attempts integer NOT NULL DEFAULT 0`, `admin_account.locked_until timestamptz NULL`, bảng `security_events` (`id`, `type`, `occurred_at`, `account_id` khóa ngoại) | Cộng thêm, `Down` chạy được, image U2 vẫn chạy trên schema mới (NFR8.14); chạy trước `api` như thường lệ |
| `docker-compose.yml`, `release.sh`, `deploy.yml`, `rollback.yml` | Không đổi | Không thêm lệnh con hay secret; mở khóa dùng `release.sh seed-admin` đã có |
| Hợp đồng API | `portfolio-api.json` và `schema.d.ts` sinh lại: thêm phản hồi 423 và 429 cho năm endpoint | `verify.ps1` kiểm bản commit khớp bản build |
| `deploy/README.md` | Thêm mục "Khóa tài khoản và giới hạn tần suất (u3-lockout-limits)" | Nội dung ở mục 5 |

## 2. Cấu hình và mạng

- `ClientAddress__TrustedProxies` đã là `172.30.0.10`; U3 chỉ thêm test cấu hình kiểm giá trị này còn có mặt cho service `api` (nếu mất, mọi request dùng chung một xô IP của cloudflared và dễ tự gây 429).
- Không publish cổng, không đổi mạng. Ở production, route Tunnel của `/api/` đi thẳng từ cloudflared tới `api` (nginx của admin không có location `/api/`; chỉ `nginx.e2e.conf` chuyển tiếp ở môi trường E2E), và Cloudflare đặt `CF-Connecting-IP`; cloudflared là proxy tin cậy nên `TrustedProxies` vẫn đúng.
- Cloudflare Access ở `/api/admin/` giữ nguyên; giới hạn tần suất của API là lớp thứ hai sau Access, không thay thế nó.

## 3. E2E (NFR5.7, NFR5.8)

- `playwright.config.ts` (cấu hình toàn cục `fullyParallel: true`, `workers: 2`, không có số worker theo dự án) thay đổi hai chỗ: (1) thêm ba dự án nối chuỗi bằng `dependencies`: `admin-lockout-password` (sau `admin-two-factor`), `admin-lockout-totp` (sau `admin-lockout-password`), `admin-lockout-recovery` (sau `admin-lockout-totp`), mỗi dự án một file spec `admin-u3-lockout-<password|totp|recovery>.spec.ts`; nhờ chuỗi phụ thuộc, không có hai spec khóa nào chạy song song dù có 2 worker; (2) sửa `testIgnore` của dự án `chromium` từ `/admin-u[12]-.*\.spec\.ts/` thành `/admin-u\d+-.*\.spec\.ts/` để các spec U3 không bị `chromium` chạy song song. Ba spec khóa sau 5 lần sai bằng mật khẩu, mã TOTP và mã khôi phục; kiểm màn L3 hiện giờ mở khóa HH:mm; kiểm đăng nhập đúng bị từ chối khi đang khóa. Mỗi spec khóa đặt `test.describe.configure({ mode: 'serial' })` (vì `fullyParallel: true`, như spec U1 và U2) và `test.setTimeout` ≥ 180 giây (chờ khóa hết ≥ 62 giây, có thể chờ thêm tới ~30 giây cho mã TOTP chưa dùng); các kiểm tra trong lúc khóa phải xong trong 60 giây sau lần sai thứ 5.
- Bộ đếm về 0: các spec U1 và U2 đã cộng lần sai vào bộ đếm chung và spec cuối của U2 không kết thúc bằng đăng nhập đầy đủ. Vì vậy mỗi spec khóa mở đầu bằng một đăng nhập đầy đủ thành công rồi đăng xuất (BR20.5 đặt bộ đếm về 0), không sửa spec U1 hay U2.
- Cô lập: cả ba spec khóa cùng một tài khoản duy nhất. Spec chạy trong container `e2e` không có docker nên không gọi được `seed-admin` ở giữa chừng (bước seed nằm ở `scripts/e2e.ps1` trước khi chạy Playwright). Vì vậy overlay E2E đặt `AdminAuth__LockDuration` = `00:01:00`; mỗi spec kết thúc bằng việc chờ hết `Retry-After` (kèm đệm 2 giây) rồi đăng nhập đúng một lần để chứng minh khóa tự hết và bộ đếm về 0, nhờ đó spec kế tiếp bắt đầu sạch. Chi phí chờ khoảng 1 phút giữa các spec, tổng thêm khoảng 2 đến 3 phút cho bộ E2E.
- Ba dự án khóa đứng cuối chuỗi: các spec khác không bao giờ chạy khi tài khoản đang khóa.
- Ngưỡng giới hạn tần suất 1000/phút ở overlay E2E để các spec đăng nhập không vấp 429; 429 thật kiểm bằng test API tích hợp (mặc định 10/phút) và Alert 429 bằng Vitest + MSW.
- Biến `RateLimiting__Policies__admin-login__PermitLimit` có dấu gạch ngang trong tên là khả thi: `Program.cs` tìm chính sách bằng `GetChildren()` và `appsettings.json` đã có khóa gạch ngang (`public-read`, `cv-download`). Thêm một test cấu hình kiểm API của overlay E2E đọc ra 1000.
- Trong overlay E2E, giá trị `AdminAuth__LockDuration` phải đặt trong dấu nháy (`'00:01:00'`, như `'true'` hiện nay); số trần `60` bị `TimeSpan.TryParse` hiểu là 60 ngày.

## 4. Kiểm tra trong `verify.ps1` và coverage

- `scripts/lib/coverage.ps1`: bộ lọc `^Portfolio\.[A-Za-z]+\.Admin(\.|$)` đã bao `LoginAttemptGuard` và `SecurityAudit` nếu hai lớp nằm trong namespace `...Admin...` (Code Generation giữ điều đó); ngưỡng 90% cho module đăng nhập không đổi. Thêm tên lớp lệnh nếu có lớp lệnh mới ngoài namespace đó.
- `scripts/lib/compose-rules.ps1`: không thêm biến bí mật; test của overlay E2E kiểm hai biến mới nằm trong overlay và không nằm trong `docker-compose.yml` production.
- Hợp đồng API, build `-warnaserror`, format, lint, typecheck, bundle admin (L3 và Alert 429 là chữ và thông báo, không thêm thư viện) chạy như thường lệ.

## 5. Vận hành (ghi vào `deploy/README.md` ở Code Generation)

- **Mở khóa:** chạy `release.sh seed-admin` trên VPS (đặt lại mật khẩu hoặc nhập lại mật khẩu hiện tại); lệnh đặt bộ đếm về 0 và xóa khóa (BR25.3) và ghi SecurityEvent `admin_seeded`. `reset-admin-2fa` không mở khóa.
- **Tra lần khóa:** truy vấn Seq theo `AdminAuthEvent = account_locked` (Seq giữ log 7 ngày) hoặc đọc bảng `security_events` (bền, không bị xóa); ví dụ trên VPS: `sudo -u postgres psql -d portfolio -c "SELECT type, occurred_at FROM security_events ORDER BY occurred_at DESC"` (PostgreSQL chạy trên host, không trong Compose).
- **Rollback ([Q2]):** không rollback về SHA trước U3 khi `ADMIN_AUTH_ENABLED=true` (image cũ không có khóa và giới hạn tần suất) và không bật `ADMIN_AUTH_ENABLED` trước khi U3 đã triển khai; chỉ là hướng dẫn, không chặn cứng.
- **Bật đăng nhập admin ở production** vẫn là bước của giai đoạn Operation: `gen-admin-key`, `seed-admin`, đặt `ADMIN_AUTH_ENABLED=true`, rồi deploy.

## Blast radius

Lỗi của U3 chỉ ảnh hưởng năm endpoint đăng nhập, hai lệnh vận hành và bảng `security_events`; `AdminAuth__Enabled` tắt ở production nên site công khai và Odoo không bị ảnh hưởng. Migration nằm trong migrator; lỗi migration dừng deploy trước khi `api` khởi động.

## Assumptions & Open Questions

### Assumptions

- Mức chờ khoảng 1 phút giữa các spec khóa là chấp nhận được cho `test.yml` chạy tay trước merge. `test.yml` hiện không đặt `timeout-minutes` cho job nào; Code Generation đặt `timeout-minutes` hợp lý cho job `stack`. [assumption]

### Open questions

None.

## Sources

- `construction/u3-lockout-limits/nfr-design/logical-components.md`
- `construction/u3-lockout-limits/nfr-design/security-design.md`
- `construction/u2-two-factor/infrastructure-design/infrastructure-specification.md`
- `deploy/docker-compose.yml`, `deploy/docker-compose.e2e.yml`, `tests/e2e/playwright.config.ts`, `scripts/e2e.ps1`
- `construction/u3-lockout-limits/infrastructure-design/infrastructure-design-questions.md` ([Q1], [Q2])
