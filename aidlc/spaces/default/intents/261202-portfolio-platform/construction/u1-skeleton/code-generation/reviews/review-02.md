## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-04T15:08:15Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261202-portfolio-platform/construction/u1-skeleton/code-generation/code-summary.md > Test và coverage (đoạn "Lighthouse performance còn dao động") | NFR1.1 yêu cầu Lighthouse ≥ 95 ở cả bốn hạng mục và phải đạt tại checkpoint U1 và trước khi merge. Tài liệu ghi performance đo được 93–99 sau lần sửa cuối và "lượt đo nguội có thể trượt". `deploy/lighthouse/run.mjs` đo đúng một lần, ngay trên stack vừa khởi động. Vì vậy mục tiêu chưa đạt ổn định: cổng này (và `test.yml` sau này dùng cùng script) có thể xanh hoặc đỏ trên cùng một commit. Review này không chạy lại Lighthouse vì không được khởi động stack. | Làm cho trang đạt ≥ 95 có khoảng dư (xem các audit performance dưới 0.9 của lượt đo thấp), hoặc để chủ dự án quyết định cách đo ổn định (ví dụ làm nóng trang rồi lấy trung vị nhiều lượt). Không hạ ngưỡng 95. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261202-portfolio-platform/construction/u1-skeleton/code-generation/code-summary.md > Test đã viết hoặc việc kiểm chứng chưa thực hiện (hàng `scripts/skeleton-check.ps1`) | Checkpoint walking skeleton chưa được chứng minh trên cấu hình đã thiết kế (PostgreSQL 17 của máy qua `host.docker.internal`, BR5.4): `scripts/skeleton-check.ps1` và `scripts/db/prepare-database.ps1` chưa chạy. Địa chỉ nguồn mà `pg_hba.conf` trên Windows nhìn thấy cũng chưa xác định (`deploy/README.md` mục 1.3). Kết quả runtime (smoke, cách ly, Lighthouse, E2E 5/5) lấy từ một PostgreSQL dùng một lần; repo không có file hay lệnh nào dựng lại nó, nên review này không kiểm chứng được các con số đó. `pwsh -File scripts/verify.ps1` không khởi động stack. | Trước khi duyệt checkpoint skeleton, chủ dự án chuẩn bị PostgreSQL theo `deploy/README.md` mục 1.3, tạo `deploy/.env`, chạy `pwsh -File scripts/skeleton-check.ps1` (và `pwsh -File scripts/e2e.ps1`), rồi ghi kết quả; nếu phải thêm dòng `pg_hba` khác thì cập nhật README. | Resolved (reviewer) |
| R-03 | Minor | apps/web/src/lib/api-status.ts > hàm `getApiStatus`, dòng `await response.arrayBuffer()` | Với phản hồi không phải 2xx, `openapi-fetch` 0.17.0 đã đọc thân bằng `response.text()`, nên `arrayBuffer()` ném `TypeError: Body is unusable` (đã tái hiện bằng Node với phản hồi 503 có thân JSON). Trạng thái vẫn là "unavailable", nhưng khi database mất (api trả 503 có thân) log ghi "API readiness call failed: TypeError" thay vì "API readiness answered 503", mất mã trạng thái và gợi ý sai là lỗi mạng. Test `reports unavailable for status %i` trong `apps/web/src/__tests__/u1/api-status.test.ts` dùng thân `null` nên không bắt được. | Chỉ đọc thân khi `response.bodyUsed` là false (hoặc chỉ đọc ở nhánh 200), ghi log mã trạng thái cho mọi mã khác 200, và thêm test 503 có thân JSON kiểm tra đúng thông điệp log. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261202-portfolio-platform/construction/u1-skeleton/code-generation/traceability.json > `upstream_ids` và `coverage` | Thiếu nhiều NFR chi tiết của U1 có trong `nfr-requirements/`: NFR1.5, NFR5.1–NFR5.3, NFR8.1–NFR8.3, NFR9.8, NFR10.1–NFR10.8, NFR11.1, NFR12.3–NFR12.8. Plan tham chiếu nhiều ID trong số này (ví dụ NFR5.2, NFR8.2, NFR8.3), nên Build and Test không thấy chúng đã được xây hay chưa. | Thêm từng ID vào `upstream_ids` và `coverage` với `OK` và một file đích có thật, hoặc `N/A` kèm lý do. | Resolved (reviewer) |
| R-05 | Minor | .github/workflows/ci.yml > job `changes`, biến `contract` | Job `contract` chỉ chạy khi đổi backend, `packages/api-client/` hoặc script hợp đồng. PR chỉ đổi `pnpm-lock.yaml`, `package.json` hoặc `pnpm-workspace.yaml` (ví dụ Dependabot nâng `openapi-typescript`) bỏ qua job, `ci-gate` vẫn xanh dù client sinh ra có thể đã lệch bản commit (BR7.4, AC4.9.4). | Thêm các file phụ thuộc dùng chung (`$shared`) vào điều kiện của `contract`. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261202-portfolio-platform/construction/u1-skeleton/code-generation/source-manifest.json > `writes` | `src/Portfolio.Api/Properties/launchSettings.json` đang là file mới chưa được commit trong project của U1 nhưng không được manifest nhận. `code-summary.md` nói chủ dự án quyết định giữ hay bỏ, và quyết định đó chưa có. File này cũng đặt cổng ngẫu nhiên 53528/53529, khác `http://localhost:5000` mà web dùng mặc định (README mục 1.5 phải dùng `--no-launch-profile`). | Chủ dự án quyết định: xóa file, hoặc giữ (sửa `applicationUrl` cho khớp) và thêm vào manifest. | Resolved (reviewer) |
| R-07 | Minor | deploy/seq/init-retention.mjs > hàm `authorize` (nhánh đăng nhập) | Nhánh Seq bật xác thực (cookie, `X-Seq-CsrfToken`, `MustChangePassword`), tức cấu hình production, chỉ được test với máy chủ giả viết theo chính giả định của script; máy dev và E2E đều tắt xác thực. Tương tự, smoke với `SEQ_READ_API_KEY` chưa chạy trên Seq thật. Bảng "chưa thực hiện" của `code-summary.md` không nêu điểm này, trong khi checklist VPS dựa vào `seq-init` thoát 0. | Chạy `seq-init` và smoke một lần với Seq `2025.2` bật xác thực trong stack cục bộ, hoặc ghi vào mục chưa kiểm chứng và checklist deploy để thử ở lần deploy đầu. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261202-portfolio-platform/construction/u1-skeleton/code-generation/code-summary.md > Test đã viết hoặc việc kiểm chứng chưa thực hiện | Bảng này mâu thuẫn với mục "Step 26" ngay phía trên. Hàng "`scripts/lighthouse.ps1` nguyên bản" ghi chưa chạy, nhưng `scripts/skeleton-check.ps1` gọi chính script đó và Step 26 ghi đã đạt (96, 94, 98). Hàng "dòng `pg_hba` cho Windows ... chưa thử trên hệ thống thật" cũng sai, vì Step 26 đã thêm bốn dòng vào PostgreSQL của máy và chạy đạt. Người duyệt không biết bên nào đúng. | Sửa hai hàng: bỏ `scripts/lighthouse.ps1` và dòng `pg_hba` cho Windows khỏi danh sách chưa thực hiện (hoặc nói rõ phần nào còn chưa chạy), giữ giao diện Seq, Cloudflare Access, VPS và UFW. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261202-portfolio-platform/construction/u1-skeleton/code-generation/code-generation-plan.md > Các bước (Step 1 đến Step 21) | Step 1–21 đang là `[ ]`, trong khi bản ở HEAD là `[x]`, mục Summary của chính plan ghi "Step 1–21 đã xây", và code, test của các bước đó có trên đĩa. Plan vì vậy báo sai tiến độ: đọc riêng nó thì 21 bước chưa làm. | Đánh dấu lại `[x]` cho các bước đã hoàn tất trong Step 1–21 (chỉ đổi ô đánh dấu, không sửa nội dung bước). | New |
| R-10 | Minor | aidlc/spaces/default/intents/261202-portfolio-platform/construction/u1-skeleton/code-generation/code-summary.md > Step 26 | Plan Step 26 giao việc sửa `pg_hba.conf` và tạo `deploy/.env` cho chủ dự án và ghi "AI không sửa cấu hình PostgreSQL và không điền mật khẩu". Thực tế phiên chính đã sửa `pg_hba.conf` của PostgreSQL trên máy (nơi còn 14 database khác), reload, và tạo `deploy/.env` với mật khẩu sinh ngẫu nhiên. Tài liệu có nêu sai lệch, bản sao lưu và tin nhắn yêu cầu; review không kiểm chứng được tin nhắn đó hay trạng thái cấu hình của máy. | Chủ dự án xác nhận tại gate rằng mình đã yêu cầu hai việc này và muốn giữ chúng; nếu không, khôi phục từ `pg_hba.conf.before-portfolio-20261204`, reload, và tự đặt lại mật khẩu của role `portfolio` cùng `deploy/.env`. | New |
| R-11 | Minor | aidlc/spaces/default/intents/261202-portfolio-platform/construction/u1-skeleton/code-generation/code-summary.md > Kiểm chứng runtime ngày 2026-12-04 và Step 26 | Các kết quả runtime (`skeleton-check`, phép thử cách ly 14 database, các điểm Lighthouse, E2E 5/5, thử Seq bật xác thực) không được review chạy lại vì không được khởi động stack. Trên đĩa chỉ thấy `test-results/e2e/.last-run.json` ghi `passed`; không thấy output lưu lại của các mục còn lại, và script tạm dùng cho Seq không nằm trong repo. `ci.yml` cũng chưa chạy trên GitHub. Ngược lại, các số của `verify.ps1` và test đã được review chạy lại và khớp. | Chủ dự án cân nhắc khi duyệt; nếu muốn bằng chứng của riêng mình, chạy `pwsh -File scripts/skeleton-check.ps1` rồi `pwsh -File scripts/e2e.ps1` và đối chiếu với tài liệu, và xem `ci.yml` chạy xanh trên Pull Request của U1. | New |
| R-12 | Minor | Directory.Build.props > chú thích của `EnableSourceLink` | Chú thích vẫn giải thích việc tắt Source Link bằng object format sha256, trong khi repo nay là sha1 (`deploy/README.md` mục 2 đã sửa ở Step 28, và `code-summary.md` tự nhận lý do này đã cũ). Người sửa build sau này sẽ dựa vào một lý do không còn đúng. | Chủ dự án quyết định: bỏ `EnableSourceLink=false` rồi chạy `pwsh -File scripts/verify.ps1`, hoặc giữ và sửa chú thích cho đúng lý do hiện tại. | New |

