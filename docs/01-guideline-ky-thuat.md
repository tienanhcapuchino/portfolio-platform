# Guideline kỹ thuật – portfolio-platform

Cập nhật: 01/01/2027, theo code trên `main` (`5809439`). Bản định hướng ban đầu (01/12/2026) xem trong lịch sử git. Khi file này khác với code thì code đúng; khi khác với một [ADR](adr/README.md) thì ADR đúng.

## 1. Tổng quan

Public site lấy giao diện khởi đầu từ Magic UI Portfolio ([nguồn gốc](../apps/web/NOTICE.md)) rồi thiết kế lại (U15), đọc mọi nội dung từ .NET API. Admin chỉ chủ site dùng. Toàn bộ chạy bằng Docker Compose trên một VPS dùng chung, đứng sau Cloudflare, deploy bằng GitHub Actions.

| Thành phần | Địa chỉ | Ai dùng | Vai trò |
| --- | --- | --- | --- |
| Public site (`web`) | `tienanh2709.id.vn` (EN ở `/`, VI ở `/vi`) | Mọi người | Trang chủ, dự án, CV, liên hệ, chính sách riêng tư |
| Admin (`admin`) | `portfolio-admin.tienanh2709.id.vn` | Chủ site | Nội dung, ảnh, giao diện site, hộp thư |
| .NET API (`api`) | `/api/public/*` và `/api/admin/*` qua tunnel | `web`, `admin` | Nguồn dữ liệu duy nhất, đăng nhập, ảnh, CV PDF |

Chưa làm: blog, thống kê truy cập, backup tự động, giám sát ngoài VPS ([roadmap](roadmap.md)).

**Nguyên tắc:**

- **Một nguồn dữ liệu:** nội dung nằm trong PostgreSQL, sửa ở admin là public site cập nhật, không phải commit code.
- **Không mở port trên VPS:** traffic vào qua Cloudflare Tunnel.
- **Admin hai lớp:** Cloudflare Access, rồi đăng nhập riêng có 2FA.
- **Không dùng AWS;** mọi thao tác trên VPS không được ảnh hưởng tới service khác.

## 2. Kiến trúc tổng thể

```mermaid
flowchart TB
    visitor["Người xem"] --> cf["Cloudflare<br/>DNS · WAF · Bot Fight Mode · rate limit"]
    owner["Chủ site"] --> access["Cloudflare Access"] --> cf
    gha["GitHub Actions<br/>build → GHCR → deploy"] -- "SSH qua Access" --> cf
    cf --> tunnel["Cloudflare Tunnel"]
    subgraph VPS["VPS Ubuntu · Docker Compose"]
        web["web (Next.js)"]
        admin["admin (Vite + nginx)"]
        api["api (.NET 10)"]
        rustfs["rustfs (media)"]
        seq["seq (log)"]
    end
    db[("PostgreSQL 17<br/>trên host")]
    tunnel --> web & admin & api
    web -- "gọi nội bộ" --> api
    api -- "revalidate" --> web
    api --> db & rustfs & seq
```

1. **Người xem mở trang:** `web` trả trang từ cache dữ liệu, gọi `api` qua mạng Compose khi cần làm mới.
2. **Chủ site sửa nội dung:** `admin` gọi `/api/admin/*` (cookie phiên) → `api` lưu PostgreSQL → gọi `web` ở `/internal/revalidate` (ký bằng `REVALIDATE_SECRET`).
3. **Deploy:** chạy tay `deploy.yml` (mục 12).

## 3. Tech stack

Version chính xác nằm trong `package.json`, `Directory.Packages.props`, `global.json`, `.nvmrc` và các Dockerfile.

| Tầng | Đang dùng |
| --- | --- |
| Public site | Next.js 16, React 19, TypeScript 6, Tailwind 4, `react-markdown`, output standalone |
| Admin | Vite 8 + React 19, React Router, Tailwind 4, component tự viết |
| Gói dùng chung | `packages/api-client` (sinh từ OpenAPI), `packages/design-tokens`, `packages/flow-sim` (ADR-0045) |
| Backend | .NET 10 Minimal API, EF Core 10 + Npgsql, Serilog → Seq, Rate Limiting, QuestPDF, Markdig, SkiaSharp, Scalar, `AWSSDK.S3` |
| Database | PostgreSQL 17 trên host |
| Media | RustFS 1.1 (S3 API) |
| Test | xUnit, Testcontainers; Vitest, React Testing Library, MSW; Playwright + axe; Lighthouse |
| Biên và CI/CD | Cloudflare (DNS, Tunnel, Access, WAF, Turnstile), GitHub Actions, GHCR |

