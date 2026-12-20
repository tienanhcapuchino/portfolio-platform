# CLAUDE.md – portfolio-platform

Dự án portfolio cá nhân cho Senior Backend Dev, phát triển theo quy trình **AI-DLC** (`/aidlc`, plan `feature`).

## Đọc trước khi làm bất cứ việc gì
1. `docs/technical-environment.md` – ràng buộc và stack đã chốt (KHÔNG dùng AWS).
2. `docs/01-guideline-ky-thuat.md` – kiến trúc, API, DB, Docker, CI/CD, bảo mật.
3. `docs/operation/README.md` – tổng quan triển khai; runbook chi tiết của VPS và Cloudflare nằm trong repo private `portfolio-runbook` của chủ dự án (clone cạnh repo này), không trong repo này.
4. `docs/03-quy-trinh-ai-dlc.md` – quy trình, Unit/bolt, verification command.

## Quy tắc
- Máy dev Windows: lệnh ví dụ dùng PowerShell 7; script dùng chung viết `.ps1` (pwsh); `.sh`/Dockerfile luôn LF.
- Không đề xuất dịch vụ AWS; hạ tầng = Docker Compose + Cloudflare Tunnel/Access + GitHub Actions.
- Không publish port trong Docker Compose (Docker bỏ qua UFW).
- Không commit secret; không tự commit/push — người dùng commit sau mỗi checkpoint.
- Mọi thay đổi phải qua `pwsh -File scripts/verify.ps1` trước khi đề nghị duyệt.
- VPS dùng chung với Odoo (`odoo-school`) và site `tienanh2709.id.vn`: mọi thao tác trên VPS phải không ảnh hưởng chúng.
