# Vận hành production (tổng quan)

> **Từ 25/12/2026 nội dung prod sửa trong admin; không chạy seed design mock lên prod nữa.**

Tài liệu này mô tả cách hệ thống được triển khai và vận hành ở mức kiến trúc. Nó không chứa tên máy chủ nội bộ, đường dẫn trên server, dải mạng, bảng route chi tiết hay danh sách lỗ hổng đang mở. Các chi tiết đó (runbook VPS và Cloudflare, hướng dẫn cài đặt, trạng thái triển khai, nhật ký deploy, danh mục môi trường) nằm trong repo **private** `portfolio-runbook` của chủ dự án, không nằm trong repo public này.

## Kiến trúc triển khai

```mermaid
flowchart LR
    user["Người dùng"] --> cf["Cloudflare<br/>DNS · WAF · Bot Fight Mode · rate limit"]
    cf --> tunnel["Cloudflare Tunnel<br/>kết nối đi ra từ server"]
    tunnel --> web["web (Next.js)"]
    tunnel --> api["api (.NET)"]
    tunnel --> admin["admin (Vite + React)<br/>sau Cloudflare Access"]
    api --> pg[("PostgreSQL")]
    api --> seq["Seq (log)"]
    api --> media["Lưu trữ media"]
```

- Một VPS dùng chung, chạy Docker Compose; không container nào publish port. Mọi traffic vào qua Cloudflare Tunnel; SSH chỉ qua Cloudflare Access.
- Trang admin nằm sau Cloudflare Access và có đăng nhập riêng (mật khẩu, TOTP, mã khôi phục, khóa tài khoản, Turnstile).
- Cấu hình chuẩn của stack: [deploy/README.md](../../deploy/README.md).

## Quy trình phát hành

| Việc             | Cách làm                                                                                                                                                                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kiểm thử trên PR | `ci.yml`: build, format, lint, type check, test đơn vị, tích hợp và UI; `ci-gate` là check bắt buộc                                                                                                                                                    |
| Kiểm thử đầy đủ  | Workflow `test.yml` (chạy tay, hằng đêm hoặc do `deploy.yml` gọi): E2E, axe, Trivy, smoke; Lighthouse ở job riêng, chưa chặn publish (ADR-0047)                                                                                             |
| Deploy           | Workflow `deploy.yml` chạy tay, qua GitHub Environment `production` có người duyệt; build một lần, gắn tag bằng commit SHA                                                                                                                             |
| Migration        | Bundle EF Core chạy trước khi bật bản mới; tương thích ngược. Ngoại lệ: `AddPublicSiteV2` (U15, deploy có dừng site, quay lại bằng backup) và `ShortNameByLanguage` (chạy SQL trước khi quay lại), xem [runbook](../runbooks/deploy-public-site-v2.md) |
| Kiểm sau deploy  | Smoke test `/health/ready` và trang chủ; lỗi thì tự khôi phục                                                                                                                                                                                          |
| Rollback         | Workflow `rollback.yml` với SHA cũ còn lưu trên server                                                                                                                                                                                                 |
| Test hằng đêm    | Workflow `nightly.yml` gọi `test.yml` trên đầu `main` lúc 03:00 giờ Việt Nam, không publish                                                                                                                                                            |
| Bố cục CV (U12)  | Deploy không đổi PDF công khai; PDF chỉ đổi khi publish ở màn Mẫu CV, quay lại bằng "khôi phục bản trước" ([deploy/README.md](../../deploy/README.md) 1.16)  |
| Dọn image        | Workflow `prune-packages.yml` (chạy tay)                                                                                                                                                                                                               |

## Bảo mật vận hành

- Secret nằm trong GitHub Environments và file `.env` quyền hạn chế trên server, không commit.
- Action trong workflow pin theo commit SHA; image pin theo digest; quét secret và Trivy trong pipeline.
- Ngoại lệ CVE phải có ngày hết hạn trong `.trivyignore`.
- Nhận báo lỗi bảo mật qua private vulnerability reporting: xác nhận trong 3 ngày làm việc, sửa trên `main`, deploy, rồi công bố advisory (ghi công người báo nếu họ muốn).
- PR của Dependabot: chỉ merge khi CI xanh, gom vào lô deploy kế tiếp, không deploy riêng từng PR.
- Image Playwright (`deploy/e2e.Dockerfile`, `deploy/lighthouse.Dockerfile`) và gói `@playwright/test` (`tests/e2e/package.json`) phải cùng version: Dependabot bỏ qua image, gói npm ra PR riêng, nâng tay cả hai trong một PR.

### Sửa lock file Dependabot (PR NuGet đỏ NU1004)

Dependabot không cập nhật dòng `CentralTransitive` trong `packages.lock.json`, nên restore `--locked-mode` của CI báo NU1004. Khi chủ dự án bảo "sửa lock file Dependabot", Claude Code làm một lượt cho **mọi** PR NuGet đang đỏ vì lỗi này.

