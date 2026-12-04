# Code Generation Plan – u1-skeleton (walking skeleton)

## Summary

- Builds: trả nợ U1 (Step 22–28): sửa log 503 của web, bộ lọc job `contract`, cổng `launchSettings.json`, đo Lighthouse ổn định, chạy cả stack và E2E trên PostgreSQL máy bạn, thử Seq bật xác thực; Step 1–21 đã xây
- Touches: `apps/web/`, `.github/workflows/ci.yml`, `src/Portfolio.Api/Properties/launchSettings.json`, `deploy/lighthouse/`, `deploy/README.md`, `README.md`, `scripts/tests/`
- Tests: thêm khoảng 6 test (Vitest cho 503 có thân, luật bộ lọc CI, cách đo Lighthouse); giữ nguyên sàn coverage 80% và Lighthouse 95

## Đầu vào

Thiết kế của U1 trong `construction/u1-skeleton/` (functional, NFR requirements, NFR design, infrastructure), `contract-summary.md` (C8, C10), `unit-of-work.md`, `requirements.md`, `docs/technical-environment.md`, `docs/01-guideline-ky-thuat.md`.

## Điều kiện trên máy dev

Chưa kiểm tra được trong lúc lập kế hoạch. Bước 1 kiểm tra và báo mục còn thiếu; AI không tự cài phần mềm hay sửa cấu hình PostgreSQL của máy.

| Cần | Ai làm | Thiếu thì |
|---|---|---|
| .NET 10 SDK, Node.js LTS, pnpm, PowerShell 7, Docker Desktop đang chạy | Chủ dự án | Dừng và báo |
| `git init` ở gốc dự án (quét secret cần danh sách file của git) | Chủ dự án | `verify.ps1` thất bại với thông báo nêu bước này |
| PostgreSQL 17 trên Windows cho container nối tới; chạy `scripts/db/prepare-database.ps1`; tạo `deploy/.env` từ file mẫu | Chủ dự án, theo `deploy/README.md` | Compose và smoke không chạy được; ghi là chưa chạy |

## Thay đổi trên file có sẵn

Chỉ `.gitignore`: thêm một khối nằm ngoài khối AI-DLC để bỏ qua `bin/`, `obj/`, `node_modules/`, `.next/`, `dist/`, `coverage/`, `TestResults/`, `.verify-tmp/`, `.env`, `deploy/.env*` (giữ `deploy/.env.example`). Thiếu khối này thì secret cục bộ có thể bị commit. README, `docs/`, `CLAUDE.md` giữ nguyên.

## Phần tải từ bên ngoài

- Template `dillionverma/portfolio` ở một commit cố định, giữ file LICENSE của tác giả; thay toàn bộ dữ liệu cá nhân của tác giả template bằng nội dung giữ chỗ trung tính; gỡ analytics và nguồn ảnh ngoài.
- Package NuGet và npm; image Docker (nền .NET, Node, nginx-unprivileged, Seq, cloudflared, gitleaks, Playwright, Lighthouse). Phiên bản ổn định tại lúc dựng, pin trong repo (lock file, digest image, SHA của action).

## Lựa chọn công cụ chốt ở bước này

| Mục | Chọn |
|---|---|
| Quét secret | gitleaks (container), ngoại lệ trong `.gitleaks.toml` kèm lý do |
| Coverage | coverlet (backend), `@vitest/coverage-v8` (UI) |
| Client API | `openapi-typescript` và `openapi-fetch`; tài liệu sinh lúc build bằng `Microsoft.Extensions.ApiDescription.Server` |
| Migrator | image chứa EF Core migration bundle và công cụ `Portfolio.DbTools` (kiểm vai trò trước bundle; lệnh `check-isolation`) |
| Smoke, khởi tạo Seq | script Node `.mjs` chạy trong container nhỏ (giới hạn 128 MB và 64 MB) |

Ngoài phạm vi đo coverage: mã sinh tự động (file migration EF, client TypeScript sinh ra) và file cấu hình công cụ. Không loại mã viết tay nào.

## Các bước

