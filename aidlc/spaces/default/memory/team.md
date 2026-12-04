# Team-Level Rules

> This team's affirmed practices and corrections. Loaded after `org.md` as
> strict-additive guidance.
> Populated by the practices-discovery affirmation gate. Edit at the gate,
> not directly.

## Way of Working

- **Integration branch**: main
- Chúng tôi làm việc theo kiểu trunk-based: `main` là nhánh duy nhất tồn tại lâu dài, luôn ở trạng thái có thể deploy. Không có nhánh `develop` hay `release/*`.
- Mỗi Unit of Work được làm trên một nhánh ngắn hạn `unit/<tên>` do chủ dự án tự tạo. AI chỉ sửa file trong working tree của nhánh đó; chúng tôi không dùng worktree/merge tự động của AI-DLC để tạo commit trên `main`.
- Sau khi checkpoint của Unit được duyệt, chủ dự án mở Pull Request từ `unit/<tên>` vào `main`; `ci.yml` phải xanh trước khi merge (`main` có branch protection: bắt buộc PR và bắt buộc check của `ci.yml`).
- PR được merge vào `main` bằng **merge commit** (không squash), để giữ lịch sử từng commit của Unit.
- Commit message theo **Conventional Commits** với scope là Unit, ví dụ `feat(u1-skeleton): ...`, `fix(u3-blog): ...`, để sau này Release Please đọc được.
- AI không bao giờ tự commit hoặc push. Chủ dự án tự commit sau mỗi checkpoint, commit cả thư mục `aidlc/` cùng với code.
- Ghi chú: thư mục dự án hiện chưa phải git repository; khởi tạo repo, `.gitattributes` và commit đầu tiên do chủ dự án làm (theo `docs/03-quy-trinh-ai-dlc.md` mục 2).

## Walking Skeleton

- Có: chúng tôi xây một lát cắt mỏng chạy xuyên suốt trước (scope `feature` khai báo `skeleton: on`).
- Unit đầu tiên **U1** là walking skeleton: monorepo, Docker Compose, web tĩnh (fork template), API `/health`, và `ci.yml`. U1 đi qua đủ các stage theo Unit (kể cả Code Generation) trước khi sang Unit khác; Construction chạy unit-major, tuần tự.
- Checkpoint skeleton của U1 được coi là đạt khi `pwsh -File scripts/verify.ps1` xanh **và** toàn bộ stack chạy được bằng `docker compose` cục bộ (`up` thành công, API `/health` trả 200, trang chủ hiển thị). Sau đó chủ dự án duyệt checkpoint skeleton.
- Deploy thật lên VPS và việc chuyển apex `tienanh2709.id.vn` sang portfolio **không** thuộc bolt đầu: chúng được làm ở lần deploy thật đầu tiên trong giai đoạn Operation.

## Testing Posture

- **Methodology**: test-after
- **Methodology evidence**: Chủ dự án chọn Q4 = A ("Viết code xong mới viết test cho từng lớp (test-after) – mặc định của framework"); khớp với `scripts/verify.ps1` chạy test sau build và với mặc định của org.md.
- **Ordering**: Với mỗi tầng có thể test (Domain, Application, API của backend; logic và component của UI), chúng tôi cài đặt tầng đó trước, rồi viết và chạy test của chính tầng đó trước khi chuyển sang tầng kế tiếp.
- Độ phủ: sàn **80% line coverage cho toàn bộ backend và toàn bộ UI** (web + admin). Ngưỡng này không được hạ ở bước Build and Test để cho một bước qua.
- Trước khi đề nghị duyệt bất kỳ thay đổi nào: `pwsh -File scripts/verify.ps1` (gồm build `-warnaserror`, `dotnet test`, `pnpm -r lint`, `typecheck`, `pnpm test`) phải xanh.
- Trước khi merge PR của mỗi Unit: chạy workflow `test.yml` (test đầy đủ, E2E, Trivy, Lighthouse) và nó phải xanh.
- `ci.yml` chạy tự động trên mỗi PR: build + lint/format/typecheck; lỗi thì chặn merge.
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
- Lần deploy thật đầu tiên (Operation) là lúc chuyển route Cloudflare Tunnel của apex `tienanh2709.id.vn` sang portfolio, thay site cũ.
- SSH từ CI: không dùng `ssh-keyscan`; host key cố định trong secret `SSH_KNOWN_HOSTS`; dùng `ControlMaster` (UFW LIMIT).
- Phiên bản và changelog: Release Please dựa trên Conventional Commits.
- Định kỳ: `codeql.yml` hằng tuần, `backup-check.yml` hằng tuần (restore backup vào Postgres tạm).

## Code Style

- Chúng tôi dựa vào cấu hình linter/formatter trong repo; agent đọc cấu hình đó trước khi tự đề xuất quy ước.
- Backend C#: `.editorconfig` là nguồn quy ước, `dotnet format` để định dạng, build với `-warnaserror` (warning là lỗi). Quy ước .NET chuẩn (PascalCase cho type/member, camelCase cho biến cục bộ/tham số); Clean Architecture rút gọn (Api/Application/Domain/Infrastructure).
- Web/Admin TypeScript: ESLint + Prettier.
- Lint/format/typecheck của cả C# và TS chạy trong `ci.yml` trên mỗi PR và **chặn PR** khi lỗi.
- Database: tên bảng/cột snake_case, khóa chính Guid v7, `created_at`/`updated_at` qua interceptor EF Core, soft delete cho `posts` và `projects`.
- Script dùng chung viết bằng PowerShell 7 (`.ps1`); `.sh` và Dockerfile luôn LF; `.gitattributes` đặt `* text=auto eol=lf`, `*.ps1 text eol=crlf`.
- Commit message: Conventional Commits, scope là Unit.
- GitHub Actions: pin action theo commit SHA; Dependabot cho NuGet, npm, Docker, Actions.
## Forbidden

<!-- Team-specific forbidden patterns -->

## Mandated

<!-- Team-specific mandates -->

## Corrections

<!-- Self-learning loop appends here. -->
