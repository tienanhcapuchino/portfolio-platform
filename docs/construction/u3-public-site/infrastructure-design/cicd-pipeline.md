# CI/CD Pipeline – u3-public-site

Đầu vào: `team.md` (Testing Posture, Deployment), `deploy/README.md`, `nfr-design/*`. Pipeline GitHub Actions của dự án (`ci.yml`, `test.yml`, `deploy.yml`, `rollback.yml`) được dựng và vận hành theo các Unit CI/Deployment; U3 chỉ nêu phần nó thêm vào các cổng chất lượng và biến cấu hình.

## Cổng chất lượng của U3

| Giai đoạn | Cổng | Nội dung thêm bởi U3 | Chặn khi |
|---|---|---|---|
| Cục bộ trước khi duyệt | `pwsh -File scripts/verify.ps1` | Build API `-warnaserror`, `dotnet test` (gồm test `cv.pdf`, `cv/availability`, `RevalidationNotifier`, `ClientAddress` mới), `pnpm -r lint`, `typecheck`, `pnpm test` (web: Markdown an toàn, `apiFetch`, ngắt mạch, last-good, `/internal/revalidate`, locale, logger); sàn 80% line coverage cho backend và web; `scripts/check-bundle-size.ps1` | Bất kỳ lệnh nào lỗi hoặc coverage < 80% |
| PR (`ci.yml`) | Build, lint, định dạng, typecheck | Không đổi lệnh; chạy cùng bộ kiểm trên | Lỗi chặn merge |
| Trước merge (`test.yml`, chạy tay) | Test đầy đủ, E2E, Trivy, Lighthouse | E2E Playwright trang U3 (hai ngôn ngữ, hai chế độ sáng/tối, tải CV kể cả 429 và không JS, menu bàn phím, `/internal/revalidate` qua host công khai giả lập trả 404, không vi phạm CSP); `@axe-core/playwright`; Lighthouse 5 trang ≥ 95; Trivy ảnh `api` mới (phông, gói gốc) và `web` | Lỗi hoặc dưới ngưỡng |
| Đo tải (tay, ngoài `verify.ps1`) | `scripts/measure-web.ps1` + `docker stats` | p95 ≤ 200 ms ở 50 rps; CPU/RAM web ≤ 380 MB; api đỉnh thêm ≤ 64 MB khi sinh PDF và số lần khởi động lại bằng 0 (NFR1.13, NFR9.15, NFR9.17) | Báo cáo; không chặn tự động |
| Kiểm header (E2E) | Playwright/`curl` trên từng loại trang | CSP có nonce, không `unsafe-inline` ở `script-src`; HSTS một năm không `preload`; `nosniff`; `Referrer-Policy`; `Permissions-Policy`; không `Set-Cookie` (NFR6.1, NFR6.26, NFR6.31) | Thiếu hoặc sai |
| Kiểm ảnh API | Sinh PDF tiếng Việt trong ảnh `read_only` thật (smoke trong `test.yml` và test tích hợp) | PDF hợp lệ, có dấu, trong giới hạn 448 MB | Lỗi sinh |

## Build và ảnh

| Bước | Nội dung |
|---|---|
| Build ảnh | Buildx + cache `gha`, 4 ảnh (web, admin, api, migrator) như `deploy.yml`; ảnh `api` thêm gói gốc và phông; ảnh `web` không đổi cấu trúc, `NODE_OPTIONS` đặt ở Compose |
| Quét | Trivy trước khi push GHCR |
| Tag | Commit SHA |
| Phụ thuộc | Ghim phiên bản `react-markdown`, `remark-gfm` ở `pnpm-lock.yaml`; `QuestPDF` ở lock NuGet; Dependabot theo dõi |

## Triển khai, đưa vào và hoàn tác

- Triển khai thật không thuộc U3: lần deploy thật đầu tiên ở Operation chạy `deploy.yml` (duyệt environment `production`) và chuyển route apex sang portfolio.
- Cấu hình mới cần có trước lần deploy đó: biến `REVALIDATE_SECRET` (≥ 32 ký tự), `UMAMI_*` (tùy chọn), `ClientAddress__InternalClients`, `WEB_REVALIDATE_URL`; thêm vào `deploy/.env.example`, tài liệu hóa trong `deploy/README.md`, và tạo trên VPS (`.env` quyền 600) cùng GitHub Environment.
- Smoke test sau deploy (đã có): `/health/ready` và trang chủ; bổ sung kiểm `cv/availability` trả JSON và `/internal/revalidate` qua host công khai trả 404.
- Hoàn tác: `rollback.yml` với SHA trước (`TAG`); U3 không thêm migration cơ sở dữ liệu nên giữ tương thích ngược; cấu hình `.env` mới không ảnh hưởng ảnh cũ.
- Không ảnh hưởng `odoo-school` và site `tienanh2709.id.vn` cho đến bước chuyển apex ở Operation.

## Bí mật trong CI/CD

| Bí mật | Nơi lưu | Dùng ở |
|---|---|---|
| `REVALIDATE_SECRET` | GitHub Environment `production`; `.env` quyền 600 trên VPS | Triển khai (ghi vào `.env`), web, api |
| Giá trị thử cho E2E/Lighthouse | Hằng số trong `docker-compose.e2e.yml` (không phải bí mật thật, ghi rõ là giá trị thử) | `test.yml` |
| `SEQ_INGEST_API_KEY` | Đã có | web, api |

Không in giá trị bí mật ra log CI; không commit `.env`.

## Assumptions & Open Questions

### Assumptions

- Hiện trong `.github/workflows/` chỉ có `ci.yml`. `test.yml`, `deploy.yml`, `rollback.yml` chưa tồn tại; việc dựng chúng thuộc giai đoạn Operation/Unit triển khai (theo `docs/03-quy-trinh-ai-dlc.md`), không thuộc U3. U3 chỉ đặt nội dung kiểm vào `verify.ps1`, E2E và Lighthouse sẵn có, và ghi các cổng cần bổ sung vào `test.yml` khi nó được dựng. [assumption]
- `scripts/measure-web.ps1` và `scripts/check-bundle-size.ps1` do U3 tự viết ở Code Generation (không chờ Unit nào khác). [assumption]
- Giá trị thử `REVALIDATE_SECRET` trong `docker-compose.e2e.yml` là hằng số công khai, chấp nhận được vì môi trường E2E không có truy cập từ ngoài; ghi chú rõ trong tệp và cho vào danh sách cho phép của công cụ quét bí mật nếu có. [assumption]

### Open questions

- Không còn câu hỏi mở cho chủ dự án ở bước này.

## Sources

- `aidlc/spaces/default/memory/team.md` (Testing Posture, Deployment)
- `deploy/README.md`, `deploy/docker-compose.e2e.yml`
- `construction/u3-public-site/nfr-design/*`
