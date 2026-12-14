# Infrastructure Specification – u6-admin-content

Đầu vào: sáu tài liệu của `nfr-design/`, `components.md`, `functional-spec.md`, `contract-summary.md`; hạ tầng hiện có: `deploy/docker-compose.yml`, `deploy/admin/nginx.conf`, `apps/web/src/proxy.ts`. Hạ tầng của dự án là Docker Compose trên VPS dùng chung, Cloudflare Tunnel và Access, GitHub Actions; không dùng dịch vụ AWS và không publish port. U6 không thêm dịch vụ mới: chỉ đổi cấu hình và schema của các dịch vụ đã có.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute model | Giữ ba image đã có: `api` (thêm Markdig, endpoint ghi, xem trước, giới hạn), `web` (dựng ba thành phần Markdown, giữ nonce CSP), `admin` (nginx tĩnh, giao diện mới); thêm `migrator` chạy migration U6 | NFR17.15; không thêm tiến trình mới |
| Networking | Không đổi: mạng Compose nội bộ `172.30.0.0/24`, Cloudflare Tunnel vào `web` và `admin`; admin gọi API qua địa chỉ cấu hình trong `config.js` với nguồn gốc cho phép `AdminAuth__AllowedOrigin`; không publish port | Ràng buộc dự án |
| Storage | PostgreSQL 17 trên host (cột và chỉ mục mới); RustFS `mediadata` cho ảnh, U6 chỉ ghi dòng chỗ dùng ảnh; không kho mới | NFR12.1, NFR17.11 |
| Environments | Một môi trường production tại `/opt/portfolio`; môi trường E2E bằng `docker-compose.e2e.yml` chạy cùng image; không staging | team.md |
| IaC approach | Compose file, cấu hình nginx, workflow GitHub Actions và migration EF Core nằm trong repo; không dùng IaC của đám mây | project.md |
| Resource sizing | `api` hiện `mem_limit: 448m`, `cpus: 2`: thêm Markdig và bộ giới hạn đồng thời 5 phải nằm trong giới hạn này; theo quyết định của chủ dự án ([Q1] = B), nâng `mem_limit` của `api` từ 448m lên 640m ngay trong U6; trước khi deploy phải kiểm tra tổng bộ nhớ VPS còn dư cho Odoo `odoo-school`; đo bộ nhớ khi xem trước 100.000 ký tự đồng thời ở Build and Test | NFR17.4, NFR18.2 |
| Request body limit | API đặt giới hạn thân 1 MiB cho nhóm endpoint ghi nội dung và xem trước (mặc định 4 KB của nhóm admin hiện có chỉ nới cho các endpoint này); nginx của admin chỉ phục vụ tệp tĩnh nên không nằm trên đường API; Cloudflare mặc định cho phép thân lớn hơn 1 MiB; xác nhận bằng E2E qua tunnel | NFR17.5, NFR17.20 |
| Security headers | Admin: giữ CSP và các tiêu đề trong `deploy/admin/nginx.conf`; web: giữ `proxy.ts`; thêm `report-uri` về một tuyến báo cáo CSP trên web nhận vi phạm của cả web và admin ([Q2] = A), ghi vào Seq, có giới hạn kích thước và tần suất, không lưu nội dung trang; khung xem trước `sandbox` kiểm thử dưới CSP admin | NFR6.11 |
| Secrets | Không bí mật mới; chữ ký làm mới dùng bí mật hiện có trong `.env` quyền 600 và GitHub Environments | NFR6.7 |
| Database migration | Một migration EF Core cộng thêm do `migrator` chạy trước khi `api` khởi động (bước deploy hiện có): cột trạng thái theo ngôn ngữ, cột role, ràng buộc loại, chỉ mục; kiểm tra trước và sau; bước đồng bộ một chiều khi API khởi động nếu phát hiện lệch sau rollback | NFR12.1 đến NFR12.4 |
| CSP report route | Tuyến `POST /internal/csp-report` trên web (đi qua `proxy.ts` nên có nonce và tiêu đề) nhận `application/csp-report` và `application/reports+json`, trả 204, giới hạn thân 8 KiB, bộ đếm trong bộ nhớ tối đa 30 báo cáo mỗi phút mỗi nguồn (web chưa có bộ giới hạn tần suất nên U6 thêm bộ đếm đơn giản tại tuyến này), bỏ phần vượt không ghi; `report-uri` của web là đường dẫn tương đối, của admin là địa chỉ tuyệt đối của web được sinh lúc khởi động container admin từ biến môi trường bởi `40-runtime-config.sh` (không nướng cứng vào tệp nginx tĩnh) | Cần cho phép nguồn gốc admin gọi tuyến này (CORS đơn giản) hoặc chấp nhận báo cáo không kèm cookie; chi tiết ở Code Generation |
| Admin to API path | Theo `config.js` hiện có (`API_URL: /`): admin và API cùng hostname, Cloudflare Tunnel định tuyến đường dẫn `/api` tới `api` và còn lại tới `admin`; nginx admin không nằm trên đường API; xác nhận route Tunnel này trong runbook trước khi tin vào giới hạn 1 MiB qua Cloudflare; endpoint U6 nới giới hạn mặc định 4 KB của `AdminGroupFilters` lên 1 MiB bằng tham số giới hạn thân của từng endpoint | Kiểm tra bằng E2E qua tunnel ở môi trường thật khi deploy |
| Memory check before deploy | Người thực hiện deploy (chủ dự án) chạy `free -m` và `docker stats --no-stream` trên VPS và ghi tổng RAM, phần Odoo và phần portfolio vào runbook; chỉ deploy khi phần còn trống sau khi nâng `api` lên 640m còn ít nhất 256 MiB | Bước thủ công nằm trong danh sách kiểm tra trước deploy |
| Cache refresh | Giữ tuyến làm mới có chữ ký của web (`/internal/revalidate`) và thời gian sống 60 giây của dữ liệu lấy từ API | NFR2.1, NFR2.2 |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| PostgreSQL 17 | database | Thêm cột `vi_visible`, `en_visible`, `vi_first_published_at`, `en_first_published_at` (dự án, trang chính sách); `media_usages.role` mặc định `cover`, ràng buộc loại thêm `sitepage`, `profile`; chỉ mục (trạng thái xóa, ngày cập nhật, id) cho dự án, (display_order, id) cho kỹ năng, (used_by_kind, used_by_id, role); chỉ mục duy nhất từng phần cho role cover | Không xóa cột cũ; rollback image an toàn nhờ ghi kép |
| `api` container | compute | Markdig, bộ giới hạn đồng thời 5, chính sách giới hạn tần suất xem trước 60 mỗi phút theo phiên quản trị, đặt giới hạn thân 1 MiB cho endpoint của U6 | Giữ `read_only` và `tmpfs /tmp` |
| `web` container | compute | Dựng ba thành phần note, warning, figure; nonce CSP giữ nguyên; tuyến báo cáo CSP mới | Không thêm JavaScript phía khách cho thành phần |
| `admin` container | compute (nginx tĩnh) | Giao diện mới, khung xem trước nạp tệp CSS cùng nguồn; CSP giữ nguyên | Không thêm vị trí nginx |
| Seq | log | Hai tìm kiếm đã lưu và hai biểu đồ (làm mới thất bại, p95 lưu); bộ lọc thuộc tính bị chặn ở Serilog | Thiết lập thủ công theo runbook |
| RustFS | storage | Không đổi | U6 chỉ đọc danh sách ảnh qua API của U5 |
| Cloudflare Tunnel và Access | ingress | Không đổi route; Access vẫn bảo vệ `admin` | Không ảnh hưởng Odoo `odoo-school` |

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| PostgreSQL (bảng `media_usages`) | U5 | U6 (và U7 về sau) | Chỉ qua `IMediaUsageRegistrar`; U6 chỉ động dòng thuộc role của nó (BR10.1) |
| Container `api` và bộ nhớ của nó | U1 | U2 đến U6 | Giới hạn bộ nhớ chung; bộ giới hạn đồng thời 5 bảo vệ phần dùng thêm của U6 |
| Tuyến làm mới của web | U3 | U5, U6 | Chữ ký chung; danh sách thẻ đã biết |
| Seq | U1 | mọi Unit | Chỉ ghi sự kiện đã lọc thuộc tính nhạy cảm |

## Sources

- `nfr-design/performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`
- `inception/domain-design/components.md`, `functional-design/functional-spec.md`
- Hạ tầng hiện có: `deploy/docker-compose.yml`, `deploy/admin/nginx.conf`, `apps/web/src/proxy.ts`
- `aidlc/spaces/default/memory/project.md` (không AWS, không publish port)

## Assumptions & Open Questions

None.
