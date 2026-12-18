# Infrastructure Specification – u11-site-branding

Đầu vào: sáu tài liệu của `nfr-design/`, `components.md`, `functional-spec.md`, `contract-summary.md`, `infrastructure-design-questions.md` ([Q1], [Q2], [Q3]); hạ tầng hiện có: `deploy/docker-compose.yml`, `deploy/admin/nginx.conf`, `deploy/README.md` mục 3.4, `apps/web/src/proxy.ts`. Hạ tầng của dự án là Docker Compose trên VPS dùng chung, Cloudflare Tunnel và Access, GitHub Actions; không dùng dịch vụ AWS.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute model | Giữ bốn image đã có: `api` (thêm Branding: endpoint đọc công khai và ghi, DTO, đăng ký ảnh), `web` (đọc cài đặt, theme ở `<html>`, thẻ `branding`), `admin` (nginx tĩnh, màn hình A7 và khung mới), `migrator` chạy migration U11; không thêm tiến trình | NFR25.4; không thêm thành phần chạy |
| Networking | Không đổi mạng Compose nội bộ và không publish port. **Việc duy nhất ngoài mã:** route 4 của Cloudflare Tunnel cho host admin mở rộng từ `^/api/(admin\|public/media)/` thành `^/api/(admin\|public/(media\|branding))/` tới `http://api:8080`, vì nginx admin chỉ phục vụ tệp tĩnh và `/api/` của host admin do route này đảm nhận. Mở rộng **trước** lần deploy U11 [Q1] | C11, NFR22.11; trước deploy chỉ cho mặc định nên an toàn |
| Storage | PostgreSQL 17 trên host (bảng `site_settings` mới, nới hai ràng buộc kiểm tra của `media_usages`); RustFS `mediadata` không đổi (logo và favicon nằm sẵn trong thư viện Media) | NFR25.1, NFR22.5 |
| Environments | Một môi trường production tại `/opt/portfolio`; môi trường E2E bằng `docker-compose.e2e.yml` chạy cùng image; nginx e2e đã chuyển mọi `/api/` nên không kiểm được route Tunnel (ghi ở runbook) | team.md |
| IaC approach | Compose file, cấu hình nginx, workflow GitHub Actions và migration EF Core nằm trong repo; route Tunnel và Access cấu hình tay trong Cloudflare theo `deploy/README.md` mục 3.4 | project.md |
| Resource sizing | Không đổi: `api` giữ `mem_limit: 640m` đã nâng ở U6; Branding thêm một bản ghi và hai truy vấn nhỏ, không đáng kể; web thêm một lời gọi có cache | NFR22.6, NFR22.5 |
| Security headers | Không đổi CSP ở web (`proxy.ts`) và admin (`nginx.conf`): logo và favicon cùng nguồn gốc (`img-src 'self'`); không thêm nguồn ảnh ngoài | NFR23.6 |
| Secrets | Không bí mật mới; chữ ký làm mới dùng bí mật hiện có trong `.env` quyền 600 và GitHub Environments | NFR23.10 |
| Database migration | Một migration EF Core cộng thêm do `migrator` chạy trước khi `api` khởi động (bước deploy hiện có): bảng `site_settings` (khóa chính cố định, ràng buộc một bản ghi, `updated_at` qua interceptor); nới `ck_media_usages_kind` (thêm `sitesettings`) và `ck_media_usages_role` (thêm `logo`, `favicon`). Image bản trước vẫn chạy trên schema mới | NFR25.1, NFR25.2 |
| Cache refresh | Giữ tuyến làm mới có chữ ký của web (`/internal/revalidate`); web thêm thẻ `branding` vào `STATIC_TAGS`, ra cùng lần deploy với API; thời gian sống 60 giây của dữ liệu lấy từ API là lưới an toàn | NFR2.7, NFR2.8, NFR22.13 |
| Deploy order | Một lần cuốn chiếu theo `deploy.yml` hiện có (api và web cùng lần, `migrator` trước); không blue-green vì một VPS | NFR22.13, team.md |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| PostgreSQL 17 | database | Bảng `site_settings` (id cố định, version, tên site, bản quyền, kiểu hiển thị logo, hai mã theme, các mã ảnh logo và favicon, `updated_at`); nới hai ràng buộc kiểm tra của `media_usages` | Migration cộng thêm, tương thích ngược |
| `api` container | compute | Endpoint `GET /api/public/branding` (`Cache-Control: public, max-age=60`, chính sách `public-read` hiện có), `GET` và `PUT /api/admin/branding` (RequireAdmin, `If-Match`), đăng ký chỗ dùng ảnh loại `sitesettings` | Giữ `read_only` và `tmpfs /tmp` |
| `web` container | compute | Hàm đọc cài đặt riêng (thời hạn chờ 1 giây, thẻ `branding` và `profile`, mặc định khi lỗi), theme ở `<html>` trong `app/layout.tsx`, favicon | Không thêm JavaScript phía khách cho theme |
| `admin` container | compute (nginx tĩnh) | Màn hình A7, khung và trang đăng nhập đọc `/api/public/branding` bằng `credentials: 'omit'`; CSP giữ nguyên | Không thêm vị trí nginx |
| Seq | log | Hai tìm kiếm đã lưu: cảnh báo web dùng mặc định (`operation = 'public-read-fallback'`), và lưu cài đặt hoặc làm mới thất bại theo thẻ `branding` [Q3] | Cài tay theo runbook như U6 |
| RustFS | storage | Không đổi | U11 chỉ ghi dòng đăng ký ảnh qua API của U5 |
| Cloudflare Tunnel và Access | ingress | Chỉ đổi biểu thức đường dẫn của route 4 (xem Networking); Access vẫn bảo vệ `admin` | Không ảnh hưởng Odoo `odoo-school` |

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| PostgreSQL (bảng `media_usages`) | U5 | U6, U11 (và U7 về sau) | Chỉ qua `IMediaUsageRegistrar`; U11 chỉ động dòng loại `sitesettings` vai trò `logo` và `favicon` (BR22.5) |
| Chính sách giới hạn tần suất `public-read` | U3 | U11 | Dùng chung bộ đếm Shared theo địa chỉ client qua cloudflared |
| Route 4 của Cloudflare Tunnel (host admin tới `api`) | Chủ dự án | U4, U5, U6, U11 | Biểu thức đường dẫn mở rộng thêm `public/branding`; không đổi Access |
| Tuyến làm mới có chữ ký của web | U3 | U6, U11 | Tập thẻ cho phép (`STATIC_TAGS`) mở rộng thêm `branding` |

