# Guideline xây dựng Portfolio cá nhân – Senior Backend Dev

Cập nhật: 01/12/2026

## 1. Tổng quan

Quyết định chính: lấy giao diện của **Magic UI Portfolio** (dillionverma/portfolio) làm public site, nhưng thay file `resume.tsx` cứng bằng dữ liệu lấy từ **.NET API**. Admin site và dashboard thống kê chỉ mình bạn dùng, toàn bộ chạy bằng Docker trên một VPS Ubuntu, đứng sau Cloudflare và deploy bằng GitHub Actions.

**Phạm vi gồm 3 ứng dụng và 1 API:**

| Thành phần | Domain gợi ý | Ai dùng | Vai trò |
| --- | --- | --- | --- |
| Public site | `yourname.dev` | Mọi người | CV, blog, case study dự án, form liên hệ |
| Admin site | `admin.yourname.dev` | Chỉ bạn | Sửa profile, CRUD dự án, viết blog, xem tin nhắn |
| Dashboard | Nằm trong admin | Chỉ bạn | Lượt truy cập, nguồn traffic, bài đọc nhiều, lượt tải CV |
| .NET API | `api.yourname.dev` | Public site + admin | Nguồn dữ liệu duy nhất, auth, upload, tracking |

**Nguyên tắc thiết kế:**

- **Một nguồn dữ liệu:** mọi nội dung nằm trong PostgreSQL, sửa ở admin là public site cập nhật, không phải commit code.
- **Public nhanh như static:** public site render sẵn (ISR) và chỉ build lại trang khi bạn sửa nội dung, nên vẫn đạt Lighthouse 95+.
- **Admin không lộ ra Internet:** chặn ở tầng Cloudflare Access trước, rồi mới tới đăng nhập của API.
- **Không mở port trên VPS:** traffic vào qua Cloudflare Tunnel.
- **Bản thân dự án là một case study:** cách bạn thiết kế hệ thống này chính là bằng chứng năng lực Senior BE, nên hãy viết blog về nó.

## 2. Kiến trúc tổng thể

```mermaid
flowchart TB
    visitor["Người xem<br/>yourname.dev"]
    owner["Bạn (admin)<br/>admin · stats · logs · storage"]
    gha["GitHub Actions<br/>build → GHCR → deploy"]

    subgraph CF["Cloudflare"]
        waf["WAF · CDN · DNS<br/>Turnstile, rate limit"]
        access["Zero Trust Access<br/>chỉ admin · stats · logs · storage"]
        tunnel["Tunnel<br/>VPS không mở port"]
        r2["R2<br/>backup ngoài VPS"]
    end

    subgraph VPS["VPS Ubuntu · Docker Compose"]
        cfd["cloudflared"]
        web["web<br/>Next.js · ISR"]
        admin["admin<br/>Vite · Nginx :8080"]
        api["api<br/>.NET 10 API"]
        rustfs["RustFS<br/>S3 · media"]
        umami["Umami<br/>analytics"]
        seq["Seq<br/>logs"]
        db[("PostgreSQL 17<br/>portfolio DB · umami DB")]
    end

    visitor --> waf
    owner --> access
    waf --> access --> tunnel
    gha -- "deploy qua SSH (Access)" --> tunnel
    tunnel --> cfd
    cfd --> web & admin & api & rustfs & umami & seq
    web -- "SSR gọi API nội bộ" --> api
    api --> rustfs
    api --> db
    umami --> db
    rustfs -. "rclone sync hằng ngày" .-> r2
    db -. "pg_dump hằng ngày" .-> r2
```

Người xem và admin đều vào qua Cloudflare; riêng các hostname admin, stats, logs, storage phải qua Access trước. Tunnel đưa traffic thẳng tới container theo hostname, nên VPS không cần mở port 80/443.

**Luồng request chính:**

1. **Người xem mở trang:** Cloudflare trả bản cache nếu có; nếu không, `web` trả trang ISR đã render sẵn. Chỉ khi trang được revalidate, `web` mới gọi `api` qua mạng nội bộ Docker.
2. **Bạn sửa nội dung ở admin:** trình duyệt gọi `api.yourname.dev` (cookie đăng nhập) → `api` lưu vào PostgreSQL → gọi webhook revalidate của `web` → trang public cập nhật sau vài giây.
3. **Bạn deploy:** chạy tay `deploy.yml`; GitHub Actions build image, đẩy lên GHCR, SSH vào VPS chạy migration rồi khởi động lại các container.

## 3. Tech stack đề xuất

Stack chốt: Next.js + shadcn/ui ở frontend (public và admin dùng chung design system), .NET 10 LTS + PostgreSQL ở backend, Docker Compose trên Ubuntu, Cloudflare ở biên và GitHub Actions cho CI/CD. Máy dev là Windows.

