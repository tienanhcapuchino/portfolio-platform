# portfolio-platform

> English: [README.md](README.md). Bản này là tài liệu tiếng Việt chi tiết về trạng thái và lộ trình.

Website portfolio cá nhân của một kỹ sư back-end: CV và case study dự án, song ngữ Việt/Anh, kèm API .NET và trang admin. Bản thân hệ thống cũng là một case study (API, CI/CD, hạ tầng bảo mật, quan sát được). Mục tiêu và phạm vi: [docs/vision.md](docs/vision.md).

## Trạng thái hiện tại (02/01/2027)

Dự án đi theo quy trình AI-DLC bản gọn do chủ dự án thiết kế ([docs/workflow.vi.md](docs/workflow.vi.md)). **Site đang chạy production** tại `https://tienanh2709.id.vn` từ 08/12/2026 (Docker Compose project `portfolio` trên VPS dùng chung với Odoo, qua Cloudflare Tunnel); tổng quan vận hành: [docs/operation/README.md](docs/operation/README.md).

**Đã có:**

- Ba Unit đầu (đã duyệt, đã deploy): `u1-skeleton` (stack xuyên suốt), `u2-content-api` (mô hình nội dung và API đọc song ngữ), `u3-public-site` (trang public song ngữ, CV PDF).
- `api` .NET: `/health`, `/health/ready`, API công khai, log có cấu trúc gửi Seq, giới hạn tần suất, migrator; `web` (Next.js) và `admin` (Vite + React); client API sinh từ OpenAPI.
- **Đăng nhập admin** (công việc `261209-admin-auth-shell`, đã chạy thật ngày 10/12/2026 sau Cloudflare Access `portfolio-admin`): mật khẩu (`u1-password-login`), 2FA bằng TOTP kèm mã khôi phục (`u2-two-factor`), khóa tài khoản 60 phút sau 5 lần sai và giới hạn tần suất 10 yêu cầu mỗi phút (`u3-lockout-limits`). Đã deploy ngày 11/12/2026: khung quản trị (`u4-admin-shell`: thanh bên 8 mục còn mờ, ô Security status, nhắc mã khôi phục, VI/EN, sáng/tối) và widget Cloudflare Turnstile ở bước 1 đăng nhập, đã kiểm tay trên production.
- **Làm lại giao diện public site** kiểu Magic UI (công việc `261207-public-site-redesign`, ba Unit `u1-theme-dock-hero`, `u2-home-and-cards`, `u3-pages-and-states`): xong, nằm trong bản deploy từ 08/12/2026 ([docs/public-site-redesign/](docs/public-site-redesign/)).
- **Form liên hệ** (công việc `261211-contact-form`, đã deploy ngày 11/12/2026): trang `/contact` song ngữ có Turnstile và giới hạn tần suất, hộp thư trong admin, tự xóa tin sau 6 tháng ([docs/contact-form/](docs/contact-form/)).
- Lệnh `seed-cv` (nạp nội dung CV) và phần dự án trong CV PDF đã merge vào `main`.
- Hạ tầng và quy trình: Docker Compose không publish port, `scripts/verify.ps1`, `ci.yml` tự chạy trên PR (gồm test đơn vị, tích hợp và UI), `nightly.yml` chạy test đầy đủ hằng đêm, `test.yml`, `deploy.yml`, `rollback.yml` chạy tay, `prune-packages.yml` dọn package GHCR (chạy tay, đã chạy thật 15/12/2026), Dependabot.

- **Media** (`u5-media`, đã deploy ngày 13/12/2026): ảnh tải lên và ảnh bìa dự án chạy trên production (RustFS); còn đo RAM RustFS, thử OOM 40 megapixel và sao lưu volume ảnh lên R2 ([docs/u5-media/](docs/u5-media/)).
- **Quản lý nội dung trong admin** (`u6-admin-content`, đã deploy ngày 14/12/2026): màn Hồ sơ, Kinh nghiệm, Kỹ năng, Dự án, Trang chính sách và Thùng rác, có xuất bản theo từng ngôn ngữ; `seed-cv` tạo thêm trang `privacy` ở dạng nháp. Khi kiểm tra trên production phát hiện danh sách Dự án và Trang chính sách hiện `Draft` dù đã xuất bản (admin so sánh enum chữ hoa còn API gửi chữ thường); bản vá đã deploy ngày 15/12/2026 và đã kiểm tra lại trên production (test đạt) ([docs/u6-admin-content/](docs/u6-admin-content/)).

