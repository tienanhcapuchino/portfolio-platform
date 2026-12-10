# CI/CD Pipeline – u2-two-factor

Đầu vào: `infrastructure-specification.md` (U2), `cicd-pipeline.md` (U1), `docs/technical-environment.md`, workflow hiện có.

## Giai đoạn và cổng

| Giai đoạn | Thay đổi ở U2 |
|---|---|
| `ci.yml` (tự động trên PR) | Không đổi cấu trúc; build `-warnaserror`, format, lint, typecheck chạy trên mã mới (gồm `features/auth` của admin); quét secret bao `.env.example` và overlay E2E (không chứa chuỗi khóa nào: khóa E2E sinh ngẫu nhiên mỗi lần chạy) |
| `test.yml` (chạy tay trước merge) | Backend xUnit + Testcontainers (kèm test vector RFC, test song song, test migration); coverage ≥ 90% cho module đăng nhập (mở rộng bộ lọc namespace của U1 sang `TwoFactor`, kho vé, lệnh reset) và ≥ 80% còn lại; admin Vitest; E2E Playwright thiết lập 2FA qua giao diện rồi đăng nhập TOTP và mã khôi phục, trên `docker-compose.e2e.yml` với khóa sinh mới mỗi lần chạy (script E2E và `test.yml` xuất `ADMIN_ENCRYPTION_KEY`) và `AdminAuth__SecureCookie` tắt |
| `verify.ps1` | Thêm kiểm `ADMIN_ENCRYPTION_KEY` thuộc `SecretVariables` (test của `compose-rules.ps1`), kiểm danh sách lệnh con của `release.sh`, ngân sách bundle admin (QR nạp lười) |

## Triển khai

`deploy.yml` không đổi: không thêm secret GitHub, không đổi gói deploy [Q1]. Sau khi U3 xong và trước khi bật `ADMIN_AUTH_ENABLED`: chạy `release.sh gen-admin-key` trên VPS một lần, lưu khóa, rồi deploy; migration của U2 chạy bởi migrator như thường lệ.

## Rollback

Migration additive nên image SHA trước chạy được trên schema mới. Rollback về SHA của U1 sau khi bật 2FA khôi phục đường chỉ-mật-khẩu nên bị cấm trên môi trường có dữ liệu thật (README); trước khi bật `AdminAuth__Enabled` (production hiện tắt) rollback không có rủi ro này.

## Bí mật trong CI/CD

Không có bí mật mới trong GitHub. Khóa mã hóa production chỉ ở `/opt/portfolio/shared/.env` trên VPS; khóa E2E sinh ngẫu nhiên mỗi lần chạy và không được ghi vào repo.

## Assumptions & Open Questions

### Assumptions

- Vì không có chuỗi khóa nào trong repo, gitleaks và GitGuardian không có gì để báo; việc sinh khóa mỗi lần chạy E2E phải được kiểm ở Code Generation (script chạy E2E cục bộ và `test.yml` đều xuất biến). [assumption]

### Open questions

None.

## Sources

- `construction/u2-two-factor/infrastructure-design/infrastructure-specification.md`
- `construction/u1-password-login/infrastructure-design/cicd-pipeline.md`
- `docs/technical-environment.md`
