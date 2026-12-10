# Code Generation Plan – u4-admin-shell

## Summary

- Builds: khung admin hoàn chỉnh (sidebar tám mục mờ, khối trạng thái bảo mật, cảnh báo và nhắc mã khôi phục, nút sáng/tối, ngăn kéo dưới 1024 px, toast hết phiên và đăng xuất, kiểm nền khi tab hiện lại, song ngữ) và xác minh Cloudflare Turnstile ở bước 1 của `login` (cổng `ITurnstileVerifier`, `403 turnstile_failed`, widget ở L1, CSP nới đúng cho Cloudflare)
- Touches: `src/Portfolio.{Application,Infrastructure,Api}` (thư mục `Admin`, `appsettings.json`), `packages/api-client` (sinh lại), `apps/admin` (`features/auth`, `features/shell`, `theme`, `components`, `lib`, `i18n`, `public`, `index.html`, ESLint), `deploy/` (Compose, E2E overlay, nginx, `release.sh`, `40-runtime-config.sh`, smoke, Lighthouse, README), `scripts/`, `.gitleaks.toml`, `tests/` (xUnit, Vitest, Playwright, test script PowerShell)
- Tests: khoảng 110 test: xUnit đơn vị và tích hợp cho Turnstile và `login`, Vitest cho khung, theme, toast, nhắc mã, widget, `AuthProvider`, test cấu hình/script PowerShell cho Compose, nginx, `release.sh`, `smoke.mjs`, Lighthouse, và các spec Playwright E2E mới cùng chỉnh spec U1 đến U3 (chạy ở Build and Test); sàn coverage 80% toàn bộ, 90% cho module đăng nhập (gồm `TurnstileVerifier`, `TurnstileSettings`, `src/features/auth/**`)

Phương pháp: **test-after** theo từng tầng (Application, Infrastructure, API, hợp đồng, rồi từng nhóm UI, rồi cấu hình triển khai và E2E): cài đặt tầng đó rồi viết và chạy test của chính tầng đó trước khi sang tầng kế tiếp. Chiến lược kiểm thử: Standard (5–8 test mỗi thành phần). Hợp đồng kiểm thử: `aidlc engine testing-posture render`.

U4 **không thêm bảng, cột, migration hay endpoint**. Hai khóa trình duyệt (`sessionStorage['admin-recovery-notice-dismissed']`, `localStorage['admin-theme']`) và khóa cấu hình `turnstileSiteKey` đều do thiết kế chức năng và NFR Design đòi hỏi (entities.md, BR28, BR29, BR32.5, NFR1.32); tên khóa được chốt tại Step 10. Vì vậy không có mục `## Assumptions` về phần tử dữ liệu và không có dòng `Adds:`.

Quy ước giữ nguyên: build `-warnaserror`, `Portfolio.Application.Admin` và `Portfolio.Infrastructure.Admin` nằm trong bộ lọc coverage 90% hiện có; không ghi mật khẩu, mã TOTP, mã khôi phục, token Turnstile, khóa bí mật, cookie hay IP vào log, `console`, URL hay state toàn cục; khóa bí mật Turnstile chỉ từ biến môi trường; `.sh` và Dockerfile LF, script chung viết PowerShell 7; không publish cổng; thêm `data-testid` cho phần tử tương tác mới. Tên lớp, thứ tự kiểm tra trong `LoginAsync`, giới hạn 5 giây và 20 đồng thời lấy từ `security-design.md`, `reliability-design.md`, `logical-components.md` của NFR Design; giữ đúng khi cài đặt.

## Các bước

### Bước 0. Sẵn sàng chạy test

- [x] Step 1. Xác nhận bốn lệnh chạy test theo Unit chạy được trước test đầu tiên (xem `unit-test-instructions.md`): xUnit đơn vị, xUnit tích hợp (Docker đang chạy), Vitest của `apps/admin` và test script PowerShell. Brownfield: chỉ kiểm, không dựng runner mới.

### Backend – tầng Application