- **Giao diện site cấu hình từ admin** (`u11-site-branding`, đã deploy ngày 19/12/2026): màn "Cài đặt giao diện" cho logo, favicon, 5 theme (workshop, safety, blueprint, verdigris, arc; đổi tên từ U15, [ADR-0044](docs/adr/0044-public-themes.md)), tên site và dòng bản quyền song ngữ; Public site và Admin đọc cấu hình qua `GET /api/public/branding`; route 4 của tunnel `portfolio-admin` đã mở rộng thêm `public/branding` ([docs/u11-site-branding/](docs/u11-site-branding/), `deploy/README.md` mục 3.8).

- **Public site làm lại lần hai** (`u15-public-site-v2`, deploy lần đầu 25/12/2026, đợt gần nhất 01/01/2027): giao diện "tường dụng cụ", trang chủ, dự án, mô phỏng luồng soạn trong admin, CV in, command palette; so ảnh chụp chính site ([ADR-0046](docs/adr/0046-visual-snapshots.md)).

**Đã merge, chưa deploy (02/01/2027):**

- **CV Studio** (`u12-cv-studio`): chủ site chọn mẫu, mục, dự án và màu của CV PDF trong admin, xem trước PDF thật rồi publish ([ADR-0048](docs/adr/0048-cv-layout.md)).
- **Backup và giám sát từ ngoài**: backup đêm database và ảnh lên Cloudflare R2, khôi phục thử hằng tuần, kiểm hạn domain và TLS, [runbook khôi phục](docs/runbooks/restore.md) ([ADR-0049](docs/adr/0049-backup-implementation.md)). Chưa bật vì còn cấu hình ngoài repo.

**Chưa có:** bot verify trang chủ (`u14`), blog (`u7`), kiểm tra trước ra mắt (`u10`), thống kê (`u9`), đổi mật khẩu admin (`u13`); `seed-cv` đã chạy trên production (chủ site xác nhận 15/12/2026).

**Đợt sửa theo review (19/12/2026, nhánh `hotfix/portfolio-review`):** dọn repo public, README tiếng Anh, log ADR chung, CI chạy test trên PR, trường dự án trong admin, avatar và email, giao diện trang chủ; chi tiết và việc còn lại: [docs/hotfix-portfolio-review/](docs/hotfix-portfolio-review/README.md).

**Còn nợ:**

- Lighthouse chạy ở job `lighthouse` riêng ([ADR-0047](docs/adr/0047-lighthouse-measurement.md)) và chưa chặn publish. Lần deploy 01/01/2027 đạt trung vị performance 99–100 trên cả 7 trang (trước đó `/projects` đo được 93–94), nên bước tiếp theo là cho job này chặn publish trở lại.
- U5: đo RAM RustFS khi có tải, thử ảnh 40 megapixel.
- Bật backup và giám sát đã có code, rồi diễn tập khôi phục lần đầu trên dữ liệu thật.
- Ảnh admin dùng `nginx-unprivileged:mainline-alpine` (ghim digest) vì `stable-alpine` chưa có bản sửa nginx 1.30.7; `.trivyignore` không còn mục nào.

## Lộ trình

Mỗi bolt là một Unit, làm trên nhánh `unit/<tên>` và vào `main` qua Pull Request. Chi tiết: [bolt-plan.md](docs/inception/delivery-planning/bolt-plan.md), [unit-of-work.md](docs/inception/units-generation/unit-of-work.md). Công việc đăng nhập và khung admin được tách thành intent riêng `261209-admin-auth-shell` với bốn Unit (`u1-password-login`, `u2-two-factor`, `u3-lockout-limits`, `u4-admin-shell`), thay cho Unit `u4-auth-admin-shell` ban đầu ([docs/admin-auth-shell/](docs/admin-auth-shell/)).

