# Constraint Register – Portfolio cá nhân

Đầu vào: `ideation/intent-capture/intent-statement.md` (ràng buộc), `ideation/market-research/build-vs-buy.md` (lựa chọn đã chốt), `ideation/market-research/competitive-analysis.md` và `ideation/market-research/market-trends.md` (bối cảnh), `feasibility-questions.md`.

## Ràng buộc kỹ thuật

| ID | Ràng buộc | Loại | Nguồn |
| --- | --- | --- | --- |
| C-T1 | Không dùng bất kỳ dịch vụ AWS nào | Bắt buộc | technical-environment.md; intent-statement |
| C-T2 | Hạ tầng = 1 VPS Ubuntu 26.04 + Docker Compose + Cloudflare (Tunnel, Access, WAF, Turnstile, R2) + GitHub Actions | Bắt buộc | technical-environment.md (Q1) |
| C-T3 | VPS 4 vCPU / 8 GB RAM, dùng chung với Odoo `odoo-school` và Nginx host | Bắt buộc | Q2, Q1 |
| C-T4 | Không container nào publish port (Docker bỏ qua UFW); chỉ bind `127.0.0.1` nếu cần | Bắt buộc | 02-runbook-cloudflare-vps.md (Q1) |
| C-T5 | UFW chỉ mở SSH (LIMIT); CI SSH không dùng `ssh-keyscan`, dùng `SSH_KNOWN_HOSTS` + ControlMaster | Bắt buộc | 02-runbook-cloudflare-vps.md (Q1) |
| C-T6 | Dùng PostgreSQL 17 trên host, database và user riêng cho portfolio | Đã quyết định | Q3, Q9 |
| C-T7 | Stack đã chốt: Next.js (fork Magic UI), Vite + React admin (fork shadcn-admin), .NET 10 Minimal API, EF Core 10, RustFS 1.0, Umami, Seq | Đã quyết định | technical-environment.md; build-vs-buy.md |
| C-T8 | Máy dev Windows; script dùng chung viết `pwsh`; file shell/Dockerfile luôn LF | Bắt buộc | technical-environment.md (Q1) |
| C-T9 | Mọi thay đổi phải qua `pwsh -File scripts/verify.ps1` | Bắt buộc | CLAUDE.md (Q1) |
| C-T10 | Sao lưu media và database ra ngoài VPS (R2) là bắt buộc | Bắt buộc | build-vs-buy.md (Q1 market research) |

## Ràng buộc tổ chức

| ID | Ràng buộc | Nguồn |
| --- | --- | --- |
| C-O1 | Một người phát triển, dưới 5 giờ/tuần | intent-statement; Q7 |
| C-O2 | Không có hạn ra mắt cứng; chấp nhận thời gian dài, giữ nguyên tiêu chí ra mắt | intent-statement; Q10 |
| C-O3 | Chủ site tự commit sau mỗi checkpoint; AI không tự commit/push | CLAUDE.md (Q1) |
| C-O4 | Mọi thao tác trên VPS không được ảnh hưởng Odoo `odoo-school` | intent-statement; Q1 |
| C-O5 | Source code giữ private | competitive-analysis.md (Q4 market research) |
| C-O6 | Chủ site tự viết nội dung cả tiếng Việt và tiếng Anh | Q8 |
| C-O7 | Chi phí hạ tầng gần 0 ngoài VPS và domain | intent-statement |

## Ràng buộc pháp lý và nội dung

| ID | Ràng buộc | Nguồn |
| --- | --- | --- |
| C-R1 | Có trang chính sách riêng tư song ngữ: dữ liệu thu (tên, email, tin nhắn, hash IP, số liệu truy cập), thời gian lưu, cách yêu cầu xóa | Q4 |
| C-R2 | Case study có thể dính NDA công ty cũ; xét và ẩn danh từng dự án khi viết | Q5 |
| C-R3 | Analytics không dùng cookie theo dõi (Umami) để không cần cookie banner | market-trends.md |

## Assumptions & Open Questions

None.