- [x] Step 2. Thêm vào `src/Portfolio.Application/Admin/`: `TurnstileResult` (`Passed`, `Rejected`, `Unavailable`), `ITurnstileVerifier` (`VerifyAsync(string? token, string? remoteIp, CancellationToken)`), `TurnstileSettings` (bind `Turnstile`: `Enabled` mặc định true, `SecretKey`, `SiteKey`, `ExpectedHostname`; hằng ba khóa bí mật test đã công bố của Cloudflare, so khớp chuỗi đầy đủ; kiểm lúc khởi động: ở môi trường không phải Development, khi `AdminAuth:Enabled` bật thì `Enabled` phải true, `SecretKey` và `SiteKey` không rỗng, `SecretKey` không phải khóa test trừ môi trường `E2E` hoặc `Testing`; thông báo lỗi không chứa giá trị). Lý do: BR32.2, BR32.5, NFR1.29, NFR1.33, NFR6.14, NFR6.16.
- [x] Step 3. Test đơn vị Application (`tests/Portfolio.UnitTests/Admin/Application/TurnstileSettingsTests.cs`): mặc định; Production thiếu khóa bí mật, thiếu khóa site, `Enabled` tắt bị từ chối; khóa test bị từ chối ở Production nhưng được ở `E2E` và `Testing`; Development được tắt; lỗi không lộ giá trị; khi đăng nhập admin tắt thì không bắt buộc.

### Backend – tầng Infrastructure

- [x] Step 4. `src/Portfolio.Infrastructure/Admin/TurnstileVerifier.cs` (singleton): `HttpClient` có tên qua `IHttpClientFactory` với `Timeout` 5 giây, không thử lại; `SemaphoreSlim(20)` dùng `Wait(0)` (không lấy được chỗ thì `Unavailable`, cảnh báo `capacity`, `Release` chỉ trong `try/finally` sau khi lấy được chỗ); `POST https://challenges.cloudflare.com/turnstile/v0/siteverify` với form `secret`, `response`, `remoteip` (bỏ khi địa chỉ không xác định); đọc `success`, `hostname`, `error-codes`; khớp `ExpectedHostname` trừ khi khóa là khóa test; bắt `HttpRequestException`, `TaskCanceledException`, `JsonException` và trả `Unavailable`, `RequestAborted` của khách không ghi cảnh báo; log có cấu trúc `kind` và `result` theo mức của `observability-design.md` (không token, khóa, IP, email). Đăng ký trong `AdminRegistration.cs` (HttpClient, bind `TurnstileSettings`, kiểm khởi động cùng chỗ với `AdminAuthSettings`). Lý do: BR32.2, BR32.3, NFR1.29, NFR1.31, NFR2.12, NFR8.23.
- [x] Step 5. Test Infrastructure (`tests/Portfolio.UnitTests/Admin/Application/TurnstileVerifierTests.cs` dùng `HttpMessageHandler` giả, không gọi Cloudflare thật): `Passed`; `Rejected` với từng mã (`invalid-input-response`, `timeout-or-duplicate`, `missing-input-secret`); hostname lệch bị từ chối và khóa test được miễn; lỗi mạng, 5xx, JSON hỏng, hết 5 giây thành `Unavailable`; vượt 20 đồng thời thành `Unavailable` ngay không chờ; `Release` đúng một lần; mức log đúng và log không chứa giá trị đánh dấu của token và khóa.

### Backend – tầng API

