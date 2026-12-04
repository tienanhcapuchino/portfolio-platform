# Code Summary – u1-skeleton (walking skeleton)

## File đã tạo và sửa

Danh sách đầy đủ nằm trong `source-manifest.json`. Lượt dựng ngày 2026-12-03 rà lại Step 1–15, hoàn tất Step 16–20 và viết `deploy/README.md`. Lượt ngày 2026-12-04 trả nợ U1 (Step 22–28) theo các điểm của `reviews/review-01.md`.

| Khu vực | Nội dung |
|---|---|
| `src/`, `tests/` | api .NET (health, lỗi chuẩn, log, giới hạn tần suất), migrator và `Portfolio.DbTools`, test đơn vị và tích hợp |
| `apps/web/`, `apps/admin/`, `packages/` | web fork template, admin giữ chỗ, design token, client API sinh từ OpenAPI |
| `deploy/` | Dockerfile, Compose không publish port, smoke, Seq, Lighthouse, `README.md` |
| `scripts/`, `.github/` | `verify.ps1`, kiểm tra Compose/secret/hợp đồng/coverage, skeleton-check, E2E, `ci.yml`, Dependabot |

### Sửa ở lượt ngày 2026-12-04 (trả nợ U1)

| Step | File | Thay đổi |
|---|---|---|
| 22 (R-03) | `apps/web/src/lib/api-status.ts` và `apps/web/src/__tests__/u1/api-status.test.ts` | chỉ đọc thân khi `response.bodyUsed` là false, nên mọi mã khác 200 được ghi đúng mã; thêm 2 test (503 và 500 có thân JSON, kiểm đúng thông điệp log) |
| 23 (R-05) | `.github/workflows/ci.yml`, `scripts/tests/u1-repo-rules.tests.ps1` | job `contract` chạy cả khi đổi file dùng chung (`$shared`); thêm 2 test dựng lại bộ lọc từ `ci.yml` |
| 24 (R-06) | `src/Portfolio.Api/Properties/launchSettings.json` | `applicationUrl` thành `http://localhost:5000`; thêm vào `source-manifest.json` |
| 25 (R-01) | `deploy/lighthouse/run.mjs`, `scripts/tests/u1/lighthouse.test.mjs`, `deploy/README.md` mục 1.4 | làm nóng trang một lần, đo 3 lượt, xét trung vị từng hạng mục; sàn giữ 95; thêm 4 test |
| 27 (R-07) | `deploy/README.md` mục 3.3 | ghi kết quả thử Seq bật xác thực; không sửa mã |
| 28 (R-04) | `traceability.json`, `source-manifest.json`, `README.md` ("Còn nợ của U1"), `deploy/README.md` mục 2 | thêm 23 mã NFR còn thiếu; sửa ghi chú sha256 đã cũ; cập nhật phần còn nợ |

### Sửa ở lượt ngày 2026-12-03

| File | Lý do |
|---|---|
| `Directory.Build.props` | `EnableSourceLink=false`: lúc đó repo dùng object format sha256, Source Link làm build lỗi |
| `.gitignore` | thêm `.vs/`: quét secret hỏng khi Visual Studio khóa file |
| `scripts/verify.ps1`, `scripts/tests/u1-repo-rules.tests.ps1` | thêm bước `format` mà plan yêu cầu; thêm hai test |
| `deploy/e2e.Dockerfile`, `deploy/lighthouse.Dockerfile` | pin digest image Playwright |
| `deploy/migrator.Dockerfile` | image `dotnet/runtime` không khởi động được; đổi sang `dotnet/aspnet` |
| `apps/web/src/lib/api-status.ts` và test | trang chủ luôn chậm khoảng 2 giây; sửa và thêm test hồi quy |
| `PortfolioConnectionString.cs` và test | `GssEncryptionMode=Disable` để log không có dòng ngoài JSON |
| `apps/web` (component, layout, CSS, `package.json`, `NOTICE.md`, test), `pnpm-lock.yaml` | đưa Lighthouse performance lên cao hơn: accordion thành `details`, bỏ `next-themes`, `@radix-ui/react-slot`, `class-variance-authority`, `tw-animate-css` |
| `apps/web/src/components/theme-provider.tsx`, `apps/web/src/components/ui/accordion.tsx` | đã xóa |
| `tests/e2e/specs/skeleton.spec.ts` | kiểm màu theo token và mở/đóng mục công việc thay cho class của `next-themes` |

## Quyết định chính

