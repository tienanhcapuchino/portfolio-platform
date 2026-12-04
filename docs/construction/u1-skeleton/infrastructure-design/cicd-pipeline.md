# CI/CD Pipeline – u1-skeleton

Đầu vào: `security-design.md`, `reliability-design.md`, `performance-design.md`, `observability-design.md`, `scalability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md`, `contract-summary.md`, thực hành đội và [Q4] trong `infrastructure-design-questions.md`.

## Phạm vi theo giai đoạn

| Workflow | Kích hoạt | Dựng ở |
|---|---|---|
| `ci.yml` | PR vào `main` | U1 (Code Generation) |
| `docker-compose.e2e.yml`, khung Playwright | dùng bởi `test.yml` | U1 |
| `test.yml` | tay, hoặc được `deploy.yml` gọi | CI Pipeline |
| `deploy.yml`, `rollback.yml` | tay | Deployment Pipeline |
| `codeql.yml`, `backup-check.yml` | hằng tuần | CI Pipeline, Operation |
| Dependabot (NuGet, npm, Docker, Actions) | cấu hình repo | U1 |

## Repository

Repo công khai [Q4]. `main` bắt buộc PR và check `ci-gate`; merge bằng merge commit. Bật secret scanning và push protection. PR từ fork phải được duyệt mới chạy workflow, và không nhận secret; không dùng `pull_request_target`. Mọi action pin theo commit SHA; quyền mặc định của token là `contents: read`.

## `ci.yml`

| Job | Chạy khi | Gate |
|---|---|---|
| `changes` | luôn | Xác định phần thay đổi |
| `guard` | luôn | Quy tắc Compose (không `ports`, `network_mode: host`, privileged, docker socket; đường tới host đúng ba service); quét secret trên lịch sử commit của PR |
| `backend` | đổi backend | Build `-warnaserror`, `dotnet format` ở chế độ kiểm tra |
| `web`, `admin` | đổi phần tương ứng hoặc gói dùng chung | lint, kiểm tra định dạng, typecheck |
| `contract` | đổi backend hoặc gói client | Sinh lại OpenAPI và client; khác bản đã commit thì lỗi |
| `ci-gate` | luôn | Lỗi nếu job nào ở trên thất bại hoặc bị hủy; job được bỏ qua tính là đạt |

`ci-gate` là check bắt buộc duy nhất, nên lọc theo phần thay đổi không làm PR treo chờ. Test và coverage không chạy trong `ci.yml`; chúng nằm ở `verify.ps1` (trước khi đề nghị duyệt) và `test.yml` (trước khi merge PR của Unit).

## `test.yml`

Nhận input `ref` (SHA đã phân giải) và `publish`. Theo thứ tự: test backend (Testcontainers) → test UI và coverage ≥ 80% → contract → build image một lần, lưu thành artifact của lần chạy → Trivy (không Critical), E2E trên `docker-compose.e2e.yml` với PostgreSQL 17 của runner (cài đúng bản 17 nếu cần), axe, Lighthouse ≥ 95, smoke và đo p95 health, tất cả nạp đúng artifact đó → khi `publish` bật và mọi bước trên đạt, push chính các image đã nạp lên GHCR với tag = SHA và trả digest. Chạy tay trước khi merge PR thì không push.

## `deploy.yml`

Input: `ref`, `skip_tests`, `mode` (`deploy` mặc định, hoặc `prepare`). `deploy.yml` và `rollback.yml` dùng chung nhóm `concurrency` `production`, không hủy lần đang chạy.