- [x] Step 6. Sửa `src/Portfolio.Api/Admin/AdminAuthEndpoints.cs`: `LoginRequest` thêm `TurnstileToken`; `TryParse` đọc `turnstileToken` (thiếu, rỗng hoặc dài quá 2048 ký tự coi là token không hợp lệ); gọi `ITurnstileVerifier` trong `LoginAsync` sau `Validate` (422) và trước `identity.LoginAsync` (cổng khóa 423 rồi băm), `Rejected` hoặc `Unavailable` trả `403 turnstile_failed` (`Cache-Control: no-store`, không cộng bộ đếm, không `SecurityEvent`, không xóa `pf_pending`, `RequestEvent.Set(..., "login_turnstile_failed")`); khi `Turnstile:Enabled` tắt bỏ qua cổng từ đầu; `Produces(403)` và mô tả OpenAPI cho `login`; `AdminRequestFilter.MaxBodyBytes` tham số hóa theo endpoint, riêng `login` 16384 byte, các endpoint khác giữ 4096; `appsettings.json` thêm mục `Turnstile` mặc định không có khóa. Lý do: BR32.1–BR32.6, NFR1.30, NFR1.31, NFR2.13, NFR6.20.
- [x] Step 7. Test tích hợp API (`tests/Portfolio.IntegrationTests/Admin/Api/`): thêm bộ xác minh giả (`FakeTurnstileVerifier`, mặc định `Passed`, đặt được `Rejected` và `Unavailable`) vào `AdminApiHost`; `TurnstileLoginApiTests.cs`: token hợp lệ vào bước 2, `Rejected` và `Unavailable` đều 403 `turnstile_failed`, không tăng `failed_attempts`, không ghi `security_events`, không xóa `pf_pending`, thứ tự (400 và 422 trước Turnstile, Turnstile trước 423 và băm), token thiếu hoặc dài 2049 ký tự là 403, thân đúng mức 16384 byte qua và vượt thì 413, endpoint khác giữ 4096, `Turnstile:Enabled=false` ở Development bỏ qua cổng, bước 2 và thiết lập 2FA không đòi token; cập nhật mọi test hiện có gọi `login` (`AdminLoginApiTests`, `LockoutApiTests`, `TwoFactorApiTests`, `AdminSessionApiTests`, kể cả test 429 của U3 vì mỗi lần gửi cần token) và `ApiFactory` cho môi trường `Testing`; test khởi động Production từ chối khi thiếu khóa (`ErrorAndLogTests` hoặc tệp mới).

### Hợp đồng API

- [x] Step 8. Sinh lại `packages/api-client/openapi/portfolio-api.json`, `src/schema.d.ts` và client bằng `scripts/update-contract.ps1` (`login` thêm `turnstileToken` và phản hồi 403 `turnstile_failed`); cập nhật test hợp đồng nếu có ca đếm phản hồi. Chạy `scripts/checks/contract.ps1` để chắc bản commit khớp bản build. Lý do: NFR6.20.

### Admin – nền tảng (lib, cấu hình, i18n)

- [x] Step 9. `apps/admin/src/lib/config.ts`: `RuntimeConfig` thêm `turnstileSiteKey` (rỗng nghĩa là Turnstile tắt), `readRuntimeConfig` đọc và cắt khoảng trắng; `public/config.js` đặt `turnstileSiteKey: ''` cho dev. Lý do: NFR1.32.
- [x] Step 10. `apps/admin/src/lib/browserStorage.ts` (bọc `try/catch`, trả `null` khi storage không dùng được, chỉ nhận đúng định dạng): `readRecoveryDismissal`, `writeRecoveryDismissal`, `clearRecoveryDismissal` cho `sessionStorage['admin-recovery-notice-dismissed']` (giá trị `expiresAt` ISO) và `readTheme`, `writeTheme` cho `localStorage['admin-theme']` (`light` hoặc `dark`; giá trị lạ bị bỏ qua). Chốt tên hai khóa. Lý do: BR28.3, BR28.4, BR29.1, NFR1.35.
- [x] Step 11. `apps/admin/src/i18n/messages.ts` và `ErrorMap`: thêm toàn bộ chuỗi VI và EN của U4 (sidebar tám mục và "Sắp có", khối trạng thái bảo mật, lời chào, cảnh báo ≤ 2 mã gồm câu hướng dẫn `reset-admin-2fa`, nhắc "Còn N mã", nút sáng/tối, toast hết phiên và đăng xuất, ngăn kéo, Alert và nhãn widget Turnstile, nút "Tải lại widget"), mã lỗi `turnstile_failed`; `apps/admin/eslint.config.mjs` thêm `no-restricted-syntax` với selector `JSXAttribute[name.name='dangerouslySetInnerHTML']` mức `error` (không thêm gói). Lý do: BR31.1, BR31.2, NFR1.36, NFR6.21.
- [x] Step 12. Test lib và i18n (`apps/admin/src/__tests__/lib/`, `__tests__/i18n/`): `browserStorage` (đọc ghi, storage ném lỗi, giá trị lạ, định dạng sai); `config` (khóa site có và vắng); i18n (mọi khóa U4 có đủ VI và EN, `turnstile_failed` có bản dịch, mã lạ dùng thông báo chung); test lint bắt `dangerouslySetInnerHTML` (dùng `ESLint` API trên mã mẫu).