- Không thêm phần tử mô hình dữ liệu nào ngoài plan.
- Đổi image nền của migrator thay vì gỡ `Serilog.AspNetCore` khỏi Infrastructure; image lớn hơn một ít.
- Không dùng nút đổi theme: giao diện sáng/tối theo hệ điều hành bằng token CSS. Unit sau muốn có nút đổi theme phải thêm lại cơ chế.
- "Làm nóng trang một lần" là một lệnh GET trang trước khi đo, không phải một lượt Lighthouse bỏ đi. Warm up lỗi thì cổng trượt và không đo; một hạng mục thiếu điểm ở bất kỳ lượt nào thì tính là không có điểm.
- Việc đổi cách đo Lighthouse ban đầu bị giữ lại chờ chủ dự án; agent điều phối báo đã được đồng ý (tin nhắn 882ec731), sau đó mới làm.

## Test và coverage

`pwsh -File scripts/verify.ps1` ngày 2026-12-04: đạt ("verify passed").

| Hạng mục | Kết quả |
|---|---|
| Luật Compose, quét secret, hợp đồng API, lint, format, typecheck | đạt |
| `dotnet build -warnaserror` | 0 warning, 0 error |
| Test đơn vị / tích hợp backend | 58/58 / 63/63 |
| Test script | 41/41 (gồm 1 ca chạy 25 test Node) |
| Vitest design-tokens / web / admin | 58/58 / 28/28 / 22/22 |
| Coverage line (sàn 80%) | backend 89.27% (799/895); web 100% (65/65, branch 86.95%); admin 100% (8/8); design-tokens 100% (40/40) |

## Kiểm chứng runtime ngày 2026-12-04

Chạy trên PostgreSQL 17 dùng một lần (container tmpfs trong project Compose `portfolio`, biến riêng sinh ngẫu nhiên, không dùng `deploy/.env`, không đụng PostgreSQL của máy). Sau khi xong đã gỡ container, hai volume Seq do lượt này tạo, mạng `portfolio` và các file tạm; lượt này không để lại container nào.

### Lighthouse (performance; accessibility, best-practices, SEO đều 100 ở mọi lượt)

| Lần đo | Điểm performance từng lượt | Ghi chú |
|---|---|---|
| Trước khi đổi, 6 lượt | 96, 96, 99, 97, 96, 98 | lượt 1 trên container vừa tạo, TTFB 620 ms; TBT 146–238 ms |
| Thử `experimental.inlineCss`, 6 lượt | 92, 96, 99, 93, 98, 99 | FCP tăng từ khoảng 615 ms lên 776 ms; đã hoàn lại |
| Thử bỏ animation `.rise`, 6 lượt | 97, 97, 98, 97, 94, 95 | TBT 179–276 ms, không tốt hơn; đã hoàn lại |
| Cổng mới, lần 1 (web vừa tạo lại) | 97, 91, 97 → trung vị 97 | đạt |
| Cổng mới, lần 2 | 98, 97, 99 → trung vị 98 | đạt |
| Cổng mới, lần 3 | 99, 99, 96 → trung vị 99 | đạt |
| Cổng mới, lần 4 | 98, 96, 94 → trung vị 96 | đạt |

Audit performance dưới 0.9 trên trang hiện tại (trước khi đổi cách đo):

| Audit | Điểm | Giá trị | Nhận xét |
|---|---|---|---|
| `total-blocking-time` | 0.85–0.89 ở 4/6 lượt | 207–240 ms | một tác vụ dài lúc tải và hydrate runtime React; là phần làm điểm dao động |
| `max-potential-fid` | 0.40–0.75 | 180–280 ms | cùng nguyên nhân |
| `unused-javascript` | 0.5 | khoảng 54 KiB | chunk runtime React/Next |
| `legacy-javascript-insight` | 0.5 | khoảng 14 KiB | polyfill có sẵn của Next |
| `render-blocking-insight` | 0 | 120–160 ms | một file CSS khoảng 5 KB |
| `server-response-time`, `document-latency-insight` | 0 | 620 ms | chỉ ở lượt đầu khi server còn nguội; làm nóng xử lý phần này |

Hai thay đổi đã thử trên trang không cải thiện được điểm, nên trang giữ nguyên. Từng lượt đơn vẫn có thể xuống dưới 95 (thấp nhất 91); trung vị 3 lượt giảm rủi ro nhưng không loại bỏ hoàn toàn. Chưa đo trên runner CI.

### Seq `2025.2` bật xác thực (volume mới)

