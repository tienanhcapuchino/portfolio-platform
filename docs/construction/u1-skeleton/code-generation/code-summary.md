# Code Summary – u1-skeleton (walking skeleton)

## File đã tạo và sửa

Danh sách đầy đủ nằm trong `source-manifest.json`. Code gốc đến từ commit `061b59f`; lượt dựng ngày 2026-12-03 rà lại Step 1–15, hoàn tất Step 16–20 và viết `deploy/README.md`.

| Khu vực | Nội dung |
|---|---|
| `src/`, `tests/` | api .NET (health, lỗi chuẩn, log, giới hạn tần suất), migrator và `Portfolio.DbTools`, test đơn vị và tích hợp |
| `apps/web/`, `apps/admin/`, `packages/` | web fork template, admin giữ chỗ, design token, client API sinh từ OpenAPI |
| `deploy/` | Dockerfile, Compose không publish port, smoke, Seq, Lighthouse, `README.md` |
| `scripts/`, `.github/` | `verify.ps1`, kiểm tra Compose/secret/hợp đồng/coverage, skeleton-check, E2E, `ci.yml`, Dependabot |

### Sửa ở lượt này

| File | Lý do |
|---|---|
| `Directory.Build.props` | `EnableSourceLink=false`: repo dùng object format sha256, Source Link làm build lỗi |
| `.gitignore` | thêm `.vs/`: quét secret hỏng khi Visual Studio khóa file |
| `scripts/verify.ps1`, `scripts/tests/u1-repo-rules.tests.ps1` | thêm bước `format` mà plan yêu cầu; thêm hai test |
| `deploy/e2e.Dockerfile`, `deploy/lighthouse.Dockerfile` | pin digest image Playwright |
| `deploy/migrator.Dockerfile` | image `dotnet/runtime` không khởi động được; đổi sang `dotnet/aspnet` |
| `apps/web/src/lib/api-status.ts` và test | trang chủ luôn chậm khoảng 2 giây; sửa và thêm test hồi quy |
| `PortfolioConnectionString.cs` và test | `GssEncryptionMode=Disable` để log không có dòng ngoài JSON |
| `apps/web` (component, layout, CSS, `package.json`, `NOTICE.md`, test), `pnpm-lock.yaml` | đưa Lighthouse performance lên ≥ 95: accordion thành `details`, bỏ `next-themes`, `@radix-ui/react-slot`, `class-variance-authority`, `tw-animate-css` |
| `apps/web/src/components/theme-provider.tsx`, `apps/web/src/components/ui/accordion.tsx` | đã xóa |
| `tests/e2e/specs/skeleton.spec.ts` | kiểm màu theo token và mở/đóng mục công việc thay cho class của `next-themes` |

## Quyết định chính

- Không thêm phần tử mô hình dữ liệu nào ngoài plan.
- Đổi image nền của migrator thay vì gỡ `Serilog.AspNetCore` khỏi Infrastructure; image lớn hơn một ít.
- Không dùng nút đổi theme: giao diện sáng/tối theo hệ điều hành bằng token CSS. Unit sau muốn có nút đổi theme phải thêm lại cơ chế.

## Test và coverage

Kết quả developer chạy bằng `pwsh -File scripts/verify.ps1` (đạt):

| Hạng mục | Kết quả |
|---|---|
| Luật Compose, quét secret, hợp đồng API, lint, format, typecheck | đạt |
| `dotnet build -warnaserror` | 0 warning |
| Test đơn vị / tích hợp backend | 58/58 / 63/63 |
| Test script | 39/39 |
| Vitest design-tokens / web / admin | 58/58 / 26/26 / 22/22 |
| Coverage line (sàn 80%) | backend 89.27%; web 100% (branch 85.71%); admin 100%; design-tokens 100% |

Kiểm chứng runtime, trên PostgreSQL 17 dùng một lần trong project Compose `portfolio` (không phải PostgreSQL của máy): build image, `up --wait`, `seq-init`, smoke (`/health` p95 1.5 ms, `/health/ready` p95 42.3 ms), phép thử cách ly, Lighthouse (96 / 100 / 100 / 100), E2E Playwright + axe 5/5.

Lighthouse performance còn dao động: sau lần sửa cuối đo được 93–99; hai lượt toàn bộ cuối 97 và 96. Sàn 95 giữ nguyên; lượt đo nguội có thể trượt.

## Test đã viết hoặc việc kiểm chứng chưa thực hiện

| Mục | Lý do |
|---|---|
| `scripts/skeleton-check.ps1` nguyên bản | chưa có `deploy/.env`; database trên máy do chủ dự án chuẩn bị. Checkpoint skeleton chưa được chứng minh trên PostgreSQL của máy |
| `scripts/db/prepare-database.ps1` trên máy thật | cùng lý do; SQL của script đã được áp vào database dùng một lần và có test |
| `ci.yml` trên GitHub Actions | chưa push; mới kiểm tĩnh |
| Trivy (NFR6.3) | thuộc `test.yml`/`deploy.yml`, ngoài U1 |
| Test tải (NFR1.2, NFR9.3) | thuộc Performance Validation |
| VPS, Cloudflare, dòng `pg_hba` cho Windows, UFW trong README | chưa thử trên hệ thống thật |

## Sai lệch so với plan và điểm cần chú ý

- Lượt dựng đầu ngày 2026-12-03 dừng vì máy thiếu công cụ; chủ dự án cài rồi chạy lại.
- Bỏ một số phụ thuộc của template (bảng trên) để đạt ngưỡng Lighthouse.
- `src/Portfolio.Api/Properties/launchSettings.json` (file mới) và thay đổi xuống dòng ở `src/Portfolio.Application/packages.lock.json` không do developer tạo tay, nhiều khả năng do Visual Studio; chủ dự án quyết định giữ hay bỏ.
- `extras/odoo-school/.gitlab-ci.yml` nằm trong commit `061b59f` nhưng không thuộc Unit này.
- Repo cục bộ dùng object format sha256; theo hiểu biết hiện tại GitHub chưa nhận (chưa kiểm chứng). Cần kiểm trước lần push đầu.
- `ci.yml` không khởi động stack, nên không bắt được loại lỗi như migrator không khởi động; `test.yml` (CI Pipeline) cần chạy smoke và E2E.

## Cách chạy

Chạy cục bộ và chuẩn bị PostgreSQL: `deploy/README.md`. Lệnh test theo Unit: `unit-test-instructions.md`.
