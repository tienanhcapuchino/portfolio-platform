# CI/CD Pipeline – u1-password-login

Đầu vào: `infrastructure-specification.md` (cùng Unit), `reliability-design.md`, `security-design.md`, `tech-stack-decisions.md`, `team.md` (Way of Working, Testing Posture, Deployment) và các workflow hiện có (`ci.yml`, `test.yml`, `deploy.yml`, `rollback.yml`). U1 không đổi cấu trúc pipeline; nó thêm kiểm tra và bước vận hành.

## Giai đoạn và cổng

| Giai đoạn | Việc làm ở U1 | Cổng |
|---|---|---|
| Cục bộ: `pwsh -File scripts/verify.ps1` | Chạy như hiện nay; thêm bước kiểm dung lượng bundle `apps/admin` (NFR9.10), sàn coverage 90% cho module đăng nhập ở backend và admin (NFR4.1, NFR4.4), kiểm `docker compose config` với biến `ADMIN_*` mới | Xanh trước khi đề nghị duyệt |
| PR vào `main`: `ci.yml` | Không chạy test; chạy kiểm Compose, quét secret, build, format, lint, typecheck theo bộ lọc đường dẫn (backend, admin) | `ci-gate` bắt buộc |
| Trước khi merge: `test.yml` | Test đầy đủ, E2E Playwright cho luồng seed → đăng nhập → trang chủ → đăng xuất trên `docker-compose.e2e.yml` (đã có `ADMIN_AUTH_ENABLED=true`, `nginx.e2e.conf`, origin HTTP), test API bảo mật, axe, Lighthouse cho trang đăng nhập, Trivy | Xanh trước khi merge |
| Deploy: `deploy.yml` (chạy tay) | Không đổi: gọi `test.yml`, build image, Trivy, push GHCR theo SHA, migrator, `up -d`, smoke. Với `ADMIN_AUTH_ENABLED` mặc định false, deploy `main` có U1 không làm lộ đăng nhập (route admin trả 404) [Q3] | Smoke `/health/ready` và trang chủ |

## Quy trình triển khai U1 (sau này, khi U3 xong)

1. Merge các PR của U1 đến U3 vào `main`; U3 hoặc bạn đặt `ADMIN_AUTH_ENABLED=true` trong `/opt/portfolio/shared/.env` (quyền 600) cùng `ADMIN_ALLOWED_ORIGIN=https://portfolio-admin.tienanh2709.id.vn`.
2. Tạo Access `portfolio-admin` trước, rồi route Tunnel 4 (`^/api/admin/` → `http://api:8080`) và route 5 (`→ http://admin:8080`), route 4 phải đứng trước route 5.
3. Chạy `deploy.yml`; migrator thêm hai bảng; smoke xanh.
4. Trên VPS, dưới user `deploy`: `/opt/portfolio/bin/release.sh seed-admin` (lệnh con mới của `release.sh`, đã nằm trên VPS sau mỗi deploy).
5. Kiểm: `POST /api/admin/auth/login` qua Tunnel với thông tin sai trả 401 `invalid_credentials`; đăng nhập đúng vào trang chủ; đăng xuất.

## Rollback

| Tình huống | Hành động |
|---|---|
| Smoke test lỗi sau deploy | Deploy lại SHA trước (`rollback.yml`); migration chỉ thêm bảng nên image cũ chạy tiếp (NFR8.1) |
| Đăng nhập lỗi sau khi bật | Sửa `ADMIN_AUTH_ENABLED=false` trong `/opt/portfolio/shared/.env`, rồi chạy `/opt/portfolio/bin/release.sh up <sha hiện tại>` (lệnh này dùng đúng file Compose trong `releases/<sha>/`, `--env-file` và `release.env`; Compose tạo lại container `api` khi biến môi trường đổi); không cần build hay deploy lại. Route admin trả 404 |
| Lệnh seed sai | Chạy lại `release.sh seed-admin` (đổi mật khẩu, giữ tài khoản); không có thao tác xóa tài khoản |

## Bí mật trong CI/CD

- Mật khẩu admin không đi qua CI/CD, không nằm trong GitHub Environments hay `.env`; chỉ nhập tay vào `release.sh seed-admin` trên VPS.
- Các biến `ADMIN_*` không phải bí mật và nằm trong `/opt/portfolio/shared/.env` do bạn sửa tay trên VPS (`deploy.yml` không ghi `.env`; `release.sh preflight` chỉ kiểm nó). Không có biến nào phải thêm vào GitHub Environment.
- Quét secret của `verify.ps1` và `ci.yml` chạy trên các commit của PR (kể cả test dùng mật khẩu giả); tài khoản và khóa dùng trong E2E là giá trị test cố định trong cấu hình test, không phải bí mật thật.

## Assumptions & Open Questions

### Assumptions

- Việc cần làm ở Code Generation (chưa có trong repo, không phải giả định đã sẵn): (1) bước kiểm bundle `apps/admin` trong `verify.ps1` và `ci.yml`; (2) sàn coverage 90% riêng cho module đăng nhập trong `scripts/checks/coverage.ps1`; (3) thêm một bước `seed-admin` với thông tin test cố định vào `scripts/e2e.ps1` (theo mẫu `seed-sample` và `Use-TestRevalidateSecret`, dùng `docker compose exec -e ...` trong stack E2E, không phải `docker exec portfolio-api-1`); (4) thêm năm biến `ADMIN_*` vào `PlainVariables` của `compose-rules.ps1`; (5) lệnh con `seed-admin` của `release.sh` và cập nhật `deployment-pipeline.tests.ps1`. [assumption]

### Open questions

None.

## Sources

- `construction/u1-password-login/infrastructure-design/infrastructure-specification.md`
- `construction/u1-password-login/nfr-design/reliability-design.md`
- `construction/u1-password-login/nfr-design/security-design.md`
- `construction/u1-password-login/nfr-requirements/tech-stack-decisions.md`
- `aidlc/spaces/default/memory/team.md`
- `.github/workflows/ci.yml`, `.github/workflows/test.yml`, `.github/workflows/deploy.yml`, `.github/workflows/rollback.yml`
