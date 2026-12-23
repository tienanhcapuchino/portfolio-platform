# CLAUDE.md – portfolio-platform

Dự án portfolio cá nhân cho Senior Backend Dev. Một người làm (chủ dự án), Claude Code hỗ trợ theo quy trình gọn ở `docs/workflow.md`.

## Đọc trước khi làm
1. `docs/technical-environment.md`: ràng buộc và stack đã chốt (KHÔNG dùng AWS).
2. `docs/01-guideline-ky-thuat.md`: kiến trúc, API, DB, Docker, CI/CD, bảo mật.
3. `docs/roadmap.md`: các Unit, thứ tự, trạng thái.
4. `docs/adr/`: quyết định kiến trúc đã chốt; không hỏi lại điều đã có ADR.
5. `docs/operation/README.md`: tổng quan triển khai; runbook VPS và Cloudflare nằm ở repo private `portfolio-runbook`.

## Quy trình (chi tiết: `docs/workflow.md`)
Chọn cỡ việc trước khi làm, và nói cỡ đã chọn trong câu trả lời đầu tiên:
- **S** (sửa lỗi, chỉnh nhỏ trong một khu vực): nêu kế hoạch vài dòng trong chat, sửa, ghi lệnh test cần chạy, thêm một dòng CHANGELOG. Không tạo file việc.
- **M** (một tính năng trong một Unit): `/plan` → chủ dự án duyệt → `/build` → chủ dự án chạy kiểm chứng → commit, PR → `/ship`.
- **L** (khu vực mới, nhiều Unit, đổi kiến trúc): như M, nhưng duyệt Mục tiêu và Thiết kế trước khi chia task; có ADR; cập nhật `docs/roadmap.md`.

Gate bắt buộc:
- Không viết code cho việc M/L khi kế hoạch trong `docs/work/` chưa được chủ dự án duyệt.
- Việc đụng xác thực hoặc phân quyền, migration cơ sở dữ liệu, secret, hoặc hạ tầng (Dockerfile, Compose, `.github/workflows/`, Cloudflare) phải chạy `/review` trước khi giao; ghi kết quả review vào file việc.
- Quyết định kiến trúc mới: viết `docs/adr/NNNN-<slug>.md` theo số tiếp theo trong `docs/adr/README.md` và thêm một dòng vào log đó, trong cùng PR.

## Kiểm chứng do chủ dự án chạy
- Claude KHÔNG chạy, dưới bất kỳ dạng nào: `scripts/verify.ps1`, `scripts/e2e.ps1`, `scripts/lighthouse.ps1`, Playwright, vitest, `dotnet test`, `pnpm test`, `pnpm run test:coverage`, hay workflow GitHub Actions (`gh workflow run`). Riêng scripts/design-parity.ps1 (đo parity U15) Claude được tự chạy. Các lệnh này rất lâu và là việc của chủ dự án. `.claude/settings.json` chặn các dạng thường gặp, nhưng luật này áp dụng cả với dạng không bị chặn.
- Claude viết hoặc sửa test đi kèm code, rồi ghi vào mục "Cần bạn chạy" của file việc (hoặc cuối câu trả lời với việc S): lệnh verify và đúng các spec e2e liên quan.
- Chủ dự án chạy và gửi kết quả. Có lỗi thì Claude sửa theo log, không đoán; log không đủ thì hỏi thêm phần log cần.
- Không nói "đã xanh", "đã qua test" khi chưa có kết quả chủ dự án gửi.

## Quy tắc
- Máy dev Windows: lệnh ví dụ dùng PowerShell 7; script dùng chung viết `.ps1` (pwsh); `.sh` và Dockerfile luôn LF.
- Hạ tầng = Docker Compose + Cloudflare Tunnel/Access + GitHub Actions; secret trong GitHub Environments hoặc `.env` quyền 600.
- Khi chủ dự án sửa cách làm của Claude theo cách lâu dài, đề xuất một dòng thêm vào mục Luật dưới đây; chỉ thêm khi họ đồng ý.

### NEVER
- Đề xuất hoặc dùng dịch vụ AWS (S3, RDS, Lambda, CloudFormation, CDK, SSM…).
- Publish port trong Docker Compose (Docker bỏ qua UFW).
- Commit secret vào repository.
- Tự commit hoặc push: chỉ làm khi chủ dự án yêu cầu trong phiên (lệnh luôn hỏi xác nhận), và commit đó có dòng `Co-Authored-By`.
- Để portfolio hoặc bất kỳ thao tác nào trên VPS ảnh hưởng tới Odoo `odoo-school` hay các service khác cùng chạy trên VPS.
- Ghi khóa mã hóa TOTP, khóa ký cookie hoặc mật khẩu admin ban đầu vào repository, ảnh Docker hay cơ sở dữ liệu ở dạng rõ.
- Ghi mật khẩu, mã TOTP, mã khôi phục, mã phiên hoặc cookie vào log, audit hay Seq.

### ALWAYS
- Viết script dùng chung bằng PowerShell 7 (`.ps1`, chạy bằng `pwsh`).
- Giữ file `.sh` và Dockerfile ở line ending LF.
- Triển khai hạ tầng dưới dạng service trong Docker Compose, route Cloudflare Tunnel/Access hoặc workflow GitHub Actions.
- Cấp khóa mã hóa TOTP, khóa ký cookie và mật khẩu admin ban đầu qua biến môi trường như mọi bí mật khác.
- Sửa OpenAPI trong `contracts/` cùng PR khi đổi API.
