# Code Generation Plan – u6-admin-content

## Summary

- Builds: màn quản lý nội dung trong admin (Dự án, trang chính sách, Hồ sơ, Kinh nghiệm, Kỹ năng): API ghi có khóa phiên bản, xuất bản theo từng ngôn ngữ, thùng rác, trình soạn Markdown có xem trước, ảnh bìa hai đường, làm mới site; phía web đọc theo `availableLanguages` và dựng ba thành phần Markdown
- Touches: `src/Portfolio.{Domain,Application,Infrastructure,Api}` (vùng Content, Media, Revalidation), một migration cộng thêm, `contracts/markdown/` (danh sách cho phép và bộ mẫu chung), `apps/admin/src/features/content`, `apps/web/src` (Markdown, trang Dự án và chính sách, `proxy.ts`, tuyến báo cáo CSP), `packages/api-client`, `deploy/` (`mem_limit` của `api`), `tests/`
- Tests: khoảng 230 test: xUnit đơn vị và tích hợp (Testcontainers), Vitest cho admin và web, 4 spec Playwright kèm axe

## Quyết định thiết kế bám mã hiện có

- Endpoint ghi là các module `IEndpointModule` mới (`ProjectAdminEndpoints`, `SitePageAdminEndpoints`, `ProfileAdminEndpoints`, `ExperienceAdminEndpoints`, `SkillAdminEndpoints`, `ContentPreviewEndpoints`) trong nhóm `/api/admin` có sẵn (`MapAdminGroup`, `RequireAdmin`, `AdminRequestFilter`), đăng ký theo mẫu `AddPortfolioXxx` (`AddPortfolioAdminContent`) và `AddSingleton<IEndpointModule, …>` ở khối admin của `Program.cs`.
- `AdminBodyLimit` mặc định 4 KB nên các endpoint ghi nội dung và xem trước khai giới hạn riêng 1 MiB (NFR17); phần còn lại giữ 4 KB.
- Thân endpoint ghi dùng `If-Match` làm số phiên bản (cột `Version` đã có trên `ContentEntity`); phản hồi `409 version_conflict` kèm `current`; thiếu `If-Match` trả `400`.
- Xuất bản theo ngôn ngữ nằm trong `PublicationByLanguage` (giá trị gắn vào `Project` và `SitePage`); trạng thái chung cũ (`Status`, `PublishedAt`) được ghi kép khi lưu (BR2.8) để rollback image vẫn chạy.
- Một đoạn mã đặt ảnh bìa dùng chung cho `PUT /api/admin/projects/{id}` và endpoint U5 (`ProjectCoverService`), cùng thứ tự khóa Dự án rồi ảnh (ADR-002); `ExecuteUpdate` không chạy interceptor nên nơi dùng nó phải đặt `updated_at` tường minh.
- Markdown phía .NET dùng Markdig với khối `:::note`, `:::warning`, `:::figure`; phía web giữ `react-markdown` và `remark-gfm`, thêm `remark-directive`; cả hai đọc `contracts/markdown/allowlist.json` và chạy cùng bộ mẫu `contracts/markdown/samples/*.md` kèm `*.expected.html`.
- Xem trước chạy hoàn toàn trên bộ nhớ, không chạm cơ sở dữ liệu; giới hạn 60 yêu cầu mỗi phiên mỗi phút dùng `RateLimitingRegistration` có sẵn; hiển thị trong `iframe` `sandbox` không có `allow-same-origin`.
- CSP đã tồn tại (admin: `deploy/admin/nginx.conf`; web: `apps/web/src/proxy.ts`, `lib/security-headers.ts`); U6 chỉ thêm `report-uri` và test, không viết lại chính sách.
- Làm mới site dùng `HttpRevalidationNotifier` có sẵn (3 lần thử); thẻ cộng thêm `page:<slug>`; `SAFE_REVALIDATE_SECONDS = 60` giữ nguyên làm lưới an toàn.
- Tên thư mục test riêng (`AdminContent`, `content`, `u6-admin-content`) để lọc đúng Unit.

