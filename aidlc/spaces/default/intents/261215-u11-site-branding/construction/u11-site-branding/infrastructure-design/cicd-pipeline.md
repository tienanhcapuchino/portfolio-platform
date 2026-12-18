# CI/CD Pipeline – u11-site-branding

Đầu vào: `nfr-design/reliability-design.md`, `performance-design.md`, `security-design.md`, `team.md` (`## Testing Posture` và `## Deployment`), `.github/workflows` hiện có (`ci.yml`, `test.yml`, `deploy.yml`, `rollback.yml`), `infrastructure-design-questions.md` ([Q1], [Q2]). U11 không thêm workflow mới.

## Giai đoạn và cổng

| Giai đoạn | Nơi chạy | Nội dung | Cổng |
|---|---|---|---|
| Cục bộ | `pwsh -File scripts/verify.ps1` | Compose, quét bí mật, build `-warnaserror`, hợp đồng API (sinh lại client rồi `git diff`), test backend, test PowerShell, lint, format, typecheck, test UI có coverage, sàn coverage 80%, giới hạn bundle, kiểm tra tương phản bảng màu của năm theme | Xanh trước khi đề nghị duyệt |
| Pull request | `ci.yml` | Compose, quét bí mật trên commit của PR, build, format, lint, typecheck theo bộ lọc đường dẫn (backend, web, admin, contract) | Check `ci-gate` bắt buộc cho `main` |
| Trước merge | `test.yml` (chạy tay) | Test đầy đủ, E2E Playwright (lưu, xem trước, khôi phục nhóm, xung đột phiên bản, cài đặt không đọc được, chuỗi tấn công, bàn phím và axe), Lighthouse và axe ma trận 5 theme × 2 chế độ, Trivy, smoke | Phải xanh |
| Triển khai | `deploy.yml` (chạy tay, môi trường `production`) | Gọi `test.yml`, build image `web`, `admin`, `api`, `migrator` với Buildx và cache `gha`, Trivy, đẩy GHCR tag = SHA, SSH qua Cloudflare Access, `compose pull`, chạy `migrator`, `compose up -d`, smoke, `docker image prune -f` | Smoke `/health/ready` và trang chủ |
| Sau triển khai | Kiểm tra tay | Bước route 4 và kiểm tra `/api/public/branding` trên host admin [Q1, Q2]; đặt thử logo, theme thật; cài hai tìm kiếm Seq | Theo Definition of Done của Bolt |

## Thêm ở U11

- Kiểm tra tương phản theo năm theme là **việc mới của U11**: hiện `verify.ps1` chỉ chạy gián tiếp `packages/design-tokens/src/contrast.ts` qua bước `ui tests` (`pnpm -r test:coverage`) và `tokens.test.ts`. U11 thêm test cho mọi cặp token của năm theme ở hai chế độ vào đúng bước đó (không thêm bước riêng), nên theme không đạt làm `verify.ps1` đỏ (NFR21.3).
- Ma trận Lighthouse và axe 5 theme × 2 chế độ cũng là **việc mới**: hiện `deploy/lighthouse/run.mjs` và `scripts/lighthouse.ps1` không có ma trận theme. Code Generation sửa `run.mjs`, `scripts/lighthouse.ps1` và `test.yml` để lặp theo theme và chế độ (đặt theme trong stack e2e bằng cách lưu cài đặt qua API admin seed hoặc biến cấu hình test), và ghi thời gian chạy tăng lên; không thêm workflow mới (NFR21.1).
- Test khẳng định tập thẻ làm mới của web (`STATIC_TAGS` ở `apps/web/src/lib/revalidation.ts`) và của API (`RevalidationTags.cs`) cùng chứa `branding` (NFR22.13): viết thành test backend đọc tệp TypeScript hoặc test web đọc hằng của API; vì bộ lọc `contract` của `ci.yml` không gồm `apps/web/`, test nằm ở job của backend (và web) chạy theo bộ lọc đường dẫn của chính hai tệp đó; Code Generation chốt vị trí và thêm đường dẫn vào bộ lọc nếu cần.
- Test bảo mật ở mức API: mọi route `/api/admin/branding` thuộc RequireAdmin (NFR23.2), phản hồi công khai không có trường ngoài lược đồ (NFR23.3), hạn mức `public-read` với proxy tin cậy giả (NFR23.8).
- Test migration trên dữ liệu cũ và kiểm tra image bản trước chạy trên schema mới (NFR25.1, NFR25.2) nằm trong test tích hợp của `test.yml`.
- Không thêm bước CI cho route Tunnel vì host admin đứng sau Access (smoke của CI và VPS không gọi được); kiểm tra bằng bước tay [Q2].

## Chiến lược triển khai và rollback

- Chiến lược: một lần cuốn chiếu theo `docker compose up -d` (một bản mỗi dịch vụ), không blue-green vì một VPS; mở rộng route 4 làm trước deploy [Q1].
- Cách `deploy.yml` thực chạy (đọc từ workflow): kéo image theo digest, chạy `migrator`, `up`, `seq-init`, smoke, kiểm tra công khai, rồi promote; từ lúc khởi động trở đi nếu lỗi thì tự khôi phục bản trước. `rollback.yml` chạy tay và gọi `invoke-rollback.ps1`, khởi động lại thư mục release cũ còn trên VPS và dừng nếu release đã bị dọn. Bảng giai đoạn ở trên chép theo `team.md`; khi khác nhau thì workflow là đúng.
- Rollback: `rollback.yml` chạy tay với SHA trước; migration tương thích ngược nên image cũ chạy trên schema mới; bản cũ không biết `site_settings` nên site về giao diện mặc định; route 4 mở rộng giữ nguyên được.
- Smoke lỗi thì rollback bằng cách deploy lại SHA trước.
- Môi trường duy nhất: production; không có staging; secret trong GitHub Environments và `.env` quyền 600; không bí mật mới.

## Sources

- `nfr-design/*`, `team.md` (Testing Posture, Deployment), `.github/workflows/`
- `infrastructure-design-questions.md` ([Q1], [Q2])

## Assumptions & Open Questions

None.