- [ ] **Step 1 – Khung dự án** (US4.9; FR12.1, NFR12.3, NFR12.7): kiểm điều kiện máy dev; `Portfolio.slnx`; bốn project `src/Portfolio.{Api,Application,Domain,Infrastructure}`, `src/Portfolio.DbTools`; `global.json`, `Directory.Build.props` (warning là lỗi), `Directory.Packages.props`, `.editorconfig`; `package.json`, `pnpm-workspace.yaml`, `.nvmrc`; cấu hình Prettier, ESLint, tsconfig nền; khối thêm vào `.gitignore`; `.dockerignore`.
- [ ] **Step 2 – Trình chạy test** (US4.9; NFR5.1): `tests/Portfolio.UnitTests`, `tests/Portfolio.IntegrationTests` (xUnit, Testcontainers, `WebApplicationFactory`, trait `Unit=u1-skeleton`); Vitest + RTL + MSW cho `apps/web`, `apps/admin`, `packages/design-tokens`; khung assert cho `scripts/tests/`; mỗi trình chạy có một test tối thiểu chạy được.
- [ ] **Step 3 – Mô hình dữ liệu** (US4.5; BR5.1–BR5.3, NFR9.8, NFR12.1, NFR12.4): `PortfolioDbContext` với quy ước snake_case; migration nền rỗng `InitialBaseline`, không bảng nghiệp vụ; bảng lịch sử `__ef_migrations_history` (`migration_id`, `product_version`; thực thể SchemaMigration); quy ước cho Unit sau gồm khóa Guid v7, `created_at`/`updated_at` qua interceptor, đánh dấu xóa mềm `deleted_at` với bộ lọc truy vấn; script `scripts/db/prepare-database.ps1` chỉ tạo hoặc sửa database `portfolio` và role `portfolio` (không đặc quyền, `CONNECTION LIMIT 25`, `scram-sha-256`).
- [ ] **Step 4 – Test mô hình dữ liệu**: migrator trên PostgreSQL 17 của Testcontainers (áp, chạy lại thoát 0, migration lạ bị bỏ qua), tên bảng/cột, interceptor và xóa mềm bằng thực thể chỉ có trong test; viết rồi chạy.
- [ ] **Step 5 – Truy cập dữ liệu** (US4.5, US4.8; BR5.1, BR5.4, NFR6.6, NFR6.13, NFR9.5, NFR3.5, NFR3.6): pool tối đa 20 (migrator 2), thời gian chờ mở/lấy kết nối 3 giây, lệnh 10 giây; thử lại tối đa 2 lần chỉ trên đường đọc, không thử lại khi hết giờ pool hoặc mở kết nối; kiểm thuộc tính vai trò; kiểm migration còn thiếu; `Portfolio.DbTools` với `preflight` và `check-isolation` (chỉ thử đăng nhập mọi database, không truy vấn; chỉ đạt khi mọi lần bị từ chối vì quy tắc xác thực).
- [ ] **Step 6 – Test truy cập dữ liệu**: vai trò sai bị từ chối; thử lại đúng điều kiện; `check-isolation` đạt, trượt khi lọt vào được, trượt khi lỗi không kết luận được; viết rồi chạy.
- [ ] **Step 7 – Logic nghiệp vụ nền** (US1.10, US4.8; BR2.1, BR2.2, BR4.1–BR4.3, BR11.1, NFR9.6, NFR9.9, NFR6.2, NFR6.8, NFR6.15): mô hình ProblemDetails và bảng mã; bộ giới hạn cửa sổ cố định tự viết (Retry-After là thời gian còn lại, loại phân vùng hết hạn); xác định địa chỉ client theo proxy tin cậy; kiểm cấu hình lúc khởi động (nêu tên biến, không in giá trị); readiness có cache 3,5 giây, kiểm tối đa 1,5 giây, một lần tại một thời điểm; `IRevalidationNotifier` no-op.
- [ ] **Step 8 – Test logic nghiệp vụ**: ánh xạ lỗi, giới hạn và Retry-After giữa cửa sổ, proxy giả mạo, cấu hình sai, cache readiness (đồng hồ giả), no-op; viết rồi chạy.
- [ ] **Step 9 – API** (US4.8, US4.10; BR1.1, BR1.2, BR2.3, BR3.1–BR3.3, BR10.1, NFR3.1, NFR3.4, NFR6.7, NFR6.9, NFR6.11, NFR7.1, NFR7.2, NFR10.7, NFR10.8, NFR12.6): `/health`, `/health/ready`; một bộ xử lý lỗi duy nhất; Serilog JSON ra console và Seq (hàng đợi có trần), log tổng kết theo danh sách trường cho phép; header và CSP của api; OpenAPI và Scalar chỉ ngoài production (tài nguyên phục vụ từ api, CSP riêng); sinh tài liệu OpenAPI lúc build không cần database; `packages/api-client` (tài liệu và client được commit).
- [ ] **Step 10 – Test API**: tích hợp qua host test: health, readiness 200/503, các mã lỗi, endpoint thử giới hạn chỉ có trong host test, header, traceId khớp log, log không chứa dữ liệu nhạy cảm, Seq tắt, tài liệu API không có ở production; viết rồi chạy.
- [ ] **Step 11 – Design token** (US1.4; BR9.1, BR9.2, NFR8.1, FR1.3, FR1.4): `packages/design-tokens` (breakpoint, màu sáng/tối có accent xanh dương, font, spacing, radius, shadow) dùng cho web và admin; rồi viết và chạy test tương phản cho mọi cặp màu.
- [ ] **Step 12 – web** (US1.4, US4.8, US4.10; BR8.1, BR8.2, BR9.3, BR10.1, NFR1.4, NFR1.5, NFR3.3, NFR6.9): fork template vào `apps/web`, chỉ giữ phần trang chủ dùng; Next.js output standalone; trang chủ tiếng Anh dựng theo từng request; dòng trạng thái API phía máy chủ (chờ 2 giây, chuyển tiếp ngữ cảnh trace, `data-testid`); `/api/health`; CSP nonce cho mọi script (chính sách riêng cho `pnpm dev`), các header còn lại; sáng/tối theo hệ điều hành.
- [ ] **Step 13 – Test web**: trạng thái operational/unavailable (lỗi, quá giờ, mã khác), không lộ nội bộ, header và nonce, bản production không có `unsafe-eval`, `/api/health`, component của trang; viết rồi chạy, coverage ≥ 80%.
- [ ] **Step 14 – admin** (BR1.3, BR9.1, NFR12.5, NFR6.4, NFR6.9): `apps/admin` Vite + React trang giữ chỗ dùng token chung, cấu hình lúc chạy `/config.js`; `deploy/admin/nginx.conf` (`/healthz`, header, CSP) và `40-runtime-config.sh` (LF).
- [ ] **Step 15 – Test admin**: render, đọc cấu hình lúc chạy, thiếu cấu hình, header trong nginx.conf; viết rồi chạy, coverage ≥ 80%.
- [ ] **Step 16 – Image và Compose** (US4.5, US4.10; FR12.1, FR12.2, BR1.3, BR5.2, BR6.1, BR6.3, NFR3.2, NFR6.3, NFR6.4, NFR6.5, NFR6.10, NFR6.14, NFR9.1, NFR9.2, NFR9.4, NFR9.7, NFR12.2, NFR12.8): `deploy/{web,admin,api,migrator}.Dockerfile` (không root, pin digest, label riêng của portfolio); `deploy/docker-compose.yml` (project `portfolio`, mạng và IP theo infrastructure specification, giới hạn RAM/CPU, `read_only`, healthcheck 30 giây, biến theo từng service, `cloudflared` thuộc profile `edge`, giới hạn log driver; `seq-init`; `db-isolation-check`, `smoke`, `lighthouse` chạy theo yêu cầu); `deploy/docker-compose.e2e.yml`; `deploy/.env.example`, `deploy/.env.cloudflared.example` chỉ có giá trị giữ chỗ.
- [ ] **Step 17 – Script kiểm chứng** (US4.9; BR6.1, BR6.2, BR7.1, BR7.2, BR7.4, BR7.5, NFR1.1, NFR1.3, NFR5.2, NFR6.1, NFR7.2, NFR8.3): `scripts/verify.ps1` (luật Compose gồm không `ports`, `network_mode: host`, privileged, docker socket, đường tới host đúng ba service; gitleaks; build `-warnaserror`; kiểm hợp đồng; test; lint; format; typecheck; coverage ≥ 80% từng phần); `scripts/checks/*.ps1`; `deploy/smoke/smoke.mjs` (health, readiness, trang chủ, traceId tìm được trong Seq trong 30 giây, p95 của 200 lần `/health` và 20 lần `/health/ready`); `deploy/seq/init-retention.mjs` (đặt và đọc lại 7 ngày); `scripts/lighthouse.ps1` (≥ 95, gồm Accessibility); `scripts/skeleton-check.ps1` (verify, build image, `up`, smoke, phép thử cách ly, Lighthouse; chỉ thao tác project `portfolio`).
- [ ] **Step 18 – Test script**: luật Compose với file mẫu đạt và vi phạm, ngưỡng coverage, logic smoke và seq-init với máy chủ giả; viết rồi chạy.
- [ ] **Step 19 – E2E và CI** (US4.9, US1.4; BR7.3, BR9.3, NFR5.3, NFR6.12, NFR8.2): khung Playwright (trang chủ sáng/tối, trang 404, admin; axe không serious/critical; không vi phạm CSP; không tràn ngang ở 360 px và mỗi breakpoint); `.github/workflows/ci.yml` (job `changes`, `guard`, `backend`, `web`, `admin`, `contract`, `ci-gate`; `contents: read`; action pin SHA; không `pull_request_target`); `.github/dependabot.yml`.
- [ ] **Step 20 – Chạy toàn bộ**: `pwsh -File scripts/verify.ps1` xanh; nếu điều kiện máy dev đủ thì `scripts/skeleton-check.ps1` và E2E; điểm Lighthouse dưới 95 thì sửa template, không hạ ngưỡng; mục nào không chạy được thì ghi rõ lý do.
- [ ] **Step 21 – Tài liệu và truy vết** (US4.5, US4.9; NFR11.1, NFR12.7): `deploy/README.md` gồm chạy cục bộ, chuẩn bị PostgreSQL, bật branch protection, và checklist deploy VPS có bốn điểm bổ sung từ lần review hạ tầng: tạo database/role trước phép thử cách ly; package GHCR công khai và `shared/.env` trước bước pull; rule tunnel `^/internal/` trả 404 trước route tới web; gate `pg_file_settings` chấp nhận riêng dòng `listen_addresses` trước khi khởi động lại. Hai điểm thuộc `deploy.yml` (không ghi đè release cùng SHA; không prune mất image của release giữ lại) ghi lại cho Deployment Pipeline. Hoàn tất `code-summary.md`, `source-manifest.json`, `traceability.json`.

