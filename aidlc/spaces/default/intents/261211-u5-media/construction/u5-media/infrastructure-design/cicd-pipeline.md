# CI/CD Pipeline – u5-media

Đầu vào: `infrastructure-specification.md`, `monitoring-design.md` (cùng thư mục), `reliability-design.md`, `performance-design.md` (nfr-design), `functional-spec.md`, `contract-summary.md` và [Q3] trong `infrastructure-design-questions.md`. Pipeline hiện có (`ci.yml`, `test.yml`, `deploy.yml`, `rollback.yml`) giữ nguyên; tài liệu này chỉ nêu phần U5 thêm.

## Từ build đến deploy

| Giai đoạn | Việc của U5 | Cổng |
|---|---|---|
| `ci.yml` trên PR | Kiểm tra Compose (`compose-rules.ps1`: `rustfs` có `mem_limit`, không `ports:`, khóa RustFS chỉ ở `rustfs` và `api`), quét secret, build `-warnaserror`, format, lint, typecheck, kiểm tra hợp đồng API (OpenAPI mới và client sinh lại) | Check `ci-gate` |
| `test.yml` | Test đơn vị dùng kho giả; test tích hợp bằng Testcontainers chạy image RustFS đã pin ([Q3]); E2E Playwright trên `docker-compose.e2e.yml` có `rustfs`; axe cho màn hình Media; test 2 ảnh 40 triệu điểm ảnh dưới `mem_limit` 448m (NFR13.14); test tải đúng 5 MB và 5 MB cộng 1 byte; test từ chối PUT, DELETE và liệt kê ẩn danh vào RustFS từ ngoài mạng nội bộ; Trivy cho image mới | Phải xanh trước khi merge |
| `deploy.yml` | Build các image, Trivy, push GHCR theo SHA; SSH tới VPS qua Cloudflare Access; `docker compose pull`; chạy migrator (migration additive); `docker compose up -d` (tạo `rustfs` và volume lần đầu); smoke test | Môi trường `production` duyệt tay |
| Smoke test | Giữ `/health/ready` và trang chủ; thêm bước `GET /api/public/media/{id}.webp` với một id ngẫu nhiên, kỳ vọng `404` dạng problem+json (chứng minh route và API sống, không 5xx). Đường đọc thật từ RustFS được chứng minh bằng E2E trong `test.yml` và bằng việc chủ site tải một ảnh thật rồi mở đường dẫn công khai ở bước Operation | Lỗi thì rollback |

## Chiến lược triển khai

Rolling theo `docker compose up -d` như hiện nay (không blue-green, một VPS). Lần deploy đầu thêm service `rustfs` rồi `api` khởi động tạo bucket. Trước khi mở cho dùng: đo RAM thật bằng `docker stats` trên VPS và ghi lại (NFR9.1).

## Rollback

`rollback.yml` deploy lại SHA trước. Migration additive nên image cũ vẫn chạy trên schema mới (NFR12.1). Volume `mediadata` và dữ liệu ảnh không bị đụng khi rollback; service `rustfs` giữ nguyên hoặc bị gỡ khỏi compose cũ mà không mất volume. Nếu cần tắt hẳn tính năng: gỡ `rustfs` khỏi compose, ảnh bìa hiện nền trung tính (BR6.4) và phần còn lại của site chạy.

## Bí mật trong CI/CD

`RUSTFS_ACCESS_KEY` và `RUSTFS_SECRET_KEY` trong GitHub Environment `production` và `.env` quyền 600 trên VPS; test dùng khóa riêng của môi trường test, không phải khóa production; không ghi vào log của workflow (NFR6.3).

## Thiết kế cho sao lưu

Sao lưu volume `mediadata` lên R2 và thử phục hồi làm ở Operation, nằm ngoài pipeline của Unit này (NFR13.9).

## Cache của Cloudflare

Thêm một Cache Rule cho `/api/public/media/*` (cache theo `Cache-Control` của origin) vì Cloudflare không cache `/api/*` theo mặc định; chủ site thêm khi deploy lần đầu.

## Sources

- `infrastructure-specification.md`, `monitoring-design.md`
- `nfr-design/reliability-design.md`, `performance-design.md`
- `functional-spec.md`, `contract-summary.md`
- `infrastructure-design-questions.md` ([Q3])

## Assumptions & Open Questions

None.
