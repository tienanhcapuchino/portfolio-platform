# Infrastructure Specification – u5-media

Đầu vào: `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md` (nfr-design), `components.md`, `functional-spec.md`, `contract-summary.md` và [Q1]–[Q3] trong `infrastructure-design-questions.md`. Cấu hình hiện có lấy từ `deploy/docker-compose.yml`. Chỉ dùng Docker Compose, Cloudflare Tunnel/Access và GitHub Actions; không AWS; không publish port.

## Deployment

| Facet | Lựa chọn | Lý do |
|---|---|---|
| Compute | Thêm một service `rustfs` vào `deploy/docker-compose.yml` (image pin theo phiên bản và digest như `seq` và `cloudflared`); phần xử lý ảnh nằm trong container `api` có sẵn | Một VPS, ít thành phần nhất |
| Mạng | `rustfs` chỉ nằm trên mạng `portfolio` với địa chỉ cố định 172.30.0.14 (dải IP động của Compose là .128/25 nên không đụng), không `ports:`; chỉ `api` gọi tới (cổng S3 nội bộ); console web của RustFS tắt | project.md: không publish port; NFR6.4 |
| Đường ảnh công khai | `GET /api/public/media/{id}.webp` do API phục vụ, đọc từ RustFS qua mạng nội bộ; route Tunnel `^/api/public/` tới `api:8080` của apex đã có nên không cần route mới; CSP `img-src 'self'` giữ nguyên. Host xem trước (`portfolio-preview`) chuyển mọi thứ tới web nên ảnh không hiện ở đó (chấp nhận, ghi chú cho Operation). Cloudflare không cache `/api/*` mặc định nên cần thêm một Cache Rule cho `/api/public/media/*` (cache theo `Cache-Control` của origin). `publicPath` là `/api/public/media/{id}.webp`; mục C16 trong `contract-summary.md` của intent nêu hostname media riêng được thay bằng quyết định này và phải sửa lại ở bản hợp đồng khi cập nhật OpenAPI | [Q1], NFR15.1, NFR6.4, NFR13.3 |
| Bộ nhớ | `compose-rules.ps1` cộng `ReservedMemoryMb` (448) vào tổng các `mem_limit` của stack: hiện là 2048 + 448 = 2496 so với trần 2560 MB. Khi `rustfs` (192m) thành service thật thì phần dự trữ cho RustFS phải bỏ đi: đổi `ReservedMemoryMb` từ 448 xuống 256 (chỉ còn phần của Umami), tổng mới 2048 + 192 + 256 = 2496 ≤ 2560. Việc sửa hằng số và bình luận trong `compose-rules.ps1` là việc của Code Generation. `api` giữ 448m, `MaxConcurrentProcessing` khởi đầu 1; ước lượng đỉnh bộ nhớ một ảnh 40 triệu điểm ảnh khoảng 160 MB giải mã cộng khoảng 40 MB bộ đệm thu nhỏ và mã hóa, cộng nền API khoảng 150 MB, tổng khoảng 350 MB cho một ảnh 40 triệu điểm ảnh, sát hoặc vượt trần heap khoảng 336 MB. Vì vậy ngưỡng 40 triệu điểm ảnh với `MaxConcurrentProcessing` = 1 vẫn cần đo thật, và nếu không đạt thì hạ ngưỡng điểm ảnh ở NFR13.2 (ví dụ 25 triệu) thay vì giữ nguyên; kích thước `tmpfs: /tmp` của `api` giữ như hiện có vì xử lý ảnh chạy trong bộ nhớ | NFR9.1, NFR13.14 |
| Lưu trữ | Named volume `mediadata` gắn vào `rustfs`; hạn mức 2 GB kiểm soát ở tầng ứng dụng, không ở Docker | NFR13.4 |
| Bucket | API tự tạo bucket (idempotent) khi khởi động nếu chưa có; khóa truy cập chỉ trong biến môi trường | [Q2], NFR6.3 |
| Môi trường | Một môi trường production (VPS dùng chung), cục bộ bằng Compose, E2E bằng `docker-compose.e2e.yml` có thêm `rustfs` | team.md |
| Giới hạn body | `AdminBodyLimit` của endpoint tải ảnh 5 MB cộng 64 KB. Trên production route `/api/admin/` đi thẳng Tunnel tới `api`, không qua nginx admin, nên giới hạn thật là API và Cloudflare (mặc định đủ cho thân dưới 100 MB); `client_max_body_size` chỉ cần đặt ở `nginx.e2e.conf` có proxy. Thời gian chờ lớn hơn 60 giây ở mọi tầng có proxy | NFR14.1, `performance-design.md` |
| Cache | API trả `Cache-Control: public, max-age=31536000, immutable` cho ảnh; Cloudflare cache theo phản hồi đó | NFR13.3 |
| Không ảnh hưởng Odoo | Không đụng container, mạng hay volume của `odoo-school`; thêm service chỉ trong stack portfolio | NFR9.2 |
| IaC | Compose, `compose-rules.ps1` (kiểm tra có `mem_limit`, không publish port, bí mật đúng nơi) | Hiện có |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| `rustfs` | Kho đối tượng S3 cho ảnh WebP | Image pin theo tag và digest (chốt ở Code Generation, xác nhận phiên bản ổn định khi đó); cổng S3 nội bộ (mặc định 9000 theo giả định); dữ liệu ở `/data` gắn volume `mediadata`; console web tắt hoặc không định tuyến; chạy bằng người dùng không phải root với quyền ghi volume; kiểm tra sức khỏe bằng lệnh có trong image hoặc `wget` tới điểm sức khỏe của RustFS; `mem_limit` 192m; không `ports:`; `restart: unless-stopped`. Thêm `rustfs` vào `LongRunningWithHealthCheck` và `RUSTFS_ACCESS_KEY`, `RUSTFS_SECRET_KEY` vào danh sách bí mật của `compose-rules.ps1` | Mọi thông số riêng của RustFS là giả định cần kiểm chứng ở Code Generation (không kiểm chứng được từ repo); lối thoát sang Garage hoặc R2 chỉ đổi endpoint (NFR9.1) |
| `api` (mở rộng) | Xử lý ảnh, S3 client, tác vụ nền | Thêm biến `Media__Endpoint`, `Media__Bucket`, `Media__AccessKey`, `Media__SecretKey`, `Media__MaxConcurrentProcessing`; **không** có `depends_on` tới `rustfs`, để API luôn khởi động độc lập. Bucket được tạo bằng tác vụ khởi động thử lại nền (thử mỗi 10 giây tới khi thành công) và thử lại khi tải ảnh đầu tiên nếu chưa có | Lỗi RustFS không làm API ngừng (NFR13.6) |
| PostgreSQL (host dùng chung) | Bảng `media`, `media_usages`, khóa ngoại `projects.cover_media_id` | Migration additive qua `migrator` | NFR12.1 |
| `cloudflared` | Đường vào Tunnel | Không đổi; không route mới | [Q1] |
| `seq` | Log và chỉ số | Không đổi; thêm tín hiệu và cảnh báo (xem `monitoring-design.md`) | NFR13.10 đến NFR13.13 |