## Trả nợ U1 (yêu cầu của chủ dự án ngày 04/12/2026)

Nguồn: các điểm còn lại của `reviews/review-01.md` (R-01 đến R-07). Không thêm bảng, cột hay thực thể nào.

- [x] **Step 22 – Log 503 của web** (R-03; US4.8, BR8.1): trong `apps/web/src/lib/api-status.ts` chỉ đọc thân khi `response.bodyUsed` là false và ghi log mã trạng thái cho mọi mã khác 200; thêm test 503 có thân JSON kiểm đúng thông điệp log; chạy test web.
- [x] **Step 23 – Job `contract` trong CI** (R-05; US4.9, BR7.4): `.github/workflows/ci.yml` để `contract` chạy cả khi đổi file dùng chung (`$shared`); thêm kiểm tra cho bộ lọc trong `scripts/tests/u1-repo-rules.tests.ps1`.
- [x] **Step 24 – `launchSettings.json`** (R-06): file đã được commit nên giữ lại; đặt `applicationUrl` về `http://localhost:5000` (mặc định mà web dùng) và thêm vào `source-manifest.json`.
- [x] **Step 25 – Lighthouse ổn định** (R-01; NFR1.1): đo, xem các audit performance dưới 0.9 và sửa trang trước; đổi cách đo trong `deploy/lighthouse/run.mjs` thành làm nóng trang một lần rồi lấy trung vị 3 lượt cho từng hạng mục; sàn giữ 95; thêm test cho phần tính trung vị. Không đạt thì ghi rõ số đo, không hạ ngưỡng.
- [x] **Step 26 – Cả stack trên PostgreSQL máy bạn** (R-02; US4.5, BR5.4): chủ dự án thêm dòng `pg_hba.conf`, chạy `scripts/db/prepare-database.ps1` và tạo `deploy/.env` theo `deploy/README.md` mục 1.3 (AI không sửa cấu hình PostgreSQL và không điền mật khẩu); sau đó chạy `scripts/skeleton-check.ps1` và `scripts/e2e.ps1`, sửa lỗi phát hiện, ghi kết quả.
- [x] **Step 27 – Seq bật xác thực** (R-07): chạy `seq-init` và smoke một lần với Seq bật xác thực trong stack cục bộ nếu làm được mà không đụng dữ liệu khác ngoài project `portfolio`; không làm được thì ghi vào mục chưa kiểm chứng và checklist VPS trong `deploy/README.md`.
- [x] **Step 28 – Truy vết, tài liệu, kiểm chứng** (R-04; US4.9): thêm các NFR còn thiếu vào `traceability.json`; sửa ghi chú sha256 đã cũ ở `deploy/README.md` mục 2; cập nhật phần "Còn nợ của U1" trong `README.md`; cập nhật `code-summary.md`, `source-manifest.json`; chạy `pwsh -File scripts/verify.ps1` đến khi xanh.

