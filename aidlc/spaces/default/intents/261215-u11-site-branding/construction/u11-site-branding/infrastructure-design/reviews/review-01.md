## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-16T15:30:00Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261215-u11-site-branding/construction/u11-site-branding/infrastructure-design/infrastructure-specification.md > Networking; Runbook cần cập nhật (Operation) checklist bước (1) và (3); cicd-pipeline.md > Chiến lược triển khai và rollback | Route 4 của host admin (`^/api/(admin\|public/media)/`) là đường duy nhất đưa toàn bộ API quản trị tới `api` (deploy/README.md mục 3.4, hàng 4). Thiết kế yêu cầu sửa biểu thức này tay trên Cloudflare TRƯỚC deploy [Q1] nhưng bước kiểm [Q2] chỉ chạy SAU deploy và chỉ thử đường mới `/api/public/branding`. Gõ sai biểu thức thì `/api/admin/` và `/api/public/media/` rơi vào nginx admin (trả `index.html`, admin báo "không kết nối được API") ngay từ lúc sửa, không có bước kiểm nào chặn trước deploy và không có bước hoàn tác. Mục "rollback" chỉ nói route mở rộng "giữ nguyên được", không nói cách trả route về biểu thức cũ. | Trong checklist deploy: (a) ghi lại biểu thức cũ trước khi sửa; (b) ngay sau khi sửa (trước `deploy.yml`) kiểm tay sau Access rằng `/api/admin/` và `/api/public/media/` vẫn tới API (không phải HTML); (c) thêm bước hoàn tác route 4 về `^/api/(admin\|public/media)/` nếu kiểm lỗi; (d) sau deploy mới kiểm `/api/public/branding` như [Q2]. | New |
| R-02 | Minor | cicd-pipeline.md > Giai đoạn và cổng (hàng Cục bộ) và "Thêm ở U11" (mục tương phản năm theme) | Nói `verify.ps1` chạy "kiểm tra tương phản bảng màu của năm theme" trong `packages/design-tokens`. Thực tế `verify.ps1` không có bước tương phản riêng; gói chỉ có `contrast.ts` (hàm `contrastRatio` chung) và `src/__tests__/u1/tokens.test.ts`, chạy gián tiếp qua bước `ui tests` (`pnpm -r run test:coverage`). Kiểm tra theo năm theme chưa tồn tại, là việc mới của U11. | Ghi rõ đây là test Vitest mới trong `packages/design-tokens` (do bước `ui tests` của `verify.ps1` chạy), không phải bước riêng hay có sẵn; nêu số theme và cả hai chế độ sáng/tối mà nó duyệt. | New |
| R-03 | Minor | cicd-pipeline.md > Trước merge (ma trận Lighthouse/axe 5 theme × 2 chế độ) và "U11 không thêm workflow mới" | Lighthouse hiện chạy qua `deploy/lighthouse/run.mjs` và `scripts/lighthouse.ps1`, không có ma trận theme. Thiết kế không nêu file nào phải sửa (`test.yml`, `run.mjs`, `lighthouse.ps1`, seed E2E để đặt theme) và ảnh hưởng thời gian chạy của `test.yml` (gọi từ `deploy.yml`). | Liệt kê các file CI/script phải sửa cho ma trận, cách đặt theme trong stack e2e, và ghi chú tăng thời gian chạy. | New |
| R-04 | Minor | cicd-pipeline.md > Thêm ở U11 (test hợp đồng khẳng định `STATIC_TAGS` của web và của API cùng chứa `branding`; "thư mục hợp đồng nằm trong bộ lọc `contract`") | `STATIC_TAGS` nằm ở `apps/web/src/lib/revalidation.ts`, còn phía API là `RevalidationTags.cs`. Bộ lọc `contract` của `ci.yml` chỉ gồm `packages/`, backend, `packages/api-client/` và script contract; thay đổi chỉ ở `apps/web/` không kích hoạt job `contract` (job này chỉ chạy `contract.ps1`, tức sinh lại client OpenAPI). Không có "thư mục hợp đồng" nào chứa test so khớp hai tập thẻ này. | Nêu rõ test so khớp thẻ nằm ở đâu (test backend hay test web) và job nào chạy nó trên PR; không dựa vào bộ lọc `contract`. | New |
| R-05 | Minor | cicd-pipeline.md > Chiến lược triển khai và rollback; Giai đoạn và cổng (hàng Triển khai) | Mô tả deploy và rollback theo `team.md` (`docker compose pull`, `up -d`, `rollback.yml` với `TAG` = SHA cũ, `docker image prune -f`). Workflow thật: `deploy.yml` kéo image theo digest, chạy `migrator`, `up`, `seq-init`, smoke, "public check", promote; lỗi từ lúc khởi động thì tự khôi phục bản trước. `rollback.yml` gọi `invoke-rollback.ps1`, khởi động lại thư mục release cũ còn trên VPS và dừng nếu release đã bị dọn. Thiếu ràng buộc này, nên "Smoke lỗi thì deploy lại SHA trước" lệch với thực tế (khôi phục là tự động). | Sửa mô tả cho khớp `deploy.yml` và `rollback.yml`; ghi rằng rollback cần release cũ còn trên VPS và kiểm trước khi deploy U11 bằng cách giữ lại bản `current` trước. | New |
| R-06 | Minor | infrastructure-specification.md > Runbook cần cập nhật; monitoring-design.md > Logs & Tracing | Hai tìm kiếm Seq "cài tay theo runbook như U6", nhưng `deploy/README.md` không có phần nào mô tả các tìm kiếm đã lưu của U6 (chỉ có trong tài liệu thiết kế U6 dưới `docs/`; `deploy/seq/` chỉ có `init-retention.mjs`). Danh sách cập nhật runbook cũng không có mục này. | Thêm vào danh sách cập nhật `deploy/README.md` mục mô tả hai tìm kiếm (truy vấn đầy đủ) và bước tạo thủ công. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Đối chiếu `deploy/docker-compose.yml` | `api` `mem_limit: 640m` (nâng ở U6); không publish port; không dịch vụ AWS | Khớp tuyên bố; không có vấn đề về port, AWS, bí mật mới |
| Đối chiếu `deploy/README.md` mục 3.4 | Hàng 4 đúng là `^/api/(admin\|public/media)/` tới `http://api:8080`, trước hàng 5 | Khớp; route chỉ ảnh hưởng host admin của portfolio, không đụng Odoo `odoo-school` |
| Đối chiếu `MediaModelConfiguration.cs` | `ck_media_usages_kind` là `project, sitepage, profile`; `ck_media_usages_role` là `cover, body, avatar` | Khớp: nới thêm `sitesettings`, `logo`, `favicon` là migration cộng thêm, tương thích ngược |
| `scripts/verify.ps1` và `packages/design-tokens` | Chỉ có `contrast.ts` chung; không có bước hay test cho năm theme | Xem finding Minor về tương phản |
| `.github/workflows/ci.yml` | Bộ lọc `contract` không bao gồm `apps/web/` | Xem finding Minor về test thẻ làm mới |

Không chạy được công cụ kiểm tra tự động nào của stage; các đối chiếu trên là đọc trực tiếp repo.

### Summary

Thiết kế hạ tầng nhất quán với NFR và repo: không port mới, không AWS, không bí mật mới, `api` giữ `640m`, migration cộng thêm tương thích ngược. Có một điểm Major (sửa route 4 trước deploy mà không có kiểm tra hay hoàn tác cho các đường hiện có) và vài điểm Minor về mô tả CI và deploy lệch thực tế; một Major, không Critical, nên READY.
