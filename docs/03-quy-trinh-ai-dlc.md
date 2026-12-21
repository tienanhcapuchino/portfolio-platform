# Quy trình AI-DLC cho dự án Portfolio

> **Lưu trữ.** Từ 21/12/2026 dự án dùng quy trình gọn: [workflow.vi.md](workflow.vi.md) (tiếng Anh: [workflow.md](workflow.md)). Tài liệu này mô tả quy trình AI-DLC đầy đủ đã dùng từ 02 đến 19/12/2026; bản ghi `aidlc/` của giai đoạn đó nằm ở tag git `aidlc-archive-2026-12`.

Cập nhật: 01/12/2026

## 1. Tổng quan

Dự án chạy trọn vòng AI-DLC với bộ công cụ mã nguồn mở `awslabs/aidlc-workflows` trên **Claude Code** (máy dev Windows), plan **`feature`** (đủ 5 phase). AI lập kế hoạch, đặt câu hỏi và sinh artifact; bạn trả lời, duyệt ở mỗi gate, giữ mọi quyết định quan trọng.

**Ý tưởng cốt lõi** (AWS, 2025): AI điều phối cả vòng đời. Mỗi hoạt động lặp một nhịp: AI lập kế hoạch → hỏi làm rõ → chỉ thực hiện sau khi người duyệt. Sprint thay bằng **bolt** (giờ/ngày), epic thay bằng **Unit of Work**. Kế hoạch, yêu cầu, thiết kế lưu thành file trong repo.

| Phase | Mục đích | Kết quả cho portfolio |
| --- | --- | --- |
| 0. Initialization | Tạo bản ghi, nhận diện workspace (tự động) | `aidlc/spaces/default/intents/<ngày>-portfolio/` |
| 1. Ideation (1.1–1.7) | Ý định, phạm vi, ràng buộc, wireframe | Intent statement, scope, wireframe |
| 2. Inception (2.2–2.9) | Yêu cầu, story, domain, Unit, hợp đồng API, bolt | `requirements.md`, `stories.md`, ADR, DAG Unit, `bolt-plan.md` |
| 3. Construction (3.1–3.7) | Thiết kế + sinh code theo Unit, build/test, CI | Code, test, `ci.yml`, `test.yml` |
| 4. Operation (4.1–4.7) | Deploy, môi trường, giám sát, sự cố, hiệu năng, phản hồi | `deploy.yml`, runbook, Seq/Uptime, Lighthouse |

Giữa các phase có **verification gate** (truy vết yêu cầu → story → Unit). Mỗi stage kết thúc bằng **approval gate** (Approve / Request Changes).

| Plan | Số stage | Phù hợp khi |
| --- | --- | --- |
| `feature` (**chọn**) | 29 | Đủ vòng đời, độ sâu thực tế, có Operation |
| `enterprise` | 33 | Thêm agent review chéo ở mọi stage; nặng cho 1 người |
| `mvp` | 19 | Chỉ cần bản chạy được, bỏ Operation |

Guideline kỹ thuật (`01-guideline-ky-thuat.md`) và runbook VPS/Cloudflare (ở repo private `portfolio-runbook`, không trong repo này) là **đầu vào**: AI đọc ở Inception và đề xuất ADR, Unit, thiết kế khớp các quyết định đó.

## 2. Bước chuẩn bị (máy dev Windows)

AI-DLC chạy trên **máy dev Windows** cùng Claude Code; VPS Linux chỉ nhận bản deploy từ GitHub Actions, không cài AI-DLC.

**Cần có trước:** Git for Windows (Claude Code dùng Git Bash), Claude Code đã đăng nhập, Docker Desktop (WSL 2), .NET 10 SDK, Node.js LTS + pnpm (`corepack enable`), PowerShell 7 (`pwsh`).

Mở **PowerShell thường** (không Run as administrator):

```powershell
irm https://github.com/awslabs/aidlc-workflows/releases/latest/download/install.ps1 | iex
aidlc version

git clone git@github.com:<owner>/portfolio-platform.git
cd portfolio-platform
aidlc config            # "Yes, use recommended defaults"
aidlc doctor            # 0 problems là được

git add .claude aidlc .gitignore .mcp.json aidlc.settings.json
git commit -m "chore: set up AI-DLC"
```

- Đóng hẳn và mở lại terminal/VS Code sau khi cài (PATH mới).
- Nếu hook không tìm thấy `aidlc`, khởi động Claude Code từ terminal (`claude`).

