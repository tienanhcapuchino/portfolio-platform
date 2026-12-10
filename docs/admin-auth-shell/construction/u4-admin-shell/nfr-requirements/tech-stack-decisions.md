# Tech Stack Decisions – u4-admin-shell

Đầu vào: `functional-spec.md` và `rules.md` (U4), `requirements.md`, `technology-stack.md` (codekb), và [Q1]–[Q6]. Stack đã chốt không hỏi lại.

## Dùng lại

.NET 10, ASP.NET Core, `IHttpClientFactory` cho lời gọi `siteverify`, `ClientAddress` và `TrustedProxies` cho `remoteip`, `TimeProvider`; admin React 19, Vite, Tailwind, `clsx`, `tailwind-merge`, `react-router`; Vitest + React Testing Library + MSW; Playwright và `@axe-core/playwright`; runner Lighthouse `deploy/lighthouse/run.mjs` (CLI lighthouse); nginx của `deploy/admin`.

## Quyết định mới

| ID | Quyết định | Lý do | Phương án khác đã loại |
|---|---|---|---|
| NFR6.13 | Toast, ngăn kéo (focus trap, Escape, `inert`) và nút sáng/tối tự viết, không thêm gói ([Q1]) | Ít bề mặt phụ thuộc, bundle nhỏ, không phải kiểm giấy phép và CSP thêm | Radix hoặc thư viện headless khác |
| NFR6.14 | Xác minh bot bằng Cloudflare Turnstile, gọi `siteverify` qua cổng `ITurnstileVerifier` (Application) với cài đặt `HttpClient` ở Infrastructure; hết hạn 5 giây, không thử lại, tối đa 20 lời gọi đồng thời | Cùng nhà cung cấp với Access và tunnel, miễn phí, có khóa test; cổng cho phép form liên hệ dùng lại và test dùng bộ giả | Tự làm honeypot hoặc proof-of-work (yếu hơn); thư viện .NET của bên thứ ba (thêm gói) |
| NFR6.15 | Admin nạp `api.js` của Cloudflare bằng thẻ script chèn lúc chạy ở chế độ dựng rõ ràng, chỉ ở L1; không thêm gói npm cho widget | Giữ bundle nhỏ và kiểm soát vòng đời widget | Gói bọc React của bên thứ ba |
| NFR6.16 | Cấu hình `Turnstile__Enabled`, `Turnstile__SecretKey`, `Turnstile__SiteKey`, `Turnstile__ExpectedHostname` (tuỳ chọn) ở API; khóa site cũng qua `config.js` do `40-runtime-config.sh` sinh từ `TURNSTILE_SITE_KEY` cùng giá trị; khóa bí mật chỉ trong `shared/.env` quyền 600 hoặc GitHub Environment | Giữ quy tắc bí mật của dự án | Khóa trong ảnh hoặc repository (bị cấm) |
| NFR6.17 | Theme dùng lớp `light` hoặc `dark` trên phần tử gốc, đặt trước bundle bằng `/theme-init.js` cùng nguồn; lưu ở `localStorage` | Khớp biến màu hiện có và CSP không cho script nội tuyến | Script nội tuyến (bị CSP chặn); chỉ `prefers-color-scheme` (không nhớ lựa chọn) |
| NFR6.18 | E2E gọi `siteverify` thật với khóa test của Cloudflare; test API, tích hợp và Vitest dùng bộ xác minh giả ([Q6]) | Kiểm đúng đường production; không thêm container hay cấu hình chỉ cho test | Dịch vụ giả trong Compose E2E với `Turnstile__VerifyUrl` |
| NFR6.19 | Không thêm dịch vụ, cổng hay container (NFR9) | Ràng buộc dự án | — |

## Ràng buộc kèm theo

| ID | Ràng buộc |
|---|---|
| NFR4.7 | Coverage ≥ 90% cho module đăng nhập, nay gồm `ITurnstileVerifier` và cài đặt (đặt trong namespace `...Admin` hoặc thêm mẫu vào `LoginClassPattern` của `scripts/lib/coverage.ps1`, vì mẫu hiện tại chỉ gom lớp `...Admin`), các dòng của U4 trong `AdminAuthEndpoints` và `features/auth/**` của admin (widget); mở rộng bộ lọc đã có của `scripts/checks/coverage.ps1`; sàn 80% toàn UI và backend không hạ. |
| NFR5.9 | E2E Playwright cho: đăng nhập qua widget bằng khóa test (U1 đến U3 chuyển sang đi qua widget), hết phiên (hủy phiên bằng request `logout` thứ hai cùng cookie rồi chuyển tab ẩn sang hiện, [Q3]), đóng nhắc "Còn N mã" qua tải lại, sáng/tối và nhớ lựa chọn, ngăn kéo dưới 1024 px, không lỗi CSP trong console. Cần API container và trình duyệt ra internet. |
| NFR7.5 | axe không có lỗi nghiêm trọng ở L1 và trang chủ ở cả hai theme và ở 1024 px (loại iframe của Cloudflare khỏi phạm vi axe); tương phản đo ở Playwright trên trình duyệt thật vì jsdom không đo được; Lighthouse Accessibility ≥ 95 cho trang đăng nhập với `challenges.cloudflare.com` bị chặn trong phép đo ([Q5]). |
| NFR6.20 | Mọi thay đổi hợp đồng (`turnstileToken` và `403 turnstile_failed` của `login`) cập nhật `portfolio-api.json` và `schema.d.ts`; `verify.ps1` xanh, build `-warnaserror`; `ErrorMap` của admin thêm `turnstile_failed`. |
| NFR6.21 | CSP của admin chỉ nới `script-src` và `frame-src` cho `challenges.cloudflare.com` (NFR1.34); không thêm gói npm hay NuGet nào. |

## Assumptions & Open Questions

### Assumptions

- Không có thư viện .NET nào cần cho `siteverify`: một lời gọi `POST` form tới `https://challenges.cloudflare.com/turnstile/v0/siteverify` bằng `HttpClient` là đủ. [assumption]
- Khóa test của Cloudflare được dùng trong E2E đúng như tài liệu của Cloudflare (khóa site luôn qua, khóa bí mật test chỉ nhận token giả). [assumption]

### Open questions

None.

## Sources

- `construction/u4-admin-shell/functional-design/rules.md`, `functional-spec.md`
- `construction/u3-lockout-limits/nfr-requirements/tech-stack-decisions.md`
- `inception/requirements-analysis/requirements.md`
- [Cloudflare Turnstile: testing](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) và [content security policy](https://developers.cloudflare.com/turnstile/reference/content-security-policy/)
- `construction/u4-admin-shell/nfr-requirements/nfr-requirements-questions.md` ([Q1]–[Q6])
