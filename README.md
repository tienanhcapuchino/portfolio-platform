# portfolio-platform

Website portfolio cá nhân cho một Senior Backend Developer: CV, blog kỹ thuật và case study dự án, song ngữ Việt/Anh, kèm API .NET và trang admin. Bản thân hệ thống cũng là một case study (API, CI/CD, hạ tầng bảo mật, quan sát được). Mục tiêu và phạm vi: [docs/vision.md](docs/vision.md).

## Trạng thái hiện tại (04/12/2026)

Dự án đi theo quy trình **AI-DLC** (plan `feature`). Ideation và Inception đã duyệt xong, đang ở Construction.

**Đã có (U1 – walking skeleton, đã duyệt checkpoint ngày 03/12/2026):**

- `api` .NET: `/health`, `/health/ready`, định dạng lỗi chuẩn, log có cấu trúc gửi Seq, giới hạn tần suất, migrator.
- `web` (Next.js) và `admin` (Vite + React) ở mức khung; gói design token dùng chung; client API sinh từ OpenAPI.
- Docker Compose không publish port; `scripts/verify.ps1`; `ci.yml`; Dependabot.
- Cả stack đã chạy trên PostgreSQL 17 của máy phát triển (04/12/2026): `skeleton-check.ps1` đạt, E2E 5/5, phép thử cách ly đạt.
- `verify.ps1` đạt: coverage dòng backend 89.27%, web 100%, admin 100% (sàn 80%).

**Chưa có:** nội dung, trang public song ngữ, đăng nhập admin, media, blog, liên hệ, thống kê; `test.yml`, `deploy.yml`, `rollback.yml`; chưa deploy lên VPS.

**Còn nợ của U1:**

- Lighthouse nay làm nóng trang một lần rồi lấy trung vị 3 lượt (sàn vẫn 95). Trên máy phát triển, bốn lần chạy liên tiếp có trung vị performance 96–99, nhưng từng lượt vẫn có lúc xuống 91–94; chưa đo trên runner CI.
- Seq bật xác thực đã thử cục bộ với `seq-init` và smoke; thao tác trên giao diện Seq và qua Cloudflare Access còn phải kiểm ở lần deploy đầu.

## Lộ trình

Mỗi bolt là một Unit, làm trên nhánh `unit/<tên>` và vào `main` qua Pull Request. Chi tiết: [bolt-plan.md](docs/inception/delivery-planning/bolt-plan.md), [unit-of-work.md](docs/inception/units-generation/unit-of-work.md).

| Bolt | Unit | Nội dung | Trạng thái |
| --- | --- | --- | --- |
| 1 | U1 `u1-skeleton` | Lát cắt mỏng chạy xuyên suốt stack | Đã duyệt |
| 2 | U2 `u2-content-api` | Mô hình nội dung và API đọc song ngữ | Tiếp theo |
| 3 | U3 `u3-public-site` | Trang public song ngữ, CV PDF | Chưa |
| 4 | U4 `u4-auth-admin-shell` | Đăng nhập admin, 2FA, khung admin | Chưa |
| 5 | U8 `u8-contact` | Form liên hệ chống lạm dụng, inbox | Chưa |
| 6 | U5 `u5-media` | Tải và phục vụ ảnh | Chưa |
| 7 | U6 `u6-admin-content` | Quản lý nội dung trong admin | Chưa |
| 8 | U7 `u7-blog` | Blog song ngữ | Chưa |
| 9 | U10 `u10-launch-readiness` | Kiểm tra trước khi ra mắt | Chưa |
| 10 | U9 `u9-analytics` | Lượt tải CV và dashboard | Chưa |

## Kiến trúc và stack

| Tầng | Công nghệ |
| --- | --- |
| Public site | Next.js, khởi từ template Magic UI Portfolio ([nguồn gốc](apps/web/NOTICE.md)), Tailwind |
| Admin | Vite + React (shadcn/ui) |
| Backend | .NET 10 Minimal API, Clean Architecture rút gọn, EF Core + Npgsql, Serilog → Seq |
| Database | PostgreSQL 17 trên host, database và user riêng cho portfolio |
| Media (dự kiến, U5) | RustFS self-host, backup sang Cloudflare R2 |
| Analytics (dự kiến, U9) | Umami self-hosted; lượt tải CV do API tự ghi |
| Hạ tầng | Một VPS Ubuntu dùng chung, Docker Compose, Cloudflare Tunnel/Access |
| CI/CD | GitHub Actions + GHCR; `ci.yml` chạy trên PR, test đầy đủ và deploy chạy tay |

