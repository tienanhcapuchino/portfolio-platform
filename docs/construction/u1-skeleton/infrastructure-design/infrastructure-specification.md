# Infrastructure Specification – u1-skeleton

Đầu vào: `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md`, `contract-summary.md` và [Q1]–[Q4] trong `infrastructure-design-questions.md`.

## Deployment

| Facet              | Choice                                                                                                                                                                                              | Rationale                                                                                 |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Compute            | Container trong Docker Compose trên một VPS Ubuntu (4 vCPU, 8 GB) dùng chung với Odoo                                                                                                               | Stack đã chốt, một instance mỗi service                                                   |
| Ingress            | Cloudflare → tunnel mới `portfolio` → container `cloudflared` trong mạng Compose [Q1]                                                                                                               | Không publish port; tunnel `vps-portfolio` và Odoo giữ nguyên                             |
| Mạng               | Một mạng bridge `portfolio`, subnet `172.30.0.0/24`, `ip_range` cấp động `172.30.0.128/25`; IP cố định ngoài dải đó: `cloudflared` `.10`, `api` `.11`, `migrator` `.12`, `db-isolation-check` `.13` | Địa chỉ ổn định cho quy tắc database và proxy tin cậy; container khác không thể nhận nhầm |
| Đường tới database | TCP tới địa chỉ Docker bridge của host qua `host.docker.internal` (`host-gateway`) [Q2]; chỉ `api`, `migrator`, `db-isolation-check`                                                                | Giống máy dev và E2E                                                                      |
| Lưu trữ            | Volume `seqdata`; `api`, `web`, `admin` chạy `read_only` với `tmpfs`                                                                                                                                | U1 không có dữ liệu nghiệp vụ ngoài database                                              |
| Môi trường         | Máy dev (Windows, Docker Desktop), E2E (runner GitHub), production; không có staging                                                                                                                | Đã chốt ở thực hành đội                                                                   |
| IaC                | File Compose, file cấu hình mẫu và script `pwsh` trong repo; route, Access và cấu hình host theo checklist                                                                                          | Một VPS, một người vận hành                                                               |
| File Compose       | `deploy/docker-compose.yml` (nền; `cloudflared` thuộc profile `edge`) và `deploy/docker-compose.e2e.yml`                                                                                            | Máy dev không chạy tunnel                                                                 |
| Image              | GHCR, package công khai, tag = commit SHA; image ngoài pin phiên bản và digest                                                                                                                      | Repo công khai [Q4]; VPS không cần thông tin đăng nhập registry                           |

### Giới hạn tài nguyên

| Service                                                | RAM          | CPU  | Khởi động lại    |
| ------------------------------------------------------ | ------------ | ---- | ---------------- |
| api                                                    | 448 MB       | 2    | `unless-stopped` |
| web                                                    | 448 MB       | 1,5  | `unless-stopped` |
| admin                                                  | 64 MB        | 0,25 | `unless-stopped` |
| seq                                                    | 704 MB       | 1    | `unless-stopped` |
| cloudflared                                            | 64 MB        | 0,25 | `unless-stopped` |
| migrator                                               | 256 MB       | 1    | không            |
| seq-init                                               | 64 MB        | 0,25 | không            |
| Dành cho Umami và RustFS                               | 448 MB       | –    | –                |
| **Tổng stack deploy**                                  | **2.496 MB** | –    | –                |
| db-isolation-check (chạy theo yêu cầu, kể cả trên VPS) | 128 MB       | 0,5  | không            |
| smoke (chạy theo yêu cầu)                              | 128 MB       | 0,5  | không            |
| Lighthouse (chỉ máy dev và runner)                     | 1,5 GB       | 2    | không            |

Ba service chạy theo yêu cầu không nằm trong stack deploy; `db-isolation-check` và `smoke` chỉ chạy khi `migrator` và `seq-init` đã xong nên không đẩy mức dùng thực quá 2,5 GB.

## Infrastructure Services