## Runbook cần cập nhật (Operation)

- `deploy/README.md` mục 3.4: bảng route, hàng 4 thành `^/api/(admin\|public/(media\|branding))/`; ghi chú lý do và rằng e2e không bắt được.
- Mục Seq: thêm vào `deploy/README.md` hai tìm kiếm đã lưu của U11 kèm truy vấn đầy đủ (`operation = 'public-read-fallback'` đếm theo giờ cộng `suppressedCount`; `outcome <> 'ok' and (operation = 'save' or operation = 'revalidate')` theo thẻ `branding`), vì README hiện chưa mô tả các tìm kiếm của U6 (chúng chỉ nằm trong tài liệu thiết kế U6) và `deploy/seq/` chỉ có `init-retention.mjs`.
- Checklist deploy U11, theo thứ tự: (0) **ghi lại biểu thức hiện tại** của route 4 (`^/api/(admin|public/media)/`) vào runbook trước khi sửa; (1) sửa route 4 trong Cloudflare thành biểu thức mới [Q1]; (1b) **ngay sau khi sửa, trước `deploy.yml`**, đăng nhập Access và kiểm tay rằng `/api/admin/` (một yêu cầu quản trị bất kỳ, ví dụ danh sách media) và `/api/public/media/{id}.webp` của một ảnh có sẵn vẫn tới API; **nếu một trong hai hỏng thì hoàn tác ngay về biểu thức đã ghi ở bước 0** vì route 4 là đường duy nhất đưa toàn bộ `/api/admin/` và `/api/public/media/` của host admin tới `api`; (2) deploy qua `deploy.yml`; (3) sau deploy, mở `/api/public/branding` trên host admin và thấy JSON, không phải trang HTML [Q2]; (4) đặt thử logo, theme thật và kiểm tra Public site; (5) cài hai tìm kiếm đã lưu ở Seq [Q3].
- Đường rollback: `rollback.yml` và `invoke-rollback.ps1` khởi động lại thư mục release trước còn trên VPS (dừng nếu release đã bị dọn); route 4 mở rộng giữ nguyên được (đường `public/branding` chỉ trả 404 ở bản cũ, trang đăng nhập dùng mặc định); hoàn tác route 4 về biểu thức cũ chỉ cần khi chính biểu thức mới bị gõ sai.

## Sources

- `nfr-design/*` (D-P1 đến D-O8), `components.md`, `contract-summary.md` (C8b, C9b, C11); `deploy/README.md` mục 3.4
- `infrastructure-design-questions.md` ([Q1], [Q2], [Q3])

## Assumptions & Open Questions

None.
