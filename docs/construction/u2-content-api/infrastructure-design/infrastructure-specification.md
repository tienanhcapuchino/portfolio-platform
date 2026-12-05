# Infrastructure Specification – u2-content-api

Đầu vào: `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md`, `contract-summary.md` và [Q1]–[Q2] trong `infrastructure-design-questions.md`. Hạ tầng của U1 vẫn áp dụng; tài liệu này chỉ ghi phần U2 thêm hoặc đổi.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute | Container `api` hiện có; không thêm service production | API đọc chạy trong cùng tiến trình |
| Networking | Mạng `portfolio` hiện có; không cổng publish; khách ngoài qua `cloudflared`, web gọi `http://api:8080` | Không đổi đường vào |
| Storage | Database `portfolio` trên PostgreSQL 17 của host; migration mới do `migrator` chạy | Chỉ thêm bảng, image cũ vẫn chạy được |
| Cấu hình | Chính sách `public-read` nằm trong file cấu hình đi kèm image api; không thêm biến môi trường | Giá trị không bí mật, giống nhau mọi môi trường |
| Kết nối database | api đặt thời gian chờ hủy truy vấn 200 ms trong mã; migrator giữ mặc định | Phản hồi lỗi dưới 2 giây khi database treo |
| Environments | Production (VPS), máy dev, stack E2E, stack đo (chỉ máy dev) | Không có staging |
| IaC | File Compose trong `deploy/` | Theo U1 |
| Resource sizing | Giữ nguyên: api 448 MB và 2 CPU, pool 20 kết nối | Kiểm bằng phép đo |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| PostgreSQL 17 (host) | database | Như U1; thêm bảng Content và chỉ mục slug | Không đổi cấu hình server; Odoo không bị đụng |
| `loaddb` (mới, chỉ để đo) | database | PostgreSQL 17, image ghim theo digest, profile `load`, đăng nhập `trust`, user quản trị `loadadmin`, script khởi tạo `deploy/load/init-loaddb.sql` gắn chỉ đọc vào `/docker-entrypoint-initdb.d`, dữ liệu trên `tmpfs`, 512 MB, 1 CPU, health check `pg_isready` trên database `portfolio` qua TCP | Không publish port, không đường tới host; mất dữ liệu khi dừng |
| `loadgen` (mới, chỉ để đo) | load generator | Image công cụ sẵn có thêm một script Node, profile `load`, 128 MB, 0,5 CPU | Gọi thẳng `http://api:8080` |
| Cache, queue, search | – | Không có | `ETag` tính tại api |
| `cloudflared`, Cloudflare | cdn / ingress | Không đổi | Không đặt cache rule cho API |

## Stack đo

File phụ `deploy/docker-compose.load.yml` dùng cùng `docker-compose.yml` và cùng project `portfolio`.

`migrator` và readiness từ chối role có đặc quyền (U1), nên script khởi tạo của `loaddb` tạo role `portfolio` đăng nhập được, không SUPERUSER, CREATEDB, CREATEROLE, REPLICATION, BYPASSRLS, không thuộc role khác, và database `portfolio` do role đó sở hữu. Chuỗi kết nối của stack đo là `Host=loaddb;Port=5432;Database=portfolio;Username=portfolio`.

