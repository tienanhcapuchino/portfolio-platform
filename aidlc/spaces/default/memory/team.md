# Team-Level Rules

> This team's affirmed practices and corrections. Loaded after `org.md` as
> strict-additive guidance.
> Populated by the practices-discovery affirmation gate. Edit at the gate,
> not directly.

## Way of Working

- **Integration branch**: main
- Chúng tôi làm việc theo kiểu trunk-based: `main` là nhánh duy nhất tồn tại lâu dài, luôn ở trạng thái có thể deploy. Không có nhánh `develop` hay `release/*`.
- Mỗi Unit of Work được làm trên một nhánh ngắn hạn `unit/<tên>` do chủ dự án tự tạo. AI chỉ sửa file trong working tree của nhánh đó; chúng tôi không dùng worktree/merge tự động của AI-DLC để tạo commit trên `main`.
- Sau khi checkpoint của Unit được duyệt, chủ dự án mở Pull Request từ `unit/<tên>` vào `main`; `ci.yml` phải xanh trước khi merge (`main` có branch protection: bắt buộc PR và bắt buộc check `ci-gate` của `ci.yml`).
- PR được merge vào `main` bằng **merge commit** (không squash), để giữ lịch sử từng commit của Unit.
- Commit message theo **Conventional Commits**; scope là Unit hoặc vùng thay đổi, ví dụ `feat(u1-skeleton): ...`, `fix(u3-blog): ...`, `docs(operation): ...`, để sau này công cụ phát hành đọc được.
- AI không bao giờ tự commit hoặc push. Chủ dự án tự commit sau mỗi checkpoint, commit cả thư mục `aidlc/` cùng với code.
- Repo git đã được khởi tạo; `.gitattributes` và `.github/CODEOWNERS` đã có, và các Unit trước đã đi qua PR vào `main` theo đúng quy trình trên.

## Walking Skeleton

- Có: chúng tôi xây một lát cắt mỏng chạy xuyên suốt trước (scope `feature` khai báo `skeleton: on`).
- Unit đầu tiên **U1** là walking skeleton: monorepo, Docker Compose, web tĩnh (fork template), API `/health`, và `ci.yml`. U1 đi qua đủ các stage theo Unit (kể cả Code Generation) trước khi sang Unit khác; Construction chạy unit-major, tuần tự.
- Checkpoint skeleton của U1 được coi là đạt khi `pwsh -File scripts/verify.ps1` xanh **và** toàn bộ stack chạy được bằng `docker compose` cục bộ (`up` thành công, API `/health` trả 200, trang chủ hiển thị). Sau đó chủ dự án duyệt checkpoint skeleton.
- Deploy thật lên VPS và việc chuyển apex `tienanh2709.id.vn` sang portfolio **không** thuộc bolt đầu: chúng được làm ở lần deploy thật đầu tiên trong giai đoạn Operation.

## Testing Posture

- **Methodology**: test-after
- **Methodology evidence**: Chủ dự án chọn Q4 = A ("Viết code xong mới viết test cho từng lớp (test-after) – mặc định của framework"); khớp với `scripts/verify.ps1` chạy test sau build và với mặc định của org.md. Lịch sử git và cây test hiện tại (test xUnit/Vitest đi cùng từng Unit) không mâu thuẫn với lựa chọn này.
- **Ordering**: Với mỗi tầng có thể test (Domain, Application, API của backend; logic và component của UI), chúng tôi cài đặt tầng đó trước, rồi viết và chạy test của chính tầng đó trước khi chuyển sang tầng kế tiếp.
- Độ phủ: sàn **80% line coverage cho toàn bộ backend và toàn bộ UI** (web + admin), và **tối thiểu 90% cho các module đăng nhập** (tài khoản, TOTP, mã khôi phục, khóa tài khoản sau lần sai, phiên). Các ngưỡng này không được hạ ở bước Build and Test để cho một bước qua; `scripts/checks/coverage.ps1` kiểm tra sàn 80% trong `verify.ps1`.
- Cho công việc đăng nhập admin: E2E Playwright cho các luồng đăng nhập (mật khẩu, TOTP, mã khôi phục, khóa tài khoản sau 5 lần sai) là **bắt buộc**, dùng khóa bí mật (seed) TOTP cố định trong môi trường test (môi trường test không có Cloudflare Access); kèm test bảo mật ở mức API (khóa tài khoản, giới hạn tốc độ, cờ của cookie).
- Trước khi đề nghị duyệt bất kỳ thay đổi nào: `pwsh -File scripts/verify.ps1` phải xanh. Nó gồm: kiểm tra Compose, quét secret, build `-warnaserror`, kiểm tra hợp đồng API, test backend, test script PowerShell, `pnpm lint`, kiểm tra format (`dotnet format`, Prettier), `typecheck`, test UI có coverage, sàn coverage, và giới hạn dung lượng bundle.
- Trước khi merge PR của mỗi Unit: chạy workflow `test.yml` (chạy tay hoặc được gọi; test đầy đủ, E2E, Trivy, Lighthouse, smoke) và nó phải xanh.
- `ci.yml` chạy tự động trên mỗi PR vào `main`, không chạy test: gồm kiểm tra Compose và quét secret trên các commit của PR, cùng build/format/lint/typecheck theo bộ lọc đường dẫn (backend, web, admin, contract); lỗi thì chặn merge qua check `ci-gate`.
- Công cụ: backend xUnit + Testcontainers (cần Docker đang chạy); UI Vitest + React Testing Library + MSW; E2E Playwright (+ `@axe-core/playwright`, `toHaveScreenshot()`); contract test bằng sinh lại client từ OpenAPI rồi `git diff`/`tsc`; Lighthouse CI.
- E2E chạy trên chính Docker image sẽ deploy (`docker-compose.e2e.yml`), dữ liệu seed cố định, Turnstile test key, tài khoản admin seed + `storageState`; môi trường test không có Cloudflare Access.
- Ngưỡng chất lượng khác: Lighthouse ≥ 95 (gồm Accessibility ≥ 95); không có lỗi a11y nghiêm trọng (axe).

