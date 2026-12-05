# CI/CD Pipeline – u2-content-api

Đầu vào: `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md`, `contract-summary.md` và [Q1]–[Q2] trong `infrastructure-design-questions.md`. Pipeline của U1 vẫn áp dụng.

## Thay đổi do U2

| Chỗ | Thay đổi |
|---|---|
| `ci.yml` | Không thêm job. Job `guard` kiểm luật Compose trên cả file phụ đo; job `contract` bắt buộc commit OpenAPI và client TypeScript mới; lint của `deploy` và `scripts` bao script sinh tải |
| `scripts/verify.ps1` | Không thêm phép đo; test mới của U2 chạy trong test backend hiện có, sàn coverage 80% giữ nguyên |
| `scripts/checks/compose-rules.ps1` và `scripts/lib/compose-rules.ps1` | Thêm file phụ đo và profile `load`; đối chiếu địa chỉ cố định của `cloudflared` với danh sách proxy tin cậy của api |
| `scripts/e2e.ps1` | Gọi chốt an toàn dùng chung trước khi `up` (từ chối khi môi trường không được khai là `Development`, `Testing`, `E2E`, bật `edge`, hoặc project có `cloudflared` hay `api` Production); thêm bước nạp dữ liệu mẫu sau khi stack healthy; nạp lỗi thì E2E lỗi |
| Script đo mới | Chạy tay ở máy dev; dùng cùng chốt an toàn |
| `scripts/tests` | Test cho chốt an toàn, từng trường hợp từ chối và trường hợp được phép; chạy trong `verify.ps1` |
| File mới trong `deploy/` | `docker-compose.load.yml`, `load/init-loaddb.sql`, script sinh tải đưa vào image công cụ |
| `test.yml`, `deploy.yml`, `rollback.yml` | Chưa dựng ở U2; deploy không bao giờ gọi lệnh nạp |

## Stage → gate

| Thời điểm | Kiểm tra | Gate |
|---|---|---|
| Trước khi đề nghị duyệt | `pwsh -File scripts/verify.ps1` | Xanh |
| PR vào `main` | `ci.yml` | `ci-gate` xanh |
| Checkpoint U2 và trước merge PR | E2E trên stack E2E; phép đo đọc | Mọi đường dẫn p95 ≤ 300 ms, không 5xx, danh sách ≤ 1 MB, bộ nhớ đạt ngưỡng, api không khởi động lại |
| Trước merge PR | `test.yml` khi đã có (dựng ở CI Pipeline); trước đó chạy tương đương ở máy dev | Xanh |

## Deploy và rollback

1. Deploy theo trình tự của U1: image mới, `migrator` chạy migration chỉ thêm bảng, `up -d`, smoke.
2. Migrator lỗi thì dừng; stack cũ vẫn chạy.
3. Rollback bằng release trước: image cũ bỏ qua bảng mới; không hạ migration.
4. U2 không thêm biến bắt buộc trong `shared/.env`.

## Secret

U2 không thêm secret nào cho CI hay production. Stack đo dùng database tạm không mật khẩu, chỉ trong mạng Compose của máy dev; chuỗi kết nối đó không chứa secret.

## Assumptions & Open Questions

### Assumptions

- Không đưa phép đo vào CI vì số đo phụ thuộc máy chạy. [assumption]

### Open questions

- Việc `test.yml` có chạy phép đo hay không quyết ở CI Pipeline.
