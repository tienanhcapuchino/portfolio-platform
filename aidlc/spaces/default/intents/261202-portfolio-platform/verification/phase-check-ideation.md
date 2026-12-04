# Phase Check – Ideation → Inception

Ngày: 2026-12-02

## Intent → Scope → Intent Backlog

| Mục tiêu / tiêu chí (intent-statement) | Phạm vi (scope-document) | Proto-Unit (intent-backlog) | Kết quả |
| --- | --- | --- | --- |
| Website gồm CV, blog, case study | Trang public, CV, blog, dự án | U2, U3, U7 | OK |
| Site là case study (API, admin, CI/CD, bảo mật, quan sát) | Admin sau Access + 2FA, vận hành qua Tunnel, backup, uptime | U1, U4, U5 | OK |
| Tự cập nhật nội dung không deploy, ≤ 10 giây | Admin quản lý nội dung | U3, U6, U7 | OK |
| Lighthouse ≥ 95 | Quy ước chung trong wireframes | U3 | OK |
| Biết công ty nào mở link UTM | Dashboard cơ bản | U9 | OK |
| ≥ 3 case study + 2 blog mỗi ngôn ngữ | Song ngữ từ bolt đầu | U3, U6, U7 + viết nội dung song song | OK |
| Uptime ≥ 99.5% | Uptime ngoài VPS | U1 (nền), Operation | OK, chi tiết ở Operation |
| Backup hằng ngày có kiểm tra restore | Backup DB và media | U5, Operation | OK, chỉ số pass/fail để mở |

Tỷ lệ: 8/8 mục tiêu có phạm vi và proto-Unit tương ứng.

## Phạm vi có cơ sở khả thi

| Hạng mục phạm vi | Cơ sở khả thi |
| --- | --- |
| Toàn bộ stack và hạ tầng | feasibility-assessment: khả thi; constraint-register C-T1–C-T10 |
| Song ngữ đầy đủ | feasibility Q8 (tự viết), rủi ro R4 đã chấp nhận |
| PostgreSQL host | feasibility Q3, Q9; rủi ro R2 đã chấp nhận |
| Chống bot + rate limit | Cloudflare Free (constraint-register C-T2) |

## Cảnh báo

- Chỉ số backup và UTM chưa ở dạng pass/fail; chuyển sang Requirements Analysis.
- `docs/` đã được cập nhật theo các quyết định mới (VPS 8 GB, PostgreSQL host, song ngữ, apex, repo private).

## Mâu thuẫn

Không còn mâu thuẫn chưa giải quyết. Hai mâu thuẫn đã giải quyết trong Ideation: song ngữ (để sau → bản đầu), trợ năng (WCAG để sau nhưng giữ Lighthouse Accessibility ≥ 95).

## Duyệt

- [ ] Chủ site duyệt ở gate Approval & Handoff