| Tầng | Lựa chọn | Lý do | Thay thế |
| --- | --- | --- | --- |
| Public site | [dillionverma/portfolio](https://github.com/dillionverma/portfolio): Next.js, TypeScript, Tailwind, shadcn/ui, Magic UI | Template đã chốt; SEO tốt nhờ SSR/ISR | Bản Astro (Starfolio) |
| Admin UI | [satnaing/shadcn-admin](https://github.com/satnaing/shadcn-admin): Vite, React, TanStack Router, shadcn/ui | Cùng design system với public site, MIT, có sẵn sidebar, data table, dark mode | Refine, React-Admin |
| Data fetching (admin) | TanStack Query + client sinh từ OpenAPI (Orval hoặc Kiota) | Type-safe end-to-end từ C# sang TS | openapi-typescript |
| Form (admin) | React Hook Form + Zod | Chuẩn của shadcn/ui | — |
| Biểu đồ dashboard | shadcn/ui Charts (dựa trên Recharts) | Cùng style, đủ dùng | Tremor |
| Editor blog | MDXEditor hoặc Monaco + preview | Viết Markdown/MDX, chèn code block, Mermaid | TipTap |
| Backend | ASP.NET Core 10 Minimal API | LTS, nhanh, AOT-friendly | Controllers |
| ORM | EF Core 10 + Npgsql | Migration, LINQ | Dapper cho query thống kê nặng |
| Database | PostgreSQL 17 | JSONB, full-text search, ổn định | — |
| Cache | HybridCache (in-memory) | Đủ cho 1 VPS, không cần Redis | Redis khi scale |
| Media | RustFS 1.0 self-host (S3 API) | Thử thách công nghệ mới; S3 API chuẩn, Apache 2.0, có console web | Garage, Cloudflare R2 |
| Analytics | Umami self-hosted + tracking riêng trong API | Privacy-friendly, có API để kéo vào dashboard | Plausible CE, Cloudflare Web Analytics |
| Logging | Serilog → Seq | Tra log có cấu trúc, miễn phí cho 1 người | Grafana Loki |
| Container | Docker + Docker Compose | Đơn giản cho 1 VPS | Kamal, Coolify |
| Edge | Cloudflare DNS, Tunnel, Access, WAF, Turnstile, R2 (backup) | Bảo mật + CDN, gói Free đủ dùng | — |
| CI/CD | GitHub Actions + GHCR | Image registry miễn phí, cùng nơi với code | — |

**Cấu trúc monorepo:**

```
portfolio-platform/
├── apps/
│   ├── web/            # Next.js – fork từ dillionverma/portfolio
│   └── admin/          # Vite + React – fork từ shadcn-admin
├── src/
│   ├── Portfolio.Api/           # Minimal API, endpoints, DI
│   ├── Portfolio.Application/   # use cases, validators, DTOs
│   ├── Portfolio.Domain/        # entities, value objects
│   └── Portfolio.Infrastructure/# EF Core, S3 (RustFS), Umami client
├── tests/
│   ├── Portfolio.UnitTests/
│   └── Portfolio.IntegrationTests/  # Testcontainers + PostgreSQL + RustFS
├── deploy/
│   ├── docker-compose.yml
│   ├── docker-compose.e2e.yml
│   ├── web.Dockerfile · admin.Dockerfile · api.Dockerfile · migrator.Dockerfile
│   ├── admin/ (nginx.conf, 40-runtime-config.sh)
│   └── .env.example
├── docs/               # tài liệu dự án, ADR, đầu vào AI-DLC
├── scripts/verify.ps1
└── .github/workflows/
```

Monorepo giúp một PR có thể sửa cả API lẫn UI, và CI dùng path filter để chỉ build phần thay đổi.

**Tên repo GitHub:** khuyên đặt trùng domain, ví dụ `yourname.dev`. Recruiter nhìn vào profile GitHub là biết ngay đó là source của website, và tên này không lỗi thời khi đổi stack.

| Tên repo | Kiểu | Khi nào hợp |
| --- | --- | --- |
| `yourname.dev` | Trùng domain (khuyên dùng) | Mặc định tốt nhất, dễ nhận diện |
| `yourname-portfolio` | Mô tả rõ ràng | Khi chưa chốt domain |
| `folio-platform` | Nhấn mạnh tính "hệ thống" | Muốn khoe đây là platform có API, admin, CI/CD |
| `devfolio-dotnet` | Nhấn mạnh stack | Muốn repo xuất hiện khi người khác tìm ví dụ .NET + Next.js |
| `persona` | Tên thương hiệu ngắn | Thích codename gọn, dùng làm namespace C# (`Persona.Api`) |

Nên để repo **public** (README có ảnh chụp, sơ đồ kiến trúc, badge CI). Secrets luôn nằm trong GitHub Environments. Namespace C# theo tên repo, ví dụ `YourName.Portfolio.Api` hoặc `Persona.Api`.

## 4. Public site (Magic UI Portfolio)

Giữ nguyên giao diện của template, chỉ thay lớp dữ liệu: thay vì import `resume.tsx`, các trang gọi .NET API ở server side và được cache bằng ISR, chỉ làm mới khi admin sửa nội dung.

**Các bước tùy biến:**

1. Fork template vào `apps/web`, nâng lên bản Next.js mới nhất và bật `output: 'standalone'` trong `next.config`.
2. Giữ type của `resume.tsx` làm hợp đồng dữ liệu, tạo `lib/api.ts` với `getProfile()`, `getProjects()`, `getPosts()` trả về đúng shape đó. Component gần như không phải sửa.
3. Gọi API bằng `fetch(url, { next: { tags: ['projects'] } })`. Khi admin lưu thay đổi, API gọi webhook `POST /api/revalidate` (có secret) để chạy `revalidateTag('projects')`.
4. Blog: lưu MDX trong DB, render bằng `next-mdx-remote` + `rehype-pretty-code` (Shiki). Mermaid render ở client.
5. Thêm script Umami và gửi event riêng (tải CV, click GitHub, gửi form liên hệ).
6. Form liên hệ có Cloudflare Turnstile, gửi về API.

| Route | Nội dung | Rendering |
| --- | --- | --- |
| `/` | Hero, giới thiệu, kinh nghiệm, kỹ năng, dự án nổi bật, bài viết mới | ISR theo tag |
| `/projects` | Danh sách case study, lọc theo tag | ISR |
| `/projects/[slug]` | Case study: bối cảnh, quy mô, kiến trúc, trade-off, kết quả | ISR |
| `/blog` | Danh sách bài, tag, tìm kiếm | ISR |
| `/blog/[slug]` | Bài viết MDX, mục lục, thời gian đọc | ISR |
| `/cv` | CV đầy đủ, nút tải PDF | ISR |
| `/contact` | Form liên hệ + Turnstile | Static + client |
| `/rss.xml`, `/sitemap.xml`, `/robots.txt` | SEO; sitemap chỉ có Privacy ở ngôn ngữ đã xuất bản | Route handler |
| `/api/public/media/[file]` | Ảnh gốc của thư viện cho bộ thu nhỏ ảnh (chỉ cho `/_next/image`) | Route handler |

**Mẹo:** sinh PDF CV ngay trong API (QuestPDF) từ cùng dữ liệu, nên CV web và PDF không bao giờ lệch nhau. Nếu API tạm lỗi, ISR vẫn phục vụ bản cache cuối cùng.

## 5. Admin site

Admin là SPA build từ shadcn-admin, xuất file tĩnh và phục vụ bằng Nginx (unprivileged, cổng 8080) trong container. Admin không cần SEO nên không cần Next.js.

| Module | Tính năng |
| --- | --- |
| Dashboard | Lượt truy cập, top trang, top bài viết, nguồn traffic, quốc gia, thiết bị, lượt tải CV (mục 8) |
| Profile | Tên, headline, avatar, giới thiệu, link mạng xã hội, trạng thái "Open to work" |
| Kinh nghiệm & học vấn | CRUD, kéo thả sắp xếp, ẩn/hiện từng mục |
| Kỹ năng | Nhóm theo loại (ngôn ngữ, database, messaging, cloud/DevOps), mức độ |
| Dự án | CRUD case study, tag, ảnh, link GitHub/demo, nổi bật, nháp/xuất bản |
| Blog | Editor MDX có preview, tag, ảnh bìa, SEO title/description, lịch xuất bản |
| Media | Upload ảnh lên RustFS, thư viện ảnh, copy URL |
| Tin nhắn | Inbox form liên hệ, đánh dấu đã đọc, xóa spam |
| Cài đặt | SEO mặc định, ảnh OG, analytics, bật/tắt mục trên trang chủ |

**Lưu ý triển khai:**

- Xóa trang demo không cần (chats, apps, users), giữ layout, sidebar, data table, form, chart.
- Bỏ phần Clerk có sẵn; auth dùng API của bạn (mục 9).
- Sinh client TypeScript từ OpenAPI mỗi khi build, đổi DTO bên C# là TypeScript báo lỗi ngay.
- Mỗi lần lưu thành công, API tự gọi revalidate public site.

## 5.1 Test và Docker image cho UI (web + admin)

Cả hai app UI có ba tầng test chạy trong workflow chạy tay `test.yml`, và E2E chạy trên **chính Docker image sẽ deploy**.

| Tầng | Công cụ | Test gì | Khi nào chạy |
| --- | --- | --- | --- |
| Unit / component | Vitest + React Testing Library | `lib/`, mapping dữ liệu API, Zod schema, component có logic | PR (`ci.yml`) và `test.yml` |
| Mock API | MSW | Giả lập .NET API cho component test và dev | Dùng chung |
| E2E | Playwright | Public: trang chủ, dự án, blog, liên hệ. Admin: đăng nhập, CRUD, viết bài, upload | Chạy tay qua `test.yml`, trên Docker Compose |
| Accessibility | `@axe-core/playwright` | Lỗi a11y nghiêm trọng | Cùng E2E |
| Visual regression | Playwright `toHaveScreenshot()` (`web-visual.spec.ts`, ADR-0046) | Các trang công khai và footer, sáng/tối, EN/VI, rộng 390 và 1440 | Cùng E2E |
| Contract | Client sinh từ OpenAPI | Sinh lại client; `git diff` khác hoặc `tsc` lỗi là DTO lệch | PR (`ci.yml`) và `test.yml` |
| Performance | Lighthouse CI | Không tụt ngưỡng (mục 14) | `test.yml`, job `lighthouse` riêng; chưa chặn publish (ADR-0047) |

**Nguyên tắc:** không chạy theo coverage 100%; E2E dùng dữ liệu seed cố định; form liên hệ trong test dùng Turnstile test key; admin E2E dùng tài khoản seed và `storageState` của Playwright; môi trường test không có Cloudflare Access.

```
apps/
├── web/   src/**/*.test.tsx · e2e/
├── admin/ src/**/*.test.tsx · e2e/
└── test-utils/   # MSW handlers, fixtures
deploy/docker-compose.e2e.yml   # web + admin + api + db + rustfs, có seed
```

### Docker image cho `web` (Next.js)

Đặt `outputFileTracingRoot` trỏ về gốc repo trong `next.config`, thêm `sharp` vào dependency.

```dockerfile
# deploy/web.Dockerfile
# syntax=docker/dockerfile:1
FROM node:24-alpine AS base
RUN corepack enable
WORKDIR /repo

FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/web/package.json apps/web/
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter web...

FROM deps AS build
COPY apps/web apps/web
ARG NEXT_PUBLIC_UMAMI_WEBSITE_ID
ARG NEXT_PUBLIC_TURNSTILE_SITE_KEY
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter web build

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /repo/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /repo/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "apps/web/server.js"]
```

- `NEXT_PUBLIC_*` nhúng lúc build (chỉ giá trị công khai); URL nội bộ API (`http://api:8080`) và secret revalidate là biến runtime.
- Thêm route `/api/health`. Cache ISR mất khi redeploy, không cần volume.

### Docker image cho `admin` (Vite SPA)

Runtime config: container sinh `/config.js` lúc khởi động, một image dùng cho mọi môi trường.

```dockerfile
# deploy/admin.Dockerfile
# syntax=docker/dockerfile:1
FROM node:24-alpine AS build
RUN corepack enable
WORKDIR /repo
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/admin/package.json apps/admin/
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter admin...
COPY apps/admin apps/admin
RUN pnpm --filter admin build

FROM nginxinc/nginx-unprivileged:mainline-alpine@sha256:<digest>
COPY deploy/admin/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chmod=755 deploy/admin/40-runtime-config.sh /docker-entrypoint.d/
COPY --from=build --chown=101:101 /repo/apps/admin/dist /usr/share/nginx/html
EXPOSE 8080
```

```sh
#!/bin/sh
# deploy/admin/40-runtime-config.sh — chạy mỗi lần container khởi động (file phải là LF)
set -eu
cat > /usr/share/nginx/html/config.js <<EOF
window.__CONFIG__ = { apiUrl: "${API_URL}", umamiWebsiteId: "${UMAMI_WEBSITE_ID:-}" };
EOF
```

```nginx
# deploy/admin/nginx.conf
server {
  listen 8080;
  root /usr/share/nginx/html;
  location /assets/ {
    add_header Cache-Control "public, max-age=31536000, immutable";
    try_files $uri =404;
  }
  location = /config.js { add_header Cache-Control "no-store"; }
  location = /healthz   { access_log off; return 200 "ok"; }
  location / {
    add_header Cache-Control "no-cache";
    try_files $uri /index.html;
  }
}
```

`index.html` nạp `<script src="/config.js"></script>` trước bundle; file chỉ chứa giá trị công khai.

**Quy ước chung:** build context là gốc repo + `.dockerignore`; ghim base image theo digest, Dependabot cập nhật, Trivy quét; Compose đặt `read_only: true` + `tmpfs` (`/tmp`, admin thêm `/var/cache/nginx`, web thêm `/app/apps/web/.next/cache`); route Tunnel admin trỏ `http://admin:8080`.

## 6. Backend .NET API

ASP.NET Core 10 Minimal API, Clean Architecture rút gọn (4 project): `/api/public/*` chỉ đọc, cache mạnh; `/api/admin/*` yêu cầu đăng nhập.

| Nhóm | Endpoint | Auth | Ghi chú |
| --- | --- | --- | --- |
| Public | `GET /api/public/profile` | Không | Profile, kinh nghiệm, kỹ năng gộp một response |
| Public | `GET /api/public/projects`, `/projects/{slug}` | Không | Chỉ bản đã xuất bản |
| Public | `GET /api/public/posts`, `/posts/{slug}` | Không | Phân trang, lọc tag |
| Public | `GET /api/public/cv.pdf` | Không | QuestPDF, cache output, ghi nhận lượt tải |
| Public | `POST /api/public/contact` | Turnstile | Rate limit 5 lần/giờ/IP |
| Public | `POST /api/public/events` | Không | Event tùy chỉnh (nếu không dùng Umami) |
| Admin | `POST /api/auth/login`, `/logout`, `/2fa` | — | Cookie HttpOnly, lockout |
| Admin | `CRUD /api/admin/profile, experiences, skills, projects, posts` | Có | Sau khi lưu gọi revalidate |
| Admin | `POST /api/admin/media` (hoặc cấp presigned URL) | Có | Upload lên RustFS |
| Admin | `GET /api/admin/messages` | Có | Inbox liên hệ |
| Admin | `GET /api/admin/stats/*` | Có | Gộp Umami API + DB |
| Hệ thống | `GET /health/live`, `/health/ready` | Nội bộ | Healthcheck, uptime |

| Mục đích | Package |
| --- | --- |
| ORM | `Npgsql.EntityFrameworkCore.PostgreSQL`, `EFCore.NamingConventions` |
| Auth (1 user, 2FA, lockout) | ASP.NET Core Identity với cookie |
| OpenAPI + UI | `Microsoft.AspNetCore.OpenApi` + `Scalar.AspNetCore` |
| Validation | `FluentValidation` |
| Logging | `Serilog.AspNetCore` + `Serilog.Sinks.Seq` |
| Cache | `Microsoft.Extensions.Caching.Hybrid` + Output Caching |
| PDF | `QuestPDF` (Community license) |
| Object storage | `AWSSDK.S3` (RustFS tương thích S3) |
| Ảnh | `SixLabors.ImageSharp` (resize, WebP) |
| Health checks | `AspNetCore.HealthChecks.NpgSql` |
| Test | xUnit, `Testcontainers.PostgreSql`, `Microsoft.AspNetCore.Mvc.Testing` |

Bật sẵn: Rate Limiting, Output Caching, ProblemDetails, `ForwardedHeaders` (IP thật từ `CF-Connecting-IP`), CORS chỉ cho origin `admin.yourname.dev`.

```csharp
var admin = app.MapGroup("/api/admin")
    .RequireAuthorization()
    .RequireRateLimiting("admin");

admin.MapPut("/projects/{id:guid}", UpdateProject.Handle)
    .AddEndpointFilter<ValidationFilter<UpdateProjectRequest>>();

// Trong handler: lưu DB → gọi revalidate
await revalidator.RevalidateAsync("projects", ct);
```

Thể hiện trình độ Senior: integration test bằng Testcontainers, migration rõ ràng, log có cấu trúc, ADR cho mỗi lựa chọn lớn trong `docs/adr`.

## 7. Database & lưu trữ

Một PostgreSQL chứa toàn bộ nội dung; ảnh và file nằm trên RustFS self-host, có bản sao sang Cloudflare R2; Umami dùng database riêng trong cùng instance.

| Bảng | Cột quan trọng | Ghi chú |
| --- | --- | --- |
| `profiles` | name, headline, summary, avatar_url, socials (jsonb), open_to_work | 1 dòng |
| `experiences` | company, role, start_date, end_date, description, sort_order, is_visible | |
| `educations` | school, degree, start_date, end_date, sort_order | |
| `skills` | name, category, level, sort_order | |
| `projects` | slug, title, summary, content_mdx, cover_url, repo_url, demo_url, is_featured, status, published_at | Case study |
| `posts` | slug, title, excerpt, content_mdx, cover_url, status, published_at, seo (jsonb), search_vector | Full-text `tsvector` |
| `tags`, `project_tags`, `post_tags` | | Nhiều-nhiều |
| `media` | key, url, mime, size, alt | File trên RustFS (bucket media) |
| `contact_messages` | name, email, message, ip_hash, is_read, created_at | Hash IP |
| `events` | type, path, referrer, country, created_at | Chỉ khi tự tracking |
| `settings` | key, value (jsonb) | Cấu hình site |

**Quy ước:** khóa chính `Guid` v7; `created_at`/`updated_at` qua interceptor EF Core; soft delete cho `posts`, `projects`; tên cột snake_case. **Redis:** chưa cần (HybridCache in-memory; thêm Redis làm L2 khi scale, không sửa code).

### Object storage: RustFS

Media lưu trên **RustFS** self-host (S3 API); R2 chỉ giữ bản sao. Lý do: thử thách công nghệ mới (RustFS 1.0 GA 09/2026, Apache 2.0, có console). MinIO community đã bị archive năm 2026, không còn bản vá — không dùng.

**Rủi ro và lối thoát:** RustFS còn mới. API dùng S3 chuẩn nên có thể chuyển sang Garage hoặc R2 bằng cách đổi endpoint + `rclone sync`. Bản sao R2 là bắt buộc.

| Hạng mục | Cấu hình |
| --- | --- |
| Container | `rustfs/rustfs:<tag 1.x cụ thể>`, `command: /data`, volume `rustfsdata:/data`, không publish port |
| Cổng nội bộ | S3 API `rustfs:9000`, console `rustfs:9001` (`/rustfs/console/`) |
| Root credential | `RUSTFS_ACCESS_KEY` / `RUSTFS_SECRET_KEY` trong `.env.rustfs` (600); **bắt buộc đổi** mặc định `rustfsadmin` |
| Bucket | `media`: anonymous read qua bucket policy; ghi chỉ bằng key của API |
| Access key cho API | User riêng, policy chỉ Get/Put/Delete/ListBucket trên `media`; không dùng root key |
| Public URL | Tunnel `cdn.yourname.dev` → `http://rustfs:9000`; URL `https://cdn.yourname.dev/media/<key>`; Cache Rule cache mạnh |
| Console | Tunnel `storage.yourname.dev` → `http://rustfs:9001`, sau Cloudflare Access |
| Backup | Cron hằng ngày `rclone sync rustfs:media r2:media-backup` (container `rclone/rclone`) |

```csharp
services.AddSingleton<IAmazonS3>(_ => new AmazonS3Client(
    new BasicAWSCredentials(opts.AccessKey, opts.SecretKey),
    new AmazonS3Config
    {
        ServiceURL = "http://rustfs:9000",
        ForcePathStyle = true,
        AuthenticationRegion = "us-east-1",
        // SDK mới mặc định gửi checksum CRC; storage S3-compatible có thể không hỗ trợ
        RequestChecksumCalculation = RequestChecksumCalculation.WHEN_REQUIRED,
        ResponseChecksumValidation = ResponseChecksumValidation.WHEN_REQUIRED,
    }));
```

**Quy ước file:** key `projects/<guid>.<ext>`, `posts/<guid>.<ext>`; metadata vào bảng `media`; giới hạn loại/dung lượng; resize + WebP trước upload; upload từ admin dùng presigned URL ngắn hạn. Integration test dùng Testcontainers với image RustFS cùng tag production.

## 8. Analytics & dashboard

Dùng **Umami self-hosted** thu thập lượt truy cập; API kéo số liệu từ Umami API + DB để hiển thị trong dashboard admin.

| Phương án | Ưu | Nhược | Kết luận |
| --- | --- | --- | --- |
| Umami self-hosted | Nhẹ, không cookie, PostgreSQL, có API + custom event | Thêm 1 container | **Chọn** |
| Plausible CE | Đẹp, nhiều tính năng | Cần ClickHouse, tốn RAM | Nếu VPS dư |
| Cloudflare Web Analytics | Miễn phí | Ít chi tiết | Bật để đối chiếu |
| Tự build trong .NET | Toàn quyền | Tốn công, lọc bot | Làm sau |
| Google Analytics | Mạnh | Nặng, cookie banner | Không khuyên |

Chỉ số: traffic (views, unique, time on page, bounce), nội dung (top bài/case study), nguồn (referrer, UTM), người xem (quốc gia, thiết bị), chuyển đổi (tải CV, click GitHub/LinkedIn, form), hệ thống (uptime, latency).

**Mẹo:** gửi CV kèm link UTM riêng từng công ty (`?utm_source=cv&utm_campaign=company-x`) để biết công ty nào đã mở portfolio. Umami ở `stats.yourname.dev` sau Access; chỉ tracking public (hoặc proxy script qua domain chính bằng Next.js rewrites — khuyên dùng), đổi tên file script để tránh ad-blocker.

## 9. Bảo mật

Admin được bảo vệ hai lớp: Cloudflare Access ở biên, rồi API yêu cầu đăng nhập có 2FA.

| Lớp | Biện pháp |
| --- | --- |
| Biên (Cloudflare) | Access cho `admin.*`, `stats.*`, `logs.*`, `storage.*` chỉ email của bạn; WAF managed rules; rate limiting `/api/public/contact`, `/api/auth/*`; Bot Fight Mode; Turnstile |
| Mạng (VPS) | Không mở 80/443, vào qua Tunnel; UFW chỉ SSH (LIMIT); Postgres, Seq, RustFS không publish port |
| Ứng dụng | Identity: hash, lockout 5 lần, TOTP 2FA; cookie `HttpOnly`, `Secure`, `SameSite=Strict`; antiforgery; CORS chỉ origin admin; FluentValidation |
| Dữ liệu | Hash IP; backup mã hóa; quyền DB tối thiểu |
| Secrets | GitHub Environments + `.env` quyền 600; secret scanning + push protection |
| Phụ thuộc | Dependabot (NuGet, npm, Docker, Actions); CodeQL hằng tuần; Trivy |
| HTTP headers | CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy` |

Kiểm tra định kỳ: securityheaders.com, SSL Labs, mở admin ở cửa sổ ẩn danh.

## 10. Hạ tầng VPS Ubuntu

VPS tối thiểu 2 vCPU / 4 GB RAM / 40 GB SSD, chạy Docker Compose. `cloudflared` định tuyến theo hostname tới container, không cần reverse proxy công khai. (Trạng thái thực tế VPS hiện tại: xem `02-runbook-cloudflare-vps.md`.)

1. User `deploy` có sudo; `PermitRootLogin no`, `PasswordAuthentication no`.
2. UFW: deny incoming, chỉ `limit OpenSSH`.
3. `fail2ban`, `unattended-upgrades`.
4. Docker Engine + Compose plugin từ repo chính thức; `deploy` vào group `docker`.
5. Timezone, swap 2 GB.
6. `/opt/portfolio` chứa `docker-compose.yml` và `.env` (600).

```yaml
services:
  web:
    image: ghcr.io/<owner>/portfolio-platform-web:${TAG}
    env_file: .env
    read_only: true
    tmpfs: [/tmp, /app/apps/web/.next/cache]
    restart: unless-stopped
  admin:
    image: ghcr.io/<owner>/portfolio-platform-admin:${TAG}
    environment: [API_URL=https://api.yourname.dev]
    read_only: true
    tmpfs: [/tmp, /var/cache/nginx]
    restart: unless-stopped
  api:
    image: ghcr.io/<owner>/portfolio-platform-api:${TAG}
    env_file: .env
    depends_on:
      db: { condition: service_healthy }
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8080/health/ready"]
    restart: unless-stopped
  migrator:
    image: ghcr.io/<owner>/portfolio-platform-migrator:${TAG}
    profiles: ["migrate"]
  db:
    image: postgres:17
    volumes: [pgdata:/var/lib/postgresql/data]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
    restart: unless-stopped
  umami:
    image: ghcr.io/umami-software/umami:postgresql-latest   # ghim version cụ thể
    restart: unless-stopped
  seq:
    image: datalust/seq
    volumes: [seqdata:/data]
    restart: unless-stopped
  rustfs:
    image: rustfs/rustfs:latest   # ghim tag 1.x cụ thể
    command: /data
    env_file: .env.rustfs
    volumes: [rustfsdata:/data]
    restart: unless-stopped
  cloudflared:
    image: cloudflare/cloudflared
    command: tunnel run
    environment: [TUNNEL_TOKEN=${TUNNEL_TOKEN}]
    restart: unless-stopped
volumes: { pgdata: {}, seqdata: {}, rustfsdata: {} }
```

Không service nào khai báo `ports`. **Lưu ý:** Docker publish port sẽ bỏ qua UFW — không publish, hoặc chỉ bind `127.0.0.1`. Ghim tag image cụ thể khi chạy thật.

> Lưu ý chuyển tiếp: trên VPS hiện tại `cloudflared` đang chạy dạng systemd service (không phải container) và tunnel `vps-portfolio` đang phục vụ Odoo + site cũ qua Nginx host. Khi đưa portfolio lên, có thể giữ service host và thêm route trỏ `http://localhost:<port bind 127.0.0.1>` của từng container, hoặc chuyển hẳn sang container `cloudflared` dùng cùng token.

## 11. Cloudflare

| Dịch vụ | Cấu hình |
| --- | --- |
| Domain & DNS | Hostname trỏ vào Tunnel (CNAME `<id>.cfargotunnel.com`); không A record lộ IP |
| Tunnel | `yourname.dev` → `http://web:3000`, `admin.` → `http://admin:8080`, `api.` → `http://api:8080`, `stats.` → `http://umami:3000`, `logs.` → `http://seq:80`, `cdn.` → `http://rustfs:9000`, `storage.` → `http://rustfs:9001` |
| SSL/TLS | Full; Always Use HTTPS, HSTS, TLS ≥ 1.2 |
| Zero Trust Access | App cho `admin.*`, `stats.*`, `logs.*`, `storage.*`: Include Emails = email của bạn (GitHub hoặc OTP). Bypass cho đường dẫn tracking Umami nếu không proxy qua domain chính |
| WAF | Managed Rules; custom rule cho `/api/auth/*` nếu cần |
| Rate limiting | `POST /api/public/contact`, `/api/auth/login` theo IP |
| Turnstile | Form liên hệ |
| Cache rules | Cache `/_next/static/*`, ảnh, `cdn.`; không cache `/api/*`, admin |
| R2 (backup) | Bucket `backups` (pg_dump) và `media-backup` (rclone sync từ RustFS) |
| Email Routing | `contact@yourname.dev` → Gmail |
| Web Analytics | Đối chiếu với Umami |

API phải đọc `CF-Connecting-IP` để lấy IP thật.

## 12. CI/CD với GitHub Actions

PR vào `main` chạy tự động build, format, lint, typecheck và các test đơn vị, tích hợp, UI (từ 19/12/2026; trước đó PR không chạy test). Test stack đầy đủ (`test.yml`, gồm E2E, axe, Lighthouse) chạy trước mỗi deploy và hằng đêm (`nightly.yml`); deploy (`deploy.yml`) chạy tay; deploy mặc định gọi `test.yml` trước, build image tag commit SHA, SSH vào VPS chạy migration và `docker compose up -d`. Rollback là deploy lại SHA cũ.

```mermaid
flowchart TB
    subgraph CI["Pull request vào main · ci.yml (tự động)"]
        pr["PR mở/cập nhật<br/>path filter"] --> be["Backend .NET<br/>build · format · dotnet test"] & web["Web<br/>lint · typecheck · Vitest"] & adm["Admin<br/>lint · typecheck · Vitest"]
        be & web & adm --> merge["Cho phép merge<br/>ci-gate xanh"]
    end
    subgraph TEST["Chạy tay · test.yml"]
        tt["workflow_dispatch<br/>hoặc deploy.yml gọi"] --> tbe["Test backend<br/>xUnit · Testcontainers"] & tui["Test UI<br/>Vitest · MSW"] & tc["Contract<br/>OpenAPI diff"]
        tbe & tui & tc --> img["Build 5 image + Trivy"] --> e2e["E2E Playwright<br/>axe · screenshot"] --> lh["Lighthouse (job riêng)"] --> rep["Báo cáo artifact"]
    end
    subgraph DEP["Chạy tay · deploy.yml"]
        d0["Chọn ref · duyệt env"] --> d1["test.yml: build, quét,<br/>test (bỏ nếu skip_tests)"] --> d2["Đẩy đúng ảnh đó lên GHCR<br/>tag = SHA"] --> d3["release.sh<br/>SSH qua Access · migrator · up -d"] --> smoke{"Smoke test?"}
        smoke -- xanh --> live["Live"]
        smoke -- lỗi --> rb["Rollback SHA trước"]
    end
```

| File | Trigger | Việc làm |
| --- | --- | --- |
| `ci.yml` | Tự động: PR vào `main` | Path filter → `dotnet build`, `dotnet format`, `dotnet test` (đơn vị + tích hợp); `pnpm lint`, `typecheck`, Vitest web/admin; contract; quét secret. Required check: `ci-gate` |
| `nightly.yml` | Hằng đêm (03:00 giờ Việt Nam) và chạy tay | Gọi `test.yml` trên đầu `main`, không publish |
| `test.yml` | `workflow_dispatch` / `workflow_call` | `dotnet test`, Vitest, contract, build 5 image (web, admin, api, migrator, tools) + Trivy, Playwright E2E trên `docker-compose.e2e.yml`, artifact; đẩy ảnh khi được gọi với `publish`. Lighthouse ở job riêng (ADR-0047) |
| `deploy.yml` | Chạy tay trên `main`, input `ref`, `mode`, `skip_tests` | Gọi `test.yml` (build và đẩy ảnh một lần) → job `release` ở Environment `production` chạy `release.sh`: migrate, up, smoke test, promote, prune; lỗi thì tự khôi phục |
| `rollback.yml` | Chạy tay với SHA | `release.sh` pull và `up` lại bản cũ, không đụng database |
| `codeql.yml` | Hằng tuần | CodeQL C# + TS |
| `backup-check.yml` | Hằng tuần | Restore backup mới nhất vào Postgres tạm |

```yaml
# ci.yml
on:
  pull_request:
    branches: [main]

# test.yml
on:
  workflow_dispatch:
  workflow_call:

# deploy.yml
on:
  workflow_dispatch:
    inputs:
      ref: { description: Branch hoặc SHA cần deploy, default: main }
      skip_tests: { description: Bỏ qua test.yml (chỉ hotfix), type: boolean, default: false }
jobs:
  test:
    if: ${{ !inputs.skip_tests }}
    uses: ./.github/workflows/test.yml
  build:
    needs: test
    if: ${{ !cancelled() && (needs.test.result == 'success' || needs.test.result == 'skipped') }}
    strategy:
      matrix: { app: [web, admin, api, migrator] }
    steps:
      - uses: actions/checkout@v4
        with: { ref: ${{ inputs.ref }} }
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with: { registry: ghcr.io, username: ${{ github.actor }}, password: ${{ secrets.GITHUB_TOKEN }} }
      - uses: docker/build-push-action@v6
        with:
          file: deploy/${{ matrix.app }}.Dockerfile
          push: true
          tags: ghcr.io/${{ github.repository }}-${{ matrix.app }}:${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
  deploy:
    needs: build
    environment: production
    steps:
      - name: Deploy over SSH
        run: |
          ssh deploy@$HOST "cd /opt/portfolio && export TAG=${{ github.sha }} \
            && docker compose pull \
            && docker compose --profile migrate run --rm migrator \
            && docker compose up -d"
```

**Trình tự deploy:** Buildx + cache `gha` → push GHCR (SHA + `latest`) → SSH user `deploy` (nếu đóng port 22: `cloudflared access ssh` + Access Service Token) → `pull`, `migrator` (EF Core migration bundle), `up -d` → smoke test `/health/ready` + trang chủ, lỗi thì rollback → `docker image prune -f`.

**Lưu ý SSH từ CI với UFW LIMIT:** không dùng `ssh-keyscan` trong pipeline (nhiều kết nối liên tiếp sẽ bị LIMIT chặn); lưu host key cố định trong secret `SSH_KNOWN_HOSTS` và dùng `ControlMaster` (chi tiết trong runbook).

**Đánh đổi:** test không chạy mỗi PR nên lỗi có thể nằm trên `main` tới lần chạy `test.yml` kế tiếp; giữ `skip_tests: false`, chạy `test.yml` trước khi merge PR lớn. Thêm: branch protection, Conventional Commits, Release Please, Dependabot, pin action theo SHA.

## 13. Monitoring, logging, backup

| Hạng mục | Công cụ | Cấu hình |
| --- | --- | --- |
| Uptime | UptimeRobot / Better Stack (free) — **ngoài VPS** | Trang chủ + `/health/ready` mỗi 5 phút |
| Log ứng dụng | Serilog → Seq | `TraceId`, giữ 30 ngày, cảnh báo 5xx |
| Log container | `json-file` driver | `max-size: 10m`, `max-file: 3` |
| Tài nguyên | `docker stats`, Netdata (tùy chọn) | Cảnh báo RAM/đĩa > 85% |
| Lỗi frontend | Sentry (free) | Source map |
| Backup DB | `pg_dump` hằng ngày → nén, mã hóa (age) → R2 | 7 ngày, 4 tuần, 6 tháng (R2 lifecycle) |
| Backup media | rclone sync RustFS → R2 | Hằng ngày |
| Snapshot VPS | Nhà cung cấp | Hằng tuần |
| Kiểm tra restore | `backup-check.yml` | Đếm dòng các bảng chính |

## 14. SEO, performance và nội dung

Mục tiêu: Lighthouse ≥ 95, tên bạn đứng đầu Google, mỗi case study chứng minh năng lực bằng con số.

- SEO: Metadata API, OG image `next/og`, JSON-LD (`Person`, `BlogPosting`, `BreadcrumbList`), sitemap, robots, RSS, Search Console; song ngữ (tùy chọn) với `next-intl` + `hreflang`.
- Performance: ISR, `next/image` (+ `sharp`), `next/font`, tôn trọng `prefers-reduced-motion`, Lighthouse CI.

| Loại | Nội dung |
| --- | --- |
| Case study | Bối cảnh → quy mô (RPS, data, user) → sơ đồ (Mermaid) → quyết định & trade-off → kết quả đo được |
| Blog hệ thống | System design, tuning EF Core/PostgreSQL, messaging, concurrency, idempotency |
| Blog thực chiến | Postmortem, migration hệ thống cũ, tối ưu chi phí |
| Meta | "Xây portfolio như hệ thống production": kiến trúc, CI/CD, Tunnel, analytics, AI-DLC |
| CV | Thành tựu có số liệu; nút tải PDF ở đầu trang |

## 15. Roadmap (theo guideline gốc)

1. **MVP tĩnh** — fork template, `resume.tsx`, deploy Docker qua Tunnel. Gate: site online với domain thật.
2. **Backend và dữ liệu** — .NET API, PostgreSQL, ISR + revalidate. Gate: không còn dữ liệu cứng.
3. **Admin** — shadcn-admin, Identity 2FA, Access, CRUD, upload RustFS. Gate: sửa nội dung không cần commit.
4. **Analytics và dashboard** — Umami, event, UTM, dashboard. Gate: có số liệu thật.
5. **Vận hành và nội dung** — monitoring, backup, hardening, SEO, Lighthouse CI, 3 case study + 2 bài blog.

> Roadmap này đã được thay bằng các Unit trong [roadmap.md](roadmap.md) (nội dung tương đương, chia mịn hơn).

## Nguồn

- [dillionverma/portfolio](https://github.com/dillionverma/portfolio)
- [satnaing/shadcn-admin](https://github.com/satnaing/shadcn-admin)
- [13 Best Next.js Portfolio Templates 2026 – AdminLTE](https://adminlte.io/blog/nextjs-portfolio-templates/)
- [RustFS](https://github.com/rustfs/rustfs) · [Garage](https://garagehq.deuxfleurs.fr/)
- [Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/)
