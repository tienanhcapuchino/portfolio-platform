# Logical Components – u4-admin-shell

Đầu vào: `security-design.md`, `reliability-design.md`, `performance-design.md`, `observability-design.md`, `scalability-design.md` (cùng Unit), `tech-stack-decisions.md` (U4 NFR Requirements), `components.md` và `functional-spec.md`.

U4 không thêm dịch vụ, bảng hay cổng mạng. Thành phần mới nằm trong `api` (cổng và bộ xác minh Turnstile) và `admin` (khung, thông báo, theme, widget); không có nơi lưu ghi được ngoài hai khóa trình duyệt (NFR3.20, NFR9.24).

## Backend

| Thành phần | Tầng | Trách nhiệm | NFR |
|---|---|---|---|
| `ITurnstileVerifier`, `TurnstileResult` | Application (`Admin`) | Cổng xác minh bot; `Passed`, `Rejected`, `Unavailable` | NFR1.29, NFR6.14 |
| `TurnstileSettings` | Application (`Admin`) | `Enabled`, `SecretKey`, `SiteKey`, `ExpectedHostname`; kiểm lúc khởi động ở Production khi đăng nhập admin bật | NFR1.33, NFR6.16 |
| `TurnstileVerifier` | Infrastructure (`Admin`) | `HttpClient` 5 giây, `SemaphoreSlim(20)`, `siteverify`, log theo mức | NFR1.29, NFR1.31, NFR2.12 |
| `LoginAsync` (sửa) | Api (`Admin`) | Đọc `turnstileToken`, gọi cổng sau `Validate` và trước `identity.LoginAsync`; `403 turnstile_failed` | NFR1.30, NFR2.13 |
| Hợp đồng `login` | Api | Thêm `turnstileToken` và phản hồi 403; sinh lại OpenAPI và client | NFR6.20 |

## Admin (React)

| Thành phần | Vị trí | Trách nhiệm | NFR |
|---|---|---|---|
| `ThemeProvider` | `src/theme/` | Lớp `light` hoặc `dark` trên `<html>`, theo hệ điều hành khi chưa chọn, nhớ lựa chọn, nghe `storage` | NFR6.17, NFR1.35 |
| `public/theme-init.js` | `public/` | Đặt lớp theme trước bundle; cùng nguồn | NFR3.24, NFR1.34 |
| `ToastProvider`, `useToast` | `src/components/` | Toast góc trên phải, `role="status"`, tự tắt 6 giây; dùng cho hết phiên và đăng xuất | NFR8.25, NFR6.13 |
| `Sidebar`, `SidebarItem` | `features/shell/` | 8 mục mờ (`li > div role="link" aria-disabled`), Đăng xuất | NFR6.13 |
| `Drawer` | `features/shell/` | Ngăn kéo dưới 1024 px: focus trap, Escape, `inert` phần còn lại, tự đóng khi ≥ 1024 px | NFR6.13, NFR8.25 |
| `RecoveryAlerts` | `features/shell/` | Cảnh báo ≤ 2 mã (mọi trang) và nhắc "Còn N mã" đóng được | NFR1.35 |
| `AuthProvider` (sửa) | `features/auth/` | `recheck()` khi tab hiện lại, `ended` cho L1, xóa cờ đóng nhắc, truyền token vào `login` | NFR8.24, NFR8.26 |
| `TurnstileWidget` | `features/auth/` | Nạp `api.js`, dựng, đặt lại, xử lý hết hạn và lỗi; token không lưu | NFR8.27, NFR1.37 |
| `lib/browserStorage.ts` | `src/lib/` | Đọc ghi `sessionStorage` và `localStorage` an toàn, kiểm định dạng | NFR1.35 |
| `ErrorMap` (sửa) | `src/i18n/` | Thêm `turnstile_failed`; chuỗi VI/EN cho U4 | NFR1.36 |
| Quy tắc lõi ESLint `no-restricted-syntax` (selector `JSXAttribute[name.name='dangerouslySetInnerHTML']`) | `eslint.config` | Cấm `dangerouslySetInnerHTML` ở admin, không thêm gói | NFR1.36, NFR6.21 |
| `lib/config.ts` (`RuntimeConfig`) | `src/lib/` | Thêm `turnstileSiteKey` (rỗng nghĩa là Turnstile tắt) | NFR1.32 |

## Hạ tầng và kiểm thử

| Thành phần | Trách nhiệm | NFR |
|---|---|---|
| `nginx.conf`, `nginx.e2e.conf` | CSP đích có `script-src` và `frame-src` cho Cloudflare | NFR1.34 |
| `docker-compose.yml`, `docker-compose.e2e.yml` | Truyền `Turnstile__*` cho API và `TURNSTILE_SITE_KEY` cho admin; E2E dùng khóa test | NFR1.32, NFR5.9 |
| `40-runtime-config.sh`, `release.sh` | Ghi khóa site vào `config.js`; preflight dừng khi thiếu khóa | NFR1.32, NFR1.33 |
| `smoke.mjs` | Gọi `login` với token giả, mong `403` khi đăng nhập admin bật | NFR8.22 |
| `deploy/lighthouse/run.mjs` | Chấm theo nhóm cho từng URL và chặn `challenges.cloudflare.com`; L1 admin chỉ Accessibility | NFR3.25, NFR7.5 |
| `scripts/lib/coverage.ps1`, `compose-rules.ps1`, test repo-rules | `LoginClassPattern` đã khớp `Portfolio.Application.Admin` và `Portfolio.Infrastructure.Admin` nên không đổi mẫu; sàn 90% phủ `TurnstileVerifier` và `TurnstileSettings` (cần test cho chúng); cập nhật `compose-rules.ps1` (mạng của `lighthouse`) và test liên quan | NFR4.7 |
| Playwright | E2E qua widget (khóa test), hết phiên (logout thứ hai + chuyển tab), đóng nhắc, theme, ngăn kéo, không lỗi CSP | NFR5.9, NFR7.5 |
| Test | Bộ xác minh giả cho test API, tích hợp và Vitest; E2E gọi `siteverify` thật | NFR6.18 |

## Assumptions & Open Questions

### Assumptions

- Tên thư mục và tệp là đề xuất, chốt ở Code Generation theo cấu trúc hiện có của `apps/admin`. [assumption]

### Open questions

None.

## Sources

- `construction/u4-admin-shell/nfr-design/security-design.md`, `reliability-design.md`, `performance-design.md`, `observability-design.md`, `scalability-design.md`
- `construction/u4-admin-shell/nfr-requirements/tech-stack-decisions.md`