**`.gitattributes`** (commit đầu tiên — tránh CRLF làm hỏng script/Dockerfile trên Linux):

```gitattributes
* text=auto eol=lf
*.ps1 text eol=crlf
*.png binary
*.jpg binary
*.webp binary
*.pdf binary
```

**Tùy biến vì không dùng AWS:**

- Khi Claude Code hỏi MCP server, chỉ bật `context7`; bỏ 4 server AWS.
- `docs/technical-environment.md` ghi rõ **không dùng AWS**.
- Quy tắc trong `aidlc/spaces/default/memory/project.md`: "Hạ tầng VPS + Docker Compose + Cloudflare; không đề xuất AWS", "Backend .NET 10 Minimal API", "UI shadcn/ui".

**Tài liệu đầu vào** (đã có bản nháp trong bộ bàn giao): `docs/vision.md`, `docs/technical-environment.md`.

**Chạy lần đầu:**

```text
claude
> /aidlc Xây dựng portfolio cá nhân cho Senior Backend Dev theo docs/vision.md và docs/technical-environment.md
```

Chọn **Use a different plan → `feature`**, Answer mode **Guide me**.

## 3. Phase 1 – Ideation

| Stage | AI làm gì | Câu trả lời gợi ý | Artifact |
| --- | --- | --- | --- |
| 1.1 Intent Capture | Vấn đề, người dùng, thành công, ngoài phạm vi | CV giấy không thể hiện năng lực thiết kế hệ thống. Thành công: recruiter xem CV + 3 case study; tự cập nhật nội dung; đo công ty nào mở link. Ngoài phạm vi: đa người dùng, bình luận | `intent-statement.md`, `stakeholder-map.md` |
| 1.2 Market Research | Template, build-vs-buy | Dùng kết quả đã có (Magic UI Portfolio, shadcn-admin, Umami, RustFS vs Garage vs R2) | Phân tích |
| 1.3 Feasibility | Khả thi, ràng buộc, rủi ro | 1 người, VPS 2 vCPU/4 GB, chi phí ~0, không AWS. Rủi ro: RustFS mới (có R2 backup), test không chạy mỗi PR | Constraint register, RAID |
| 1.4 Scope | Phạm vi bản đầu, backlog | Bản 1: public + API + admin CRUD + media. Sau: analytics nâng cao, song ngữ, OpenTelemetry | Scope, backlog |
| 1.5 Team | Vai trò | 1 người kiêm product/architect/dev; AI đóng vai còn lại | Team assessment |
| 1.6 Rough Mockups | Wireframe, flow | Trang chủ, dự án, blog, CV, admin (danh sách dự án, editor, dashboard) | Wireframe |
| 1.7 Approval | Brief | Duyệt | Initiative brief, decision log |

Trả lời bằng con số cụ thể; chốt giả định thay vì để mở; đọc review finding trước khi Approve.

## 4. Phase 2 – Inception

Greenfield nên **2.1 Reverse Engineering bị bỏ qua**.

| Stage | Việc chính | Quyết định cần chốt | Artifact |
| --- | --- | --- | --- |
| 2.2 Practices Discovery | Quy ước làm việc | Trunk-based + PR vào `main`; Conventional Commits; ci.yml tự động, test.yml/deploy.yml chạy tay; C# chuẩn, ESLint + Prettier | `team-practices.md`, `discovered-rules.md` |
| 2.3 Requirements | Chức năng + phi chức năng | Trang public, chức năng admin; NFR: Lighthouse ≥ 95, admin sau Access + 2FA, backup hằng ngày, không mở port VPS | `requirements.md` |
| 2.4 User Stories | Persona, story (mob) | Recruiter, Tech lead/CTO, Chủ site | `stories.md`, `personas.md` |
| 2.5 Refined Mockups | Mockup chi tiết | Giữ layout template | Mockup |
| 2.6 Domain Design | Component, ADR | ADR: ISR + revalidate, RustFS + R2 backup, Tunnel, Umami, Identity + Access, Minimal API | `components.md`, `decisions.md` |
| 2.7 Units Generation | Chia Unit + DAG | Đối chiếu mục 5 | `unit-of-work*.md` |
| 2.8 Contract Design | Hợp đồng giữa Unit | OpenAPI `/api/public/*`, `/api/admin/*`, webhook revalidate, quy ước key RustFS | `contract-summary.md` |
| 2.9 Delivery Planning | Bolt, verification command | Duyệt `pwsh -File scripts/verify.ps1` | `bolt-plan.md` |

