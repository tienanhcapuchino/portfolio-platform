# Infrastructure Specification – u3-public-site

Đầu vào: `nfr-design/*`, `nfr-requirements/*`, `deploy/docker-compose.yml`, `deploy/README.md`, `docs/02-runbook-cloudflare-vps.md` và `infrastructure-design-questions.md` (Q1–Q3). Hạ tầng của U1 (Compose, tunnel, Seq, `read_only`, tmpfs, không publish port, không AWS) giữ nguyên; bảng dưới chỉ ghi phần U3 thêm hoặc đổi.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute | Không thêm container. Đổi cấu hình của `web` và `api` trong `deploy/docker-compose.yml`; ảnh `api` thêm gói gốc và phông | Ràng buộc VPS dùng chung với Odoo; U3 là Unit `ui` |
| Địa chỉ mạng | `web` nhận địa chỉ tĩnh `172.30.0.14` trong mạng `portfolio` (api `.11`, migrator `.12`, db-check `.13`, cloudflared `.10`) | Cần để `api` nhận diện web (Q1) và để API gọi web |
| Gọi giữa dịch vụ | api → web: `http://web:3000/internal/revalidate` (`WEB_REVALIDATE_URL`); web → api: `http://api:8080` (`API_INTERNAL_URL` đã có); trình duyệt chỉ nói chuyện với web qua tunnel | Không publish port |
| Ingress | Rule tunnel `^/internal/` → `http_status:404` đứng trước mọi route tới web, đã ghi trong `deploy/README.md` mục 3.4; `proxy.ts` chặn lớp hai (SD3) | NFR6.29 hai lớp độc lập |
| Cache biên | Cloudflare: không cache HTML (có nonce theo yêu cầu), không cache `/cv.pdf` và `/internal/*`; chỉ cache `/_next/static/*` và ảnh | NFR1.17, SD1 |
| Lưu trữ | tmpfs `.next/cache` đặt `size=64m` (hiện chưa có `size`); tệp phông Be Vietnam Pro nằm trong ảnh api; không volume mới | NFR9.17, Q6 |
| Môi trường | Chỉ production (VPS) cộng stack E2E/Lighthouse cục bộ; `docker-compose.e2e.yml` và Lighthouse nhận `REVALIDATE_SECRET` giá trị thử riêng và `INTERNAL_HOSTS` gồm host của chúng | Không staging (team.md) |
| IaC | Compose, `.env`, GitHub Environments, workflow GitHub Actions; không AWS | Quy tắc dự án |
| Kích thước | web: `mem_limit: 448m`, `cpus: 1.5`, `NODE_OPTIONS=--max-old-space-size=224`; api: `448m`, `cpus: 2` giữ nguyên | NFR9.1, NFR9.17 |
| Triển khai thật | Ở Operation (lần deploy thật đầu tiên) cùng việc chuyển apex; U3 không deploy VPS | team.md |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| `web` (đổi) | Public site Next.js | `ipv4_address: 172.30.0.14` (ngoài `ip_range` của mạng nên không đụng địa chỉ cấp tự động); tmpfs `.next/cache:size=64m,mode=1777` và `/tmp:size=16m`; env mới `REVALIDATE_SECRET: ${REVALIDATE_SECRET:?set REVALIDATE_SECRET}` (file e2e/lighthouse ghi đè bằng giá trị thử), `INTERNAL_HOSTS`, `SEQ_URL: http://seq:5341`, `SEQ_API_KEY: ${SEQ_INGEST_API_KEY:-}` (cùng khóa ghi của api, ánh xạ tên), `UMAMI_WEBSITE_ID`, `UMAMI_SCRIPT_ORIGIN` (trống = tắt), `NODE_OPTIONS` | Web production dừng khởi động khi `REVALIDATE_SECRET` rỗng hoặc < 32 ký tự (NFR6.2); tổng RAM tmpfs 80 MB nằm trong ngân sách ≤ 380 MB (NFR9.17) |
| `api` (đổi) | API đọc nội dung, sinh CV PDF, gọi làm mới | env mới `WEB_REVALIDATE_URL=http://web:3000/internal/revalidate`, `REVALIDATE_SECRET: ${REVALIDATE_SECRET:?set REVALIDATE_SECRET}`, `ClientAddress__InternalClients=172.30.0.14`; `ClientAddress__TrustedProxies` vẫn `172.30.0.10` (cloudflared); chính sách `cv-download` trong `appsettings.json` | api dừng khởi động khi bật notifier mà `REVALIDATE_SECRET` thiếu/ngắn, và khi cấu hình chính sách giới hạn (`public-read`, `cv-download`) sai (NFR6.15) |
| Ảnh `api` (đổi) | Runtime của QuestPDF | `deploy/api.Dockerfile` dùng `dotnet/aspnet:10.0-alpine` (musl, `apk`). Hướng mặc định: giữ Alpine, thêm gói `apk` `fontconfig`, `freetype`, `libstdc++` và dùng native asset SkiaSharp cho musl (`SkiaSharp.NativeAssets.Linux.NoDependencies` hoặc bản `musl` tương ứng; tên gói đúng chốt ở spike). Phông `Be Vietnam Pro` (OFL) và giấy phép sao chép vào `/app/fonts` và đăng ký bằng đường dẫn tệp (`FontManager.RegisterFont` từ luồng), không phụ thuộc thư mục phông hệ thống; `XDG_CACHE_HOME=/tmp` để bộ nhớ đệm fontconfig ghi vào tmpfs khi ảnh `read_only`. Nếu QuestPDF/SkiaSharp không chạy ổn trên musl, đổi nền sang `dotnet/aspnet:10.0` (Debian; gói `libfontconfig1`, `libfreetype6`), hệ quả: ảnh lớn thêm ~100 MB và Trivy quét lại | Spike đầu Code Generation phải sinh PDF thật (tiếng Việt có dấu) trong ảnh chạy `read_only`, không root, `mem_limit 448m`; kết quả ghi lại và là điều kiện của NFR1.14/NFR9.15 |
| Cloudflare zone | Cấu hình biên | Không cache HTML, `/cv.pdf`, `/internal/*`; tắt tự chèn Web Analytics (tránh script lạ phá CSP, NFR6.31); không bật HSTS cấp zone (sẽ áp cả `odoo-school`; web tự đặt HSTS, NFR6.1); kiểm Bot Fight Mode không vi phạm CSP | Làm tay khi chuyển apex (README mục 3.5) |
| Cloudflare Tunnel `portfolio` | Ingress | Thêm rule `/internal` → 404 theo bảng route (đã soạn ở U1), gồm apex/www/preview | Làm tay khi chuyển apex ở Operation |
| Giám sát uptime ngoài VPS | Giám sát | UptimeRobot/Better Stack: `https://tienanh2709.id.vn/` và `/health/ready`, mỗi 5 phút | Bật khi chuyển apex (README mục 4) |
| Umami | Số liệu truy cập | Không do U3 cung cấp; U3 chỉ đọc hai biến môi trường (Q2) | Thuộc U9 |
| Seq | Log | Dùng sẵn; thêm truy vấn lưu sẵn và tín hiệu email cho web (xem `monitoring-design.md`) | Q3 |

