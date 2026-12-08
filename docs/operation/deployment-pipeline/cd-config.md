# Cấu hình CD – Deployment Pipeline

Đầu vào: `infrastructure-specification.md` và `cicd-pipeline.md` của U1 (bản duyệt trong `docs/construction/u1-skeleton/infrastructure-design/`; U2 và U3 không đổi thiết kế CD), `deploy/README.md` mục 3, runbook Cloudflare/VPS và [Q1]–[Q4] trong `deployment-pipeline-questions.md`. `ci-config.md` và `quality-gates.md` không tồn tại vì stage CI Pipeline chưa chạy; cổng chất lượng thật là `scripts/verify.ps1` và `ci.yml`, nên không có gì bị bịa thêm.

## Tệp được dựng

| Tệp | Vai trò |
|---|---|
| `.github/workflows/test.yml` | Gọi lại được (`workflow_call`) và chạy tay. Cổng chất lượng, build một lần, Trivy, E2E, Lighthouse, smoke, rồi đẩy đúng ảnh đã kiểm lên GHCR (tag = SHA) và trả digest [Q2] |
| `.github/workflows/deploy.yml` | Chạy tay (`ref`, `mode`, `skip_tests`); gọi `test.yml`, duyệt Environment `production`, rồi triển khai |
| `.github/workflows/rollback.yml` | Chạy tay với một SHA; khởi động release cũ còn trên VPS |
| `.github/actions/install-cloudflared/action.yml` | Cài `cloudflared` bản ghim, kiểm SHA-256 |
| `scripts/deploy/resolve-ref.ps1`, `invoke-release.ps1`, `invoke-rollback.ps1`, `lib/release.ps1`, `lib/remote.ps1` | Phần chạy trên runner (`pwsh`): phân giải ref, dựng `release.env`, SSH, kiểm tra qua tên miền |
| `deploy/remote/release.sh` | Phần chạy trên VPS (`bash`, LF): mỗi lệnh một lần gọi SSH [Q3] |
| `scripts/tests/deployment-pipeline.tests.ps1` | Kiểm workflow, `release.ps1` và `release.sh` (docker giả), nằm trong bước "script tests" của `verify.ps1` |
| `scripts/e2e.ps1`, `scripts/lighthouse.ps1` | Thêm cờ `-NoBuild` để dùng đúng ảnh đã dựng của lần chạy |

## `test.yml`

Input: `ref` (SHA), `publish`, `run_tests`. Job: `prepare` (phân giải SHA, chủ sở hữu viết thường) → `verify` (`scripts/verify.ps1` trên runner Ubuntu) và `images` (ma trận web, admin, api, migrator, tools; Buildx, cache `gha`; lưu ảnh dạng artifact 1 ngày) chạy song song → `scan` (Trivy, lỗi khi có lỗ hổng Critical đã có bản sửa) và `stack` (PostgreSQL 17 chạy trong runner với mật khẩu sinh lúc chạy; nạp ảnh từ artifact; `e2e.ps1 -NoBuild` gồm axe; `lighthouse.ps1 -NoBuild`; smoke trong mạng Compose) → `publish` (chỉ khi `publish` bật và mọi job trên đạt hoặc bị bỏ qua có chủ ý; đẩy ảnh đã nạp, đọc digest, xuất JSON). Quyền `packages: write` chỉ có ở job `publish`; quyền mặc định là `contents: read`. Mọi action ghim theo commit SHA.

## `deploy.yml`

| Bước | Job | Nội dung | Gate |
|---|---|---|---|
| 1 | `resolve` | `ref` thành SHA; phải nằm trong lịch sử `main`; chỉ chạy khi workflow khởi chạy từ `main` | Không thuộc `main` thì dừng |
| 2 | `tests` | Gọi `test.yml` với SHA đó, `publish: true`, `run_tests: !skip_tests`. Khi hotfix `skip_tests` bỏ qua cổng chất lượng và stack test, **không** bỏ build, Trivy, push | Xanh, không Critical |
| 3 | `release` | Environment `production` (chủ dự án duyệt) | Được duyệt |
| 4 | `release` | SSH user `deploy` qua Cloudflare Access (service token), host key cố định từ `SSH_KNOWN_HOSTS`, `ControlMaster`; chép `release.sh` và gói release (`docker-compose.yml`, `release.env`) | Kết nối được |
| 5 | `release` | `receive`; chế độ `prepare` dừng ở đây (chưa pull, chưa khởi động) | – |
| 6 | `release` | `pull` theo digest và gắn tag cục bộ `<sha>`; `preflight`; `migrate` | Migrator thoát 0, nếu không thì dừng, stack cũ không bị đụng |
| 7 | `release` | `up -d --wait` rồi `seq-init` | Healthy; lỗi thì `restore` |
| 8 | `release` | `smoke` trong mạng Compose; nếu biến `PUBLIC_BASE_URL` có giá trị thì kiểm thêm `/` và `/health/ready` qua tên miền [Q4] | Lỗi thì `restore` |
| 9 | `release` | `promote` (cập nhật `current`/`previous`), `prune` | – |