Ràng buộc: không dùng dịch vụ AWS; không publish port trong Compose; không commit secret; mọi thao tác trên VPS không được ảnh hưởng Odoo `odoo-school`. Đầy đủ: [docs/technical-environment.md](docs/technical-environment.md) và [các ADR](docs/inception/domain-design/decisions.md).

## Cấu trúc repo

| Đường dẫn | Nội dung |
| --- | --- |
| `apps/web/`, `apps/admin/` | Trang public và trang admin |
| `packages/design-tokens/`, `packages/api-client/` | Design token và client API dùng chung |
| `src/` | `Portfolio.Api`, `.Application`, `.Domain`, `.Infrastructure`, `.DbTools` |
| `tests/` | Test đơn vị, tích hợp (Testcontainers), E2E (Playwright) |
| `deploy/` | Dockerfile, Compose, smoke, Seq, Lighthouse |
| `scripts/` | Verify, skeleton check, E2E, chuẩn bị database |
| `docs/` | Tài liệu dự án ([mục lục](docs/README.md)) |
| `aidlc/` | Bản ghi AI-DLC: trạng thái, câu hỏi, review, audit |
| `extras/odoo-school/` | Pipeline GitLab của dự án Odoo dùng chung VPS, không thuộc portfolio |

## Chạy cục bộ (Windows)

Cần: PowerShell 7, .NET SDK theo `global.json`, Node.js theo `.nvmrc`, pnpm theo `packageManager` trong `package.json`, Docker Desktop. PostgreSQL 17 trên máy chỉ cần cho Compose, smoke và E2E.

Cổng chất lượng (bắt buộc xanh trước khi đề nghị duyệt thay đổi):

```powershell
pwsh -File scripts/verify.ps1
```

Chạy cả stack và kiểm tra (sau khi chuẩn bị database và `deploy/.env`):

```powershell
pwsh -File scripts/skeleton-check.ps1
```

```powershell
pwsh -File scripts/e2e.ps1
```

Phát triển giao diện:

```powershell
pnpm --filter ./apps/web dev
```

```powershell
pnpm --filter ./apps/admin dev
```

Chuẩn bị PostgreSQL, branch protection và checklist deploy: [deploy/README.md](deploy/README.md).

## Tài liệu

| Muốn biết | Đọc |
| --- | --- |
| Vì sao và cho ai | [vision.md](docs/vision.md), [intent-statement.md](docs/ideation/intent-capture/intent-statement.md) |
| Yêu cầu và user story | [requirements.md](docs/inception/requirements-analysis/requirements.md), [stories.md](docs/inception/user-stories/stories.md) |
| Giao diện | [mockups.md](docs/inception/refined-mockups/mockups.md), [interaction-spec.md](docs/inception/refined-mockups/interaction-spec.md) |
| Thiết kế và hợp đồng | [components.md](docs/inception/domain-design/components.md), [contract-summary.md](docs/inception/contract-design/contract-summary.md) |
| Thiết kế chi tiết U1 | [docs/construction/u1-skeleton/](docs/construction/u1-skeleton/) |
| Guideline kỹ thuật ban đầu | [01-guideline-ky-thuat.md](docs/01-guideline-ky-thuat.md) |
| VPS và Cloudflare | [02-runbook-cloudflare-vps.md](docs/02-runbook-cloudflare-vps.md) |
| Quy trình làm việc | [03-quy-trinh-ai-dlc.md](docs/03-quy-trinh-ai-dlc.md) |

Khi guideline ban đầu khác với tài liệu Inception hoặc Construction đã duyệt, lấy tài liệu đã duyệt.

## Làm tiếp với AI-DLC

Mở Claude Code ở gốc repo và gõ `/aidlc`; trạng thái để làm tiếp nằm trong `aidlc/`, tài liệu đã duyệt đọc ở `docs/`. Quy tắc cho AI: [CLAUDE.md](CLAUDE.md). AI không tự commit hoặc push; chủ dự án commit sau mỗi checkpoint, gồm cả `aidlc/`.

## Lưu ý bảo mật

Repo không được chứa IP VPS, tunnel token, mật khẩu hay khóa SSH. Secret nằm trong GitHub Environments hoặc file `.env` quyền 600. Trước khi công khai repo, rà lại `docs/` và `aidlc/` vì có mô tả hạ tầng.