### Admin – theme và toast

- [x] Step 13. `apps/admin/src/theme/ThemeProvider.tsx` (lớp `light` hoặc `dark` trên `<html>`, theo hệ điều hành khi chưa chọn và đổi theo `matchMedia`, nhớ lựa chọn, nghe `storage`, nút `ThemeToggle` có `data-testid`) và `apps/admin/public/theme-init.js` (dưới 1 KB, đặt lớp theme trước bundle, bọc `try/catch`) nạp đồng bộ ở `<head>` của `index.html` trước bundle; kiểm token màu của hai theme cho tương phản (dùng `packages/design-tokens`). Lý do: BR29.1, BR29.2, NFR3.24, NFR6.17.
- [x] Step 14. `apps/admin/src/components/Toast.tsx` (`ToastProvider`, `useToast`; góc trên phải, `role="status"`, tự tắt sau 6 giây, đóng được bằng phím). Lý do: BR30.1, BR30.4, NFR8.25.
- [x] Step 15. Test theme và toast (`apps/admin/src/__tests__/theme/`, `__tests__/components/`): theo hệ điều hành và đổi theo, lựa chọn thắng hệ điều hành và còn sau tải lại, giá trị `admin-theme` lạ bị bỏ qua, `storage` đổi tab, `theme-init.js` đặt lớp (chạy mã trong jsdom) kể cả khi storage lỗi; toast hiện, tự tắt 6 giây (đồng hồ giả), `role="status"`, nhiều toast.

### Admin – xác thực (`AuthProvider`, Turnstile, `LoginPage`)

- [x] Step 16. `apps/admin/src/features/auth/authApi.ts`: `login(email, password, turnstileToken)` gửi `turnstileToken`, thêm kết quả `turnstile-failed` (403 có `code = turnstile_failed`; 403 `forbidden` của CSRF vẫn là `rejected`), không ghi log token. `AuthProvider.tsx`: thêm `ended` (`signedOut` hoặc `expired`) cho L1 và toast hết phiên (chỉ khi trước đó `authenticated`), `recheck()` khi `visibilitychange` sang hiện (chỉ khi `authenticated`, cờ `inFlight`, cách nhau ≥ 30 giây qua đồng hồ thay được, không `setInterval`, kết quả không phải `ok` hoặc hết phiên thì không đổi state), bộ đếm thế hệ chống tranh chấp với `logout`, `openShell`, `login`, xóa cờ đóng nhắc khi đăng xuất, hết phiên, đăng nhập mới và hoàn tất thiết lập 2FA (chỉ khi `logout` thành công), `ToastProvider` bọc ngoài `AuthProvider` trong `App.tsx`. Lý do: BR30.1–BR30.4, BR28.4, BR32.2, NFR8.24–NFR8.26.
- [x] Step 17. `apps/admin/src/features/auth/TurnstileWidget.tsx`: nạp `api.js?render=explicit` bằng promise cấp module (thất bại thì đặt lại promise để thử nạp lại), `render` với `callback`, `expired-callback`, `error-callback`, `timeout-callback`, `reset` sau lỗi của `login` hoặc khi quay lại L1, dựng lại khi đổi theme hoặc ngôn ngữ, gỡ khi rời L1, token không vào state toàn cục; Alert dịch được và nút "Tải lại widget" khi nạp script thất bại. `LoginPage.tsx`: gắn widget, khóa nút Đăng nhập tới khi có token, hiện Alert `turnstile_failed`, đặt lại widget sau mọi phản hồi lỗi (401, 403, 423, 429, 5xx), toast "Đã đăng xuất" và "Phiên đã hết hạn" thay dòng cố định hiện có. Lý do: BR32.3, BR32.4, BR30.1, NFR8.27, NFR1.37, NFR3.20.
- [x] Step 18. Test xác thực (`apps/admin/src/__tests__/auth/`): MSW và bộ widget giả; `login` gửi token, 403 `turnstile_failed` phân biệt với `forbidden`, nút khóa tới khi có token, widget đặt lại sau từng loại lỗi, hết hạn và lỗi widget khóa nút lại, nạp script thất bại và thử lại; `recheck` (không gọi khi chưa đăng nhập, không quá một lần mỗi 30 giây, hết phiên về L1 kèm toast, lỗi mạng không đổi state, không `setInterval`, kết quả muộn sau `logout` bị bỏ); không có `console.log` chứa giá trị đánh dấu của email, mật khẩu, mã hay token; cập nhật `login.test.tsx`, `lockout.test.tsx`, `session.test.tsx` và MSW `server.ts` theo trường token.