## Các bước thực hiện

- [x] **Step 1** – Kiểm tra bộ chạy test hiện có (xUnit, Testcontainers, Vitest, Playwright; Docker đang chạy) và ghi lệnh theo Unit vào `unit-test-instructions.md`; thêm gói `Markdig` vào `Directory.Packages.props` và `remark-directive` vào `apps/web/package.json` (ghi giấy phép vào `code-summary.md`); tạo `contracts/markdown/allowlist.json` (ba thành phần `note`, `warning`, `figure` cùng các thẻ và thuộc tính cho phép; BR4.1–BR4.3) và thư mục `contracts/markdown/samples/`.
- [x] **Step 2** – Dữ liệu và mô hình: bảng `projects` và `site_pages` thêm `vi_visible`, `en_visible` (`Draft` mặc định, `Published`), `vi_first_published_at`, `en_first_published_at` (BR2.1, BR2.9; entity `PublicationByLanguage`); bảng `media_usages` thêm cột `role` (`cover`, `body`, `avatar`; mặc định `cover`), khóa duy nhất `(media_id, used_by_kind, used_by_id, role)` thay khóa cũ, chỉ mục duy nhất từng phần một dòng `cover` mỗi `(used_by_kind, used_by_id)`, giá trị `usedByKind` mới `sitepage` và `profile` (entity `MediaUsage`, BR10.1); `skills.display_order` và `experiences.display_order` đã có nên không thêm cột. Giới hạn mới: tiêu đề Dự án và trang tối đa 120, tóm tắt Dự án tối đa 300 (đang là 200 và 500 trong `ContentRules`; `Profile.name` tối đa 120 và các trường Hồ sơ, Kinh nghiệm, Kỹ năng theo `entities.md`). Migration `AddAdminContent` chỉ cộng thêm: chuyển dữ liệu cũ (mục đang `Published` thì ngôn ngữ đủ điều kiện được đặt `Published` với thời điểm xuất bản đầu là `published_at` cũ; dòng chỗ dùng cũ thành `role = cover`), kiểm tra trước (dữ liệu hiện có không vượt giới hạn 120 và 300, đếm dòng) và sau (số dòng khớp), tương thích ngược để image trước vẫn chạy (NFR12.1).
- [x] **Step 3** – Test dữ liệu (Testcontainers, `AdminContent/Persistence`): migration chạy trên schema hiện có kèm dữ liệu U5, chuyển đúng trạng thái theo ngôn ngữ và `role`, khóa duy nhất và chỉ mục từng phần hoạt động, `updated_at` do interceptor đặt, image trước vẫn đọc được schema mới, kiểm tra trước từ chối dữ liệu vượt giới hạn.
- [x] **Step 4** – Domain: `PublicationByLanguage` (giá trị), điều kiện xuất bản theo ngôn ngữ (đủ tiêu đề, tóm tắt và nội dung; BR2.1, BR2.7), khóa slug sau lần xuất bản đầu (BR1.4), xóa mềm và khôi phục (BR3.x), ngày hiển thị theo ngôn ngữ (BR2.9), giới hạn trường (BR14), quy tắc Hồ sơ, Kinh nghiệm, Kỹ năng cần cả hai ngôn ngữ (BR5, BR6, BR7); `ProfileLink` kiểm tra URL (BR5.x).
- [x] **Step 5** – Test Domain (xUnit, `AdminContent/Domain`): từng nhánh quy tắc ở Step 4, gồm ranh giới 120, 300, 100.000 ký tự, slug khóa, khôi phục về trạng thái trước khi xóa, ghi kép `Status` và `PublishedAt`.
- [x] **Step 6** – Markdown: `MarkdownRenderer` và `MarkdownValidator` (Application, dùng Markdig, đọc `allowlist.json` nhúng; làm sạch HTML, từ chối thành phần ngoài danh sách với `errors[]` kèm `line`, `column`, `component`, chỉ nhận ảnh `/media/{id}`; BR4.x, NFR6); phía web: `MarkdownContent.tsx` dùng `remark-directive` dựng ba thành phần, đọc cùng `allowlist.json`.
- [x] **Step 7** – Test Markdown: bộ mẫu chung `contracts/markdown/samples` (hợp lệ, thành phần lạ, HTML chèn, URL `javascript:`, ảnh ngoài thư viện, khối lồng) chạy bằng xUnit (`AdminContent/Markdown`) và bằng Vitest ở web (`src/__tests__/u6-admin-content/markdown`); hai bên cùng ra `*.expected.html`; test độ trễ p95 ≤ 300 ms với 100.000 ký tự.
- [x] **Step 8** – Repository và hạ tầng (Infrastructure): `ProjectAdminRepository`, `SitePageAdminRepository`, `ProfileAdminRepository`, `ExperienceAdminRepository`, `SkillAdminRepository` (khóa dòng theo thứ tự Dự án rồi ảnh, kiểm tra `Version`, danh sách phân trang 20 dòng có chỉ mục, slug trùng kể cả thùng rác, đổi thứ tự Kinh nghiệm trong một giao dịch, mục mới đặt cuối trong giao dịch có khóa); `MediaUsageRegistrar` mở rộng đăng ký `body`, `avatar`, `sitepage`, `profile` và `Register` thay toàn bộ danh sách trong giao dịch lưu; `PublicContentReader` lọc theo ngôn ngữ đang xuất bản, trả `availableLanguages` (C1u, BR2.4, BR12.x); `PublicContentMapper` cập nhật.
- [x] **Step 9** – Test repository (Testcontainers PostgreSQL, `AdminContent/Persistence`): khóa phiên bản (hai ghi đua nhau), slug trùng với thùng rác, phân trang 20 dòng với 1.000 mục, đổi thứ tự, chỗ dùng ảnh theo `role` không xóa dòng của role khác, xóa ảnh bị chặn khi còn chỗ dùng, đọc công khai không lộ ngôn ngữ nháp hay thùng rác.
- [x] **Step 10** – Application (nghiệp vụ): `ProjectAdminService` (tạo, sửa, xuất bản, gỡ, xóa mềm, khôi phục, xóa hẳn; thứ tự kiểm tra: phiên bản rồi trạng thái thùng rác; mã `project_deleted`, `project_not_deleted`; BR1–BR3, BR9, BR10), `SitePageAdminService`, `ProfileAdminService`, `ExperienceAdminService`, `SkillAdminService`, `ContentPreviewService`, `ProjectCoverService` dùng chung hai đường đặt ảnh bìa và tăng `version` Dự án; gọi `IRevalidationNotifier` sau commit với thẻ `projects`, `project:<slug>`, `sitemap`, `pages`, `page:<slug>`, `profile` và nuốt lỗi (C8u, BR12.x); sự kiện Seq có cấu trúc cho mỗi thao tác ghi, không kèm nội dung văn bản (NFR19, D-O).
- [x] **Step 11** – Test Application (xUnit, kho giả, `AdminContent/Application`): mỗi nhánh của các service theo BR1–BR14; thứ tự lỗi (phiên bản trước trạng thái); cảnh báo `missing_translation`; lưu một ngôn ngữ đang xuất bản vẫn phải đủ điều kiện (BR2.7); hai luồng đua (đặt ảnh bìa với lưu Dự án) trên PostgreSQL thật; thông báo làm mới lỗi không làm hỏng việc lưu.
- [x] **Step 12** – API: sáu module endpoint ở trên đúng `contract-summary.md` (C5, C5v, C1u): phân trang `page` và `pageSize` 20 cho `GET /api/admin/projects` và `GET /api/admin/skills`, `If-Match`, `409` kèm `current`, `404` có `target`, `413`, `422` có `errors[]` (`component_not_allowed`, `too_long`); thêm mã lỗi `project_not_deleted` vào `ErrorCodes`; xem trước `POST /api/admin/content/preview` với giới hạn tần suất; endpoint công khai trả `availableLanguages`; đăng ký trong `Program.cs`; cập nhật hợp đồng bằng `scripts/update-contract.ps1` và sinh lại client trong `packages/api-client`.
- [x] **Step 13** – Test API (tích hợp, `AdminApiHost`, `AdminContent/Api`): từng endpoint với 401, 403 (thiếu `X-Portfolio-Admin` hoặc Origin sai), 404, 409, 413 (thân vượt 1 MiB), 422, 429 cho xem trước; bất biến bảo mật (log không có mật khẩu, mã, phiên, cookie, văn bản nội dung); công khai không lộ nháp; hợp đồng khớp (`verify.ps1`).
- [x] **Step 14** – Admin, nền: route `/projects`, `/projects/:id`, `/pages`, `/pages/:id`, `/profile`, `/experiences`, `/skills` trong `AdminShell` sau `RequireSession` (cho các mục sidebar có sẵn thêm `to`); `contentApi.ts` trả `ApiResult<T>`, hook `useDraftBackup` (bản giữ ở trình duyệt, BR11), `ConflictDialog` hai cột; chuỗi vi và en cùng khóa trong `messages.ts`.
- [x] **Step 15** – Admin, màn hình: `ProjectListPage` và `SkillListPage` phân trang 20 dòng (`Pagination`), `ProjectRowMenu`, `TrashView`, `ProjectEditorPage` (hai tab ngôn ngữ, đếm ký tự, xuất bản và gỡ theo ngôn ngữ, cảnh báo thiếu ngôn ngữ), `MarkdownEditor` với `PreviewFrame` (`iframe` `sandbox`, debounce 500 ms), chèn ảnh từ thư viện (`MediaPicker`, `MediaInUseMessage`), `SitePageEditorPage`, `ProfilePage` kèm `ProfileLinksEditor`, `ExperienceListPage` kéo thả có đường bàn phím, `SkillEditorDialog`; hộp thoại có tên, khóa focus, Esc, trả focus; `data-testid` cho phần tử tương tác (BR13, BR14, NFR16).
- [x] **Step 16** – Test admin (Vitest, MSW, `src/__tests__/content`): tạo, sửa, xuất bản theo ngôn ngữ, thùng rác, xung đột phiên bản, bản giữ ở trình duyệt, xem trước và lỗi thành phần, chèn ảnh, phân trang, đổi thứ tự bằng bàn phím, i18n vi và en, cập nhật test sidebar bị ảnh hưởng.
- [x] **Step 17** – Web: trang Dự án và trang chính sách đọc `availableLanguages` và hiện thông báo "chưa có bản <ngôn ngữ>" thay vì 404 (FR1.2); chấp nhận thẻ `page:<slug>` ở tuyến làm mới; `proxy.ts` thêm `report-uri` và tuyến `POST /internal/csp-report` (thân tối đa 8 KiB, tối đa 30 báo cáo mỗi phút mỗi nguồn, trả 204, ghi Seq mức thông tin; nhận cả `application/csp-report` và `application/reports+json`); admin: `report-uri` tuyệt đối do `40-runtime-config.sh` sinh lúc khởi động từ biến môi trường, `deploy/admin/nginx.conf` giữ tĩnh.
- [x] **Step 18** – Test web (Vitest, `src/__tests__/u6-admin-content`): thông báo thiếu ngôn ngữ, ba thành phần Markdown, thẻ làm mới, tuyến CSP (giới hạn kích thước, tần suất, hai kiểu nội dung); kiểm tra tiêu đề CSP của hai ứng dụng.
- [x] **Step 19** – Cấu hình môi trường và triển khai: `mem_limit` của `api` trong `deploy/docker-compose.yml` nâng từ 448m lên 640m (quyết định [Q1]); cập nhật `scripts/lib/compose-rules.ps1` (`ReservedMemoryMb` và test Pester `scripts/tests/u1-repo-rules.tests.ps1`, mẫu compose); biến môi trường báo cáo CSP trong `deploy/.env.example`; `deploy/README.md` (bước kiểm tra `free -m` và `docker stats`, còn trống tối thiểu 256 MiB cho Odoo, xác nhận route Tunnel `/api` cho host admin trước khi tin giới hạn 1 MiB qua Cloudflare, ghi chú rollback làm lộ ngôn ngữ nháp ở bản cũ); `docker-compose.e2e.yml` nếu cần; smoke test thêm kiểm tra `availableLanguages`.
- [x] **Step 20** – E2E Playwright: `admin-u6-projects.spec.ts` (tạo, xuất bản từng ngôn ngữ, thùng rác, xung đột, bản giữ), `admin-u6-editor.spec.ts` (xem trước, thành phần lạ bị đánh dấu, chèn ảnh, axe), `admin-u6-profile-experience-skill.spec.ts`, `web-u6-content.spec.ts` (nháp không lộ, thông báo thiếu ngôn ngữ, ba thành phần, trang chính sách, mọi trang chính không vỡ dưới CSP bắt buộc); cập nhật các spec admin bị ảnh hưởng.
- [x] **Step 21** – Tài liệu và truy vết: `deploy/README.md`, `source-manifest.json`, `code-summary.md` (gồm hai ghi chú review: mục đang xuất bản thiếu tóm tắt phải bổ sung trước khi lưu; rollback có thể lộ nháp một ngôn ngữ; đo RAM `api` khi xem trước 100.000 ký tự đồng thời), `traceability.json`; dừng lại và đưa lệnh `pwsh -File scripts/verify.ps1` cho chủ dự án tự chạy (cần Docker đang chạy), rồi đọc report họ để lại; lỗi thì sửa và lặp lại đến khi xanh. AI không tự chạy verify.