| Service                        | Role           | Configuration                                                                                            | Notes                                                                                                                                                            |
| ------------------------------ | -------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PostgreSQL 17 (host)           | database       | Database và user `portfolio` riêng; `CONNECTION LIMIT 25`; `scram-sha-256`                               | Dùng chung instance với Odoo; xem bảng dưới                                                                                                                      |
| cloudflared                    | ingress        | Image pin; token trong `.env.cloudflared` (600) chỉ service này đọc                                      | Không bao giờ dùng token của `vps-portfolio`: hai connector cùng tunnel sẽ chia request của Odoo sang container không tới được Nginx                             |
| Cloudflare DNS và Tunnel route | dns            | Bảng route dưới                                                                                          | Quản lý trên dashboard                                                                                                                                           |
| Cloudflare Access              | access control | Ứng dụng cho `portfolio-admin`, `portfolio-logs` và `portfolio-preview`, Include Emails = email chủ site | Có trước khi route tương ứng hoạt động                                                                                                                           |
| Cloudflare CDN                 | cdn            | Chỉ cache `/_next/static/*` và ảnh; không cache HTML, `/api/*`, `/health/ready`                          | HTML mang nonce theo request nên không được cache; tắt tự chèn script Web Analytics (từ 25/12/2026: đã bật, CSP mở đúng hai origin của Cloudflare Web Analytics) |
| Seq                            | log store      | Retention 7 ngày do `seq-init` đặt; xác thực bật ở production                                            | Chạy root theo ngoại lệ đã nêu ở yêu cầu                                                                                                                         |

### Route của tunnel `portfolio` (theo thứ tự)

| Hostname và đường dẫn                              | Đích                                             | Thời điểm                                                                            |
| -------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------ |
| `portfolio-logs.tienanh2709.id.vn`                 | `http://seq:80`                                  | Trước lần deploy đầu, sau Access                                                     |
| `portfolio-preview.tienanh2709.id.vn`              | `http://web:3000`                                | Tạo sau Access ở lần deploy đầu; gỡ route và ứng dụng Access sau khi chuyển apex đạt |
| `portfolio-admin.tienanh2709.id.vn` `^/api/admin/` | `http://api:8080`                                | Lần deploy đầu, sau Access                                                           |
| `portfolio-admin.tienanh2709.id.vn`                | `http://admin:8080`                              | Lần deploy đầu, sau Access                                                           |
| `tienanh2709.id.vn` `^/health/ready$` [Q3]         | `http://api:8080`                                | Chuyển apex                                                                          |
| `tienanh2709.id.vn` `^/api/public/`                | `http://api:8080`                                | Chuyển apex                                                                          |
| `tienanh2709.id.vn`                                | `http://web:3000`                                | Chuyển apex                                                                          |
| `www.tienanh2709.id.vn`                            | `http://web:3000`, kèm Redirect Rule 301 về apex | Chuyển apex                                                                          |

Route `odoo-school` không bị đụng tới; SSH qua Access vẫn thuộc tunnel host.

### Chuyển apex và quay lại

| Bước | Chuyển                                                                                                            | Quay lại                                                                                                                                                      |
| ---- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Kiểm tra qua `portfolio-preview`; ghi lại cấu hình route cũ                                                       | –                                                                                                                                                             |
| 2    | Gỡ hostname `tienanh2709.id.vn` và `www` khỏi `vps-portfolio`; kiểm tra bản ghi CNAME cũ đã biến mất, còn thì xóa | Gỡ hai hostname khỏi `portfolio`; xóa CNAME còn sót                                                                                                           |
| 3    | Thêm hai hostname vào `portfolio` theo bảng route                                                                 | Thêm lại vào `vps-portfolio`: service `https://localhost:443`, HTTP Host Header và Origin Server Name `tienanh2709.id.vn`, No TLS Verify bật (runbook Bước 4) |
| 4    | Redirect Rule `www` → apex giữ ở cả hai chiều                                                                     | như bên trái                                                                                                                                                  |
| 5    | Kiểm tra apex, `www`, `/health/ready` và `odoo-school`                                                            | Kiểm tra apex, `www` và `odoo-school`                                                                                                                         |

Nginx và site cũ không bị sửa.

### Thay đổi trên PostgreSQL của host

"Địa chỉ bridge" là địa chỉ IPv4 của `docker0` trên VPS (thường `172.17.0.1`), đọc từ host trước khi cấu hình; `host-gateway` trỏ tới địa chỉ này.

