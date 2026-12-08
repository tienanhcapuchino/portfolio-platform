# Deployment Pipeline – câu hỏi

Đầu vào đã đọc: `docs/construction/u1-skeleton/infrastructure-design/cicd-pipeline.md`, `docs/construction/u1-skeleton/infrastructure-design/infrastructure-specification.md`, `deploy/README.md` mục 3 và 3.7, `docs/02-runbook-cloudflare-vps.md`, `.github/workflows/ci.yml`, `deploy/docker-compose.yml`, thực hành đội (`team.md` mục Deployment). Không có `ci-config.md` và `quality-gates.md` (stage CI Pipeline chưa chạy); `test.yml` chưa tồn tại trong repo.

## Q1. What your documents already answer

Các nội dung dưới đây tài liệu của dự án đã trả lời nên không hỏi lại:

- Chiến lược deploy: thay tại chỗ, một instance, chấp nhận gián đoạn ngắn khi container tạo lại (`cicd-pipeline.md`, "Chiến lược là thay tại chỗ").
- Cổng chuyển môi trường: không có, vì chỉ có một môi trường production (`team.md` Deployment).
- Duyệt production: GitHub Environment `production`, workflow chỉ chạy từ `main` (`cicd-pipeline.md` bước 3).
- Rollback: lỗi ở `up` hoặc smoke thì `up -d --wait` lại từ release `current`; sau đó dùng `rollback.yml` với SHA cũ; migration phải tương thích ngược (`cicd-pipeline.md` mục Rollback).
- Feature flag: không dùng (`cicd-pipeline.md`: "Không có feature flag"); mẫu câu hỏi của framework nhắc CloudWatch Evidently/AppConfig, là dịch vụ AWS nên bị loại (`project.md` Forbidden).
- SSH từ CI: user `deploy` qua Cloudflare Access, host key cố định trong `SSH_KNOWN_HOSTS`, không `ssh-keyscan`, dùng `ControlMaster` (`team.md`, runbook).
- Dọn image: chỉ image/release của portfolio ngoài 3 release gần nhất, prune có bộ lọc label, không đụng image Odoo (`deploy/README.md` mục 3.7).

- A. All correct
- B. Some need changing (say which and how)
- X. Other (please specify)

[Answer]: A

## Q2. [Quy trình CI] `test.yml` chưa có, `deploy.yml` gọi nó thì làm thế nào?

Thiết kế cũ cho `deploy.yml` gọi `test.yml` (test, build image một lần, Trivy, E2E, Lighthouse, rồi push GHCR). Repo hiện chỉ có `ci.yml`; nếu `deploy.yml` tham chiếu một workflow không tồn tại thì GitHub không chạy được, nên chủ dự án chưa thể deploy.

- A. Dựng luôn `test.yml` ở stage này (workflow dùng lại được: `workflow_call` và chạy tay), theo đúng `cicd-pipeline.md`, tái dùng các script `.ps1` hiện có. Deploy chạy trọn vẹn được, nhưng phạm vi lớn hơn và E2E/Lighthouse trên runner chỉ kiểm chứng được khi chạy thật.
- B. `deploy.yml` tự đủ: có job test tối thiểu (`scripts/verify.ps1`), build image, Trivy, push; E2E/Lighthouse để lại cho `test.yml` dựng sau ở CI Pipeline. Deploy được sớm, nhưng phần test bị lặp giữa hai workflow.
- C. `deploy.yml` gọi `test.yml` như thiết kế, còn `test.yml` dựng sau ở stage CI Pipeline; chưa deploy được cho tới khi xong.
- X. Other (please specify)

[Answer]: A

## Q3. [Vận hành] Lệnh chạy trên VPS viết thế nào?

VPS Ubuntu dùng chung với Odoo, chưa có PowerShell; cài thêm phần mềm lên VPS là thay đổi ngoài phạm vi portfolio. Runner GitHub thì có `pwsh`.

- A. Runner chạy `pwsh` điều phối; phần chạy trên VPS là vài script `bash` nhỏ (`deploy/remote/*.sh`, line ending LF) nằm trong `releases/<sha>/` và được gọi qua SSH. Kiểm tra được bằng `shellcheck` và đọc được như một đơn vị.
- B. Toàn bộ lệnh viết thẳng trong YAML của workflow, gửi qua SSH bằng heredoc. Ít file hơn nhưng khó kiểm và khó dùng lại cho `rollback.yml`.
- X. Other (please specify)

[Answer]: A

## Q4. [Vận hành] Kiểm tra qua tên miền sau khi đã chuyển apex

`cicd-pipeline.md` bước 8 thêm kiểm tra `/` và `/health/ready` qua tên miền sau khi chuyển apex, nhưng ghi rủi ro: Bot Fight Mode có thể chặn runner.

- A. Biến của GitHub Environment `production` tên `PUBLIC_BASE_URL`: để trống trước khi chuyển apex (chỉ smoke trong mạng Compose); đặt `https://tienanh2709.id.vn` sau khi chuyển thì mọi lần deploy tự kiểm thêm qua tên miền. Nếu bị chặn thì gỡ biến, không phải sửa workflow.
- B. Một ô chọn (input boolean) mỗi lần chạy `deploy.yml`, mặc định tắt.
- C. Không bao giờ kiểm qua tên miền từ runner; chỉ smoke trong mạng và giám sát uptime ngoài VPS.
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