### Admin – khung (sidebar, ngăn kéo, thông báo mã khôi phục)

- [x] Step 19. `apps/admin/src/features/shell/`: `Sidebar.tsx` và `SidebarItem` (tám mục mờ dạng `li > div role="link" aria-disabled="true"`, "Sắp có" cho trình đọc màn hình, không nhận Tab, bấm không làm gì, và mục Đăng xuất), `Drawer.tsx` (dưới 1024 px mở bằng nút menu, focus trap, Escape đóng, `inert` phần còn lại, tự đóng khi ≥ 1024 px hoặc khi khung bị gỡ), `RecoveryAlerts.tsx` (cảnh báo `role="status"` không đóng được khi `recoveryCodesRemaining` ≤ 2 ở mọi trang kèm câu hướng dẫn `reset-admin-2fa`; nhắc "Còn N mã" đóng được ở trang chủ khi `usedRecoveryCodeThisSession`, đóng thì ghi `expiresAt` qua `browserStorage`, cờ không khớp `expiresAt` bị bỏ qua), `SecuritySummary` (xác minh hai bước, mã khôi phục còn lại). Sửa `AdminShell.tsx` (header có logo, `[VI|EN]`, `ThemeToggle`, menu tài khoản; vùng chính bố cục không cuộn ngang; `aria-landmark` và một `h1`), `HomePage.tsx` (khung chờ `aria-busy`, lỗi có Thử lại, lời chào và khối trạng thái) và `App.tsx` (bọc `ThemeProvider`, `ToastProvider`). Lý do: BR26.1–BR26.3, BR27.1, BR27.2, BR28.1–BR28.3, BR29.1, NFR6.13.
- [x] Step 20. Test khung (`apps/admin/src/__tests__/shell/`): sidebar (tám mục mờ, không nhận Tab, "Sắp có", Đăng xuất); ngăn kéo (mở, focus trap, Escape, `inert`, tự đóng khi mở rộng, trả focus); `RecoveryAlerts` (ẩn khi chưa biết số mã hoặc còn ≥ 3, hiện khi còn 2, 1, 0, không đóng được, nhắc chỉ khi dùng mã khôi phục, đóng nhắc giữ cảnh báo, cờ cũ không nuốt nhắc của phiên mới, hai tab); `HomePage` (đang tải, lỗi, có dữ liệu); đăng xuất lỗi giữ khung và cờ; chuyển ngôn ngữ đổi `lang` của trang; cập nhật `shell.test.tsx` và `u1/app.test.tsx`.

### Cấu hình triển khai và script