**Cấu trúc monorepo:**

```
apps/web · apps/admin
packages/api-client · design-tokens · flow-sim
src/Portfolio.Domain · Application · Infrastructure · Api · DbTools
tests/Portfolio.UnitTests · Portfolio.IntegrationTests · e2e
contracts/   # ca kiểm dùng chung: branding, flow, markdown
deploy/      # Dockerfile, Compose, script release, smoke, load
scripts/     # quick, verify, e2e, lighthouse, kiểm tra
docs/ · .github/workflows/
```

## 4. Public site

Server render; dữ liệu đọc bằng `fetch` có cache theo tag, `api` báo tag đã đổi để làm mới. Nếu `api` lỗi, trang hiện trạng thái thay thế thay vì dữ liệu cứng.

| Route (EN; VI thêm `/vi`) | Nội dung |
| --- | --- |
| `/` | Hero, dòng availability, ba case nổi bật, kinh nghiệm, kỹ năng |
| `/projects`, `/projects/[slug]` | Danh sách và case study, mô phỏng luồng |
| `/cv` | CV và nút tải PDF |
| `/contact` | Form + Turnstile, chỉ khi `FEATURE_CONTACT=true` |
| `/privacy` | Chính sách riêng tư, chỉ ở ngôn ngữ đã xuất bản |
| `/sitemap.xml`, `/robots.txt`, `/og/*` | SEO và ảnh chia sẻ |

Có command palette (Ctrl K / Cmd K) và 5 theme ([ADR-0044](adr/0044-public-themes.md)). Security header và CSP theo nonce đặt ở một chỗ: `apps/web/src/proxy.ts`. CV PDF do `api` sinh bằng QuestPDF từ cùng dữ liệu với trang CV.

## 5. Admin

SPA tĩnh, nginx-unprivileged phục vụ ở cổng 8080 trong mạng Compose. Container ghi `/config.js` lúc khởi động (`deploy/admin/40-runtime-config.sh`), một image dùng cho mọi môi trường; header bảo mật đặt ở `deploy/admin/nginx.conf`.

| Màn hình | Đường dẫn |
| --- | --- |
| Đăng nhập, thiết lập và nhập 2FA | `/login` và các bước sau |
| Trang chính (trạng thái bảo mật) | `/` |
| Hộp thư liên hệ | `/messages` |
| Thư viện ảnh | `/media` |
| Giao diện site (logo, favicon, theme, tên, bản quyền) | `/branding` |
| Dự án (kèm soạn mô phỏng luồng, thùng rác) | `/projects` |
| Trang chính sách | `/pages` |
| Hồ sơ, Kinh nghiệm, Kỹ năng | `/profile`, `/experiences`, `/skills` |

Nội dung xuất bản và gỡ theo từng ngôn ngữ; ghi có kiểm phiên bản (`If-Match`).

## 5.1 Test và Docker image

| Tầng | Công cụ | Khi nào chạy |
| --- | --- | --- |
| Unit / component | xUnit; Vitest + RTL + MSW | PR (`ci.yml`) và `test.yml` |
| Integration | Testcontainers (PostgreSQL) | PR và `test.yml` |
| E2E + accessibility | Playwright + `@axe-core/playwright`, trên chính image sẽ deploy | `test.yml` |
| Visual | `web-visual.spec.ts` ([ADR-0046](adr/0046-visual-snapshots.md)) | Cùng E2E |
| Contract | Sinh lại OpenAPI và client, khác là đỏ | PR và `test.yml` |
| Performance | `scripts/lighthouse.ps1` | Job riêng của `test.yml`, chưa chặn publish ([ADR-0047](adr/0047-lighthouse-measurement.md)) |

