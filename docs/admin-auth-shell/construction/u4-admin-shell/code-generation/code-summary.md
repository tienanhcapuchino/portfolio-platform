# Tóm tắt Code Generation: u4-admin-shell

## Đã làm
- **Backend**: kiểm tra Cloudflare Turnstile ở `POST /api/admin/auth/login` (`TurnstileSettings`, `TurnstileVerifier`, đăng ký trong `AdminRegistration`, nạp ở `Program.cs`). Fail-closed: `Rejected`/`Unavailable` trả `403 turnstile_failed`, không tăng bộ đếm, không ghi SecurityEvent. Kiểm sau Validate (422) và trước cổng khóa (423) và băm mật khẩu. Giới hạn body riêng cho login (16384 B), token tối đa 2048 ký tự. Hợp đồng OpenAPI và `schema.d.ts` đã sinh lại.
- **Admin SPA**: widget Turnstile, ThemeProvider (sáng/tối), Toast, Sidebar/Drawer, RecoveryAlerts, SecuritySummary, kiểm tra lại phiên khi quay lại tab (tối thiểu 30 giây), chuỗi VI/EN, quy tắc lint cấm `dangerouslySetInnerHTML`.
- **Triển khai**: CSP mới cho cả hai nginx, `turnstileSiteKey` trong `config.js` lúc chạy, biến `TURNSTILE_*` trong Compose/`.env.example`, preflight `release.sh` (`check_turnstile_keys`), quy tắc Compose (secret chỉ cho api, ngoại lệ khóa thử đã công bố chỉ ở api của E2E), Lighthouse đo theo tên dịch vụ và theo URL (trang đăng nhập admin chỉ chặn bởi accessibility ≥ 95, web giữ 4 nhóm ≥ 95), smoke kiểm 403 `turnstile_failed`.
- **E2E (chỉ viết, chưa chạy)**: `admin-u4-shell`, `admin-u4-recovery-notice`, `admin-u4-session`, `admin-u4-turnstile`; `scripts/e2e.ps1` kiểm kết nối tới `challenges.cloudflare.com`. Helper `tests/e2e/support/turnstile.ts` (`submitLogin`: chờ nút đăng nhập bật khi widget cấp token rồi mới bấm) được dùng ở `admin-u1-password-login.spec.ts`, `support/admin-two-factor.ts` và `support/admin-lockout.ts`, nên các spec U1 đến U3 đi qua widget một cách tường minh, không dựa vào tự chờ của Playwright. Rủi ro còn lại: chưa chạy E2E, và widget cần mạng ra `challenges.cloudflare.com`.
- **Tài liệu**: `deploy/README.md` mục 1.10.

## Kiểm chứng
- xUnit đơn vị 417/417, tích hợp 321/321; Vitest admin, script PowerShell, Node test đều xanh; `pwsh -File scripts/verify.ps1` xanh (admin bundle 111.5 KB, trần 250 KB).
- Chưa chạy: Playwright E2E (chạy ở Build and Test), các test preflight cần file mode 600 (chỉ chạy trên Linux).

## Ghi chú
- `scripts/tests/u3-public-site.tests.ps1` được cập nhật vì URL Lighthouse nay là `http://web:3000/...` và thêm trang `http://admin:8080/login`.
