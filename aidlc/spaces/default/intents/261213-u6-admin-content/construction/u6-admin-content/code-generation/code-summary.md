# Code Summary – u6-admin-content

Unit này thêm khu quản lý nội dung vào trang admin: dự án, trang chính sách, hồ sơ, kinh nghiệm và kỹ năng, mỗi mục bằng hai ngôn ngữ (vi, en), có xuất bản và gỡ theo từng ngôn ngữ, thùng rác cho dự án, khóa phiên bản (409 kèm bản hiện tại), bản nháp giữ ở trình duyệt và xem trước Markdown. Trang công khai chỉ hiện ngôn ngữ đã xuất bản và có thông báo "chưa có bản <ngôn ngữ>" thay cho 404. Phương pháp test: test-after (cài đặt từng tầng rồi viết và chạy test của tầng đó). Danh sách đầy đủ các tệp nằm ở `source-manifest.json`. Kế hoạch: `code-generation-plan.md` (Step 1 đến 20 đã đánh dấu; Step 21 là tài liệu này, `source-manifest.json` và `deploy/README.md`).

## Những gì đã làm

| Tầng | Nội dung | Vị trí chính |
|---|---|---|
| Dữ liệu | Migration `AddAdminContent`: cột `vi_visible`, `en_visible`, `vi_first_published_at`, `en_first_published_at` (dự án, trang chính sách), cột `role` và khóa duy nhất ở `media_usages`, chỉ mục phân trang; các bảng `projects`, `site_pages` chỉ thêm cột, còn `media_usages` thì bỏ khóa chính `pk_media_usages` và chỉ mục `ux_media_usages_project` rồi dựng lại khóa chính có thêm `role` (mặc định `cover`), nên migration không chỉ thêm cột; image cũ vẫn chạy trên schema mới vì lệnh ghi cũ (xóa mọi dòng của mục rồi chèn không kèm `role`) nhận `role = cover`, có test `The_old_release_can_replace_a_cover_on_the_rebuilt_key_of_the_usage_table` (đã viết, chưa chạy vì cần Docker); kiểm tra trước dừng nếu tiêu đề > 120 hoặc tóm tắt > 300 | `src/Portfolio.Infrastructure/Persistence/Migrations/20261213123231_AddAdminContent*.cs` |
| Domain | `PublicationByLanguage`, `LanguagePublishableContent`, `ContentIssue`; điều kiện xuất bản theo ngôn ngữ, khóa slug sau lần xuất bản đầu, xóa mềm và khôi phục, giới hạn trường | `src/Portfolio.Domain/Content/` |
| Markdown | `MarkdownRenderer` (Markdig) và `MarkdownAllowlist` đọc `contracts/markdown/allowlist.json`; ba thành phần `note`, `warning`, `figure`; chỉ nhận ảnh `/media/<uuid>`; web dựng cùng danh sách bằng `remark-directive` | `src/Portfolio.Application/Content/Markdown/`, `apps/web/src/components/markdown/`, `contracts/markdown/` |
| Repository | Năm repository quản trị (khóa dòng, kiểm tra `Version`, phân trang 20 dòng, slug trùng cả thùng rác, đổi thứ tự kinh nghiệm trong một giao dịch) | `src/Portfolio.Infrastructure/Content/Admin/` |
| Application | `ProjectAdminService`, `SitePageAdminService`, dịch vụ hồ sơ, kinh nghiệm, kỹ năng, `ContentPreviewService` (đồng thời tối đa 5) | `src/Portfolio.Application/Content/Admin/` |
| API | Sáu module endpoint quản trị (`ProjectAdminEndpoints` trong tệp riêng; `SitePageAdminEndpoints`, `ProfileAdminEndpoints`, `ExperienceAdminEndpoints`, `SkillAdminEndpoints`, `ContentPreviewEndpoints` trong `OtherContentAdminEndpoints.cs`), `If-Match`, 404 kèm `target`, 409 kèm `current` hoặc `conflict`, 413 (thân > 1 MiB), 422 kèm `errors[]`, 429 cho xem trước; `availableLanguages` ở đọc công khai | `src/Portfolio.Api/Endpoints/` |
| Admin | Bảy tuyến mới (`/projects`, `/projects/:id`, `/pages`, `/pages/:id`, `/profile`, `/experiences`, `/skills`), soạn hai tab ngôn ngữ, `MarkdownEditor` với `PreviewFrame` (`iframe sandbox=""`, debounce 500 ms), chọn ảnh từ thư viện, `ConflictDialog` hai cột, bản nháp trình duyệt (`draftStorage.ts`, 7 ngày), kéo thả kèm nút Lên/Xuống, hộp thoại có tên, khóa focus, Esc, trả focus; chuỗi vi và en cùng khóa (khoảng 220 khóa) | `apps/admin/src/features/content/`, `apps/admin/src/i18n/contentMessages.ts`, `apps/admin/src/lib/draftStorage.ts` |
| Web | Thông báo thiếu ngôn ngữ cho trang dự án và trang chính sách theo `availableLanguages`; thẻ làm mới `page:<slug>`; tuyến `POST /internal/csp-report`; `report-uri` trong CSP | `apps/web/src/` |
| Triển khai | `api` `mem_limit` 640m; `CSP_REPORT_URL` cho admin; nginx nạp `report-uri` lúc khởi động; smoke test kiểm `availableLanguages` | `deploy/`, `scripts/lib/compose-rules.ps1` |

