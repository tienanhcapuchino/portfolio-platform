# Câu hỏi Infrastructure Design – u5-media

Đầu vào: sáu tài liệu `nfr-design/`, `functional-spec.md`, `contract-summary.md` (C16), `components.md` và cấu hình thực tế trong `deploy/docker-compose.yml` (service `api` 448m, `web` 448m, `admin`, `cloudflared`; `compose-rules.ps1` dành sẵn 448 MB cho RustFS và Umami; CSP `img-src 'self' data:` ở nhiều tầng). Hạ tầng chỉ gồm Docker Compose, Cloudflare Tunnel/Access và GitHub Actions, không AWS, không publish port. Ba câu dưới chốt các lựa chọn còn mở từ trước.

## Q1. [Triển khai] Ảnh công khai (C16) đi tới trình duyệt người xem bằng đường nào?

A. Qua API, cùng origin: API có endpoint công khai `GET /api/public/media/{id}.webp` đọc từ RustFS qua mạng nội bộ và trả ảnh với `Cache-Control` dài hạn. Không cần hostname mới, không phải tạo route Tunnel, CSP `img-src 'self'` giữ nguyên, RustFS hoàn toàn không lộ ra ngoài. Đổi lại API phục vụ byte ảnh (nhẹ, ảnh đã nhỏ, có cache của Cloudflare và trình duyệt)
B. Rewrite của web (Next.js) từ `/media/*` sang RustFS với chính sách bucket cho đọc ẩn danh: bề mặt S3 gần hơn với phía công khai, cần cấu hình bucket đọc công khai
C. Hostname media riêng (ví dụ `media.tienanh2709.id.vn`) qua Tunnel tới nginx rồi RustFS: cần bạn tạo route Cloudflare và nới CSP `img-src`, tách tải ảnh khỏi API
X. Other (please specify)

[Answer]: A

## Q2. [Triển khai] Bucket trong RustFS được tạo bằng cách nào?

A. API tự tạo bucket (idempotent) khi khởi động nếu chưa có, dùng cùng khóa truy cập; không thêm container khởi tạo
B. Một service khởi tạo riêng trong Compose (giống `seq-init`) tạo bucket và chính sách rồi thoát: tách quyền, thêm một container
X. Other (please specify)

[Answer]: A

## Q3. [Kiểm thử] Test của API dùng kho ảnh nào?

A. Test đơn vị dùng kho giả trong bộ nhớ; test tích hợp (Testcontainers) chạy đúng image RustFS đã pin để bắt lỗi tương thích S3 thật; E2E dùng RustFS trong `docker-compose.e2e.yml`
B. Mọi test tích hợp dùng kho giả trong bộ nhớ, chỉ E2E mới chạy RustFS thật (nhanh hơn, ít bắt được lỗi S3)
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Ảnh công khai đi qua API cùng origin bằng `GET /api/public/media/{id}.webp`; không hostname hay route Tunnel mới, CSP `img-src 'self'` giữ nguyên, RustFS không lộ ra ngoài.
- Q2: API tự tạo bucket (idempotent) khi khởi động, không thêm container khởi tạo.
- Q3: Test đơn vị dùng kho giả; test tích hợp và E2E chạy image RustFS đã pin.

- Looks correct
- Request changes

[Answer]: Looks correct
