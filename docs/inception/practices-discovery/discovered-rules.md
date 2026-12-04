# Quy tắc cứng đã phát hiện

> Chỉ gồm các ràng buộc cứng chủ dự án đã tự nêu (`CLAUDE.md`, `docs/technical-environment.md`,
> `docs/01-guideline-ky-thuat.md`, `docs/03-quy-trinh-ai-dlc.md`) và đã chốt qua phỏng vấn (Q9, Q10).
> Nguồn từng quy tắc ghi trong `evidence.md`.

## Mandated

- ALWAYS chạy `pwsh -File scripts/verify.ps1` và để nó xanh trước khi đề nghị duyệt bất kỳ thay đổi nào.
- ALWAYS viết script dùng chung bằng PowerShell 7 (`.ps1`, chạy bằng `pwsh`).
- ALWAYS giữ file `.sh` và Dockerfile ở line ending LF.
- ALWAYS triển khai hạ tầng dưới dạng service trong Docker Compose, route Cloudflare Tunnel/Access hoặc workflow GitHub Actions.
- ALWAYS lưu secret trong GitHub Environments hoặc file `.env` có quyền 600.
- ALWAYS commit thư mục `aidlc/` cùng với code.
- ALWAYS coi site cũ trên apex `tienanh2709.id.vn` là được thay bằng portfolio khi chuyển route Cloudflare Tunnel, và chỉ chuyển route đó ở lần deploy thật đầu tiên trong giai đoạn Operation.

## Forbidden

- NEVER đề xuất hoặc sử dụng dịch vụ AWS (S3, RDS, Lambda, CloudFormation, CDK, SSM…).
- NEVER publish port trong Docker Compose.
- NEVER commit secret vào repository.
- NEVER để AI tự commit hoặc push; chủ dự án tự commit sau mỗi checkpoint.
- NEVER để portfolio hoặc bất kỳ thao tác nào trên VPS ảnh hưởng tới Odoo `odoo-school`.
- NEVER bật `AIDLC_SKIP_HUMAN_PRESENCE_GUARD`.
