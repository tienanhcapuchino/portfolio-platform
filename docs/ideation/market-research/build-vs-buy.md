# Build vs Buy – Portfolio cá nhân

Đầu vào: `ideation/intent-capture/intent-statement.md` (ràng buộc: 1 người, VPS 2 vCPU / 4 GB, chi phí ~0, không AWS) và `market-research-questions.md` Q1 (các lựa chọn đã chốt trong 01-guideline-ky-thuat.md, được xác nhận đúng toàn bộ).

## Nguyên tắc quyết định

Phần chứng minh năng lực backend (API, dữ liệu, vận hành) là lõi khác biệt nên **tự xây**. Phần hàng hóa (giao diện, analytics, lưu trữ, log, biên mạng) **dùng sẵn mã nguồn mở hoặc gói miễn phí**, ưu tiên tự host khi đó là chủ đề đáng viết blog (intent-statement, Initiative Trigger: học công nghệ mới).

## Quyết định theo hạng mục

| Hạng mục | Quyết định | Phương án đã chọn | Phương án thay thế | Lý do |
| --- | --- | --- | --- | --- |
| Giao diện public | Dùng sẵn + tùy biến | Fork `dillionverma/portfolio` | Astro (Starfolio) | Template đã chốt, SEO tốt; chỉ thay lớp dữ liệu |
| Giao diện admin | Dùng sẵn + tùy biến | Fork `satnaing/shadcn-admin` | Refine, React-Admin | MIT, cùng design system, có sẵn layout, bảng, dark mode |
| API, dữ liệu, xác thực | Tự xây | .NET API + PostgreSQL | — | Lõi chứng minh năng lực Senior Backend |
| Analytics | Dùng sẵn, tự host | Umami | Plausible CE (tốn RAM), Cloudflare Web Analytics (đối chiếu), tự build (để sau) | Không cookie, có API và custom event, nhẹ cho VPS 4 GB |
| Lưu media | Dùng sẵn, tự host | RustFS 1.0 | Garage, Cloudflare R2 | Thử công nghệ mới; S3 API chuẩn nên dễ chuyển; MinIO bị loại vì đã archive |
| Sao lưu ngoài VPS | Dịch vụ miễn phí/rẻ | Cloudflare R2 | — | Bắt buộc, giữ bản sao media và DB |
| Log | Dùng sẵn, tự host | Seq | Grafana Loki | Miễn phí cho 1 người, tra log có cấu trúc |
| Cache | Dùng sẵn trong framework | Cache trong bộ nhớ | Redis | Đủ cho 1 VPS |
| Triển khai | Dùng sẵn | Docker Compose | Kamal, Coolify | Đơn giản cho 1 VPS |
| Biên mạng, bảo mật | Dịch vụ miễn phí | Cloudflare Free (Tunnel, Access, WAF, Turnstile) | — | VPS không mở port; chi phí 0 |
| CI/CD, registry | Dịch vụ miễn phí | GitHub Actions + GHCR | — | Cùng nơi với code; repo private (Q4) vẫn dùng được |
| Theo dõi uptime | Dịch vụ miễn phí ngoài VPS | UptimeRobot hoặc Better Stack | — | Đo uptime ≥ 99.5% độc lập với VPS |
| Dịch vụ AWS | Loại | — | — | Ràng buộc đã chốt |

## Rủi ro của các lựa chọn dùng sẵn

| Rủi ro | Mức | Giảm thiểu |
| --- | --- | --- |
| RustFS còn mới, có thể lỗi hoặc thay đổi | Trung bình | Bản sao R2 bắt buộc; S3 API chuẩn cho phép chuyển sang Garage/R2 |
| Fork template khó cập nhật bản gốc | Thấp | Chỉ thay lớp dữ liệu, giữ component gần như nguyên |
| Repo private nên GitHub Actions bị giới hạn phút chạy miễn phí | Thấp | `test.yml`, `deploy.yml` chạy tay; chỉ `ci.yml` tự động |
| Các container tự host (Umami, Seq, RustFS) chung VPS 4 GB với Odoo | Trung bình | Đánh giá ở Feasibility; giới hạn bộ nhớ từng container |

## Assumptions & Open Questions

- Giới hạn phút GitHub Actions miễn phí cho repo private đủ cho nhịp chạy tay đã chốt. [assumption]
- Tổng RAM của các container tự host vừa VPS 4 GB khi chạy chung Odoo; cần kiểm chứng ở Feasibility. [assumption]