## Bí mật

| Biến | Nơi lưu | Dùng bởi |
|---|---|---|
| `RUSTFS_ACCESS_KEY`, `RUSTFS_SECRET_KEY` | `.env` quyền 600 trên VPS, GitHub Environment `production` | `rustfs`, `api` |

Hai khóa được thêm vào danh sách bí mật của `compose-rules.ps1` chỉ cho `rustfs` và `api`; không có giá trị mặc định trong Compose; không ghi vào repo, image hay log (NFR6.3).

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| Service `rustfs` và bucket ảnh | U5 | U6, U7 (ảnh bài viết và hồ sơ ở các Unit sau) | Chỉ API truy cập qua mạng nội bộ; đường công khai luôn qua API |
| PostgreSQL | U1 | U5 và các Unit khác | Như hiện có |

## Sources

- `nfr-design/*.md`, `components.md`, `functional-spec.md`, `contract-summary.md`
- `deploy/docker-compose.yml`, `scripts/lib/compose-rules.ps1`
- `infrastructure-design-questions.md` ([Q1], [Q2], [Q3])

## Assumptions & Open Questions

- Mức `mem_limit` 192m cho `rustfs` là giả định đến khi đo thật. [assumption]
- Mọi thông số riêng của RustFS (tag, cổng S3, đường dẫn dữ liệu, điểm sức khỏe, cách tắt console) là giả định cần kiểm chứng ở Code Generation. [assumption]