## Guard Policy

<!-- Affirmed by the team. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless project.md or the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

- Chỉ có **một môi trường production** (VPS Ubuntu dùng chung, Docker Compose tại `/opt/portfolio`); không có staging và không deploy tự động khi merge.
- `deploy.yml` chạy tay (`workflow_dispatch`, input `ref`, `skip_tests`) qua GitHub Environment `production` (bước duyệt môi trường).
- Trình tự: gọi `test.yml` (chỉ bỏ qua khi hotfix với `skip_tests`) → build image (web, admin, api, migrator) với Buildx + cache `gha` → Trivy → push GHCR, **tag = commit SHA** → SSH user `deploy` qua Cloudflare Access → `docker compose pull` → chạy migrator (EF Core migration bundle) → `docker compose up -d` → smoke test → `docker image prune -f`.
- Smoke test: `/health/ready` và trang chủ phải trả về thành công. Smoke test lỗi thì rollback bằng cách deploy lại SHA trước đó; `rollback.yml` chạy tay với SHA cũ (`TAG` = SHA cũ, `docker compose up -d`).
- Migration DB bắt buộc **tương thích ngược** (backward-compatible) để image của SHA trước vẫn chạy đúng trên schema mới khi rollback.
- Deploy không được ảnh hưởng Odoo `odoo-school` trên VPS dùng chung; không publish port; secret nằm trong GitHub Environments và `.env` quyền 600.
- Site đã chạy production từ 2026-12-08; route Cloudflare Tunnel của apex `tienanh2709.id.vn` đã chuyển sang portfolio ở lần deploy thật đầu tiên.
- SSH từ CI: không dùng `ssh-keyscan`; host key cố định trong secret `SSH_KNOWN_HOSTS`; dùng `ControlMaster` (UFW LIMIT).
- Phiên bản và changelog: dự định dùng Release Please dựa trên Conventional Commits; hiện chưa có workflow hay cấu hình Release Please trong repo (chưa triển khai).
- Định kỳ: dự định có `codeql.yml` và `backup-check.yml` hằng tuần (restore backup vào Postgres tạm); hiện chưa có hai workflow này trong `.github/workflows/` (chưa triển khai). Dependabot đã có.

## Code Style

- Chúng tôi dựa vào cấu hình linter/formatter trong repo; agent đọc cấu hình đó trước khi tự đề xuất quy ước.
- Backend C#: `.editorconfig` là nguồn quy ước, `dotnet format` để định dạng, build với `-warnaserror` (warning là lỗi; `TreatWarningsAsErrors` và `EnforceCodeStyleInBuild` đặt trong `Directory.Build.props`). Quy ước .NET chuẩn (PascalCase cho type/member, camelCase cho biến cục bộ/tham số); Clean Architecture rút gọn (Api/Application/Domain/Infrastructure).
- Web/Admin TypeScript: ESLint 9 (flat config) + Prettier.
- Lint/format/typecheck của cả C# và TS chạy trong `ci.yml` trên mỗi PR và **chặn PR** khi lỗi.
- Database: tên bảng/cột snake_case, khóa chính Guid v7, `created_at`/`updated_at` qua interceptor EF Core, soft delete cho `posts` và `projects`.
- Script dùng chung viết bằng PowerShell 7 (`.ps1`); `.sh` và Dockerfile luôn LF; `.gitattributes` đặt `* text=auto eol=lf`, `*.ps1 text eol=crlf`.
- Commit message: Conventional Commits, scope là Unit hoặc vùng thay đổi.
- GitHub Actions: pin action theo commit SHA; Dependabot cho NuGet, npm, Docker, docker-compose và Actions.
## Forbidden

<!-- Team-specific forbidden patterns -->

## Mandated

<!-- Team-specific mandates -->

## Corrections

<!-- Self-learning loop appends here. -->