Nếu AI đề xuất S3/RDS/Lambda: Request Changes, nhắc `technical-environment.md`, lưu thành quy tắc.

## 5. Units of Work và kế hoạch bolt

```mermaid
flowchart TB
    U1["U1 Walking skeleton<br/>monorepo · Compose · web tĩnh · api /health · ci.yml"]:::accent
    U2["U2 Content API<br/>EF Core · PostgreSQL · endpoint public · seed"]
    U5["U5 Media (RustFS)<br/>upload · presigned URL · cdn · backup R2"]
    U4["U4 Auth + Admin shell<br/>Identity · 2FA · Access · runtime config"]
    U3["U3 Public site + data<br/>ISR · revalidate · CV PDF"]
    U6["U6 Admin CRUD<br/>profile · kinh nghiệm · dự án · kỹ năng"]
    U9["U9 Analytics<br/>Umami · event · UTM · dashboard"]
    U8["U8 Liên hệ<br/>form · Turnstile · inbox"]
    U7["U7 Blog<br/>editor MDX · render · RSS · sitemap · OG"]
    U1 --> U2
    U2 --> U5 & U4 & U3
    U5 --> U6
    U4 --> U6 & U9 & U8
    U3 --> U9 & U8 & U7
    U6 --> U7
    classDef accent stroke-width:3px
```

| Bolt | Unit | Kết quả nhìn thấy được |
| --- | --- | --- |
| 1 | U1 | Site template chạy trên domain thật qua Tunnel; `api/health` 200; PR có ci.yml |
| 2 | U2, U3 | Trang public lấy dữ liệu từ API; sửa DB → cập nhật sau revalidate; tải CV PDF |
| 3 | U4, U5 | Admin 2FA sau Access; upload ảnh RustFS, hiện qua `cdn.` |
| 4 | U6, U7 | Sửa toàn bộ nội dung trong admin; viết và xuất bản blog có RSS |
| 5 | U8, U9 | Form liên hệ chống spam; dashboard views, tải CV, UTM theo công ty |

Sau bolt 5: 3.6 Build and Test và 3.7 CI Pipeline một lần cho cả hệ thống.

## 6. Phase 3 – Construction

Mặc định **unit-major, tuần tự**; Unit đầu là **walking skeleton**.

1. **3.1 Functional Design** (`entities.md`, `rules.md`, `functional-spec.md`)
2. **3.2 NFR Requirements** (vd. lockout, cookie SameSite)
3. **3.3 NFR Design** (HybridCache, Output Caching, rate limiting…)
4. **3.4 Infrastructure Design** — nhắc AI dùng Compose + Cloudflare, không IaC AWS
5. **Plan Approval**
6. **3.5 Code Generation**
7. **Verification + Unit checkpoint** (lỗi → retry/skip/abort)

Sau skeleton, chọn **Review each checkpoint** cho lần đầu.

```powershell
# scripts/verify.ps1 — PowerShell 7, chạy được trên Windows và runner Ubuntu
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true

dotnet build src/ -warnaserror
dotnet test tests/ --no-build
pnpm -r lint
pnpm -r typecheck
pnpm -r test --run
```

Duyệt lệnh `pwsh -File scripts/verify.ps1` ở 2.9. Testcontainers cần Docker Desktop đang chạy. E2E để ở 3.6 và `test.yml`.

- **3.6 Build and Test:** 4 image, `docker-compose.e2e.yml`, Playwright, axe, Lighthouse.
- **3.7 CI Pipeline:** `ci.yml` (PR: build, lint, typecheck và test đơn vị/tích hợp/UI), `test.yml` (test stack đầy đủ, chạy tay hoặc trước deploy) và `nightly.yml` (gọi `test.yml` hằng đêm; thêm 19/12/2026).

## 7. Phase 4 – Operation