| Bước | Kết quả |
|---|---|
| Đọc policy không đăng nhập | 401 |
| Đăng nhập bằng mật khẩu lần đầu | 401, `MustChangePassword: true` |
| `seq-init` trước khi đổi mật khẩu | thoát 1, thông báo nêu đúng việc cần làm |
| `seq-init` sau khi đổi mật khẩu, hai lần | thoát 0, retention `7.00:00:00` |
| Smoke với khóa đọc, api dùng khóa ghi | đạt (`/health` p95 7.6 ms, `/health/ready` p95 34.8 ms, tìm được log theo `traceId`) |
| Smoke không có khóa đọc | trượt: "Seq refused the query: check SEQ_READ_API_KEY" (đúng mong đợi) |

Đổi mật khẩu lần đầu và tạo hai API key được làm bằng script tạm gọi API của Seq, thay cho thao tác trên giao diện.

## Step 26

Step 26 do **phiên chính thực hiện** ngày 04/12/2026 theo yêu cầu của chủ dự án (tin nhắn 51fc3b82), khác với plan ghi chủ dự án tự làm phần cấu hình. Developer không đụng PostgreSQL của host và không dùng `deploy/.env`.

| Việc | Kết quả |
|---|---|
| `pg_hba.conf` của PostgreSQL 17 trên máy | Sao lưu thành `pg_hba.conf.before-portfolio-20261204`; thêm 4 dòng của `deploy/README.md` mục 1.3 lên đầu; `pg_hba_file_rules` không lỗi; đã reload. Không cần thêm dòng cho địa chỉ khác |
| `deploy/.env` | Tạo từ file mẫu với mật khẩu sinh ngẫu nhiên; git bỏ qua |
| `scripts/db/prepare-database.ps1` | Chủ dự án chạy và tự gõ mật khẩu quản trị; tạo role và database `portfolio` |
| Phép thử cách ly | Đạt: 14 database khác đều từ chối vì quy tắc xác thực |
| `scripts/skeleton-check.ps1 -SkipVerify` | Đạt; Lighthouse performance 96, 94, 98 (trung vị 96), ba hạng mục còn lại 100 |
| `scripts/e2e.ps1` | Đạt 5/5 (Playwright và axe) |

Sau khi kiểm, stack đã được dừng bằng `docker compose --project-name portfolio down`.

## Test đã viết hoặc việc kiểm chứng chưa thực hiện

| Mục | Lý do |
|---|---|
| `ci.yml` trên GitHub Actions, gồm bộ lọc job `contract` | developer không push; bộ lọc được kiểm bằng test đọc `ci.yml` |
| `scripts/lighthouse.ps1` nguyên bản | script mặc định dùng `deploy/.env`; cổng được chạy qua cùng service Compose `lighthouse` với biến riêng |
| Giao diện Seq, Cloudflare Access, VPS, dòng `pg_hba` cho Windows, UFW trong README | chưa thử trên hệ thống thật |
| Trivy (NFR6.3) | thuộc `test.yml`/`deploy.yml`, ngoài U1 |
| Test tải (NFR1.2, NFR9.3) | thuộc Performance Validation |

## Sai lệch so với plan và điểm cần chú ý

- Context7 trả lỗi "Invalid API key" khi tra tuỳ chọn của Next; tuỳ chọn thử được đối chiếu với file kiểu trong `node_modules`.
- NFR10.8 ghi "Rate Limiting của ASP.NET Core"; mã dùng middleware đó với bộ giới hạn cửa sổ cố định tự viết theo NFR6.15. Truy vết trỏ tới `RateLimitingRegistration.cs`.
- Repo nay dùng object format sha1, nên lý do ghi trong `Directory.Build.props` cho `EnableSourceLink=false` đã cũ. Developer không sửa vì ngoài plan.
- Bỏ một số phụ thuộc của template (bảng trên) ở lượt trước để tăng điểm Lighthouse.
- Thay đổi xuống dòng ở `src/Portfolio.Application/packages.lock.json` ở lượt trước không do developer tạo tay.
- `extras/odoo-school/.gitlab-ci.yml` nằm trong commit đầu nhưng không thuộc Unit này.
- `ci.yml` không khởi động stack, nên không bắt được loại lỗi như migrator không khởi động; `test.yml` (CI Pipeline) cần chạy smoke và E2E.
- `test.yml` và việc đưa thay đổi qua Pull Request không thuộc kế hoạch này.

## Cách chạy

Chạy cục bộ và chuẩn bị PostgreSQL: `deploy/README.md`. Lệnh test theo Unit: `unit-test-instructions.md`.