Trong mỗi tầng: cài đặt trước, rồi viết và chạy test của tầng đó.

## Truy vết story tới bước

| Story | Bước |
|---|---|
| US1.1–US1.4 (tạo, sửa, slug, giới hạn) | 2–5, 8–16, 20 |
| US1.5–US1.7 (xuất bản, gỡ theo ngôn ngữ) | 2–5, 8–16, 20 |
| US1.8–US1.9 (thùng rác) | 2–5, 8–16, 20 |
| US2.1–US2.3 (Markdown, xem trước, chèn ảnh) | 6, 7, 10–16, 18, 20 |
| US3.1 (Hồ sơ) | 4, 8–16, 20 |
| US4.x (Kinh nghiệm) | 4, 8–16, 20 |
| US5.x (Kỹ năng) | 4, 8–16, 20 |
| US6.1–US6.2 (trang chính sách) | 2–5, 8–16, 17, 20 |
| US7.1–US7.3 (khóa phiên bản, xung đột) | 8–16, 20 |
| US8.1–US8.3 (chỗ dùng ảnh, ảnh bìa hai đường) | 2, 3, 8–13, 15, 20 |
| US9.1–US9.2 (bản giữ ở trình duyệt, xung đột) | 14–16, 20 |
| US10.x (khách truy cập, làm mới site) | 8–13, 17, 18, 20 |
| NFR2, NFR6, NFR12, NFR17–NFR19 (hạ tầng, bảo mật, quan sát) | 6, 7, 10, 12, 13, 17, 19, 21 |