## Ghi chú review cần chủ dự án biết

1. **Mục đang xuất bản thiếu tóm tắt phải bổ sung trước khi lưu.** Giới hạn mới (tiêu đề 120, tóm tắt 300) và luật "lưu một ngôn ngữ đang xuất bản vẫn phải đủ điều kiện" (BR2.7) nghĩa là một dự án đã xuất bản mà thiếu tóm tắt ở một ngôn ngữ sẽ bị từ chối khi lưu lần đầu bằng giao diện mới, cho đến khi tóm tắt được điền. Migration dừng ở bước kiểm tra trước (không tự cắt dữ liệu) nếu có tiêu đề > 120 hoặc tóm tắt > 300 ký tự.
2. **Rollback có thể làm lộ bản nháp của một ngôn ngữ.** Image của SHA trước không biết cột `vi_visible` và `en_visible`; sau khi quay lui, một mục đã xuất bản ở một ngôn ngữ có thể hiện ở cả hai cho đến khi API mới đồng bộ lại lúc khởi động. Trước khi rollback hãy kiểm các mục đang là nháp ở một ngôn ngữ (xem `deploy/README.md` mục 1.13). Smoke test của bản cũ sẽ báo thiếu `availableLanguages`; đó là dấu hiệu cần biết.
3. **Cần đo RAM `api` khi xem trước 100.000 ký tự đồng thời.** Chưa đo ở lượt này. Cho 5 bản xem trước cùng lúc (giới hạn đồng thời của API) và theo dõi `docker stats`; trên 80% của 640m thì xem lại giới hạn. Việc này nằm ở Build and Test hoặc sau deploy.
4. **Giấy phép thư viện mới**: Markdig 1.6.0 (BSD-2-Clause, backend, trong `Directory.Packages.props`) và remark-directive 4.0.0 (MIT, web, trong `apps/web/package.json`). Cả hai tương thích với dự án; không có thư viện AWS.
5. **Tests đã viết nhưng chưa chạy**: bốn spec Playwright (`admin-u6-projects`, `admin-u6-editor`, `admin-u6-profile-experience-skill`, `web-u6-content`) và chuỗi dự án `admin-content-*` trong `playwright.config.ts`. Lý do: cần stack Docker E2E đầy đủ cùng PostgreSQL của host (`scripts/e2e.ps1`), mà chủ dự án tự chạy; spec đã qua `tsc` và `eslint`, nhưng các `data-testid` lấy từ mã giao diện và chưa thử trên trình duyệt thật. Cũng chưa chạy ở lượt này: `scripts/verify.ps1` (chủ dự án tự chạy), test .NET của Step 1 đến 13 (chạy ở lượt trước, xem `memory.md`), đo độ trễ p95 xem trước và đo RAM.