- [x] Step 21. `deploy/docker-compose.yml`: `api` thêm `Turnstile__Enabled: ${TURNSTILE_ENABLED:-true}`, `Turnstile__SecretKey: ${TURNSTILE_SECRET_KEY:-}`, `Turnstile__SiteKey: ${TURNSTILE_SITE_KEY:-}`, `Turnstile__ExpectedHostname: ${TURNSTILE_EXPECTED_HOSTNAME:-}`; `admin` thêm `TURNSTILE_SITE_KEY`; `deploy/.env.example` thêm bốn dòng chú thích không giá trị; `deploy/admin/40-runtime-config.sh` ghi `turnstileSiteKey` vào `config.js` sau khi kiểm `[0-9A-Za-z_-]` (cùng cách kiểm `API_URL`, rỗng nghĩa là tắt); `deploy/admin/nginx.conf` và `nginx.e2e.conf` đổi CSP sang chuỗi đích của `security-design.md` mục 3 (hai tệp giống nhau, không `connect-src`, không `unsafe-inline` cho script); `deploy/docker-compose.e2e.yml` thêm khóa bí mật và khóa site test công khai của Cloudflare cho `api` (môi trường đã là `E2E`) và `TURNSTILE_SITE_KEY` cho `admin`. Lý do: BR32.5, BR32.6, NFR1.32–NFR1.34, NFR5.9.
- [x] Step 22. `deploy/remote/release.sh`: preflight (sau `pull`, trước `migrate` và `up`) dừng với thông báo rõ khi `ADMIN_AUTH_ENABLED=true` và compose của bản đang phát hành có tham chiếu `TURNSTILE_` ở dòng không phải chú thích mà thiếu `TURNSTILE_SECRET_KEY` hoặc `TURNSTILE_SITE_KEY`, hoặc `TURNSTILE_ENABLED` bằng `false` (không phân biệt hoa thường), hoặc khóa site có ký tự ngoài `[0-9A-Za-z_-]`; giá trị `.env` được cắt dấu nháy, CR và khoảng trắng; không in giá trị; rollback về SHA trước U4 không bị chặn. `scripts/lib/compose-rules.ps1`: phân loại bốn biến `TURNSTILE_*` (`TURNSTILE_SECRET_KEY` thuộc `SecretVariables`, ba biến còn lại thuộc `PlainVariables`), một ngoại lệ hẹp cho khóa bí mật test (dịch vụ `api`, khóa `Turnstile__SecretKey`, giá trị đúng bằng khóa test đã công bố, `ASPNETCORE_ENVIRONMENT` là `E2E`), và luật mới cho `lighthouse` (không `network_mode`, không `ports`, vào mạng Compose chung); `.gitleaks.toml` thêm allowlist hẹp cho đúng chuỗi khóa test nếu `scripts/checks/secret-scan.ps1` báo. Lý do: NFR1.32, NFR1.33, NFR8.22, NFR6.16.
- [x] Step 23. Lighthouse: `deploy/lighthouse/run.mjs` cấu hình theo URL (nhóm đo, nhóm chặn, `--blocked-url-patterns=*challenges.cloudflare.com*`; L1 admin đo cả bốn nhóm nhưng chỉ `accessibility` ≥ 95 chặn; `findShortfalls`, `medianReport` và `summary` tham số hóa theo URL; năm trang web giữ bốn nhóm ≥ 95, không hạ ngưỡng); `deploy/docker-compose.yml` dịch vụ `lighthouse` bỏ `network_mode: service:web`, khai báo `networks: [portfolio]`, URL theo tên dịch vụ; `scripts/lighthouse.ps1` đặt `SITE_URL=http://web:3000` cho `web` và `up` thêm dịch vụ `admin`; `scripts/tests/u3-public-site.tests.ps1` đổi theo URL Lighthouse mới (tên dịch vụ và trang `http://admin:8080/login`). Lý do: NFR3.25, NFR7.5.
- [x] Step 24. `deploy/smoke/smoke.mjs` và dịch vụ `smoke` trong Compose (nhận `ADMIN_AUTH_ENABLED` và `ADMIN_ALLOWED_ORIGIN`): khi `ADMIN_AUTH_ENABLED=true`, gọi `POST /api/admin/auth/login` với header `X-Portfolio-Admin`, `Origin` đúng, thân JSON hợp lệ và `turnstileToken` giả, khẳng định `403` và `code = turnstile_failed`; bỏ qua khi tắt. Lý do: NFR8.22.
- [x] Step 25. Test cấu hình và script: cập nhật `apps/admin/src/__tests__/u1/container-files.test.ts` (CSP đích ở hai nginx giống nhau, `40-runtime-config.sh` ghi và kiểm khóa site, Dockerfile và Compose không có giá trị cho `Turnstile__SecretKey`), `scripts/tests/u1-repo-rules.tests.ps1` và `compose-rules` (ngoại lệ khóa test cho cả hai chiều, luật `lighthouse` mới, hai tệp mẫu trong `scripts/tests/samples/`), `scripts/tests/deployment-pipeline.tests.ps1` (hai nhánh của preflight `release.sh`, rollback về SHA cũ không bị chặn), `scripts/tests/u1/lighthouse.test.mjs` (cấu hình theo URL, cờ chặn, L1 admin performance 0.80 qua nhưng accessibility 0.90 hỏng) và `smoke.test.mjs` (hai nhánh bật và tắt, đủ header CSRF).

