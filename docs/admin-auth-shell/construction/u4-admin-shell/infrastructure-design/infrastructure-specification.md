# Infrastructure Specification – u4-admin-shell

Đầu vào: `nfr-design/*` (U4), `nfr-requirements/*` (U4), `components.md`, `functional-spec.md` và `rules.md` (BR26–BR32), `infrastructure-specification.md` của U1, U2 và U3, `docs/technical-environment.md`, `docs/operation/trang-thai-trien-khai.md`, và [Q1]–[Q2].

U4 không thêm dịch vụ, container, cổng hay migration. Có hai điểm mới về hạ tầng: **khóa Turnstile** (một bí mật và một khóa công khai, đặt tay trên VPS) và **CSP của admin được nới đúng cho Cloudflare** (đã được chủ dự án duyệt ngày 2026-12-10). Còn lại là biến Compose, kiểm trước deploy, overlay E2E, mạng của dịch vụ đo Lighthouse và `deploy/README.md`.

## 1. Thay đổi theo thành phần

| Thành phần | Thay đổi | Ghi chú |
|---|---|---|
| `deploy/docker-compose.yml` | Dịch vụ `api` thêm `Turnstile__Enabled: ${TURNSTILE_ENABLED:-true}`, `Turnstile__SecretKey: ${TURNSTILE_SECRET_KEY:-}`, `Turnstile__SiteKey: ${TURNSTILE_SITE_KEY:-}`, `Turnstile__ExpectedHostname: ${TURNSTILE_EXPECTED_HOSTNAME:-}`; dịch vụ `admin` thêm `TURNSTILE_SITE_KEY: ${TURNSTILE_SITE_KEY:-}` | Khóa không có giá trị mặc định trong tệp; cùng một biến `TURNSTILE_SITE_KEY` cho API và admin nên luôn khớp (NFR1.33, NFR6.16); không publish cổng |
| `deploy/.env.example` | Thêm bốn dòng chú thích `TURNSTILE_*` (không giá trị) | Quyền `.env` trên VPS vẫn 600 |
| `deploy/remote/release.sh` | Preflight (chạy sau `pull`, trước `migrate` và `up`, nên deploy U4 thiếu khóa dừng mà production U3 không bị đụng): khi `ADMIN_AUTH_ENABLED=true` **và** compose của bản đang phát hành có khai báo `TURNSTILE_` (tức bản đích dùng Turnstile), thiếu `TURNSTILE_SECRET_KEY` hoặc `TURNSTILE_SITE_KEY`, hoặc `TURNSTILE_ENABLED` bằng `false` (không phân biệt hoa thường), hoặc khóa site có ký tự ngoài `[0-9A-Za-z_-]` thì dừng với thông báo rõ | Khác với `ADMIN_ENCRYPTION_KEY` (hiện chỉ cảnh báo): ở đây dừng hẳn vì API sẽ không khởi động. Điều kiện "compose của bản đích có `TURNSTILE_`" giữ cho rollback về SHA trước U4 không bị chặn: `rollback.yml` dùng `release.sh` của `main` và gọi `preflight` (`invoke-rollback.ps1`), nên bản đích cũ không đòi khóa. Cách khớp chặt: đọc compose của release và chỉ tính tham chiếu `TURNSTILE_` ở dòng không phải chú thích; giá trị `.env` được cắt dấu nháy, CR và khoảng trắng trước khi so. Thêm test cho cả hai nhánh (NFR1.33, NFR8.22) |
| `deploy/admin/40-runtime-config.sh` | Ghi `turnstileSiteKey` vào `config.js` từ `TURNSTILE_SITE_KEY`; kiểm giá trị chỉ có `[0-9A-Za-z_-]`, không thì thoát lỗi như với `API_URL` | Rỗng nghĩa là Turnstile tắt (chỉ Development) (NFR1.32) |
| `deploy/admin/nginx.conf` và `nginx.e2e.conf` | CSP đích: `default-src 'self'; script-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'` | Hai tệp giống nhau; `container-files.test.ts` cập nhật; không `connect-src`: chủ dự án đã duyệt đúng `script-src` và `frame-src` cho `challenges.cloudflare.com`, chưa duyệt `connect-src`; nếu E2E cho thấy cần thì xin duyệt riêng (NFR1.34) |
| `apps/admin/public/theme-init.js` và `index.html` | Tệp script cùng nguồn nạp ở `<head>`; không đổi nginx (đã `no-cache` qua nhánh mặc định của `map`) | NFR3.24 |
| `deploy/docker-compose.e2e.yml` | `api` thêm `Turnstile__SecretKey` là khóa bí mật test công bố của Cloudflare, `Turnstile__SiteKey` là khóa site test công bố, và môi trường đã là `E2E`; `admin` thêm `TURNSTILE_SITE_KEY` cùng khóa test | Đây là khóa test công khai của Cloudflare, không phải bí mật; API container và trình duyệt cần ra internet để gọi `siteverify` thật (NFR6.18, NFR5.9). Cần xử lý ở `scripts/lib/compose-rules.ps1`: bốn biến `TURNSTILE_*` được phân loại (`TURNSTILE_SECRET_KEY` thuộc `SecretVariables`, ba biến còn lại thuộc `PlainVariables`) để luật "unclassified" không báo; tệp compose production giữ `${TURNSTILE_SECRET_KEY:-}` không giá trị cố định; luật "literal value in the secret setting" có một ngoại lệ hẹp mô tả theo điều kiện trên mô hình đã gộp (`Test-ComposeModel` không biết tệp nguồn): dịch vụ `api`, khóa `Turnstile__SecretKey`, giá trị đúng bằng chuỗi khóa test đã công bố, và `ASPNETCORE_ENVIRONMENT` là `E2E` (có test cho cả hai chiều: không mở cho giá trị khác, dịch vụ khác hay môi trường khác). Code Generation chạy `scripts/checks/secret-scan.ps1` với khóa test; nếu `.gitleaks.toml` báo thì thêm allowlist hẹp cho đúng chuỗi đó kèm chú thích |
| `deploy/docker-compose.yml` dịch vụ `lighthouse` | Bỏ `network_mode: service:web`, khai báo `networks: [portfolio]` (nếu không sẽ vào mạng `default` và không thấy `web` hay `admin`), vào mạng Compose chung với `web` và `admin`, thêm URL của L1 admin; không `ports`. `SITE_URL` do container `web` đọc (`config.ts`, mặc định `http://localhost:3000`) cho canonical (`seo.ts`), không phải container `lighthouse`: nên `scripts/lighthouse.ps1` đặt `SITE_URL=http://web:3000` cho dịch vụ `web` khi chạy phép đo (overlay E2E không đặt biến này), và đồng thời `up` thêm dịch vụ `admin` (hiện chỉ `up` `migrator seq api web`) | `scripts/lib/compose-rules.ps1` và test của nó đổi theo luật mới ([Q3] của NFR Design, NFR3.25) |
| `deploy/lighthouse/run.mjs` | Cấu hình theo URL: nhóm đo, nhóm chặn, `--blocked-url-patterns=*challenges.cloudflare.com*` | Mã script, kiểm bằng `scripts/tests/u1/lighthouse.test.mjs` |
| `deploy/smoke/smoke.mjs` và dịch vụ `smoke` trong compose | Dịch vụ `smoke` nhận thêm `ADMIN_AUTH_ENABLED` và `ADMIN_ALLOWED_ORIGIN` (hiện chưa có); khi `ADMIN_AUTH_ENABLED=true`, gọi `POST /api/admin/auth/login` với header CSRF `X-Portfolio-Admin`, `Origin` đúng, thân JSON hợp lệ (email và mật khẩu đúng hình dạng) và `turnstileToken` giả, rồi khẳng định cả `status` 403 lẫn `code` `turnstile_failed` (thiếu header CSRF sẽ ra `403 forbidden` nên phải đủ header); bỏ qua khi tắt. Nhánh này chỉ chạy ở production (trong CI dịch vụ `smoke` có `ADMIN_AUTH_ENABLED=false` mặc định và khóa test "luôn qua" sẽ làm phép kiểm sai nếu bật nhầm), và được kiểm bằng test đơn vị của `smoke.mjs` | NFR8.22. Smoke chỉ chứng minh API đã áp dụng Turnstile; nó không chứng minh khóa đúng (khóa sai và Cloudflare sự cố đều ra `403 turnstile_failed`): khóa đúng được xác nhận bằng bước đăng nhập tay ở mục 3. Khi thiếu khóa, `up --wait` hỏng trước cả smoke |
| Hợp đồng API | `portfolio-api.json` và `schema.d.ts` sinh lại: `login` thêm `turnstileToken` và phản hồi 403 | `verify.ps1` kiểm bản commit khớp bản build (NFR6.20) |
| `deploy/README.md` | Thêm mục "Xác minh bot Turnstile (u4-admin-shell)" | Nội dung ở mục 5 |
| `docker-compose.yml` còn lại, migrator, `deploy.yml`, `rollback.yml` | Không đổi | `deploy.yml` không đụng tới khóa ([Q1]); không migration |

