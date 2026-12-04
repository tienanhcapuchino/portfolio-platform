# Bộ bàn giao dự án Portfolio – Senior Backend Dev

Bộ này gom toàn bộ kết quả trao đổi trước đó (guideline kỹ thuật, runbook Cloudflare/VPS, quy trình AI-DLC) để tiếp tục trên máy khác, với tài khoản Claude khác, mà không mất ngữ cảnh.

## Nội dung

| File | Dùng để |
| --- | --- |
| `README.md` | File này: tóm tắt quyết định, trạng thái, cách tiếp tục |
| `CLAUDE.md` | Đặt ở **gốc repo**; Claude Code tự đọc mỗi phiên |
| `.gitattributes` | Đặt ở gốc repo; ép LF cho file shell/Dockerfile (máy dev Windows) |
| `docs/01-guideline-ky-thuat.md` | Kiến trúc, stack, API, DB, RustFS, Docker image, CI/CD, bảo mật, SEO |
| `docs/02-runbook-cloudflare-vps.md` | Những gì **đã làm** trên VPS/Cloudflare, cách xử lý sự cố, việc còn lại |
| `docs/03-quy-trinh-ai-dlc.md` | Quy trình AI-DLC từng phase, 9 Unit / 5 bolt, verification command |
| `docs/vision.md` | Đầu vào AI-DLC (điền chỗ `<...>`) |
| `docs/technical-environment.md` | Đầu vào AI-DLC: ràng buộc, stack, hạ tầng |
| `extras/odoo-school/.gitlab-ci.yml` | Pipeline GitLab đã sửa cho dự án Odoo đang chạy trên cùng VPS |

Sơ đồ trong tài liệu viết bằng **Mermaid**: GitHub, VS Code (extension Markdown Preview Mermaid) và Claude đều đọc được.

## Các quyết định đã chốt

| Chủ đề | Quyết định | Lý do ngắn |
| --- | --- | --- |
| Template public | Magic UI Portfolio (dillionverma/portfolio), dữ liệu từ API thay `resume.tsx` | Hiện đại, cấu hình 1 file, dễ thay lớp dữ liệu |
| Template admin | shadcn-admin (Vite) | Cùng design system shadcn/ui |
| Backend | .NET 10 Minimal API + PostgreSQL 17 | Thế mạnh BE của chủ dự án |
| Public rendering | ISR + revalidateTag qua webhook | Nhanh như static, cập nhật vài giây |
| Media | **RustFS** self-host, backup sang R2 | Muốn thử thách công nghệ mới; MinIO community đã archive 2026 |
| Analytics | Umami self-hosted + dashboard trong admin | Nhẹ, có API, không cookie |
| Edge | Cloudflare Tunnel (không mở port), Access cho admin/stats/logs/storage | Bảo mật 2 lớp |
| CI/CD | GitHub Actions: `ci.yml` tự động (build BE, lint/typecheck UI); `test.yml`, `deploy.yml` **chạy tay** | PR nhanh, test/deploy khi cần |
| Tên repo | `portfolio-platform` | Đã tạo trên GitHub |
| Quy trình | AI-DLC (`awslabs/aidlc-workflows`), plan `feature`, Claude Code trên Windows | Theo yêu cầu |
| Máy dev | Windows; VPS chỉ để deploy | Thực tế môi trường |

## Trạng thái hiện tại (01/12/2026)

**Đã xong trên VPS / Cloudflare** (chi tiết: runbook):
- Tunnel `vps-portfolio` Healthy; 3 route `odoo-school.`, apex, `www` của `tienanh2709.id.vn` chạy qua Tunnel.
- DNS không còn A record lộ IP; SSL Full.
- Nginx chỉ nghe `127.0.0.1`; UFW chỉ còn SSH (LIMIT).
- PostgreSQL đã sửa `listen_addresses` (đang là `'localhost,172.17.0.1'`, xem việc còn lại).
- Pipeline GitLab của odoo-school đã sửa (bỏ `ssh-keyscan`, dùng `SSH_KNOWN_HOSTS` + ControlMaster).

**Chưa bắt đầu:** toàn bộ code portfolio, cài AI-DLC. Repo `portfolio-platform` đã tạo trên GitHub (trống); thư mục local: `C:/TienAnhData/portfolio-platform`.

**Việc còn lại ưu tiên:**
1. Tạo biến `SSH_KNOWN_HOSTS` trên GitLab và chạy lại pipeline odoo-school.
2. Quyết định PostgreSQL: Odoo chạy `--network host` nên `'localhost'` là đủ; nếu quay về thì bỏ rule UFW `172.16.0.0/12` và override systemd.
3. Hardening VPS: user `deploy`, tắt root/password SSH, fail2ban, unattended-upgrades.
4. Bắt đầu dự án portfolio theo `docs/03-quy-trinh-ai-dlc.md`.

## Cách tiếp tục trên máy mới / tài khoản Claude mới

1. Tạo repo `portfolio-platform` trên GitHub, clone về máy Windows.
2. Chép vào gốc repo: `CLAUDE.md`, `.gitattributes`, thư mục `docs/`. Commit.
3. Điền chỗ `<...>` trong `docs/vision.md`.
4. Cài công cụ theo mục 2 của `docs/03-quy-trinh-ai-dlc.md` (Git for Windows, Docker Desktop, .NET 10 SDK, Node.js + pnpm, PowerShell 7, Claude Code, AI-DLC).
5. Mở PowerShell trong repo, chạy `aidlc config`, `aidlc doctor`, commit cấu hình.
6. Chạy `claude`, rồi:

```text
/aidlc Xây dựng portfolio cá nhân cho Senior Backend Dev theo docs/vision.md và docs/technical-environment.md. Đọc thêm docs/01-guideline-ky-thuat.md và docs/02-runbook-cloudflare-vps.md: đây là các quyết định đã chốt, hãy dùng chúng thay vì đề xuất lại từ đầu.
```

Chọn plan `feature`, Answer mode **Guide me**.

**Nếu dùng Claude trên web (claude.ai) để hỏi thêm:** tạo một Project, tải 5 file trong `docs/` vào Project knowledge, rồi mở đầu bằng:

```text
Tôi đang tiếp tục dự án portfolio đã lên kế hoạch ở tài khoản khác. Toàn bộ quyết định và trạng thái nằm trong các file của Project (đọc README nếu có). Hãy coi chúng là đã chốt; chỉ đề xuất thay đổi khi tôi hỏi. Việc tiếp theo tôi muốn làm là: <...>
```

## Lưu ý bảo mật khi chuyển máy

- Bộ tài liệu **không** chứa IP VPS, tunnel token, mật khẩu hay khóa SSH. Giữ nguyên như vậy khi commit (repo dự kiến public).
- Khóa SSH, tunnel token, secret GitHub/GitLab chuyển riêng qua password manager, không qua chat hay repo.
