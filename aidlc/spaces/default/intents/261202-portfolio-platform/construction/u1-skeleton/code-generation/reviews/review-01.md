## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-03T16:25:33Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261202-portfolio-platform/construction/u1-skeleton/code-generation/code-summary.md > Test và coverage (đoạn "Lighthouse performance còn dao động") | NFR1.1 yêu cầu Lighthouse ≥ 95 ở cả bốn hạng mục và phải đạt tại checkpoint U1 và trước khi merge. Tài liệu ghi performance đo được 93–99 sau lần sửa cuối và "lượt đo nguội có thể trượt". `deploy/lighthouse/run.mjs` đo đúng một lần, ngay trên stack vừa khởi động. Vì vậy mục tiêu chưa đạt ổn định: cổng này (và `test.yml` sau này dùng cùng script) có thể xanh hoặc đỏ trên cùng một commit. Review này không chạy lại Lighthouse vì không được khởi động stack. | Làm cho trang đạt ≥ 95 có khoảng dư (xem các audit performance dưới 0.9 của lượt đo thấp), hoặc để chủ dự án quyết định cách đo ổn định (ví dụ làm nóng trang rồi lấy trung vị nhiều lượt). Không hạ ngưỡng 95. | New |
| R-02 | Major | aidlc/spaces/default/intents/261202-portfolio-platform/construction/u1-skeleton/code-generation/code-summary.md > Test đã viết hoặc việc kiểm chứng chưa thực hiện (hàng `scripts/skeleton-check.ps1`) | Checkpoint walking skeleton chưa được chứng minh trên cấu hình đã thiết kế (PostgreSQL 17 của máy qua `host.docker.internal`, BR5.4): `scripts/skeleton-check.ps1` và `scripts/db/prepare-database.ps1` chưa chạy. Địa chỉ nguồn mà `pg_hba.conf` trên Windows nhìn thấy cũng chưa xác định (`deploy/README.md` mục 1.3). Kết quả runtime (smoke, cách ly, Lighthouse, E2E 5/5) lấy từ một PostgreSQL dùng một lần; repo không có file hay lệnh nào dựng lại nó, nên review này không kiểm chứng được các con số đó. `pwsh -File scripts/verify.ps1` không khởi động stack. | Trước khi duyệt checkpoint skeleton, chủ dự án chuẩn bị PostgreSQL theo `deploy/README.md` mục 1.3, tạo `deploy/.env`, chạy `pwsh -File scripts/skeleton-check.ps1` (và `pwsh -File scripts/e2e.ps1`), rồi ghi kết quả; nếu phải thêm dòng `pg_hba` khác thì cập nhật README. | New |
| R-03 | Minor | apps/web/src/lib/api-status.ts > hàm `getApiStatus`, dòng `await response.arrayBuffer()` | Với phản hồi không phải 2xx, `openapi-fetch` 0.17.0 đã đọc thân bằng `response.text()`, nên `arrayBuffer()` ném `TypeError: Body is unusable` (đã tái hiện bằng Node với phản hồi 503 có thân JSON). Trạng thái vẫn là "unavailable", nhưng khi database mất (api trả 503 có thân) log ghi "API readiness call failed: TypeError" thay vì "API readiness answered 503", mất mã trạng thái và gợi ý sai là lỗi mạng. Test `reports unavailable for status %i` trong `apps/web/src/__tests__/u1/api-status.test.ts` dùng thân `null` nên không bắt được. | Chỉ đọc thân khi `response.bodyUsed` là false (hoặc chỉ đọc ở nhánh 200), ghi log mã trạng thái cho mọi mã khác 200, và thêm test 503 có thân JSON kiểm tra đúng thông điệp log. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261202-portfolio-platform/construction/u1-skeleton/code-generation/traceability.json > `upstream_ids` và `coverage` | Thiếu nhiều NFR chi tiết của U1 có trong `nfr-requirements/`: NFR1.5, NFR5.1–NFR5.3, NFR8.1–NFR8.3, NFR9.8, NFR10.1–NFR10.8, NFR11.1, NFR12.3–NFR12.8. Plan tham chiếu nhiều ID trong số này (ví dụ NFR5.2, NFR8.2, NFR8.3), nên Build and Test không thấy chúng đã được xây hay chưa. | Thêm từng ID vào `upstream_ids` và `coverage` với `OK` và một file đích có thật, hoặc `N/A` kèm lý do. | New |
| R-05 | Minor | .github/workflows/ci.yml > job `changes`, biến `contract` | Job `contract` chỉ chạy khi đổi backend, `packages/api-client/` hoặc script hợp đồng. PR chỉ đổi `pnpm-lock.yaml`, `package.json` hoặc `pnpm-workspace.yaml` (ví dụ Dependabot nâng `openapi-typescript`) bỏ qua job, `ci-gate` vẫn xanh dù client sinh ra có thể đã lệch bản commit (BR7.4, AC4.9.4). | Thêm các file phụ thuộc dùng chung (`$shared`) vào điều kiện của `contract`. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261202-portfolio-platform/construction/u1-skeleton/code-generation/source-manifest.json > `writes` | `src/Portfolio.Api/Properties/launchSettings.json` đang là file mới chưa được commit trong project của U1 nhưng không được manifest nhận. `code-summary.md` nói chủ dự án quyết định giữ hay bỏ, và quyết định đó chưa có. File này cũng đặt cổng ngẫu nhiên 53528/53529, khác `http://localhost:5000` mà web dùng mặc định (README mục 1.5 phải dùng `--no-launch-profile`). | Chủ dự án quyết định: xóa file, hoặc giữ (sửa `applicationUrl` cho khớp) và thêm vào manifest. | New |
| R-07 | Minor | deploy/seq/init-retention.mjs > hàm `authorize` (nhánh đăng nhập) | Nhánh Seq bật xác thực (cookie, `X-Seq-CsrfToken`, `MustChangePassword`), tức cấu hình production, chỉ được test với máy chủ giả viết theo chính giả định của script; máy dev và E2E đều tắt xác thực. Tương tự, smoke với `SEQ_READ_API_KEY` chưa chạy trên Seq thật. Bảng "chưa thực hiện" của `code-summary.md` không nêu điểm này, trong khi checklist VPS dựa vào `seq-init` thoát 0. | Chạy `seq-init` và smoke một lần với Seq `2025.2` bật xác thực trong stack cục bộ, hoặc ghi vào mục chưa kiểm chứng và checklist deploy để thử ở lần deploy đầu. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `pwsh -File scripts/verify.ps1` | PASS (exit 0, "verify passed"): luật Compose, quét secret, build 0 warning, hợp đồng API, backend 58/58 và 63/63, script 39/39, lint, format, typecheck, UI 58/26/22; coverage backend 89.27% (799/895), web 100% (64/64), admin 100% (8/8) | Cổng chất lượng xanh; số liệu trong `code-summary.md` khớp. Bước build chạy incremental (project đã up-to-date). |
| `dotnet test tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj --filter "Unit=u1-skeleton"` | PASS 58/58 | Khớp. |
| `dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --filter "Unit=u1-skeleton"` | PASS 63/63 | Khớp (Testcontainers). |
| `pnpm --filter ./packages/design-tokens exec vitest run src/__tests__/u1` | PASS 58/58 | Khớp. |
| `pnpm --filter ./apps/web exec vitest run src/__tests__/u1` | PASS 26/26 | Xanh, nhưng không bao phủ trường hợp 503 có thân (xem finding về `getApiStatus`). |
| `pnpm --filter ./apps/admin exec vitest run src/__tests__/u1` | PASS 22/22 | Khớp. |
| `pwsh -File scripts/tests/u1-repo-rules.tests.ps1` | PASS 39 run, 0 failed (gồm 21 test Node) | Khớp. |
| Tái hiện bằng Node: `openapi-fetch` 0.17.0, phản hồi 503 có thân, rồi `response.arrayBuffer()` | `bodyUsed` true, `TypeError: Body is unusable` | Xác nhận lỗi log trong `getApiStatus`. |
| Smoke, phép thử cách ly, Lighthouse, E2E, `ci.yml` trên GitHub | Không chạy | Cần stack Compose cùng database hoặc hệ thống từ xa; nằm ngoài phạm vi được phép của lượt review này. |

### Summary

Không tìm thấy lỗi mức Critical: cổng `verify.ps1` và mọi lệnh test của Unit đều xanh, Compose không publish port, sàn coverage được giữ. Trước khi duyệt, chủ dự án nên cân nhắc hai điểm Major: Lighthouse performance chưa đạt ổn định ≥ 95, và checkpoint skeleton chưa chạy trên PostgreSQL của máy theo thiết kế; các điểm còn lại là Minor.
