# Tech Stack Decisions – u3-lockout-limits

Đầu vào: `functional-spec.md` và `rules.md` (U3), `requirements.md`, `technology-stack.md` (codekb), và [Q1]. Stack đã chốt không hỏi lại.

## Dùng lại

.NET 10, ASP.NET Core rate limiting qua `RateLimitingRegistration` và `AnchoredFixedWindowLimiter` (chính sách đặt tên trong `RateLimiting:Policies`), `ClientAddress` và `TrustedProxies`, EF Core + PostgreSQL (`ExecuteUpdate`, giao dịch), `TimeProvider`, Serilog/Seq, xUnit + Testcontainers, Vitest + MSW, Playwright + axe, từ điển VI/EN của admin.

## Quyết định mới

| ID | Quyết định | Lý do | Phương án khác đã loại |
|---|---|---|---|
| NFR6.8 | Bộ đếm và khóa bằng một câu lệnh `UPDATE` có điều kiện ở PostgreSQL, không dùng khóa ứng dụng hay bộ nhớ | Nguyên tử và đúng khi có nhiều request song song; không thêm gói | Bộ đếm trong bộ nhớ (mất khi khởi động lại, sai khi nhiều bản) |
| NFR6.9 | Chính sách `admin-login` mới trong `RateLimiting:Policies` (10 request, 1 phút, theo endpoint, mọi nguồn kết nối), dùng lại bộ giới hạn hiện có | Một cơ chế duy nhất, ngưỡng đổi bằng cấu hình | Thư viện giới hạn bên ngoài; lưu bộ đếm ở CSDL |
| NFR6.10 | Cấu hình `AdminAuth__MaxFailedAttempts` và `AdminAuth__LockDuration` trong `AdminAuthSettings` với mặc định 5 và 60 phút | Test đổi được mà không chờ 60 phút | Hằng số trong mã |
| NFR5.8 | Compose E2E đặt `RateLimiting__Policies__admin-login__PermitLimit` cao (ví dụ 1000) để các spec đăng nhập không vấp 429; 429 thật (10/phút) kiểm bằng test API tích hợp mặc định, Alert 429 bằng Vitest + MSW ([Q1]) | Giữ E2E nhanh và ổn định, vẫn kiểm đúng cấu hình production ở test API | Giữ 10 trong E2E và chạy tuần tự có chờ |
| NFR6.11 | Không thêm dịch vụ, cổng hay container (NFR9) | Ràng buộc dự án | — |

## Ràng buộc kèm theo

| ID | Ràng buộc |
|---|---|
| NFR4.6 | Coverage ≥ 90% cho module đăng nhập, nay gồm bộ đếm và khóa của `AdminIdentityService`, `SecurityAudit`, các dòng của U3 trong `AdminAuthEndpoints` và `features/auth/**` của admin (L3, Alert 429); mở rộng bộ lọc đã có của U1 và U2; ≥ 80% phần còn lại. |
| NFR7.4 | axe không có lỗi nghiêm trọng ở trạng thái L3 và Alert 429 (vai trò `alert`, giờ HH:mm đọc được); Lighthouse Accessibility ≥ 95 cho trang đăng nhập. |
| NFR6.12 | Mã `423` ánh xạ trong `ErrorMap`; mọi thay đổi hợp đồng cập nhật `portfolio-api.json` và `schema.d.ts`; `verify.ps1` xanh, build `-warnaserror`; CSP của admin giữ nguyên; không thêm gói nào. |

## Assumptions & Open Questions

### Assumptions

- `TimeProvider` giả đã có trong dự án test; nếu thiếu, Code Generation thêm cách thay đồng hồ như các test đã có. [assumption]

### Open questions

None.

## Sources

- `construction/u3-lockout-limits/functional-design/rules.md`
- `construction/u2-two-factor/nfr-requirements/tech-stack-decisions.md`
- `inception/requirements-analysis/requirements.md`
- `construction/u3-lockout-limits/nfr-requirements/nfr-requirements-questions.md` ([Q1])