## Quyết định lệch kế hoạch hoặc diễn giải (chi tiết ở `memory.md`)

- Chỗ lưu thứ ba ở trình duyệt (`draftStorage.ts`) mở rộng NFR1.35; chỉ lưu chữ và số phiên bản, hết hạn sau 7 ngày.
- Thêm mục sidebar `nav.pages`; sửa `ModalDialog`, `Button` và `InUseDialog` (dùng chung với U4 và U5) mà không đổi hành vi cũ.
- `ReservedMemoryMb` giảm từ 256 xuống 128 để `api` 640m vẫn nằm trong trần 2560 MB; trần giữ nguyên. Unit Umami về sau phải tính lại ngân sách.
- Tuyến `/internal/csp-report` được miễn khỏi bức tường `/internal` của `proxy.ts`; tunnel phải có route `^/internal/csp-report` trước rule 404, nếu không báo cáo bị 404 (chỉ mất dữ liệu quan sát).
- Trang chính sách mà API trả 404 hiện thông báo thiếu ngôn ngữ và `noindex`, không phải 404 (BR2.4).

## Kết quả test đã chạy (lượt Step 14 đến 20)

| Phạm vi | Lệnh | Kết quả |
|---|---|---|
| Admin, cả bộ có coverage | `pnpm exec vitest run --coverage` trong `apps/admin` | 32 tệp, 378 test, đều qua; dòng 90,28% tổng, `features/content` 85,78%, `contentApi.ts` 95,83%, `draftStorage.ts` 91,48% |
| Admin, test Unit | `container-files.test.ts` | 24 test qua (gồm các test mới của `CSP_REPORT_URL`) |
| Admin | `tsc -p tsconfig.json`, `eslint src` | sạch |
| Web, cả bộ | `pnpm exec vitest run` trong `apps/web` | 35 tệp, 597 test, đều qua (gồm 47 test mới ở `u6-admin-content`) |
| Web | `tsc --noEmit`, `eslint src` | sạch |
| Script smoke | `node --test scripts/tests/u1/smoke.test.mjs` | 19 test qua |
| Pester và script | `pwsh -File scripts/tests/u1-repo-rules.tests.ps1`, `deployment-pipeline.tests.ps1` | không có test lỗi |
| E2E | `tsc`, `eslint` trong `tests/e2e` | sạch (spec chưa chạy) |

Độ phủ web chưa đo riêng ở lượt này; sàn 80% cho toàn bộ do Build and Test và `verify.ps1` kiểm.

## Bước tiếp theo cho chủ dự án

1. Chạy `pwsh -File scripts/verify.ps1` (cần Docker đang chạy) và để lại report; AI không chạy lệnh này.
2. Chạy `scripts/e2e.ps1` hoặc workflow `test.yml` để chạy bốn spec E2E mới.
3. Trước deploy: làm các bước kiểm tra ở `deploy/README.md` mục 1.13 (RAM VPS còn trống ít nhất 256 MiB cho Odoo, route Tunnel `/api` cho host admin, route `^/internal/csp-report`).

## Sửa sau E2E và sau lần deploy thật đầu tiên (14/12/2026)

E2E (`scripts/e2e.ps1`) đã chạy và đạt sau các sửa dưới đây; spec không còn ở trạng thái "chưa chạy". Lần kiểm tra trên production tìm thêm một lỗi mà unit test và E2E không bắt được.

