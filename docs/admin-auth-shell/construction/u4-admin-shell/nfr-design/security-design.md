# Security Design – u4-admin-shell

Đầu vào: `security-requirements.md` và `tech-stack-decisions.md` (U4 NFR Requirements), `functional-spec.md` và `rules.md` (BR26–BR32), `construction/u3-lockout-limits/nfr-design/security-design.md`, mã hiện có (`AdminAuthEndpoints.cs`, `deploy/admin/nginx.conf`, `AuthProvider.tsx`).

## 1. Xác minh Turnstile ở bước 1 (NFR1.29, NFR1.30, NFR1.31)

**Chỗ đặt** ([Q1]). Trong `LoginAsync` của `AdminAuthEndpoints.cs`, sau `Validate(email, password)` (422) và trước `identity.LoginAsync` (nơi đọc cổng khóa rồi băm mật khẩu). Không dùng middleware hay bộ lọc mới: các kiểm tra đầu vào của `login` đã nằm trong chính hàm này, và `AdminRequestFilter` của nhóm chạy trước (CSRF, Origin). Thứ tự thực tế: giới hạn tần suất (`RequireRateLimiting`), `AdminRequestFilter` (403 forbidden), đọc thân và kiểm hình dạng email và mật khẩu (413, 400, 422), **Turnstile**, cổng khóa trong `identity.LoginAsync` (423), băm mật khẩu (BR32.2).

**Token.** `TryParse` đọc thêm trường `turnstileToken` (chuỗi tùy chọn); thiếu, rỗng hoặc dài quá 2048 ký tự coi là token không hợp lệ và đi tới cùng nhánh từ chối (403), không phải 422 (BR32.2). Token không vào bất kỳ cấu trúc log nào.

**Cổng.** `ITurnstileVerifier` (Application, `Portfolio.Application.Admin`):

```
Task<TurnstileResult> VerifyAsync(string? token, string? remoteIp, CancellationToken ct);
enum TurnstileResult { Passed, Rejected, Unavailable }
```

`Rejected` (token sai, đã dùng, hết hạn, hostname lệch) và `Unavailable` (hết hạn gọi, lỗi mạng, 5xx, vượt 20 đồng thời) đều dẫn tới `403 turnstile_failed` với `Cache-Control: no-store`; hai giá trị khác nhau chỉ để log mức khác nhau (NFR2.12). Không cộng bộ đếm, không SecurityEvent, không xóa `pf_pending` (NFR1.30).

**Cài đặt** (`Portfolio.Infrastructure.Admin.TurnstileVerifier`, singleton):

- `HttpClient` có tên (`IHttpClientFactory`) với `Timeout` 5 giây; không thử lại, không Polly.
- `SemaphoreSlim(20)` dùng `Wait(0)` không chặn: không lấy được chỗ thì trả `Unavailable` ngay (không chờ), ghi cảnh báo (NFR1.31, [Q2]). `Release` chỉ gọi khi `Wait(0)` trả `true` (khối `try/finally` bắt đầu sau lệnh lấy chỗ). Khách hủy request (`RequestAborted`) khác với hết 5 giây: hủy của khách trả `Unavailable` không ghi cảnh báo, hết 5 giây ghi cảnh báo `timeout`.
- Gọi `POST https://challenges.cloudflare.com/turnstile/v0/siteverify` với form `secret`, `response`, `remoteip` (địa chỉ khách đã tin cậy từ `ClientAddress` và `TrustedProxies`, cùng nguồn với bộ giới hạn tần suất; bỏ trường này khi địa chỉ không xác định). Đọc `success`, `hostname`, `error-codes`.
- Khi `Turnstile__ExpectedHostname` có giá trị thì `hostname` phải khớp, trừ khi `Turnstile__SecretKey` là khóa test của Cloudflare (nhận ra bằng so khớp chuỗi đầy đủ với ba khóa bí mật test đã công bố của Cloudflare, không so tiền tố) vì khóa test trả hostname giả.
- Mã `missing-input-secret`, `invalid-input-secret` log mức lỗi; `invalid-input-response`, `timeout-or-duplicate` mức thông tin; lỗi mạng, hết hạn, `internal-error` và mọi mã lạ mức cảnh báo; chỉ ghi loại và mã, không token, secret hay IP.

**Cấu hình** (`TurnstileSettings`, bind `Turnstile`): `Enabled` (mặc định true), `SecretKey`, `SiteKey`, `ExpectedHostname` (tùy chọn). Kiểm lúc khởi động (cùng chỗ kiểm `AdminAuthSettings`): khi môi trường không phải Development (cùng điều kiện `isDevelopment` mà `AdminAuthSettings.Load` dùng, nên môi trường E2E không lách được) và `AdminAuth__Enabled` bật, `Enabled` phải true, `SecretKey` và `SiteKey` không rỗng và `SecretKey` không phải một trong ba khóa test (so khớp chuỗi đầy đủ) trừ khi `IsEnvironment("E2E")` hoặc `IsEnvironment("Testing")` (hai tên môi trường có thật của Compose E2E và `ApiFactory`; không có môi trường `Test`); nếu không API từ chối khởi động với thông báo không chứa giá trị (NFR1.33). Khi `Enabled` tắt (chỉ Development) `LoginAsync` bỏ qua cổng ngay từ đầu, trước cả kiểm hình dạng token, và `config.js` không có khóa site. Giới hạn thân: `AdminRequestFilter.MaxBodyBytes` (4096, dùng chung ở ba nơi: kiểm `ContentLength`, giới hạn Kestrel và vòng đọc của `LoginAsync`) được tham số hóa theo endpoint, và riêng `login` nâng lên 16384 byte (mật khẩu 1024 ký tự thoát JSON tối đa khoảng 6 KB, cộng token 2048 ký tự và email, vẫn dưới mức này); các endpoint khác giữ 4096. Thêm test biên (đúng mức, vượt mức) cho `login` và giữ test 413 hiện có cho endpoint khác; ràng buộc này thuộc NFR1.31 (giữ chi phí đọc thân có cận).