| Bolt | Unit                       | Nội dung                                                               | Trạng thái                                                                                                                          |
| ---- | -------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 1    | U1 `u1-skeleton`           | Lát cắt mỏng chạy xuyên suốt stack                                     | Xong, đã deploy                                                                                                                     |
| 2    | U2 `u2-content-api`        | Mô hình nội dung và API đọc song ngữ                                   | Xong, đã deploy                                                                                                                     |
| 3    | U3 `u3-public-site`        | Trang public song ngữ, CV PDF                                          | Xong, đã deploy                                                                                                                     |
| 4    | U4 `u4-auth-admin-shell`   | Đăng nhập admin, 2FA, khung admin                                      | Xong, đã deploy (10–11/12/2026), làm bằng bốn Unit con: `u1-password-login`, `u2-two-factor`, `u3-lockout-limits`, `u4-admin-shell` |
| 5    | U8 `u8-contact`            | Form liên hệ chống lạm dụng, inbox                                     | Xong, đã deploy (11/12/2026), làm bằng ba Unit con: `u1-contact-api`, `u2-admin-inbox`, `u3-contact-page`                           |
| 6    | U5 `u5-media`              | Tải và phục vụ ảnh                                                     | Xong, đã deploy (13/12/2026)                                                                                                        |
| 7    | U6 `u6-admin-content`      | Quản lý nội dung trong admin                                           | Xong, đã deploy (14/12/2026); bản vá lỗi hiển thị trạng thái đã deploy (15/12/2026)                                                 |
| 8    | U11 `u11-site-branding`    | Logo, favicon, theme, tên site và bản quyền song ngữ cấu hình từ admin | Xong, đã deploy (19/12/2026)                                                                                                        |
| 9    | U12 `u12-cv-studio`        | Cấu hình mẫu CV                                                        | Đã merge (02/01/2027), chưa deploy                                                                                                  |
| 10   | U14 `u14-home-bot-verify`  | Cloudflare bot verify khi vào trang chủ                                | Chưa                                                                                                                                |
| 11   | U7 `u7-blog`               | Blog song ngữ                                                          | Chưa                                                                                                                                |
| 12   | U10 `u10-launch-readiness` | Kiểm tra trước khi ra mắt                                              | Chưa                                                                                                                                |
| 13   | U9 `u9-analytics`          | Lượt tải CV và dashboard                                               | Chưa                                                                                                                                |
| 14   | U13 `u13-change-password`  | Admin đổi mật khẩu (ưu tiên thấp, làm cuối)                            | Chưa                                                                                                                                |
| –    | U15 `u15-public-site-v2`   | Thiết kế lại public site, mô phỏng luồng, CV in, command palette       | Xong, đã deploy (25/12/2026, đợt gần nhất 01/01/2027)                                                                               |

## Kiến trúc và stack

| Tầng                    | Công nghệ                                                                                                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public site             | Next.js, khởi từ template Magic UI Portfolio ([nguồn gốc](apps/web/NOTICE.md)), Tailwind                                                                                  |
| Admin                   | Vite + React, React Router, Tailwind                                                                                                                                      |
| Backend                 | .NET 10 Minimal API, Clean Architecture rút gọn, EF Core + Npgsql, Serilog → Seq                                                                                          |
| Database                | PostgreSQL 17 trên host, database và user riêng cho portfolio                                                                                                             |
| Media (U5, đã deploy)   | RustFS self-host (backup sang Cloudflare R2 đã có code, chưa bật)                                                                                                                     |
| Analytics (dự kiến, U9) | Umami self-hosted; lượt tải CV do API tự ghi                                                                                                                              |
| Hạ tầng                 | Một VPS Ubuntu dùng chung, Docker Compose, Cloudflare Tunnel/Access                                                                                                       |
| CI/CD                   | GitHub Actions + GHCR; `ci.yml` chạy build, lint và test đơn vị/tích hợp/UI trên mỗi PR; test stack đầy đủ chạy trước deploy và hằng đêm (`nightly.yml`); kiểm backup và hạn domain hằng tuần; deploy chạy tay |

Ràng buộc: không dùng dịch vụ AWS; không publish port trong Compose; không commit secret; mọi thao tác trên VPS không được ảnh hưởng Odoo `odoo-school`. Đầy đủ: [docs/technical-environment.md](docs/technical-environment.md) và [các ADR](docs/adr/README.md).

## Cấu trúc repo

| Đường dẫn                                         | Nội dung                                                                  |
| ------------------------------------------------- | ------------------------------------------------------------------------- |
| `apps/web/`, `apps/admin/`                        | Trang public và trang admin                                               |
| `packages/`                                       | Design token, client API và mô phỏng luồng dùng chung                     |
| `src/`                                            | `Portfolio.Api`, `.Application`, `.Domain`, `.Infrastructure`, `.DbTools` |
| `tests/`                                          | Test đơn vị, tích hợp (Testcontainers), E2E (Playwright)                  |
| `deploy/`                                         | Dockerfile, Compose, script release, smoke, Seq, Lighthouse               |
| `scripts/`                                        | Quick, verify, skeleton check, E2E, Lighthouse, chuẩn bị database         |
| `docs/`                                           | Tài liệu dự án ([mục lục](docs/README.md), [log ADR](docs/adr/README.md)) |
| `docs/work/`                                      | Mỗi tính năng một file việc: kế hoạch, quyết định, kết quả kiểm chứng     |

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