`test.yml` và việc đưa thay đổi qua Pull Request không thuộc kế hoạch này: workflow thuộc CI Pipeline, còn nhánh và PR do chủ dự án làm.

## Story → bước

| Story | Bước |
|---|---|
| US4.5 (chạy chung VPS) | 3, 5, 16, 21 |
| US4.8 (log, health, lỗi) | 5, 7, 9, 12 |
| US4.9 (cổng chất lượng) | 1, 2, 17–20 |
| US4.10 (bảo mật nền) | 9, 12, 14, 16, 17 |
| US1.4 (token, bố cục; phần nền) | 11, 12, 19 |
| US1.10 (giới hạn tần suất; phần nền) | 7, 9 |

## Không làm trong U1

`test.yml`, `deploy.yml`, `rollback.yml`, `codeql.yml`, `backup-check.yml` (CI Pipeline, Deployment Pipeline, Operation); `/vi` (U3); khung admin thật (U4); mọi thao tác trên VPS hoặc Cloudflare. AI không commit hay push.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "Với mỗi tầng có thể test (Domain, Application, API của backend; logic và component của UI), chúng tôi cài đặt tầng đó trước, rồi viết và chạy test của chính tầng đó trước khi chuyển sang tầng kế tiếp.",
  "scope": "feature",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: Chủ dự án chọn Q4 = A (\"Viết code xong mới viết test cho từng lớp (test-after) – mặc định của framework\"); khớp với `scripts/verify.ps1` chạy test sau build và với mặc định của org.md.\n- **Ordering**: Với mỗi tầng có thể test (Domain, Application, API của backend; logic và component của UI), chúng tôi cài đặt tầng đó trước, rồi viết và chạy test của chính tầng đó trước khi chuyển sang tầng kế tiếp.\n- Độ phủ: sàn **80% line coverage cho toàn bộ backend và toàn bộ UI** (web + admin). Ngưỡng này không được hạ ở bước Build and Test để cho một bước qua.\n- Trước khi đề nghị duyệt bất kỳ thay đổi nào: `pwsh -File scripts/verify.ps1` (gồm build `-warnaserror`, `dotnet test`, `pnpm -r lint`, `typecheck`, `pnpm test`) phải xanh.\n- Trước khi merge PR của mỗi Unit: chạy workflow `test.yml` (test đầy đủ, E2E, Trivy, Lighthouse) và nó phải xanh.\n- `ci.yml` chạy tự động trên mỗi PR: build + lint/format/typecheck; lỗi thì chặn merge.\n- Công cụ: backend xUnit + Testcontainers (cần Docker đang chạy); UI Vitest + React Testing Library + MSW; E2E Playwright (+ `@axe-core/playwright`, `toHaveScreenshot()`); contract test bằng sinh lại client từ OpenAPI rồi `git diff`/`tsc`; Lighthouse CI.\n- E2E chạy trên chính Docker image sẽ deploy (`docker-compose.e2e.yml`), dữ liệu seed cố định, Turnstile test key, tài khoản admin seed + `storageState`; môi trường test không có Cloudflare Access.\n- Ngưỡng chất lượng khác: Lighthouse ≥ 95 (gồm Accessibility ≥ 95); không có lỗi a11y nghiêm trọng (axe)."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:dc73bd24304346a13a176b64b4bbb8a33113fda148673e0adb71865fc30b4d81",
  "contract_sha256": "sha256:7991bdef1687b67d3ad08ee1d318be28c17cb464ff94d61199dcb021bbfb59ca"
}
```