| Bước | Nội dung                                                                                                                                                                                                                                                                         | Ảnh hưởng tới Odoo                                        |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| 1    | Sao lưu `postgresql.conf`, `pg_hba.conf`; kiểm tra Odoo đang chạy; kiểm subnet `172.30.0.0/24` chưa bị dùng; kiểm số kết nối còn trống của instance lớn hơn trần 25 cộng dự phòng                                                                                                | Không                                                     |
| 2    | Kiểm tra rule rộng `172.16.0.0/12` của runbook trong `pg_hba.conf` và UFW. Nếu có và chủ dự án xác nhận không gì dùng nó (Odoo chạy `--network host`) thì gỡ; nếu giữ thì dòng `reject` ở bước 3 vẫn chặn mạng portfolio                                                         | Không khi đã xác nhận                                     |
| 3    | Thêm lên đầu `pg_hba.conf`, theo thứ tự: (a) cho user `portfolio` vào database `portfolio` từ `.11`, `.12`, `.13` (từng địa chỉ /32); (b) `reject` user `portfolio` với mọi database từ mọi địa chỉ IPv4, IPv6 và socket; (c) `reject` mọi user, mọi database từ `172.30.0.0/24` | Không: dòng chỉ khớp user `portfolio` hoặc mạng portfolio |
| 4    | UFW: cho `.11`, `.12`, `.13` tới địa chỉ bridge, cổng 5432                                                                                                                                                                                                                       | Không                                                     |
| 5    | Trước khi áp: kiểm file cấu hình không có lỗi (`pg_hba_file_rules` và `pg_file_settings`, cột `error` rỗng). Reload                                                                                                                                                              | Không                                                     |
| 6    | Nếu PostgreSQL chưa nghe trên địa chỉ bridge: thêm địa chỉ đó vào `listen_addresses` cùng `localhost` (giữ các giá trị đang có), thêm override khởi động sau Docker, kiểm lỗi như bước 5, rồi **khởi động lại** vào lúc chủ dự án chọn [Q2]                                      | Odoo gián đoạn ngắn                                       |
| 7    | Kiểm tra Odoo trả lời; khi đã có mạng và image trên VPS thì chạy `db-isolation-check`                                                                                                                                                                                            | –                                                         |

Quay lại: chép lại hai file đã sao lưu, khôi phục rule UFW (kể cả rule đã gỡ), xóa override, reload hoặc khởi động lại, kiểm Odoo.

Máy dev và E2E: cùng cặp quy tắc cho phép/`reject` theo user `portfolio`; địa chỉ nguồn mà PostgreSQL trên Windows và trên runner nhìn thấy được xác định khi dựng.

### Cấu hình và secret

| Mục                                                                   | Nơi đặt                                                                                                     |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Chuỗi kết nối, mật khẩu quản trị và khóa Seq, `COMPOSE_PROFILES=edge` | `/opt/portfolio/shared/.env`, quyền 600, chủ `deploy`; Compose dùng nó để thay biến, không `env_file` chung |
| Token tunnel `portfolio`                                              | `/opt/portfolio/shared/.env.cloudflared`, quyền 600                                                         |
| Proxy tin cậy của api (NFR6.8)                                        | Biến cấu hình = `172.30.0.10`                                                                               |
| Môi trường ASP.NET                                                    | `Production` trên VPS; khác `Production` ở máy dev và E2E                                                   |
| HSTS                                                                  | Do ứng dụng đặt; không bật HSTS cấp zone ở Cloudflare vì sẽ áp cả `odoo-school`                             |

### Biến theo service và user chạy

| Service            | Nhận secret                  | User                                              |
| ------------------ | ---------------------------- | ------------------------------------------------- |
| api                | chuỗi kết nối, khóa ghi Seq  | không phải root                                   |
| migrator           | chuỗi kết nối, khóa ghi Seq  | không phải root                                   |
| db-isolation-check | thông tin đăng nhập database | không phải root                                   |
| web, admin         | không                        | không phải root (`admin` dùng nginx-unprivileged) |
| seq                | mật khẩu quản trị            | root theo ngoại lệ                                |
| seq-init           | mật khẩu quản trị            | không phải root                                   |
| smoke              | khóa đọc Seq                 | không phải root                                   |
| cloudflared        | token tunnel                 | không phải root                                   |

`verify.ps1` và `ci.yml` kiểm file Compose cho quy tắc biến; user của image tự dựng được kiểm trong `test.yml` (NFR6.4).

### Bố cục trên VPS