### Kiểm thử đầu cuối

- [x] Step 26. Playwright (`tests/e2e/`): `support/turnstile.ts` thêm trợ giúp `submitLogin` (chờ widget cấp token bằng khóa test rồi bấm), dùng ở `admin-u1-password-login.spec.ts`, `support/admin-two-factor.ts` và `support/admin-lockout.ts`; cập nhật `admin-u1-password-login.spec.ts`, `admin-u2-*.spec.ts`, `admin-u3-*.spec.ts` theo token Turnstile; thêm `admin-u4-shell.spec.ts` (sidebar mờ, trạng thái bảo mật, ngăn kéo ở 375 px và không cuộn ngang, lớp theme có trước khi React gắn, nút sáng/tối nhớ sau tải lại, kiểm axe không lỗi nghiêm trọng ở L1, khung và hai theme), `admin-u4-recovery-notice.spec.ts` (nhắc "Còn N mã" và cảnh báo ≤ 2 mã, đóng nhắc, không hiện lại sau tải lại), `admin-u4-session.spec.ts` (hết phiên bằng `logout` thứ hai cùng cookie rồi tab ẩn sang hiện, toast hết phiên; đăng xuất; mở trang khi chưa đăng nhập) và `admin-u4-turnstile.spec.ts` (widget qua `siteverify` thật với khóa test, console L1 không có lỗi CSP). `scripts/e2e.ps1` thêm bước kiểm kết nối ra `challenges.cloudflare.com` ở đầu job, lỗi thì dừng với thông báo rõ. Lý do: NFR5.9, NFR7.5, NFR8.22; Testing Posture bắt buộc E2E đăng nhập.

### Tài liệu và truy vết

- [x] Step 27. `deploy/README.md` thêm mục "Xác minh bot Turnstile (u4-admin-shell)": tạo widget (kiểu Managed, hostname `portfolio-admin.tienanh2709.id.vn`), nơi đặt `TURNSTILE_SECRET_KEY` và `TURNSTILE_SITE_KEY` trong `/opt/portfolio/shared/.env` (quyền 600), thứ tự triển khai (tạo widget, ghi khóa, deploy, đăng nhập thử), cách tra log mức lỗi (`kind`, `result` trong Seq), hệ quả khi Cloudflare sự cố (đường vào là `seed-admin`), rollback về U3. Comment XML cho kiểu và hàm công khai của Application và Infrastructure; JSDoc ngắn cho các thành phần admin.
- [x] Step 28. Chạy `pwsh -File scripts/verify.ps1` và để nó xanh; ghi kết quả, `code-summary.md`, `traceability.json` (BR26–BR32, NFR1.29–NFR1.37, NFR2.12–NFR2.15, NFR3.20–NFR3.25, NFR4.7, NFR5.9, NFR6.13–NFR6.21, NFR7.5, NFR8.21–NFR8.27 tới các bước) và `source-manifest.json` ở Step 5 của stage. Ngoài phạm vi stage này: cập nhật `contract-summary.md` và `requirements.md` (thêm FR cho Turnstile) và các tài liệu cuối Construction.

## Truy vết ngược (story và quy tắc tới bước)