## 2. Cấu hình và mạng

- Production vẫn không publish cổng. Hai chiều gọi ra Internet mới: container `api` gọi `https://challenges.cloudflare.com/turnstile/v0/siteverify` (đi ra theo mạng bridge mặc định, không cần mở cổng vào) và trình duyệt của chủ site tải `api.js` và iframe từ cùng host. Không route Tunnel hay Access mới.
- Cloudflare Access ở `/api/admin/` và ở admin giữ nguyên; Turnstile là lớp thứ hai trên form, không thay Access.
- `ClientAddress__TrustedProxies` giữ nguyên; `remoteip` gửi cho Cloudflare là địa chỉ khách đã tin cậy.
- Widget Turnstile tạo trong Cloudflare ở kiểu Managed ([Q2]), giới hạn hostname là `portfolio-admin.tienanh2709.id.vn`; `Turnstile__ExpectedHostname` đặt cùng giá trị để API kiểm kết quả.

## 3. Khóa và bí mật ([Q1])

- Chủ site tự điền `TURNSTILE_SECRET_KEY` và `TURNSTILE_SITE_KEY` vào `/opt/portfolio/shared/.env` (quyền 600) trên VPS, như `ADMIN_ENCRYPTION_KEY`. Không thêm secret vào GitHub Environment; `deploy.yml` không biết khóa.
- `release.sh` chỉ kiểm có đủ hai biến (không in giá trị); bí mật không vào ảnh Docker, repository hay log (NFR1.32).
- Quy trình triển khai lần đầu (điều kiện tiên quyết, thứ tự): (1) tạo widget trong Cloudflare (Turnstile, Add widget, kiểu Managed, hostname admin); (2) ghi hai khóa vào `shared/.env`; (3) deploy bằng `deploy.yml`; (4) đăng nhập thử và xác nhận widget hiện. Nếu làm sai thứ tự, preflight dừng với thông báo rõ.