## Chính sách địa chỉ khách của API (đổi mã U2, theo Q1 = A)

| Thành phần | Quy tắc |
|---|---|
| Cấu hình | `ClientAddress__TrustedProxies` (cloudflared) giữ nguyên; thêm `ClientAddress__InternalClients` (web) |
| `ClientAddress.Resolve` | Tin `CF-Connecting-IP` nếu kết nối tới từ địa chỉ trong `TrustedProxies` **hoặc** `InternalClients`; kết nối từ nơi khác: bỏ qua header, dùng địa chỉ kết nối |
| Điều kiện miễn `public-read` (chính xác) | Miễn khi và chỉ khi: kết nối tới từ `InternalClients` **và** không có `CF-Connecting-IP` hợp lệ. Khi có header hợp lệ, yêu cầu được tính theo IP khách. Mã hiện chỉ có `ComesThroughTrustedProxy`; phải sửa để phân biệt hai trường hợp (thêm `ComesFromInternalClient` và kiểm thiếu header) |
| Chuyển tiếp IP khách | `apiFetch` (dựng trang) **không** gửi `CF-Connecting-IP` nên được miễn; chỉ route handler `/cv.pdf` (LC5) gửi lại giá trị `CF-Connecting-IP` nhận từ cloudflared (bảng route tunnel không có route riêng cho `/cv.pdf`: nó đi qua web) |
| Giới hạn `cv-download` | `AnchoredFixedWindowLimiter` 10/phút, `Scope: PerClient` (phân vùng theo `ClientAddress.Resolve`), không có miễn trừ; chỉ gắn vào `cv.pdf`, không gắn vào `cv/availability` |
| E2E và Lighthouse | Không có cloudflared, nên yêu cầu `cv.pdf` không mang `CF-Connecting-IP` và dồn vào một phân vùng của web; `docker-compose.e2e.yml` đặt `ClientAddress__InternalClients` cho địa chỉ web của stack đó và test 429 tự đặt `CF-Connecting-IP` khác nhau (test tích hợp ở API, nơi web giả gửi header); Lighthouse dùng ngưỡng đủ cao hoặc chạy ba lần cách nhau để không chạm 10/phút |
| Test | 50 rps dựng trang qua web không sinh 429 từ API; hai IP khác nhau gọi `cv.pdf` qua web có hạn mức riêng; yêu cầu từ container không tin cậy tự đặt `CF-Connecting-IP` bị bỏ qua; yêu cầu từ `InternalClients` có header vẫn bị tính theo IP khách |

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| `REVALIDATE_SECRET` | U3 | U3 (web, api) | `.env` quyền 600 trên VPS và GitHub Environment `production`; chỉ hai service đọc |
| Mạng Compose `portfolio` | U1 | U2, U3 | Không publish port; không dịch vụ mới ngoài mạng |
| Seq | U1 | U2, U3 | Khóa ghi (`SEQ_INGEST_API_KEY`) cho web cùng api; khóa đọc chỉ cho người dùng qua Access |
| PostgreSQL trên host | U2 | U2, U3 (qua API) | Web không truy cập database |