`concurrency` mức job `release`, nhóm `production`, không hủy lần đang chạy, dùng chung với `rollback.yml`; nhóm không đặt ở mức workflow để phần test dài không chặn một rollback khẩn.

## Secret và biến

| Tên | Nơi giữ | Dùng bởi |
|---|---|---|
| `SSH_PRIVATE_KEY`, `SSH_KNOWN_HOSTS`, `DEPLOY_HOST` | Secret của Environment `production` | `deploy.yml`, `rollback.yml` |
| `CF_ACCESS_CLIENT_ID`, `CF_ACCESS_CLIENT_SECRET` | Secret của Environment `production` | `cloudflared access ssh` (qua biến môi trường, không nằm trên dòng lệnh) |
| `PUBLIC_BASE_URL` | Biến (không phải secret) của Environment `production` | Bước 8; trống trước khi chuyển apex [Q4] |
| `GITHUB_TOKEN` (`packages: write` chỉ ở job `publish`) | GitHub | Đẩy GHCR |
| Secret ứng dụng, token tunnel | Chỉ `shared/.env` và `shared/.env.cloudflared` trên VPS (quyền 600) | Không đi qua CI |

Giá trị người dùng nhập (`ref`, `sha`) chỉ đi vào script qua biến môi trường, không bao giờ nằm trong lệnh shell; test của repo kiểm điều này.

## Sources

- [Q1] Mọi nội dung "đã chốt" trong câu trả lời Q1 (chiến lược thay tại chỗ, không chuyển môi trường, duyệt Environment, rollback, không feature flag, SSH, dọn image).
- [Q2] Dựng luôn `test.yml` ở stage này.
- [Q3] Script `bash` nhỏ trên VPS, điều phối bằng `pwsh` trên runner.
- [Q4] Kiểm qua tên miền bằng biến `PUBLIC_BASE_URL`.
- `cicd-pipeline.md` (U1): trình tự deploy, nhóm `concurrency`, bảng secret. `infrastructure-specification.md` (U1): bố cục `/opt/portfolio`, trình tự lần deploy đầu. `deploy/README.md` mục 3.7: hai điều bắt buộc về `releases/<sha>` và prune.

## Assumptions & Open Questions

### Assumptions

- Chế độ `prepare` chỉ chép release rồi dừng (không pull): gói GHCR chỉ tồn tại sau lần đẩy đầu và mặc định riêng tư, nên pull phải đợi chủ dự án đặt công khai. Lệch nhẹ so với "bước 5 pull, prepare dừng ở đó" của `cicd-pipeline.md`; khớp trình tự lần deploy đầu của `infrastructure-specification.md`. [assumption]
- `current` và `previous` là hai tệp văn bản chứa SHA, không phải liên kết tượng trưng (kiểm được trên Windows; đổi con trỏ bằng đổi tên nguyên tử). `.env.cloudflared` trong release vẫn là liên kết tượng trưng tới `shared/`. [assumption]
- `deploy.yml` luôn gọi `test.yml` (với `run_tests: false` khi hotfix) thay vì tự build ngay trong `deploy.yml`; hành vi giống thiết kế, chỉ có một nơi build/quét/đẩy. [assumption]
- Secret `CF_ACCESS_CLIENT_ID`/`CF_ACCESS_CLIENT_SECRET` và tên các tệp `bin/`, `incoming/` là đề xuất của stage này. [assumption]
- Bản `cloudflared` trên runner ghim `2026.11.2` (cùng bản với container) kèm SHA-256 do GitHub công bố cho tệp `cloudflared-linux-amd64`. [assumption]

### Open questions

- None.