> R-01 Reviewer note: `deploy/lighthouse/run.mjs` làm nóng trang một lần, đo 3 lượt và xét trung vị từng hạng mục; sàn vẫn 0.95; chủ dự án đã đồng ý đổi cách đo. Test Node của phần này đạt. Từng lượt đơn vẫn từng xuống 91 (tài liệu nêu rõ), và chưa đo trên runner CI. Review không chạy Lighthouse.

> R-01 Earlier decision: Accepted risk

> R-02 Reviewer note: `code-summary.md` mục "Step 26" ghi `skeleton-check.ps1 -SkipVerify`, phép thử cách ly và E2E 5/5 đã đạt trên PostgreSQL của máy. Review không chạy lại stack; dấu vết duy nhất đã kiểm là `test-results/e2e/.last-run.json` ghi `passed` ngày 04/12 (xem finding mới về bằng chứng runtime).

> R-02 Earlier decision: Accepted risk

> R-03 Reviewer note: `api-status.ts` chỉ đọc thân khi `response.bodyUsed` là false. Hai test mới (503 và 500 có thân JSON) kiểm đúng thông điệp log; web 28/28 đạt.

> R-03 Earlier decision: Accepted risk

> R-04 Reviewer note: Đối chiếu bằng tay với các bảng trong `nfr-requirements/`: các mã NFR trước đây thiếu nay đều có trong `upstream_ids` và `coverage`.