## Assumptions & Open Questions

### Assumptions

- Địa chỉ `172.30.0.14` chưa bị dịch vụ nào dùng trong mạng `portfolio` (đã đối chiếu `.10`–`.13` trong Compose). [assumption]
- Ảnh nền hiện tại của api có hoặc cần thêm các gói gốc cho SkiaSharp; kiểm bằng build ảnh thật ở Code Generation, nên danh sách gói trong bảng là đề xuất. [assumption]
- Quyền `SEQ_API_KEY` của web dùng khóa ghi hiện có của api để khỏi tạo khóa mới; khóa được truyền qua `.env`. [assumption]

### Open questions

- Không còn câu hỏi mở cho chủ dự án ở bước này.

## Sources

- `construction/u3-public-site/nfr-design/*` (performance-design, security-design, logical-components), `nfr-requirements/*`
- `construction/u3-public-site/functional-design/functional-spec.md` (functional-spec: PS14, PS22, PS27, PS33, PS36)
- `inception/domain-design/components.md` (components: web, api, content, rate limiting)
- `construction/u3-public-site/infrastructure-design/infrastructure-design-questions.md`
- `deploy/docker-compose.yml`, `deploy/README.md`, `src/Portfolio.Api/appsettings.json`, `src/Portfolio.Application/Network/ClientAddress.cs`
