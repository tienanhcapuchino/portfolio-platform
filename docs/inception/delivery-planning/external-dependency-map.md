# External Dependency Map – Portfolio cá nhân

Đầu vào: `bolt-plan.md` (cùng thư mục), `contract-summary.md`, `unit-of-work.md`, `raid-log.md` (Ideation), `team-practices.md` và [Q4] trong `delivery-planning-questions.md`. Tài liệu đứng một mình: **Bolt** là một lượt xây một Unit of Work, kết thúc bằng thứ chạy được; **phụ thuộc ngoài** là thứ nằm ngoài code mà một Bolt cần có trước khi chạy được. Theo [Q4] = A, mỗi thứ được chuẩn bị đúng lúc, trước Bolt cần nó, và mọi thao tác trên VPS dùng chung (với Odoo `odoo-school` và site `tienanh2709.id.vn`) dồn vào giai đoạn Operation.

Cách đọc bảng: "Chủ" là người làm; "Thời gian" là ước lượng; "Nếu chậm" là việc làm để Bolt không bị chặn.

## Phụ thuộc cho Construction (làm trên máy dev)

| ID | Phụ thuộc | Chủ | Thời gian | Bolt bị chặn | Nếu chậm |
|---|---|---|---|---|---|
| X1 | Docker Desktop (WSL 2) chạy được trên máy dev (đã có Docker 29.10) | Chủ dự án | Có sẵn | 1 đến 10 (Testcontainers) | Nếu Docker dừng, không chạy được `dotnet test` có Testcontainers; khởi động lại Docker Desktop |
| X2 | Khởi tạo git repository, `.gitattributes` (`* text=auto eol=lf`, `*.ps1 text eol=crlf`) và commit đầu tiên | Chủ dự án | Dưới 1 giờ | 1 | Không có việc thay thế; phải làm trước khi bắt đầu Unit đầu tiên |
| X3 | GitHub repository private, branch protection cho `main` (PR và check `ci.yml` bắt buộc) | Chủ dự án | Dưới 1 giờ | 1 (`ci.yml` chạy được), merge mọi PR | Làm việc cục bộ trước, merge khi bật; giả định A4 (phút Actions đủ dùng) còn chưa kiểm chứng |
| X4 | Cloudflare Turnstile test key (khóa kiểm thử công khai của Cloudflare) | Chủ dự án | Có sẵn | 5 (U8) | Test key luôn có sẵn; khóa thật chỉ cần ở Operation |
| X5 | Umami cục bộ trong Compose và khóa API đọc | Chủ dự án và AI | Trong Bolt | 3 (script), 10 (U9) | Dùng bản giả (mock) của Umami cho test; U9 suy giảm có chủ đích (C13) |
| X6 | RustFS cục bộ trong Compose (S3 API) | Chủ dự án và AI | Trong Bolt | 6 (U5) | Dùng MinIO hoặc Garage tương thích S3 cho test nếu RustFS 1.0 lỗi (R3) |
| X7 | Seq cục bộ trong Compose | Chủ dự án và AI | Trong Bolt | 1 | Log ra console, gắn Seq sau |
| X8 | Nội dung song ngữ (hồ sơ, 3 case study, 2 bài blog, trang chính sách, CV) | Chủ dự án | Cả tháng, viết song song | 9 (U10 chạy kiểm tra), và nội dung thật cho Operation | Dùng dữ liệu mẫu cho tới Bolt 7; U10 hiển thị mục Thiếu và không cho xác nhận ra mắt cho tới khi đủ |
| X9 | Chốt cách đóng gói lệnh đặt lại 2FA trên VPS (OQ-DD4, OQ-UG3) | Chủ dự án | Vài giờ | 4 (Code Generation của U4) | Mặc định lệnh chạy `docker compose run` trong thư mục `/opt/portfolio`, chốt khi vào U4 |

## Phụ thuộc cho giai đoạn Operation (làm trên VPS và Cloudflare; không thuộc các Bolt)

Chưa chặn Bolt nào; liệt kê để biết trước. Mọi thay đổi phải không ảnh hưởng Odoo `odoo-school`.

| ID | Phụ thuộc | Chủ | Thời gian | Chặn | Nếu chậm |
|---|---|---|---|---|---|
| O1 | Database và user riêng trên PostgreSQL 17 của host, cấu hình `listen_addresses` và `pg_hba` cho Docker (R2, I4) | Chủ dự án | Nửa ngày kể cả kiểm tra Odoo | Deploy đầu tiên | Sao lưu cấu hình trước khi sửa; kiểm tra Odoo sau mỗi thay đổi; không có đường thay thế |
| O2 | Tunnel `vps-portfolio`, route cho host public, admin, stats, logs, storage; chuyển route apex `tienanh2709.id.vn` sang portfolio ở lần deploy thật đầu tiên | Chủ dự án | Vài giờ | Deploy đầu tiên, ra mắt | Giữ site cũ cho tới khi sẵn sàng; chỉ sửa route apex và `www` (R6) |
| O3 | Cloudflare Access cho các host admin, stats, logs, storage và user `deploy` | Chủ dự án | Vài giờ | Deploy đầu tiên | Không mở admin ra công khai khi chưa có Access |
| O4 | Khóa Turnstile thật, bucket R2 và token sao lưu | Chủ dự án | Vài giờ | Ra mắt, sao lưu | Sao lưu ngoài VPS bắt buộc trước ra mắt (ADR-010, ADR-011) |
| O5 | Dịch vụ uptime ngoài VPS (UptimeRobot hoặc Better Stack) và heartbeat cho backup (ADR-012) | Chủ dự án | Vài giờ | Ra mắt | Đo uptime ≥ 99,5% (A1) cần có từ ngày ra mắt |
| O6 | Secret trong GitHub Environments và `.env` quyền 600; `SSH_KNOWN_HOSTS` | Chủ dự án | Vài giờ | Deploy đầu tiên | Không commit secret; không dùng `ssh-keyscan` |

## Ánh xạ Bolt sang phụ thuộc

| Bolt | Unit | Phụ thuộc ngoài cần có |
|---|---|---|
| 1 | U1 | X1, X2, X3, X7 |
| 2 | U2 | X1 |
| 3 | U3 | X1, X5 (script Umami) |
| 4 | U4 | X1, X9 |
| 5 | U8 | X1, X4 |
| 6 | U5 | X1, X6 |
| 7 | U6 | X1 |
| 8 | U7 | X1 |
| 9 | U10 | X1, X8 |
| 10 | U9 | X1, X5 |

## Assumptions & Open Questions

### Assumptions

- Thời gian ở bảng là ước lượng của bước này, chưa kiểm chứng. [assumption]
- Máy dev có đủ tài nguyên để chạy Compose cục bộ (PostgreSQL, RustFS, Umami, Seq). [assumption]

### Open questions

- Giả định A4 (giới hạn phút GitHub Actions miễn phí đủ dùng) còn chưa kiểm chứng; theo dõi từ Bolt 1.

## Sources

- `inception/delivery-planning/bolt-plan.md`
- `inception/delivery-planning/delivery-planning-questions.md` ([Q4])
- `inception/units-generation/unit-of-work.md`
- `inception/units-generation/unit-of-work-dependency.md`
- `inception/contract-design/contract-summary.md`
- `inception/domain-design/components.md`
- `inception/requirements-analysis/requirements.md`
- `inception/practices-discovery/team-practices.md`
- `docs/ideation/feasibility/raid-log.md`