## Assumptions

- Giới hạn tiêu đề 120 và tóm tắt 300 thấp hơn hằng số hiện có trong mã (200 và 500) theo quyết định [Q6] của Functional Design; nếu dữ liệu đang có vượt giới hạn mới thì migration dừng ở bước kiểm tra trước và báo, không tự cắt dữ liệu.
- Cột `vi_first_published_at`, `en_first_published_at`, `vi_visible`, `en_visible` và `role` đều nằm trong `entities.md`; không có phần tử dữ liệu nào ngoài các yêu cầu đã duyệt.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "Với mỗi tầng có thể test (Domain, Application, API của backend; logic và component của UI), chúng tôi cài đặt tầng đó trước, rồi viết và chạy test của chính tầng đó trước khi chuyển sang tầng kế tiếp.",
  "scope": "feature",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: Chủ dự án chọn Q4 = A (\"Viết code xong mới viết test cho từng lớp (test-after) – mặc định của framework\"); khớp với `scripts/verify.ps1` chạy test sau build và với mặc định của org.md. Lịch sử git và cây test hiện tại (test xUnit/Vitest đi cùng từng Unit) không mâu thuẫn với lựa chọn này.\n- **Ordering**: Với mỗi tầng có thể test (Domain, Application, API của backend; logic và component của UI), chúng tôi cài đặt tầng đó trước, rồi viết và chạy test của chính tầng đó trước khi chuyển sang tầng kế tiếp.\n- Độ phủ: sàn **80% line coverage cho toàn bộ backend và toàn bộ UI** (web + admin), và **tối thiểu 90% cho các module đăng nhập** (tài khoản, TOTP, mã khôi phục, khóa tài khoản sau lần sai, phiên). Các ngưỡng này không được hạ ở bước Build and Test để cho một bước qua; `scripts/checks/coverage.ps1` kiểm tra sàn 80% trong `verify.ps1`.\n- Cho công việc đăng nhập admin: E2E Playwright cho các luồng đăng nhập (mật khẩu, TOTP, mã khôi phục, khóa tài khoản sau 5 lần sai) là **bắt buộc**, dùng khóa bí mật (seed) TOTP cố định trong môi trường test (môi trường test không có Cloudflare Access); kèm test bảo mật ở mức API (khóa tài khoản, giới hạn tốc độ, cờ của cookie).\n- Trước khi đề nghị duyệt bất kỳ thay đổi nào: `pwsh -File scripts/verify.ps1` phải xanh. Nó gồm: kiểm tra Compose, quét secret, build `-warnaserror`, kiểm tra hợp đồng API, test backend, test script PowerShell, `pnpm lint`, kiểm tra format (`dotnet format`, Prettier), `typecheck`, test UI có coverage, sàn coverage, và giới hạn dung lượng bundle.\n- Trước khi merge PR của mỗi Unit: chạy workflow `test.yml` (chạy tay hoặc được gọi; test đầy đủ, E2E, Trivy, Lighthouse, smoke) và nó phải xanh.\n- `ci.yml` chạy tự động trên mỗi PR vào `main`, không chạy test: gồm kiểm tra Compose và quét secret trên các commit của PR, cùng build/format/lint/typecheck theo bộ lọc đường dẫn (backend, web, admin, contract); lỗi thì chặn merge qua check `ci-gate`.\n- Công cụ: backend xUnit + Testcontainers (cần Docker đang chạy); UI Vitest + React Testing Library + MSW; E2E Playwright (+ `@axe-core/playwright`, `toHaveScreenshot()`); contract test bằng sinh lại client từ OpenAPI rồi `git diff`/`tsc`; Lighthouse CI.\n- E2E chạy trên chính Docker image sẽ deploy (`docker-compose.e2e.yml`), dữ liệu seed cố định, Turnstile test key, tài khoản admin seed + `storageState`; môi trường test không có Cloudflare Access.\n- Ngưỡng chất lượng khác: Lighthouse ≥ 95 (gồm Accessibility ≥ 95); không có lỗi a11y nghiêm trọng (axe)."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:0e02bc979432411a20d779e8206a7228018e3fee93c841bae9a63279a5d52db0",
  "contract_sha256": "sha256:275eb501ba03310507850714c39b0d58d03947d25165c766b095ba547b5c6b75"
}
```
