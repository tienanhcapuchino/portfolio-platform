# CI/CD Pipeline – u4-admin-shell

Đầu vào: `infrastructure-specification.md` (U4), `cicd-pipeline.md` của U1, U2 và U3, `docs/technical-environment.md`, workflow hiện có.

## Giai đoạn và cổng

| Giai đoạn | Thay đổi ở U4 |
|---|---|
| `ci.yml` (tự động trên PR) | Không đổi cấu trúc; build `-warnaserror`, format, lint (kèm quy tắc `no-restricted-syntax` mới cho admin), typecheck chạy trên mã mới; quét secret (`secret-scan.ps1`, gitleaks) chạy với khóa test của Cloudflare trong overlay E2E: không bí mật thật nào được commit, và nếu gitleaks báo thì thêm allowlist hẹp cho đúng chuỗi khóa test; `compose-rules.ps1` phân loại bốn biến `TURNSTILE_*` và có ngoại lệ hẹp cho khóa test ở overlay E2E |
| `test.yml` (chạy tay trước merge) | Backend xUnit + Testcontainers (bộ xác minh giả cho `TurnstileVerifier`: thành công, thất bại, hết hạn, lỗi mạng, 25 request song song, body 16 KB); admin Vitest + MSW (khung, toast, ngăn kéo, theme, hết phiên, widget); coverage ≥ 90% module đăng nhập (gồm `TurnstileVerifier` và `TurnstileSettings`) và ≥ 80% còn lại; E2E Playwright trên `docker-compose.e2e.yml` với khóa test, hết phiên, đóng nhắc, theme, ngăn kéo, axe cả hai theme và 1024 px, không lỗi CSP; Lighthouse đo thêm L1 admin; job cần API và trình duyệt ra internet (runner GitHub có sẵn), nên đầu job E2E có một bước kiểm kết nối ra `challenges.cloudflare.com` (lỗi thì dừng với thông báo rõ); thêm khoảng vài phút cho E2E, `timeout-minutes: 45` hiện đủ |
| `verify.ps1` | Hợp đồng API sinh lại (`login`); test script cho `40-runtime-config.sh` (khóa site lạ), so hai tệp nginx, `container-files.test.ts` đổi sang CSP mới, `compose-rules.ps1` luật `lighthouse` mới, `release.sh` preflight, test lint của admin, `lighthouse.test.mjs`; các kiểm tra hiện có |

## Triển khai

`deploy.yml` không đổi và không biết khóa Turnstile ([Q1]). Trước lần deploy đầu có U4, chủ site làm điều kiện tiên quyết (tạo widget, điền `TURNSTILE_SECRET_KEY` và `TURNSTILE_SITE_KEY` vào `shared/.env`); nếu thiếu, preflight của `release.sh` dừng trước `docker compose up`. Smoke test (`deploy/smoke/smoke.mjs`) thêm một lời gọi `login` đủ header CSRF và Origin, thân hợp lệ và token giả, mong `403` và `code` `turnstile_failed` (bỏ qua khi `ADMIN_AUTH_ENABLED` không bật; dịch vụ `smoke` nhận hai biến mới). Preflight chỉ đòi khóa khi compose của bản phát hành có `TURNSTILE_`, nên rollback về SHA trước U4 không bị chặn. Không có migration.

## Rollback

Về SHA trước U4: API cũ không còn đòi token và không đọc `Turnstile__*`, admin cũ không gửi token; rollback làm mất bước xác minh bot nhưng không hỏng đăng nhập. `rollback.yml` chạy `release.sh` của `main` và gọi `preflight`; vì preflight chỉ đòi khóa khi bản đích khai báo `TURNSTILE_`, rollback về SHA trước U4 không dừng ở preflight dù `.env` đã bỏ khóa. Chỉ có hướng dẫn trong `deploy/README.md`, không chặn cứng. Lệch phiên bản trong vài giây của một lần deploy: admin cũ với API mới nhận `403 turnstile_failed` cho tới khi tải lại.

## Bí mật trong CI/CD

Không thêm secret vào GitHub Environment `production`. Khóa bí mật Turnstile chỉ nằm trong `shared/.env` (quyền 600) trên VPS. Overlay E2E chỉ có khóa test công khai của Cloudflare.

## Assumptions & Open Questions

### Assumptions

- Job `stack` của `test.yml` có đủ thời gian trong `timeout-minutes: 45`; theo dõi sau lần chạy đầu. [assumption]

### Open questions

None.

## Sources

- `construction/u4-admin-shell/infrastructure-design/infrastructure-specification.md`
- `construction/u3-lockout-limits/infrastructure-design/cicd-pipeline.md`