> R-04 Earlier decision: Accepted risk

> R-05 Reviewer note: Biến `contract` trong `ci.yml` nay gồm `$shared`. Hai test dựng lại bộ lọc từ `ci.yml` đạt. Chưa chạy trên GitHub Actions.

> R-05 Earlier decision: Accepted risk

> R-06 Reviewer note: `applicationUrl` là `http://localhost:5000` và file đã có trong `source-manifest.json`.

> R-06 Earlier decision: Accepted risk

> R-07 Reviewer note: `deploy/README.md` mục 3.3 ghi kết quả thử `seq-init` và smoke với Seq bật xác thực, và phần còn phải kiểm ở lần deploy đầu. Review không tái hiện được lần thử này.

> R-07 Earlier decision: Accepted risk

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `dotnet test tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj --filter "Unit=u1-skeleton"` | PASS: Failed 0, Passed 58, Total 58 | Khớp `code-summary.md`. |
| `dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --filter "Unit=u1-skeleton"` | PASS: Failed 0, Passed 63, Total 63 | Khớp `code-summary.md`. |
| `pnpm --filter ./packages/design-tokens exec vitest run src/__tests__/u1` | PASS: 58/58 | Khớp. |
| `pnpm --filter ./apps/web exec vitest run src/__tests__/u1` | PASS: 28/28 (4 file) | Khớp; gồm hai test log 503/500 có thân. |
| `pnpm --filter ./apps/admin exec vitest run src/__tests__/u1` | PASS: 22/22 | Khớp. |
| `pwsh -File scripts/tests/u1-repo-rules.tests.ps1` | PASS: "Script tests: 41 run, 0 failed." (trong đó test Node 25/25) | Gồm hai test bộ lọc `contract` và bốn test mới của cách đo Lighthouse. |
| `pwsh -File scripts/verify.ps1` (Construction Verification Command) | PASS: "verify passed"; build 0 warning, 0 error; "no leaks found"; backend 89.27% (799/895), web 100.00% (65/65), admin 100.00% (8/8), sàn 80% | Cổng chất lượng xanh, số coverage khớp tài liệu. Lệnh này không khởi động stack. `git status` sau khi chạy không có file mới bị đổi. |

### Summary

Không tìm được lỗi Critical hay Major trong phần trả nợ Step 22–28: mã, bộ lọc CI, cách đo Lighthouse (sàn 95 giữ nguyên) và truy vết đứng được, và toàn bộ lệnh kiểm chứng được giao đều xanh. Các điểm còn lại là Minor, chủ yếu là tài liệu lệch với thực tế, việc cấu hình PostgreSQL của máy làm khác plan cần chủ dự án xác nhận, và các kết quả runtime review không chạy lại được.
