# Tech Stack Decisions – u1-password-login

Đầu vào: `functional-spec.md` và `rules.md` (U1), `requirements.md`, `technology-stack.md` (codekb), và [Q1]–[Q4] trong `nfr-requirements-questions.md`. Phần stack đã chốt (`docs/technical-environment.md`) không được hỏi lại.

## Dùng lại (không thay đổi)

.NET 10 Minimal API và EF Core với PostgreSQL, Serilog và Seq, System.Threading.RateLimiting (U3 dùng), xUnit và Testcontainers, coverlet, Vitest, Playwright với axe, Docker Compose, nginx-unprivileged của admin. Không thêm gói mật mã bên ngoài: băm và sinh số ngẫu nhiên dùng thư viện chuẩn của .NET.

## Quyết định mới

| ID | Quyết định | Lý do | Phương án khác đã loại |
|---|---|---|---|
| NFR1.2 | Băm mật khẩu bằng PBKDF2-HMAC-SHA512 có sẵn trong .NET, ≥ 210.000 vòng [Q1 của Functional Design] | Không thêm phụ thuộc; hash tự mô tả để nâng số vòng sau | Argon2id qua gói bên thứ ba |
| NFR9.2 | Mục tiêu độ trễ API đăng nhập p95 ≤ 500 ms [Q1] | Một lần băm chiếm phần lớn thời gian; đủ rộng cho VPS dùng chung | p95 ≤ 1 giây |
| NFR4.3 | Đo coverage 90% bằng coverlet và Cobertura đã có, lọc theo namespace của module đăng nhập; mở rộng `scripts/checks/coverage.ps1` với sàn 90% [Q2]. Admin: Vitest `coverage.thresholds` theo đường dẫn tệp đăng nhập | Dùng công cụ đã có, `verify.ps1` giữ một đường kiểm | Chỉ sàn 80% chung và kiểm tay 90% |
| NFR9.7 | Thêm `react-router` cho `apps/admin` (L1, trang chủ, các route sau) [Q3] | Thư viện phổ biến, được bảo trì; tránh tự bảo trì bộ định tuyến | Bộ định tuyến tự viết |
| NFR9.8 | Thêm Tailwind 4 và thành phần kiểu shadcn/ui cho `apps/admin`, dùng `@portfolio/design-tokens` [Q4] | Cùng công cụ với `apps/web`, khớp `components.md` | CSS thuần với biến `--pf-*` |
| NFR2.7 | Cơ chế dịch VI/EN là từ điển tự viết nhỏ, không thêm thư viện [Q3 của Functional Design] | Chỉ hai ngôn ngữ, ít chuỗi | i18next |

## Ràng buộc kèm theo

| ID | Ràng buộc |
|---|---|
| NFR6.1 | Thêm gói nào cũng cập nhật `Directory.Packages.props` hoặc `pnpm-lock.yaml`, lock file NuGet; `verify.ps1` xanh, build `-warnaserror`. |
| NFR6.3 | CSP của admin giữ `default-src 'self'` như test `container-files.test.ts`: Tailwind và react-router phải được dựng thành tệp tĩnh cùng origin, không dùng script hay style nội tuyến ngoài những gì CSP hiện cho phép; nếu cần nới CSP thì dừng và hỏi lại. |
| NFR9.9 | Không thêm dịch vụ, cổng hay container mới (NFR9). |
| NFR4.1 | Coverage ≥ 90% cho module đăng nhập của U1 và ≥ 80% cho phần còn lại của backend và UI. "Module đăng nhập" của U1 là các lớp backend trong các namespace `Portfolio.Application.Admin.Identity` (băm mật khẩu, xác minh), `Portfolio.Application.Admin.Sessions`, `Portfolio.Api.Admin` (endpoint và lớp CSRF/cookie) và `Portfolio.Api.Commands` chỉ phần `seed-admin`; và phía admin là các tệp dưới `apps/admin/src/features/auth/**` và `apps/admin/src/i18n/**` (tên namespace và thư mục là đề xuất, chốt ở Code Generation và ghi vào cấu hình lọc). |
| NFR4.4 | `Get-CoberturaLineCoverage` của `scripts/lib/coverage.ps1` được mở rộng nhận danh sách namespace (hoặc mẫu tên lớp) để tính riêng sàn 90%; `scripts/checks/coverage.ps1` thêm sàn này; Vitest của admin thêm `coverage.thresholds` theo glob cho đường dẫn trên (hiện chỉ có `lines: 80` toàn cục). Kiểm bằng test của chính script PowerShell. |
| NFR5.3 | Cập nhật ở Infrastructure Design: production dùng route Cloudflare Tunnel `^/api/admin/` → api (như site public), nginx admin ở production giữ static thuần; môi trường E2E và local dùng `deploy/admin/nginx.e2e.conf` có `location /api/` chuyển tiếp sang API để có cùng origin cho cookie `Path=/api/`. |
| NFR5.4 | Overlay `docker-compose.e2e.yml` (môi trường `E2E`) phải cung cấp `AdminAuth__AllowedOrigin` (dạng `http://...`) và cấu hình cờ `Secure` cho môi trường HTTP, vì NFR1.7 làm API không khởi động khi thiếu. |
| NFR5.1 | E2E Playwright đầu tiên: seed → đăng nhập → trang chủ → đăng xuất, chạy trên `docker-compose.e2e.yml`. |
| NFR7.1 | axe không có lỗi nghiêm trọng ở L1 và khung tối thiểu; NFR7.2: Lighthouse Accessibility ≥ 95 cho trang đăng nhập. |

## Assumptions & Open Questions

### Assumptions

- Phiên bản cụ thể của react-router, Tailwind và các gói shadcn chọn ở Code Generation theo bản ổn định mới nhất tại thời điểm đó, qua tài liệu của thư viện. [assumption]
- Tailwind 4 hoạt động với CSP `default-src 'self'` của admin vì CSS được build thành tệp tĩnh. [assumption]

### Open questions

None.

## Sources

- `construction/u1-password-login/functional-design/rules.md`
- `construction/u1-password-login/functional-design/functional-spec.md`
- `inception/requirements-analysis/requirements.md`
- `aidlc/spaces/default/codekb/portfolio-platform/technology-stack.md`
- `construction/u1-password-login/nfr-requirements/nfr-requirements-questions.md` ([Q1]–[Q4])