1. Liệt kê PR: `gh pr list --author app/dependabot`. Lấy các PR NuGet (nhánh `dependabot/nuget/...`), xem `gh pr checks <số>` và `gh run view <id> --log-failed`; chỉ làm PR có NU1004.
2. `git fetch origin`.
3. Với từng PR, tạo worktree ngoài repo, mỗi PR một thư mục: `git worktree add <thư mục> <nhánh dependabot>`. Dùng tên nhánh trơn, không có `origin/`, để git tạo nhánh theo dõi origin. Nếu nhánh đã có sẵn ở máy từ lần trước thì trong worktree chạy `git pull --ff-only` trước; lệnh này thất bại (Dependabot đã force-push) thì dừng và hỏi.
4. Trong worktree chỉ chạy ba lệnh sau, lệnh sau chỉ chạy khi lệnh trước qua. Shell của Claude Code trở về repo chính sau mỗi lệnh, nên lệnh nào cũng gộp với `cd <thư mục> &&`:
   - `dotnet restore --force-evaluate`
   - `dotnet restore --locked-mode`
   - `dotnet build`

   Không chạy `quick.ps1` ở đây vì worktree không có `node_modules`; CI của PR kiểm phần còn lại.
5. Kiểm diff chỉ có file `packages.lock.json` (có file khác, ví dụ trong `contracts/`, thì dừng và báo), rồi commit trong worktree: `chore: refresh NuGet lock files`, kèm dòng `Co-Authored-By`.
6. Dừng, chờ chủ dự án bảo mới push. Push bằng `git push` trơn trong worktree: `cd <thư mục> && git push`. Không gọi `git push` riêng, vì sẽ push nhánh đang làm ở repo chính.
7. Push xong thì `git worktree remove <thư mục>`, rồi `git branch -d <nhánh dependabot>`.

Sau khi có commit của người, Dependabot không tự rebase PR đó nữa. Nhiều PR cùng đỏ thì merge từng PR một; PR còn lại bị xung đột lock file thì chủ dự án comment `@dependabot recreate` trên PR đó rồi làm lại quy trình.

## Backup và giám sát

Code đã có, **chưa bật ở production** ([ADR-0049](../adr/0049-backup-implementation.md)). Cách hoạt động của container `backup` và các biến: [deploy/README.md](../../deploy/README.md) 1.15. Khôi phục: [runbook](../runbooks/restore.md).

| Cái gì | Do đâu | Báo khi |
| --- | --- | --- |
| Site sống | Uptime monitor (Better Stack) gọi trang chủ, 5 phút | 2 lần lỗi liên tiếp |
| API và database sống | Monitor gọi `/api/health/ready` | như trên |
| Backup hằng đêm | Heartbeat `backup`: chu kỳ 1 ngày, ân hạn 2 giờ | job lỗi hoặc VPS chết |
| Đĩa | Heartbeat `disk`: 1 giờ, ân hạn 30 phút | quá 85% |
| Khôi phục thử | `backup-check.yml` (Chủ nhật 05:00 VN); heartbeat 7 ngày, ân hạn 1 ngày | restore lỗi hoặc lệch số dòng |
| Hạn domain và TLS | `external-probe.yml` (thứ Hai 08:00 VN) | domain dưới 30 ngày, chứng chỉ dưới 14 ngày |
| Tunnel | Cloudflare Notifications "Tunnel health" | tunnel mất kết nối |

Cấu hình trên GitHub, do chủ dự án đặt:

- Environment `backup-check`: không có người duyệt, **chỉ cho nhánh `main`**, gồm secret `BACKUP_REPOSITORY`, `RESTIC_PASSWORD`, `BACKUP_S3_ACCESS_KEY`, `BACKUP_S3_SECRET_KEY`, `BACKUP_CHECK_PING_URL`. Hai khóa S3 ở đây là token **chỉ đọc**, khác token ghi trên VPS dù cùng tên.
- Biến repo `DOMAIN_EXPIRES_ON` (`yyyy-MM-dd`), dùng khi RDAP không trả ngày.

Log của `backup-check` là công khai: về database chỉ có tên bảng và đúng hay lệch, không có số dòng; log của PostgreSQL tạm bị tắt trước khi khôi phục. Hai workflow hằng tuần chạy theo lịch ngay khi có trên `main`: trước khi cấu hình xong các mục trên, `backup-check` sẽ đỏ. GitHub tắt lịch workflow của repo public sau 60 ngày không có commit; heartbeat `backup-check` quá hạn sẽ báo. Rollback `web` về bản trước `/api/health/ready` làm monitor readiness đỏ.

## Việc vận hành chưa làm

- Deploy phần đã merge: U12 CV Studio (migration `AddCvLayouts`, chỉ thêm bảng) và backup, giám sát (ADR-0049). Sau deploy, smoke tải PDF EN và VI qua trang CV và Ctrl+K.
- Bật backup và giám sát đã có code (mục "Backup và giám sát"), rồi diễn tập khôi phục lần đầu.
- Metrics và trace phân tán (hiện chỉ có log có cấu trúc).