Cách chạy cục bộ: [deploy/README.md](../deploy/README.md); ai chạy gì: [workflow.vi.md](workflow.vi.md).

**Image** (`deploy/*.Dockerfile`, build context là gốc repo): `web`, `admin`, `api`, `migrator`, `tools`, thêm `e2e` và `lighthouse` để kiểm. Base image ghim digest, Dependabot cập nhật (trừ image Playwright, nâng tay cùng `@playwright/test`), Trivy quét.

## 6. Backend

Clean Architecture rút gọn: `Domain` không phụ thuộc package nào, `Application` chỉ phụ thuộc `Domain`, `Infrastructure` cài đặt các port, `Api` là composition root. Test kiến trúc (`LayeringTests`) giữ quy tắc này.

| Nhóm | Endpoint |
| --- | --- |
| Public đọc | `GET /api/public/profile`, `projects`, `projects/{slug}`, `pages/{slug}`, `posts`, `posts/{slug}`, `branding`, `media/{id}.webp` |
| CV | `GET /api/public/cv.pdf`, `cv/availability` |
| Liên hệ | `POST /api/public/contact` (Turnstile, 3 lần/giờ/IP) |
| Đăng nhập | `/api/admin/auth/*`: `login`, `2fa/*`, `logout`, `session` |
| Quản trị | `/api/admin/`: `profile`, `experiences`, `skills`, `projects`, `pages`, `media`, `branding`, `messages`, `content/preview`, `cv-layout/{en,vi}`, `cv-palettes` |
| Hệ thống | `GET /health`, `/health/ready` |

- **Đăng nhập:** tự viết, không dùng ASP.NET Core Identity: PBKDF2, TOTP, mã khôi phục, phiên phía server chỉ lưu hash, Turnstile ([deploy/README.md](../deploy/README.md) mục 1.8 đến 1.10).
- **Lỗi:** trả ProblemDetails. IP người xem lấy từ `CF-Connecting-IP`, chỉ khi kết nối đến từ proxy tin cậy.
- **Rate limit** (`appsettings.json`): đọc public 120/phút, tải CV 10/phút, đăng nhập 10/phút, xem trước nội dung 60/phút, xem trước CV 30/phút.
- **OpenAPI:** sinh lúc build; đổi API thì chạy `scripts/update-contract.ps1` và commit `packages/api-client` trong cùng PR.

## 7. Database và lưu trữ

| Bảng | Nội dung |
| --- | --- |
| `profile`, `experiences`, `skills`, `projects`, `site_pages` | Nội dung song ngữ |
| `posts` | Có sẵn cho blog, chưa có màn admin |
| `media`, `media_usages` | Ảnh và nơi đang dùng (không xóa được ảnh đang dùng) |
| `site_settings` | Logo, favicon, theme, tên site, bản quyền |
| `contact_messages` | Tin nhắn, IP chỉ lưu dạng hash, tự xóa sau 6 tháng |
| `admin_account`, `admin_session`, `pending_logins`, `totp_credentials`, `recovery_codes`, `security_events` | Đăng nhập |

Quy ước: khóa `Guid` v7, tên snake_case, soft delete. Migration chạy bằng image `migrator` (EF Core bundle) và phải tương thích ngược; hai ngoại lệ đã qua ghi trong [runbook U15](runbooks/deploy-public-site-v2.md).

**Media:** ảnh tải lên được đổi thành một file WebP rồi lưu vào RustFS (volume `portfolio_mediadata`), phục vụ qua `api`; RustFS không lộ ra ngoài. Chưa có bản sao ngoài VPS.

## 8. Analytics

Chưa làm (U9). `web` đã có sẵn cờ Umami (`UMAMI_WEBSITE_ID`, `UMAMI_SCRIPT_ORIGIN`), mặc định tắt; stack chưa có service Umami.

## 9. Bảo mật

