# Runbook rollback – Deployment Pipeline

Đầu vào: `cicd-pipeline.md` và `infrastructure-specification.md` của U1 (mục Rollback, Chuyển apex và quay lại), `cd-config.md` và `deployment-strategy.md` của stage này, `deploy/README.md` mục 3.5–3.7. Không có `ci-config.md`, `quality-gates.md` (stage CI Pipeline chưa chạy).

## Nguyên tắc

- Mỗi release nằm trong `/opt/portfolio/releases/<sha>/` cùng ảnh gắn tag cục bộ `<sha>`; `current` và `previous` là hai tệp văn bản chứa SHA.
- Migration tương thích ngược, nên release cũ chạy được trên schema mới. Rollback **không** chạy migrator và không đảo migration.
- Giữ thư mục của 3 release gần nhất (luôn gồm `current` và `previous`); chỉ ảnh của `current` nằm trên VPS, rollback kéo lại ảnh cũ từ GHCR theo digest.

## Tình huống và cách quay lại

| Tình huống | Cách quay lại | Ai làm |
|---|---|---|
| Lỗi trước `up` (chép, pull, preflight, migrate) | Không có gì cần quay lại: stack và `current` chưa đổi. Sửa nguyên nhân rồi chạy lại `deploy.yml` | Chủ dự án |
| Lỗi ở `up`, `seq-init`, smoke hoặc kiểm qua tên miền | `deploy.yml` tự chạy `restore`: dựng lại release `current` rồi `seq-init` và smoke; chưa có `current` (lần đầu) thì `docker compose down` (không `-v`) cho project `portfolio`. Job báo lỗi để chủ dự án biết | Tự động |
| Phát hiện lỗi sau khi deploy xong | Chạy `rollback.yml` với SHA của `previous` (hoặc SHA khác còn trên VPS): `check`, `pull` (nếu ảnh đã mất), `preflight`, `up`, `seq-init`, smoke, kiểm qua tên miền, `promote` | Chủ dự án |
| SHA không còn trên VPS (đã bị dọn) | `rollback.yml` dừng và nói rõ; chạy `deploy.yml` với SHA đó (có thể `skip_tests` nếu đó là SHA đã từng qua test) | Chủ dự án |
| Rollback cũng lỗi | Dừng, không thử lặp; báo chủ dự án. Nếu apex đã chuyển, đặt route `tienanh2709.id.vn` và `www` về tunnel `vps-portfolio` theo mục 3.5 của `deploy/README.md` (cột "Quay lại") | Chủ dự án |
| Lần deploy đầu lỗi | Apex chưa chuyển; stack `portfolio` bị dừng; điều tra. Nếu Odoo bị ảnh hưởng: dừng stack `portfolio` trước rồi mới điều tra | Chủ dự án |
| Lỗi sau khi chuyển apex | Theo bảng "Chuyển apex và quay lại" của `infrastructure-specification.md` | Chủ dự án |

## Kiểm tra sau khi quay lại

1. Run của workflow xanh ở bước smoke (`/health/ready` và trang chủ trong mạng Compose).
2. Khi `PUBLIC_BASE_URL` đã đặt: `/` và `/health/ready` qua tên miền trả 200.
3. `odoo-platform.tienanh2709.id.vn` vẫn trả lời.
4. Trên VPS: `/opt/portfolio/bin/release.sh status` cho thấy `current` đúng SHA mong muốn.

## Dọn dẹp và an toàn

`prune` chỉ gỡ đích danh tag SHA của ảnh portfolio ngoài các release được giữ, rồi `image prune` có bộ lọc label; không `system prune`, không prune volume hay mạng. Sau prune, script kiểm ảnh của mọi release được giữ còn tồn tại.

## Cần kiểm ở lần deploy đầu

- Trên Docker thật của VPS: sau `prune`, ảnh của `previous` còn nguyên (`docker image inspect` theo tag `<sha>`).
- `docker compose up --wait` với `migrator` (service chạy một lần) và `--pull never` hoạt động trên bản Compose của VPS.
- Một lần rollback thử (deploy hai SHA, rồi `rollback.yml` về SHA trước) trước khi chuyển apex.

## Sources

- `cicd-pipeline.md` (U1), mục Rollback: các tình huống và cách quay lại. `infrastructure-specification.md` (U1): bảng chuyển apex và quay lại. `deploy/README.md` mục 3.5–3.7. `team.md` mục Deployment: rollback bằng SHA cũ, migration tương thích ngược.
- [Q1] Cách rollback đã chốt trong tài liệu dự án.

## Assumptions & Open Questions

### Assumptions

- `rollback.yml` luôn dùng script mới nhất của `main` (không dùng script của SHA cũ) và dùng `releases/<sha>` đã có trên VPS, kể cả Compose file của chính release đó. [assumption]
- Rollback không chạy lại migrator và chấp nhận rằng schema có thể mới hơn ảnh (đã bảo đảm bằng quy tắc tương thích ngược). [assumption]

### Open questions

- None.