| Vấn đề | Nguyên nhân | Sửa |
|---|---|---|
| Danh sách Dự án và Trang chính sách hiện `Draft` dù API trả `published`; hộp thoại xuất bản và trang soạn đọc sai trạng thái | API gửi enum ở dạng chữ thường (`published`, `draft`, `work`, `email`); admin so sánh với chữ hoa | `limits.ts`: `isPublishedState()`, `experienceKindOf()`, `linkKindOf()`; áp dụng ở `ProjectListPage`, `SitePageListPage`, `PublishDialog`, `ProjectEditorPage`, `SitePageEditorPage`, `ExperienceDialog`, `ProfilePage` |
| Lưu hồ sơ bị chặn lặng lẽ khi có link `email` | `linkUrlValid` chỉ nhận kind `Email` | `ProfilePage` chuẩn hóa kind bằng `linkKindOf()` khi nạp |
| Mock của unit test không giống API thật | Dữ liệu giả viết chữ hoa | `fakeContent.ts` và các test dùng chữ thường như API; có test mới cho ba hàm trên |
| Spec E2E profile, experience, narrow-screen lỗi | `link-url-error` trùng ở nhiều dòng; test id `experience-*-input` sai; `expectNoHorizontalOverflow` để cửa sổ ở 1280 px | Giới hạn locator trong dòng mới; sửa test id; đặt lại 375 px mỗi vòng |
| Màn Policy pages trống trên production | Admin không tạo được trang (BR8) và `seed-cv` không tạo trang `privacy` | `seed-cv` tạo `privacy` ở dạng nháp hai ngôn ngữ (nội dung do chủ dự án duyệt ngày 14/12); 3 unit test `CvSeedPrivacyTests` |
| Hai test của U8 lỗi ngẫu nhiên trên GitHub | Lỗi thời điểm chạy: `messages.test.tsx` đọc đồng bộ `detail-choose`; `ContactPurgeServiceTests` hết ngân sách đồng hồ giả khi runner chậm | `findByTestId`; ngân sách 8 giờ lên 16 giờ và 2 giờ lên 4 giờ |

**Bài học:** mọi dữ liệu giả của test màn hình phải có đúng hình dạng API thật (enum chữ thường, `camelCase`); nên có ít nhất một E2E kiểm chữ trạng thái hiển thị sau khi xuất bản.

**Lưu ý máy dev:** `pwsh -File scripts/verify.ps1` lỗi 22 test Media ở bước test backend nếu máy có `~/.aws/config` với region khác `us-east-1` (SDK gửi `LocationConstraint`, RustFS từ chối). GitHub và VPS không bị. Nguyên nhân đã xác nhận bằng AWS CLI; chưa thử cách khắc phục.

## Màn Media liệt kê nơi dùng ảnh (14/12/2026)

Yêu cầu của chủ dự án: thẻ ảnh phải nói rõ ảnh đang dùng ở dự án nào và bấm tên để sang trang sửa. API `GET /api/admin/media` mỗi ảnh có thêm `usages` (`{ kind, id, title, deleted }`, mỗi nơi một lần; dự án, trang chính sách, hồ sơ). Các nơi dùng của cả trang lấy bằng ba truy vấn (dự án, trang, hồ sơ) trong cùng một snapshot `RepeatableRead` với tổng và số lần dùng, nên danh sách chạy 5 câu lệnh dù có bao nhiêu ảnh (NFR13.5, test `The_list_uses_five_statements_however_many_images_there_are`). Thẻ ảnh (`MediaCard`): tên là link tới `/projects/:id`, `/pages/:id`, `/profile`; dự án trong thùng rác chỉ có tên; quá 5 nơi thì gập lại sau nút "Xem thêm". Một API cũ không có `usages` chỉ làm thẻ mất danh sách, không làm trang lỗi. Tài liệu U5 (`contract-summary`, `functional-spec`, `frontend-components`, `rules`) và `codekb/api-documentation.md` đã ghi thêm trường này. Kind kinh nghiệm hoặc liên kết mà bản admin chưa biết được giữ nguyên và hiện thành một option riêng, nên lưu không âm thầm đổi nó.

Chưa làm: danh sách của API chưa có trần số nơi dùng cho mỗi ảnh (trang tối đa 100 ảnh, dữ liệu thực tế chỉ vài dự án); thêm trần khi một ảnh bị dùng ở nhiều chục nơi.
