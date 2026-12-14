# CI/CD Pipeline – u6-admin-content

Đầu vào: `nfr-design/reliability-design.md`, `performance-design.md`, `security-design.md`, `team.md` (`## Testing Posture` và `## Deployment`), `.github/workflows` hiện có (`ci.yml`, `test.yml`, `deploy.yml`, `rollback.yml`). U6 không thêm workflow mới; thêm bước kiểm tra vào các workflow có sẵn.

## Giai đoạn và cổng

| Giai đoạn | Nơi chạy | Nội dung | Cổng |
|---|---|---|---|
| Cục bộ | `pwsh -File scripts/verify.ps1` | Compose, quét bí mật, build `-warnaserror`, hợp đồng API (sinh lại client rồi `git diff`), test backend, test PowerShell, lint, format, typecheck, test UI có coverage, sàn coverage 80%, giới hạn bundle | Phải xanh trước khi đề nghị duyệt (NFR5.2) |
| Pull request | `ci.yml` | Compose, quét bí mật trên commit của PR, build, format, lint, typecheck theo bộ lọc đường dẫn (backend, web, admin, contract) | Check `ci-gate` bắt buộc cho `main` |
| Trước merge | `test.yml` (chạy tay) | Test đầy đủ, E2E Playwright (bàn phím, axe, CSP, xem trước sandbox, 1 MiB qua tunnel giả, đa ngôn ngữ), Trivy, Lighthouse, smoke | Phải xanh |
| Triển khai | `deploy.yml` (chạy tay, môi trường `production`) | Gọi `test.yml`, build image `web`, `admin`, `api`, `migrator` với Buildx và cache `gha`, Trivy, đẩy GHCR tag = SHA, SSH qua Cloudflare Access, `compose pull`, chạy `migrator`, `compose up -d`, smoke, `docker image prune -f` | Duyệt môi trường `production` |
| Sau triển khai | Smoke và kiểm tra tay | `/health/ready` và trang chủ; kiểm tra trước và sau migration: tập (nội dung, ngôn ngữ) đang hiện không đổi; kiểm tra nội dung thật đã nhập hiển thị | Theo Definition of Done của Bolt (Q1 = B của Delivery Planning) |

## Thêm ở U6

- Bộ mẫu Markdown chung chạy ở cả hai phía: xUnit (job test backend) và Vitest (job test web); thư mục mẫu nằm trong bộ lọc đường dẫn `contract` để thay đổi nó chạy cả hai job (NFR17.8).
- Test hiệu năng xem trước và lưu dùng corpus 100.000 ký tự và 1 MiB nằm trong bộ test tích hợp backend của `test.yml` (không nằm trong `verify.ps1`).
- Test duyệt mọi route admin của U6 để chắc chắn đều thuộc nhóm RequireAdmin (NFR6.1) nằm trong test backend của `verify.ps1`.
- Test migration trên dữ liệu hạt giống cũ và kiểm tra bản trước chạy trên schema mới (NFR12.1, NFR12.2) nằm trong test tích hợp của `test.yml`.
- Dependabot đã có cho NuGet, npm và Actions; Markdig và `remark-directive` được pin phiên bản và khóa trong `packages.lock.json` và `pnpm-lock.yaml`.

## Chiến lược triển khai và rollback

- Chiến lược: một lần cuốn chiếu theo `docker compose up -d` (một bản mỗi dịch vụ), không blue-green vì một VPS.
- Rollback: `rollback.yml` chạy tay với SHA cũ; migration U6 cộng thêm nên image cũ chạy được trên schema mới nhờ ghi kép (NFR12.2). Rủi ro: ngôn ngữ nháp có thể hiện ở bản cũ (NFR12.3), ghi trong runbook. Quay lại rồi triển khai lại U6 chạy bước đồng bộ một chiều khi API khởi động.
- Smoke test lỗi thì deploy lại SHA trước đó.

## Bí mật trong CI/CD

- Không bí mật mới; dùng bí mật hiện có trong GitHub Environments (`production`) và `.env` quyền 600 trên VPS.
- Host key SSH cố định trong `SSH_KNOWN_HOSTS`, `ControlMaster` theo quy tắc UFW LIMIT; action pin theo SHA.

## Sources

- `nfr-design/reliability-design.md`, `performance-design.md`, `security-design.md`
- `aidlc/spaces/default/memory/team.md` (Testing Posture, Deployment)
- `aidlc/spaces/default/intents/261213-u6-admin-content/inception/delivery-planning/bolt-plan.md`

## Assumptions & Open Questions

None.