| Bước | Nội dung |
|---|---|
| 1. Chốt an toàn | Chốt dùng chung (mục dưới), chạy trước mọi lệnh làm đổi container |
| 2. Build | Build lại image `api`, `migrator`, `tools` từ mã hiện tại |
| 3. Trỏ sang database tạm | Script đặt biến môi trường của tiến trình `PORTFOLIO_CONNECTION_STRING` (chuỗi trên) và `ASPNETCORE_ENVIRONMENT=Testing`; biến tiến trình ưu tiên hơn file `--env-file` |
| 4. Bật | `loaddb` healthy, rồi `migrator`, rồi `api` |
| 5. Xác nhận đích | Inspect container `api` đang chạy: chuỗi kết nối phải trỏ `Host=loaddb`; không đúng thì dừng, không nạp. Không in chuỗi kết nối |
| 6. Nạp | `docker compose exec api dotnet Portfolio.Api.dll seed-sample --scale` |
| 7. Đo | `loadgen` làm nóng 10 giây, gửi 50 yêu cầu mỗi giây trong 60 giây; script đọc log api để tính p95, kiểm kích thước phản hồi, `docker stats` và số lần khởi động lại |
| 8. Dọn | Trong khối `finally` (chỉ khi đã qua bước 1): `down` kèm cả hai file Compose và `--profile load`, không `-v`; trả lại hai biến môi trường của tiến trình như trước. Volume Seq được giữ; muốn dùng stack dev thì bật lại |

## Chốt an toàn dùng chung

Script đo và `scripts/e2e.ps1` gọi cùng một hàm trước khi làm đổi container. Hàm chỉ cho chạy khi mọi điều sau đúng; bị từ chối thì script dừng, không bật và không `down` gì.

| Điều kiện cho phép | Nguồn kiểm |
|---|---|
| `ASPNETCORE_ENVIRONMENT` do người chạy khai là `Development`, `Testing` hoặc `E2E`; thiếu thì từ chối | Biến của shell, nếu không có thì file `--env-file`; đọc trước khi script đặt giá trị riêng hay áp file E2E |
| Profile `edge` không bật | `COMPOSE_PROFILES` ở cả shell và file |
| Không tồn tại container `cloudflared` của project `portfolio`, ở bất kỳ trạng thái nào | Docker, lọc theo nhãn project |
| Container `api` hiện có của project, nếu có, không ở `Production` | Inspect container |

Stack cục bộ đang chạy ở `Production` phải được người dùng tự dừng trước. Mỗi trường hợp từ chối, và trường hợp được phép, có test script trong bộ test mà `verify.ps1` chạy.

Luật Compose của repo được thêm: file phụ này vào danh sách file được kiểm, và profile `load` vào nhóm profile theo yêu cầu. Không nới luật nào khác: không cổng, không đường tới host mới, không secret mới.

## Nạp dữ liệu mẫu

| Nơi | Cách chạy | Database |
|---|---|---|
| Máy dev | `dotnet run --project src/Portfolio.Api -- seed-sample`, hoặc `docker compose exec api` khi stack bật với môi trường được phép | `portfolio` của máy |
| E2E | `scripts/e2e.ps1` qua chốt an toàn dùng chung, bật stack, rồi chạy `exec api` sau khi stack healthy | `portfolio` của runner hoặc máy dev (chỉ dữ liệu mẫu nhỏ) |
| Đo | Bước 6 ở trên | `loaddb` |
| Production | Không chạy. Lệnh từ chối khi môi trường của api là `Production`; vì file E2E đổi môi trường thành `E2E`, đường qua script được chặn bằng chốt an toàn dùng chung | – |

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| Khung giới hạn tần suất (mở rộng) | U1, U2 mở rộng | U4 trở đi | Chính sách theo cấu hình |
| Bảng Content trong database `portfolio` | U2 | U5, U6, U7 | Qua tầng truy cập dữ liệu của api |
| Stack đo (`loaddb`, `loadgen`) | U2 | Unit sau cần đo | Chỉ máy dev |

## Assumptions & Open Questions

### Assumptions

- Tên file, service, profile, user quản trị và giới hạn tài nguyên của stack đo là đề xuất của bước này. [assumption]
- Image PostgreSQL chính thức chạy file trong `/docker-entrypoint-initdb.d` ở lần khởi tạo đầu, và `down` kèm `--profile load` gỡ cả service đo; được kiểm khi chạy stack đo ở Code Generation. [assumption]
- Thứ tự ưu tiên biến tiến trình trên `--env-file` theo hiểu biết về Docker Compose; được kiểm ở Code Generation. [assumption]

### Open questions

None.