Bảo mật: xem [SECURITY.md](SECURITY.md).

## Tài liệu

| Muốn biết                                               | Đọc                                                                                                                                                     |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vì sao và cho ai                                        | [vision.md](docs/vision.md), [intent-statement.md](docs/ideation/intent-capture/intent-statement.md)                                                    |
| Yêu cầu và user story                                   | [requirements.md](docs/inception/requirements-analysis/requirements.md), [stories.md](docs/inception/user-stories/stories.md)                           |
| Giao diện                                               | [mockups.md](docs/inception/refined-mockups/mockups.md), [interaction-spec.md](docs/inception/refined-mockups/interaction-spec.md)                      |
| Thiết kế và hợp đồng                                    | [components.md](docs/inception/domain-design/components.md), [contract-summary.md](docs/inception/contract-design/contract-summary.md)                  |
| Thiết kế chi tiết các Unit                              | [u1-skeleton](docs/construction/u1-skeleton/), [u2-content-api](docs/construction/u2-content-api/), [u3-public-site](docs/construction/u3-public-site/) |
| Đăng nhập và khung admin (yêu cầu, thiết kế, từng Unit) | [docs/admin-auth-shell/](docs/admin-auth-shell/)                                                                                                        |
| Làm lại giao diện public site                           | [docs/public-site-redesign/](docs/public-site-redesign/)                                                                                                |
| Form liên hệ (yêu cầu, thiết kế, từng Unit)             | [docs/contact-form/](docs/contact-form/)                                                                                                                |
| Media (U5)                                              | [docs/u5-media/](docs/u5-media/)                                                                                                                        |
| Quản lý nội dung trong admin (U6, đã deploy)            | [docs/u6-admin-content/](docs/u6-admin-content/)                                                                                                        |
| Vận hành production (tổng quan)                         | [docs/operation/README.md](docs/operation/README.md), [deploy/README.md](deploy/README.md)                                                              |
| Guideline kỹ thuật (theo code hiện tại)                 | [01-guideline-ky-thuat.md](docs/01-guideline-ky-thuat.md)                                                                                               |
| Quy trình làm việc                                      | [workflow.vi.md](docs/workflow.vi.md) (tiếng Anh: [workflow.md](docs/workflow.md))                                                                      |
| Thứ tự và trạng thái các Unit                           | [roadmap.md](docs/roadmap.md)                                                                                                                           |

Các tài liệu Inception và Construction là bản đã duyệt tại thời điểm làm, không cập nhật theo code. Khi chúng khác với code thì code đúng; khi khác với một [ADR](docs/adr/README.md) mới hơn thì ADR đúng.

## Làm tiếp với Claude Code

Mở Claude Code ở gốc repo. Việc nhỏ thì nói thẳng yêu cầu; tính năng thì gõ `/plan <việc>`, duyệt file trong `docs/work/`, rồi `/build`. Claude tự chạy `pwsh scripts/quick.ps1` và các test lẻ liên quan tới khi xanh; chủ dự án chạy bộ đầy đủ (`pwsh scripts/verify.ps1`, các spec e2e được liệt kê, Lighthouse khi đổi giao diện public), Claude tự đọc file tóm tắt kết quả. Chi tiết: [workflow.vi.md](docs/workflow.vi.md). Sau khi merge và deploy, gõ `/ship`. Quy tắc cho AI: [CLAUDE.md](CLAUDE.md). AI không tự commit hoặc push: chỉ làm khi chủ dự án yêu cầu trong phiên, và commit đó có dòng `Co-Authored-By`. Thứ tự các Unit: [docs/roadmap.md](docs/roadmap.md).

## Lưu ý bảo mật

Repo không được chứa IP VPS, tunnel token, mật khẩu hay khóa SSH. Secret nằm trong GitHub Environments hoặc file `.env` quyền 600. Repo đã công khai: trước mỗi lần thêm tài liệu, rà `docs/` để không đưa chi tiết hạ tầng vào.
