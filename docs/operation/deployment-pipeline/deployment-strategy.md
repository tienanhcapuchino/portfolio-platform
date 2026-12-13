# Chiến lược triển khai – Deployment Pipeline

Đầu vào: `infrastructure-specification.md` và `cicd-pipeline.md` của U1, `cd-config.md` của stage này, [Q1] và [Q4] trong `deployment-pipeline-questions.md`. Stage CI Pipeline chưa chạy nên không có `ci-config.md` hay `quality-gates.md`; ngưỡng chất lượng lấy từ thực hành đội trong `team.md`.

## Chiến lược

| Hạng mục | Chọn | Ghi chú |
|---|---|---|
| Kiểu triển khai | Thay tại chỗ (Compose tạo lại container), một instance mỗi service | Chấp nhận gián đoạn ngắn khi container tạo lại [Q1] |
| Môi trường | Chỉ production (VPS dùng chung với Odoo); không staging, không tự deploy khi merge | Chỉ chạy tay [Q1] |
| Phiên bản | Tag ảnh = SHA đầy đủ của commit trên `main`; chạy theo digest, gắn tag cục bộ `<sha>` | Một SHA, một release |
| Duyệt | GitHub Environment `production` (người duyệt = chủ dự án, nhánh cho phép = `main`) | Chủ dự án duyệt sau khi test và ảnh đã xong |
| Feature flag | Không | Không có bước chuyển môi trường để mà bật/tắt; công cụ flag của AWS bị loại |
| Migration DB | Chạy bằng migrator của release mới trước khi `up`; bắt buộc tương thích ngược | Ảnh của SHA trước chạy được trên schema mới |

## Ma trận chuyển môi trường

| Từ | Đến | Điều kiện |
|---|---|---|
| Commit trên `main` | Ảnh trên GHCR | `verify.ps1`, build, Trivy (không Critical), E2E, axe, Lighthouse ≥ 95, smoke; trừ hotfix `skip_tests` (vẫn build, Trivy, push) |
| Ảnh trên GHCR | production | Chủ dự án duyệt Environment; `migrate` thoát 0; mọi service healthy; `seq-init` thoát 0; smoke đạt; kiểm qua tên miền đạt khi `PUBLIC_BASE_URL` có giá trị [Q4] |
| Release | Trạng thái `current` | `promote` chạy sau mọi kiểm tra; `previous` giữ release trước |

## Tiêu chí hủy và tự quay lại

| Sự kiện | Hành động |
|---|---|
| Lỗi trước `up` (chép, pull, preflight, migrate) | Dừng; stack đang chạy không bị đụng; `current` không đổi |
| `up`, `seq-init`, smoke hoặc kiểm qua tên miền lỗi | `restore`: chạy lại release `current` (cùng `seq-init` và smoke); chưa có release nào thì dừng stack `portfolio`; rồi job lỗi |
| `restore` cũng lỗi | Dừng, báo chủ dự án; nếu apex đã chuyển thì đặt route về tunnel cũ (`deploy/README.md` mục 3.5) |

Smoke gồm `/health/ready` và trang chủ qua `smoke.mjs` trong mạng Compose; không có canary hay blue/green vì chỉ một instance.

## Ràng buộc với VPS dùng chung

Mọi lệnh Docker gắn với project `portfolio`; không publish port; không `prune` thiếu bộ lọc, không đụng volume hay mạng; không sửa Nginx, PostgreSQL hay Odoo `odoo-school`; chỉ ghi trong `/opt/portfolio`. SSH dùng một kết nối dùng chung (UFW LIMIT) và host key cố định.

## Dọn dẹp

Giữ thư mục của `current`, `previous` và 3 release mới nhất (vài KB, có `release.env` để pull lại), nhưng chỉ giữ ảnh của `current`: gỡ mọi tag `<sha>` và mọi tham chiếu digest còn lại của `ghcr.io/*/portfolio-platform-*` (ảnh cũ được kéo lại từ GHCR khi rollback), rồi `docker image prune` có bộ lọc label `io.portfolio.project=portfolio`; cuối cùng kiểm ảnh của `current` còn nguyên (mất thì job lỗi).

## Sources

- [Q1] Chiến lược, môi trường, duyệt, rollback, feature flag, dọn image (đã chốt trong tài liệu).
- [Q4] Kiểm qua tên miền sau khi chuyển apex.
- `cicd-pipeline.md` (U1): bảng bước deploy và rollback, dọn image. `infrastructure-specification.md` (U1): bố cục release, ràng buộc VPS dùng chung. `team.md` mục Deployment và Testing Posture: smoke, ngưỡng, quy tắc migration.

## Assumptions & Open Questions

### Assumptions

- Hotfix `skip_tests` vẫn đi qua Trivy và vẫn phải được chủ dự án duyệt Environment; chỉ cổng chất lượng và stack test bị bỏ qua. [assumption]
- Kiểm qua tên miền từ runner có thể bị Bot Fight Mode chặn; khi đó gỡ biến `PUBLIC_BASE_URL` và dựa vào smoke trong mạng cùng giám sát uptime ngoài VPS. [assumption]

### Open questions

- Phiên bản Docker Compose trên VPS chưa biết: `up --wait` với service chạy một lần (`migrator`) và cờ `--pull never` cần kiểm ở lần deploy đầu.