## 2. Bí mật và cấu hình triển khai (NFR1.32, NFR1.33, NFR6.16)

- `deploy/docker-compose.yml`: dịch vụ `api` nhận `Turnstile__Enabled`, `Turnstile__SecretKey`, `Turnstile__SiteKey`, `Turnstile__ExpectedHostname` từ `shared/.env` bằng biến môi trường thay thế, không có giá trị mặc định cho khóa bí mật; dịch vụ `admin` nhận `TURNSTILE_SITE_KEY` từ cùng biến `TURNSTILE_SITE_KEY` của `.env`, và `Turnstile__SiteKey` của API lấy cùng biến đó, nên hai giá trị luôn khớp.
- `deploy/remote/release.sh` preflight: khi đăng nhập admin bật, thiếu `Turnstile__SecretKey` hoặc `TURNSTILE_SITE_KEY` thì dừng trước khi `docker compose up` (khác `ADMIN_ENCRYPTION_KEY` hiện chỉ cảnh báo, vì thiếu khóa Turnstile làm API không khởi động).
- `deploy/admin/40-runtime-config.sh`: ghi thêm `turnstileSiteKey` vào `config.js` sau khi kiểm giá trị chỉ gồm `[0-9A-Za-z_-]` (đúng như đã kiểm `API_URL`); giá trị rỗng nghĩa là Turnstile tắt.
- Ảnh Docker không chứa khóa; test kiểm Dockerfile và Compose không có giá trị cho `Turnstile__SecretKey`.

## 3. CSP và script bên thứ ba (NFR1.34, NFR1.35)

Chuỗi CSP đích đặt ở cả `deploy/admin/nginx.conf` và `nginx.e2e.conf`: `default-src 'self'; script-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'`. Không `unsafe-inline` hay `unsafe-eval` cho script. Admin nạp `api.js?render=explicit` bằng thẻ `script` chèn lúc chạy từ nguồn cho phép. `/theme-init.js` cùng nguồn nên `'self'` đủ. Nếu E2E lộ ra widget cần `connect-src`, dừng và xin chủ dự án duyệt riêng. `container-files.test.ts` và test so hai tệp nginx cập nhật sang chuỗi mới.

## 4. Phía trình duyệt (NFR1.35, NFR1.36, NFR1.37)

- Lưu cục bộ chỉ qua hai hàm trong `lib/browserStorage.ts` (bọc `try/catch`, trả `null` khi storage không dùng được): `sessionStorage['admin-recovery-notice-dismissed']` giữ `expiresAt` (ISO) của phiên và `localStorage['admin-theme']` giữ `light` hoặc `dark`; hàm đọc chỉ nhận đúng định dạng, giá trị lạ bỏ qua.
- `turnstileToken` đi từ callback của widget vào lời gọi `login` và không được lưu vào state toàn cục, `console` hay URL; `authApi.login` nhận token qua tham số và không ghi log; MSW trong test không ghi thân request vào `console`.
- Toast và mọi chuỗi qua React; không `dangerouslySetInnerHTML`; thêm quy tắc lõi ESLint `no-restricted-syntax` với selector `JSXAttribute[name.name='dangerouslySetInnerHTML']` (mức `error`) cho `apps/admin`, không thêm gói `eslint-plugin-react` (NFR6.21), kèm một test lint kiểm quy tắc bắt được mã vi phạm.
- Origin, CORS và `X-Portfolio-Admin` của `login` không đổi (`AdminRequestFilter` giữ nguyên).

## 5. Hợp đồng (NFR6.20)

`login` request thêm `turnstileToken` (chuỗi, tối đa 2048); phản hồi thêm `403` với `code = turnstile_failed` (mã đã có trong enum `ErrorCodes`, thêm vào OpenAPI cho `login`). Sinh lại `portfolio-api.json`, `schema.d.ts` và client; `ErrorMap` của admin thêm `turnstile_failed`. Client phân biệt hai loại 403 (`forbidden` của CSRF và `turnstile_failed`) bằng `code`.

## Assumptions & Open Questions

### Assumptions

- Ba khóa bí mật test của Cloudflare (`1x…AA`, `2x…AA`, `3x…AA`) được ghi là hằng trong mã theo trang kiểm thử của Cloudflare; khóa thật bắt đầu bằng `0x4` nên không thể trùng. [assumption]
- `Turnstile__SiteKey` của API chỉ dùng cho kiểm lúc khởi động và kiểm khớp với admin; API không dùng khóa site để xác minh. [assumption]

### Open questions

None.

## Sources

- `construction/u4-admin-shell/nfr-requirements/security-requirements.md`, `tech-stack-decisions.md`
- `construction/u4-admin-shell/functional-design/rules.md` (BR32)
- `construction/u3-lockout-limits/nfr-design/security-design.md`
- `construction/u4-admin-shell/nfr-design/nfr-design-questions.md` ([Q1]–[Q3])
- `src/Portfolio.Api/Admin/AdminAuthEndpoints.cs`, `deploy/admin/nginx.conf`
- [Cloudflare Turnstile: testing](https://developers.cloudflare.com/turnstile/troubleshooting/testing/)
