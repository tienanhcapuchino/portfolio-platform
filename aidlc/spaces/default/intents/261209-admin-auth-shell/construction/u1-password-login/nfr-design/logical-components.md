# Logical Components – u1-password-login

Đầu vào: tất cả tài liệu NFR Design của Unit này, `components.md` (Domain Design), `functional-spec.md`, `tech-stack-decisions.md`.

Bảng này đặt các mẫu NFR vào từng thành phần logic để Infrastructure Design và Code Generation biết chỗ cần làm. Mọi thành phần nằm trong ảnh `api` hoặc `admin` hiện có; không có dịch vụ mới.

| Thành phần | Lớp / nơi chạy | Trách nhiệm ở U1 | Mẫu NFR áp dụng |
|---|---|---|---|
| AdminAuthApi | `Portfolio.Api` (module endpoint, nhóm `/api/admin`) | `login`, `logout`, `session`; scheme xác thực `AdminSession` (không mặc định) và policy `AdminOnly`; endpoint filter CSRF, giới hạn thân, `no-store`; mã sự kiện cho `RequestSummaryMiddleware` hiện có | Bảo mật (scheme, CSRF, cookie), quan sát |
| AdminAuthSettings | `Portfolio.Application` (cạnh `ApiSettings`) | Nạp và kiểm `AllowedOrigin`, `PasswordIterations`, `SecureCookie` khi khởi động và cho lệnh seed | Fail fast ngoài Development |
| AdminIdentity | `Portfolio.Application` (miền) và `Portfolio.Infrastructure` (kho) | Tài khoản, `PasswordHasher`, xác minh, seed | Băm PBKDF2, băm giả, khóa duy nhất cố định |
| AdminSessions | `Portfolio.Application` và `Portfolio.Infrastructure` | Tạo, kiểm tra, hủy, dọn phiên; băm mã SHA-256 | Phiên bền, dọn có giới hạn, ghi `lastSeenAt` theo điều kiện |
| AdminOpsCommands (`seed-admin`) | `Portfolio.Api` (mẫu `SeedCvCommand`) | Seed tài khoản, hủy phiên, mã thoát 0/1/2/3 | Giao dịch nguyên tử, không in bí mật |
| Migration | `Portfolio.DbTools` (migrator) | Thêm bảng `AdminAccount` và `AdminSession` | Tương thích ngược |
| AdminApp | `apps/admin` (Vite, React) | L1, trang chủ tối thiểu, từ điển VI/EN, router, Tailwind | Bundle có ngân sách, không lưu bí mật trong trình duyệt |
| nginx admin | `deploy/admin/nginx.conf` (production) và `deploy/admin/nginx.e2e.conf` (E2E, local) | Cập nhật ở Infrastructure Design [Q1]: production giữ static thuần, không `location /api/` (Cloudflare Tunnel route 4 `^/api/admin/` → api tách đường dẫn như site public). Chỉ cấu hình E2E có `location /api/` chuyển tiếp sang API. Vì vậy production không có map `Cache-Control` mới, không `proxy_hide_header` và không có vấn đề header trùng | CSP giữ nguyên (NFR5.3, NFR6.3) |
| PostgreSQL | Dịch vụ đã có | Lưu tài khoản và phiên | Nguồn sự thật duy nhất của trạng thái |
| Seq | Dịch vụ đã có | Nhận log có cấu trúc | Quan sát |

## Vùng lỗi và bán kính ảnh hưởng

| Sự cố | Ảnh hưởng | Cô lập |
|---|---|---|
| API sập hoặc đang deploy | Không đăng nhập được; phiên còn nguyên trong CSDL | Site công khai (`web`) và Odoo không bị ảnh hưởng |
| PostgreSQL không kết nối | `login` và mọi endpoint admin trả 500; không tạo phiên | Không phiên hỏng; API công khai cũng chịu cùng lỗi CSDL |
| Route Tunnel 4 sai hoặc thiếu | `/api/admin/` rơi vào nginx admin (trả `index.html`), L1 báo lỗi | Không ảnh hưởng `web` |
| Cấu hình thiếu (`AllowedOrigin`) | API không khởi động ngoài môi trường phát triển | Bắt ngay khi deploy nhờ smoke test |
| Lệnh seed lỗi | Không đổi gì (giao dịch) | Chạy ngoài tiến trình web |

## Tài nguyên dùng chung

PostgreSQL và container `api` dùng chung với site công khai; U1 chỉ thêm hai bảng nhỏ và một nhóm route. CPU của băm PBKDF2 dùng chung với các request công khai nhưng đăng nhập hiếm và bị Cloudflare Access chặn trước.

## Assumptions & Open Questions

### Assumptions

- Chi tiết route nginx, biến môi trường và thứ tự khởi động chốt ở Infrastructure Design. [assumption]

### Open questions

None.

## Sources

- `construction/u1-password-login/nfr-design/security-design.md`
- `construction/u1-password-login/nfr-design/performance-design.md`
- `construction/u1-password-login/nfr-design/reliability-design.md`
- `inception/domain-design/components.md`
- `construction/u1-password-login/functional-design/functional-spec.md`
- `construction/u1-password-login/nfr-requirements/tech-stack-decisions.md`