| Stage | Ánh xạ | Artifact |
| --- | --- | --- |
| 4.1 Deployment Pipeline | `deploy.yml` chạy tay (gọi test.yml, GHCR theo SHA, SSH qua Access, migrator, up -d, smoke, rollback); `rollback.yml` | CD config, rollback runbook |
| 4.2 Environment Provisioning | Không tạo mới; kiểm tra VPS theo runbook: UFW, localhost-only, `.env` 600, route Tunnel cho `web`, `admin`, `api`, `stats`, `cdn`, `storage` | Inventory, validation |
| 4.3 Deployment Execution | Chạy `deploy.yml` lần đầu | Log, smoke test |
| 4.4 Observability | Seq, uptime ngoài VPS, healthcheck, cảnh báo đĩa/RAM | Cảnh báo, SLO (uptime ≥ 99.5%) |
| 4.5 Incident Response | Runbook: Tunnel 1033, redirect loop, UFW LIMIT chặn CI, RustFS lỗi (→ R2), restore Postgres | Runbook |
| 4.6 Performance | Lighthouse production, k6 nhẹ cho `/api/public/*` | Kết quả đo |
| 4.7 Feedback | Umami (UTM, bài đọc nhiều), chi phí, backlog | Báo cáo, backlog |

Duyệt 4.7 là xong workflow; backlog thành **intent mới** (brownfield → 2.1 sẽ chạy).

## 8. Nhịp làm việc hằng ngày

- `/aidlc` tự tiếp tục stage đang dở; bản ghi `aidlc/` là nguồn sự thật.
- Mỗi Unit một branch `unit/<tên>`; duyệt checkpoint xong mở PR vào `main` để `ci.yml` chạy.
- Commit cả `aidlc/` cùng code; không để AI tự commit/push.
- Đọc artifact và diff trước khi Approve; Request Changes nói cụ thể.
- Không bật `AIDLC_SKIP_HUMAN_PRESENCE_GUARD`.
- Learning loop: đồng ý lưu quy tắc mang tính dự án; định kỳ dọn `memory/project.md`.

| Lệnh | Tác dụng |
| --- | --- |
| `/aidlc` | Bắt đầu hoặc tiếp tục |
| `/aidlc --stage <tên>` | Nhảy tới stage (bỏ qua → skipped) |
| `/aidlc --stage <tên> --single` | Chạy riêng một stage |
| `/aidlc --doctor` | Kiểm tra cấu hình |

Tên lệnh/stage có thể đổi theo phiên bản; xem tài liệu chính thức.

## 9. Checklist tổng

**Chuẩn bị**
- [ ] Cài `aidlc` (PowerShell), `aidlc config`, `aidlc doctor` trong repo `portfolio-platform`
- [ ] `.gitattributes`; commit `.claude/`, `aidlc/`, `.mcp.json`, `aidlc.settings.json`
- [ ] `docs/vision.md`, `docs/technical-environment.md` (không AWS)
- [ ] Quy tắc dự án trong `aidlc/spaces/default/memory/project.md`

**Ideation**
- [ ] `/aidlc`, plan `feature`, Guide me; duyệt 1.1–1.7

**Inception**
- [ ] 2.2 quy ước vào memory; `requirements.md` có NFR đo được; 3 persona
- [ ] ADR 2.6 khớp quyết định đã chốt; DAG 2.7 đối chiếu mục 5; OpenAPI 2.8
- [ ] `bolt-plan.md` + `pwsh -File scripts/verify.ps1`; gate xanh

**Construction**
- [ ] U1 skeleton end-to-end; từng Unit: plan, review, checkpoint, PR
- [ ] 3.6 E2E/axe/Lighthouse; 3.7 `ci.yml` + `test.yml`

**Operation**
- [ ] `deploy.yml`, `rollback.yml`; kiểm tra VPS + route; deploy đầu, smoke xanh
- [ ] Seq, uptime ngoài VPS, cảnh báo; runbook sự cố; restore backup; đo hiệu năng; backlog

**Sau dự án**
- [ ] Blog về áp dụng AI-DLC, dùng audit trong `aidlc/`

## Nguồn

- [AI-Driven Development Life Cycle – AWS DevOps Blog](https://aws.amazon.com/blogs/devops/ai-driven-development-life-cycle)
- [Building with AI-DLC using Amazon Q Developer](https://aws.amazon.com/blogs/devops/building-with-ai-dlc-using-amazon-q-developer)
- [AI-DLC Workflows – Phases and Stages](https://awslabs.github.io/aidlc-workflows/guide/04-phases-and-stages/)
- [AI-DLC Workflows – Getting Started](https://awslabs.github.io/aidlc-workflows/guide/01-getting-started/)
- [awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows)