| Story / yêu cầu | Quy tắc | Bước |
|---|---|---|
| US4.1 (khung admin), FR5.2 | BR26.1–BR26.3, BR27.1–BR27.2 | 11, 19, 20, 26 |
| US5.1 (thông báo mã khôi phục), FR7 | BR28.1–BR28.4 | 10, 19, 20, 26 |
| US5.2 (sáng/tối), FR8 | BR29.1–BR29.2 | 10, 13, 15, 26 |
| US6.1 (hết phiên, đăng xuất), FR9 | BR30.1–BR30.4 | 14, 16, 18, 20, 26 |
| FR9.3 (song ngữ) | BR31.1–BR31.2 | 11, 12, 20 |
| Yêu cầu bổ sung [Q5]–[Q8] (Turnstile ở bước 1) | BR32.1–BR32.6 | 2–9, 16–18, 21–27 |

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "Với mỗi tầng có thể test (Domain, Application, API của backend; logic và component của UI), chúng tôi cài đặt tầng đó trước, rồi viết và chạy test của chính tầng đó trước khi chuyển sang tầng kế tiếp.",
  "scope": "feature",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: Chủ dự án chọn Q4 = A (\"Viết code xong mới viết test cho từng lớp (test-after) – mặc định của framework\"); khớp với `scripts/verify.ps1` chạy test sau build và với mặc định của org.md. Lịch sử git và cây test hiện tại (test xUnit/Vitest đi cùng từng Unit) không mâu thuẫn với lựa chọn này.\n- **Ordering**: Với mỗi tầng có thể test (Domain, Application, API của backend; logic và component của UI), chúng tôi cài đặt tầng đó trước, rồi viết và chạy test của chính tầng đó trước khi chuyển sang tầng kế tiếp.\n- Độ phủ: sàn **80% line coverage cho toàn bộ backend và toàn bộ UI** (web + admin), và **tối thiểu 90% cho các module đăng nhập** (tài khoản, TOTP, mã khôi phục, khóa tài khoản sau lần sai, phiên). Các ngưỡng này không được hạ ở bước Build and Test để cho một bước qua; `scripts/checks/coverage.ps1` kiểm tra sàn 80% trong `verify.ps1`.\n- Cho công việc đăng nhập admin: E2E Playwright cho các luồng đăng nhập (mật khẩu, TOTP, mã khôi phục, khóa tài khoản sau 5 lần sai) là **bắt buộc**, dùng khóa bí mật (seed) TOTP cố định trong môi trường test (môi trường test không có Cloudflare Access); kèm test bảo mật ở mức API (khóa tài khoản, giới hạn tốc độ, cờ của cookie).\n- Trước khi đề nghị duyệt bất kỳ thay đổi nào: `pwsh -File scripts/verify.ps1` phải xanh. Nó gồm: kiểm tra Compose, quét secret, build `-warnaserror`, kiểm tra hợp đồng API, test backend, test script PowerShell, `pnpm lint`, kiểm tra format (`dotnet format`, Prettier), `typecheck`, test UI có coverage, sàn coverage, và giới hạn dung lượng bundle.\n- Trước khi merge PR của mỗi Unit: chạy workflow `test.yml` (chạy tay hoặc được gọi; test đầy đủ, E2E, Trivy, Lighthouse, smoke) và nó phải xanh.\n- `ci.yml` chạy tự động trên mỗi PR vào `main`, không chạy test: gồm kiểm tra Compose và quét secret trên các commit của PR, cùng build/format/lint/typecheck theo bộ lọc đường dẫn (backend, web, admin, contract); lỗi thì chặn merge qua check `ci-gate`.\n- Công cụ: backend xUnit + Testcontainers (cần Docker đang chạy); UI Vitest + React Testing Library + MSW; E2E Playwright (+ `@axe-core/playwright`, `toHaveScreenshot()`); contract test bằng sinh lại client từ OpenAPI rồi `git diff`/`tsc`; Lighthouse CI.\n- E2E chạy trên chính Docker image sẽ deploy (`docker-compose.e2e.yml`), dữ liệu seed cố định, Turnstile test key, tài khoản admin seed + `storageState`; môi trường test không có Cloudflare Access.\n- Ngưỡng chất lượng khác: Lighthouse ≥ 95 (gồm Accessibility ≥ 95); không có lỗi a11y nghiêm trọng (axe)."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:0e02bc979432411a20d779e8206a7228018e3fee93c841bae9a63279a5d52db0",
  "contract_sha256": "sha256:275eb501ba03310507850714c39b0d58d03947d25165c766b095ba547b5c6b75"
}
```