| Đường dẫn trong `/opt/portfolio` | Nội dung                                                                               |
| -------------------------------- | -------------------------------------------------------------------------------------- |
| `releases/<sha>/`                | File Compose, file cấu hình đi kèm và `release.env` (tag = SHA, digest của từng image) |
| `current`, `previous`            | Liên kết tới release đang chạy và release trước                                        |
| `shared/`                        | Các file `.env` và secret, không thuộc release nào                                     |

Mọi lệnh Compose dùng tên project cố định `portfolio`, nên đổi thư mục release không tạo stack mới. Giữ 3 release gần nhất và image của chúng; ước tính dưới 3 GB đĩa, đo lại khi dựng image.

## Shared Infrastructure

| Shared Resource              | Owner Unit  | Consumer Units          | Access Boundary                                      |
| ---------------------------- | ----------- | ----------------------- | ---------------------------------------------------- |
| Mạng và file Compose         | U1          | U2–U10                  | Service mới thêm vào mạng `portfolio`, không `ports` |
| Database `portfolio`         | U1          | U2–U10                  | Một user ứng dụng; trần 25 kết nối                   |
| Tunnel `portfolio` và Access | U1          | U4, U5, U9              | Hostname quản trị luôn sau Access                    |
| Seq                          | U1          | Mọi Unit                | Ghi bằng khóa ghi trong mạng Compose                 |
| Ngân sách RAM 2,5 GB         | U1          | U5 (RustFS), U9 (Umami) | Phần dành sẵn 448 MB                                 |
| VPS và PostgreSQL            | Ngoài dự án | Odoo, site cũ           | Chỉ thêm, không sửa cấu hình của chúng               |

## Trình tự lần deploy đầu

| Bước | Việc                                                                                                           | Điều kiện trước          |
| ---- | -------------------------------------------------------------------------------------------------------------- | ------------------------ |
| 1    | User `deploy`, SSH qua Access, secret trong Environment `production`                                           | Repo trên GitHub         |
| 2    | Chạy `deploy.yml` chế độ `prepare`: test, build, push image, chép `releases/<sha>` lên VPS; không khởi động gì | Bước 1                   |
| 3    | Chủ dự án đặt các package GHCR thành công khai; kiểm VPS pull được không đăng nhập                             | Bước 2                   |
| 4    | Tạo `shared/.env` từ file mẫu (gồm `COMPOSE_PROFILES=edge`); tạo tunnel `portfolio`, đặt token                 | Bước 2                   |
| 5    | Thay đổi PostgreSQL bước 1–6                                                                                   | Chủ dự án chọn thời điểm |
| 6    | Từ release đã chép: chạy `db-isolation-check` (Compose tạo mạng); khởi động riêng `seq` và `cloudflared`       | Bước 3–5                 |
| 7    | Tạo Access và route `portfolio-logs`; chủ dự án tạo khóa ghi và khóa đọc trong Seq, đặt vào `shared/.env`      | Bước 6                   |
| 8    | Chạy `deploy.yml` bình thường cho cùng SHA                                                                     | Bước 7                   |
| 9    | Tạo Access và route `portfolio-admin`, `portfolio-preview`; kiểm tra; chuyển apex; gỡ preview                  | Bước 8 đạt               |

## Assumptions & Open Questions

### Assumptions

- Subnet, IP cố định, trần kết nối, hostname `portfolio-preview` và `portfolio-logs`, route `www`, giới hạn của ba service chạy theo yêu cầu, bố cục release, số release giữ lại và chế độ `prepare` là đề xuất của bước này. [assumption]

### Open questions

- Cấu hình hiện tại của PostgreSQL trên VPS (đã nghe địa chỉ bridge chưa, rule rộng đã thêm chưa) chưa được kiểm tra; xác định ở Environment Provisioning.
- Bot Fight Mode áp cho cả zone: cần kiểm ở lần deploy đầu rằng script nó chèn không vi phạm CSP và không chặn giám sát uptime.
- Repo công khai [Q4] làm `docs/` (gồm runbook mô tả VPS) và `aidlc/` thành công khai; chủ dự án cần rà trước lần push đầu.
- U3 phải giải quyết ISR với CSP nonce trước khi dựa vào cache trang để giảm tải database.
- Cache readiness 3,5 giây (NFR Design) cho phép kiểm tra database dày hơn mức "nhiều nhất một lần mỗi 5 giây" của NFR9.9; chủ dự án có thể yêu cầu chỉnh NFR9.9.