| Lớp | Biện pháp |
| --- | --- |
| Biên (Cloudflare) | Access cho admin; WAF, Bot Fight Mode, rate limit; Turnstile |
| Mạng (VPS) | Không service nào publish port; vào qua Tunnel |
| Ứng dụng | Khóa tài khoản sau 5 lần sai, TOTP; cookie `HttpOnly`, `SameSite=Strict`; chống CSRF; CSP, HSTS |
| Container | `read_only`, `tmpfs`, `mem_limit`, log xoay vòng |
| Dữ liệu | Hash IP; role PostgreSQL ít quyền, chỉ vào database `portfolio` |
| Secrets | GitHub Environments và `.env` quyền 600; quét secret trong pipeline |
| Phụ thuộc | Dependabot (NuGet, npm, Docker, Compose, Actions), CodeQL (default setup của GitHub), Trivy |

## 10. Hạ tầng

Chi tiết máy chủ nằm trong repo private `portfolio-runbook`. Cấu hình stack chuẩn là [deploy/docker-compose.yml](../deploy/docker-compose.yml):

| Service | Vai trò |
| --- | --- |
| `web`, `admin`, `api` | Ứng dụng |
| `migrator` | Áp migration rồi thoát |
| `rustfs` | Lưu ảnh |
| `seq`, `seq-init` | Log và đặt thời gian giữ log |
| `cloudflared` | Tunnel, profile `edge`, chỉ chạy trên VPS |
| `db-isolation-check`, `smoke`, `lighthouse` | Kiểm tra, chạy theo yêu cầu |

PostgreSQL chạy trên host, không phải container. Không service nào khai báo `ports`; `scripts/checks/compose-rules.ps1` chặn vi phạm và trần bộ nhớ của stack.

## 11. Cloudflare

Dùng: DNS, Tunnel, Access (admin), WAF, Bot Fight Mode, rate limit, Turnstile (form liên hệ và đăng nhập admin). Route và cấu hình cụ thể nằm trong repo private. R2 cho backup chưa làm.

## 12. CI/CD

| File | Trigger | Việc làm |
| --- | --- | --- |
| `ci.yml` | PR vào `main` | Lọc thay đổi → kiểm Compose, quét secret, .NET (build, format, test), web và admin (lint, format, typecheck, Vitest), contract. Check bắt buộc: `ci-gate` |
| `test.yml` | Chạy tay hoặc được gọi | `verify.ps1`, build image, Trivy, E2E + axe + smoke trên stack Compose; Lighthouse ở job riêng; đẩy image khi được gọi với `publish` |
| `nightly.yml` | 03:00 giờ Việt Nam và chạy tay | Gọi `test.yml` trên đầu `main`, không publish |
| `deploy.yml` | Chạy tay | Gọi `test.yml` (build một lần) → job `release` ở Environment `production` (có người duyệt) chạy `deploy/remote/release.sh`: preflight, migrate, up, smoke, promote, prune; lỗi thì tự khôi phục |
| `rollback.yml` | Chạy tay với SHA | `up` lại bản cũ còn trên server, không đụng database |
| `prune-packages.yml` | Chạy tay | Dọn package GHCR |

Action pin theo commit SHA; image được deploy theo digest.

## 13. Monitoring, logging, backup

- **Đã có:** log có cấu trúc gửi Seq kèm `traceId`; log container `json-file` (10 MB × 3); healthcheck.
- **Đã có code, chưa deploy (ADR-0049):** backup database và media hằng đêm lên R2 (restic, giữ 7 ngày), heartbeat, kiểm đĩa mỗi giờ; `backup-check.yml` khôi phục thử hằng tuần; `external-probe.yml` kiểm hạn domain và TLS; `/api/health/ready` cho uptime monitor; [runbook khôi phục](runbooks/restore.md).
- **Chưa có:** metrics/trace; lần diễn tập khôi phục đầu tiên.

## 14. SEO, performance và nội dung

- SEO: metadata theo ngôn ngữ, `hreflang`, Open Graph, sitemap, robots.
- Performance: Lighthouse ≥ 95 cho cả 4 hạng mục trên 7 trang; lần deploy 01/01/2027 đạt trung vị performance 99–100. `scripts/check-bundle-size.ps1` giới hạn JavaScript: trang web 150 KB, admin 250 KB và riêng PDF.js của màn Mẫu CV 550 KB (gzip, đếm cả `.mjs`).
- Nội dung: mỗi case study nêu bối cảnh, kiến trúc, trade-off và kết quả đo được.

## 15. Roadmap

Xem [roadmap.md](roadmap.md).