## 4. E2E và đo chất lượng

- E2E: khóa test của Cloudflare; widget qua `siteverify` thật; hết phiên bằng request `logout` thứ hai cùng cookie rồi chuyển tab ẩn sang hiện; thêm kiểm console của L1 không có lỗi CSP.
- Lighthouse: L1 admin chỉ chặn ở Accessibility ≥ 95 với `challenges.cloudflare.com` bị chặn trong phép đo; 5 trang web giữ cả bốn nhóm ≥ 95.
- Không dịch vụ giả cho Cloudflare ([Q6] của NFR Requirements). Phụ thuộc `siteverify` thật được giữ gọn bằng một bước kiểm kết nối ra `challenges.cloudflare.com` ở đầu job E2E (lỗi thì job dừng với thông báo rõ thay vì E2E hỏng khó hiểu). Khóa test ở overlay là cặp "luôn qua" nên E2E không thể sinh `turnstile_failed` thật; nhánh `turnstile_failed` được phủ bằng test API với bộ xác minh giả và bằng Vitest, không bằng E2E.

## 5. `deploy/README.md` (viết ở Code Generation)

Mục "Xác minh bot Turnstile (u4-admin-shell)": tạo widget (kiểu Managed, hostname admin), nơi đặt hai khóa, thứ tự triển khai, cách kiểm sau deploy, cách tra log mức lỗi khi khóa sai (`kind`, `result` trong Seq), hệ quả khi Cloudflare sự cố (đường vào là `seed-admin`), và rollback về U3 (API cũ không còn đòi token, admin cũ không gửi token; bỏ `TURNSTILE_*` khỏi `.env` hoặc để yên).

## Assumptions & Open Questions

### Assumptions

- Tên hostname admin lấy từ `docs/operation/trang-thai-trien-khai.md` (`portfolio-admin.tienanh2709.id.vn`); chủ dự án xác nhận khi tạo widget. [assumption]
- Hai khóa test công khai của Cloudflare được ghi vào overlay E2E theo trang kiểm thử của Cloudflare; không phải bí mật nên không vi phạm quy tắc "không commit secret". [assumption]
- Quy tắc `compose-rules.ps1` mới cho `lighthouse` là: không `network_mode`, không `ports`. [assumption]

### Open questions

None.

## Sources

- `construction/u4-admin-shell/nfr-design/*`, `nfr-requirements/*`
- `construction/u3-lockout-limits/infrastructure-design/infrastructure-specification.md`
- `deploy/docker-compose.yml`, `deploy/remote/release.sh`, `deploy/admin/nginx.conf`, `deploy/admin/40-runtime-config.sh`
- `docs/operation/trang-thai-trien-khai.md`
- [Cloudflare Turnstile: testing](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) và [content security policy](https://developers.cloudflare.com/turnstile/reference/content-security-policy/)
- `construction/u4-admin-shell/infrastructure-design/infrastructure-design-questions.md` ([Q1]–[Q2])
