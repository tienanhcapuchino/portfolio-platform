# CI/CD Pipeline – u3-lockout-limits

Đầu vào: `infrastructure-specification.md` (U3), `cicd-pipeline.md` của U1 và U2, `docs/technical-environment.md`, workflow hiện có.

## Giai đoạn và cổng

| Giai đoạn | Thay đổi ở U3 |
|---|---|
| `ci.yml` (tự động trên PR) | Không đổi cấu trúc; build `-warnaserror`, format, lint, typecheck chạy trên mã mới; quét secret không có gì mới (không bí mật nào được thêm) |
| `test.yml` (chạy tay trước merge) | Backend xUnit + Testcontainers (test song song cho bộ đếm, khóa và thứ tự khóa hàng; test migration lên và xuống; test 429 mặc định 10/phút và `Retry-After`; test cấu hình `TrustedProxies`); coverage ≥ 90% module đăng nhập (bộ lọc hiện có đã bao `LoginAttemptGuard` và `SecurityAudit`) và ≥ 80% còn lại; admin Vitest + MSW cho L3 và Alert 429; E2E Playwright thêm ba dự án khóa nối chuỗi `dependencies` (đứng cuối; `testIgnore` của `chromium` mở rộng sang spec U3) trên `docker-compose.e2e.yml` với `AdminAuth__LockDuration` = `00:01:00` và ngưỡng 429 cao; thêm khoảng 2 đến 3 phút cho job E2E |
| `verify.ps1` | Hợp đồng API sinh lại (423, 429); test script cho overlay E2E (hai biến mới chỉ ở overlay); các kiểm tra hiện có |

## Triển khai

`deploy.yml` không đổi: không thêm secret, không đổi gói deploy, không đổi `release.sh`. Migration `AddLockoutAndSecurityEvents` chạy bởi migrator như thường lệ trước khi `api` khởi động. Bật `ADMIN_AUTH_ENABLED` ở production vẫn là bước của giai đoạn Operation, sau khi U3 đã được triển khai.

## Rollback

Migration cộng thêm nên image SHA trước chạy được trên schema mới. Rollback về SHA trước U3 khi đăng nhập admin đã bật làm mất khóa tài khoản và giới hạn tần suất; chỉ có hướng dẫn trong `deploy/README.md`, không chặn cứng ([Q2]).

## Bí mật trong CI/CD

Không có bí mật mới trong GitHub hay `.env`. Các giá trị khóa và giới hạn không phải bí mật.

## Assumptions & Open Questions

### Assumptions

- `test.yml` không có `timeout-minutes` ở job nào, nên giới hạn thực là timeout từng test của Playwright (mỗi spec khóa đặt ≥ 120 giây); Code Generation thêm `timeout-minutes` cho job `stack`. [assumption]

### Open questions

None.

## Sources

- `construction/u3-lockout-limits/infrastructure-design/infrastructure-specification.md`
- `construction/u2-two-factor/infrastructure-design/cicd-pipeline.md`
- `docs/technical-environment.md`