| Bước | Nội dung | Gate |
|---|---|---|
| 1 | Phân giải `ref` thành SHA; kiểm SHA thuộc lịch sử `main` (`git merge-base --is-ancestor`). Mọi bước sau dùng đúng SHA này, không dùng `github.sha` | Không thuộc `main` thì dừng |
| 2 | Gọi `test.yml` với SHA đó và `publish`. Chỉ khi hotfix với `skip_tests`: build, Trivy và push ngay trong `deploy.yml` | Xanh, không Critical |
| 3 | Duyệt GitHub Environment `production` (workflow chỉ chạy từ `main`) | Chủ dự án duyệt |
| 4 | SSH user `deploy` qua Cloudflare Access, host key cố định, `ControlMaster`; chép `releases/<sha>` gồm `release.env` | Kết nối được |
| 5 | `pull` theo digest. Chế độ `prepare` dừng ở đây | Pull được |
| 6 | Chạy `migrator` từ release mới | Thoát 0; nếu không thì dừng, `current` không đổi, stack cũ vẫn chạy |
| 7 | `up -d --wait` từ release mới; chạy `seq-init` | Mọi service healthy và `seq-init` thoát 0; nếu không thì rollback |
| 8 | Smoke trong mạng Compose; sau khi đã chuyển apex thêm kiểm tra `/` và `/health/ready` qua tên miền | Lỗi thì rollback |
| 9 | Chuyển `previous` và `current`; dọn theo mục dưới | – |

### Dọn image

Chỉ xóa release và image của portfolio ngoài 3 release gần nhất (luôn giữ `current` và `previous`): xóa theo tên repository `ghcr.io/<owner>/portfolio-platform-*`, rồi `docker image prune -f` **kèm bộ lọc label riêng của portfolio** gắn vào mọi image tự dựng. Không chạy prune nào không có bộ lọc, không prune volume hay network, nên image của `odoo-school` không bị đụng.

## Rollback

| Tình huống | Cách quay lại |
|---|---|
| Bước 7 hoặc 8 lỗi | `up -d --wait` từ release `current` (chưa bị đổi): file Compose và image của bản cũ cùng quay lại; chạy `seq-init` và smoke lại; migration tương thích ngược nên image cũ chạy được |
| Cần quay lại sau đó | `rollback.yml` với SHA cũ thuộc `main`: dùng `releases/<sha>`; nếu đã bị dọn thì deploy lại SHA đó. Sau đó smoke, rồi cập nhật `current` |
| Rollback cũng lỗi | Dừng, báo chủ dự án; nếu apex đã chuyển thì đặt route về tunnel cũ |
| Lần deploy đầu lỗi | Chưa chuyển apex; dừng stack portfolio |
| Lỗi sau khi chuyển apex | Theo bảng "Chuyển apex và quay lại" của `infrastructure-specification.md` |

Biến mới bắt buộc phải được thêm vào `shared/.env` trước khi deploy; bản cũ bỏ qua biến thừa, nên rollback không cần đổi file này.

Chiến lược là thay tại chỗ (một instance), chấp nhận gián đoạn ngắn khi container được tạo lại.

## Môi trường và secret trong CI/CD

| Secret | Nơi giữ | Dùng bởi |
|---|---|---|
| `GITHUB_TOKEN` (quyền `packages: write` chỉ ở job build) | GitHub | push GHCR |
| `SSH_PRIVATE_KEY`, `SSH_KNOWN_HOSTS`, `DEPLOY_HOST` | Environment `production` | deploy, rollback |
| Service token của Cloudflare Access cho SSH | Environment `production` | deploy, rollback |
| Secret ứng dụng và token tunnel | Chỉ trên VPS | không đi qua CI |

`ci.yml` không dùng secret nào. Không có feature flag và không có bước chuyển môi trường vì chỉ có một môi trường production.

## Assumptions & Open Questions

### Assumptions

- Job tổng `ci-gate`, package GHCR công khai, image công cụ kiểm chứng được push cùng release, input `mode` và việc chuyển image giữa job bằng artifact là đề xuất của bước này. Image được push trước bước duyệt; chúng chỉ chứa mã đã nằm trên `main` công khai. [assumption]

### Open questions

- Kiểm tra qua tên miền từ runner có thể bị Bot Fight Mode chặn; nếu vậy bước 8 chỉ dùng smoke trong mạng và giám sát ngoài. Kiểm ở lần deploy đầu.
- Service token Access cho SSH và user `deploy` chưa có trên VPS (việc còn lại trong runbook); làm ở Environment Provisioning.
