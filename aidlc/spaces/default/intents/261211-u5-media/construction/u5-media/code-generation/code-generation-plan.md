# Code Generation Plan – u5-media

## Summary

- Builds: kho ảnh U5 (tải lên, xử lý WebP, lưu RustFS, phục vụ công khai), theo dõi chỗ dùng và chặn xóa, đặt và gỡ ảnh bìa dự án, màn hình Media trong admin, ảnh bìa trên web, service RustFS trong Compose
- Touches: `src/Portfolio.{Domain,Application,Infrastructure,Api}` (vùng Media và Content), migration mới, `apps/admin/src/features/media`, `apps/web/src` (thẻ và trang chi tiết dự án), `packages/api-client`, `deploy/`, `scripts/lib/compose-rules.ps1`, `tests/`
- Tests: khoảng 110 test: xUnit đơn vị và tích hợp (Testcontainers có RustFS thật), Vitest cho admin và web, 2 spec Playwright kèm axe

## Quyết định thiết kế bám mã hiện có

- Endpoint Media là module `IEndpointModule` mới trong nhóm `/api/admin` có sẵn (`MapAdminGroup`, `RequireAdmin`, `AdminRequestFilter`); endpoint ảnh công khai nằm trong nhóm `/api/public` sẵn có. Đăng ký theo mẫu `AddPortfolioXxx` (`AddPortfolioMedia`) và `AddSingleton<IEndpointModule, MediaEndpoints>` trong khối admin của `Program.cs`.
- Cấu hình theo mẫu `...Settings.Load(Func<string,string?>, isProduction)` (`MediaSettings`), lỗi chỉ nêu tên biến, bí mật bị che trong `ToString`, có dạng `Disabled` cho nhánh sinh OpenAPI.
- Model theo mẫu `ApplyMediaModel(modelBuilder)` (`MediaModelConfiguration`), bảng snake_case, khóa Guid v7 do ứng dụng gán, `created_at` và `updated_at` qua interceptor.
- `AdminBodyLimit` mặc định 4 KB nên endpoint tải ảnh khai giới hạn riêng 5 MB cộng 64 KB.
- Ảnh được mã hóa trong bộ nhớ (container `api` là `read_only` với `tmpfs: /tmp` nhỏ); `MaxConcurrentProcessing` khởi đầu 1 (NFR Design).
- `publicPath` không lưu thành cột: dẫn xuất từ `id` thành `/api/public/media/{id}.webp`, nên không bao giờ lệch khỏi id (BR2.1).
- Giao dịch xóa, đặt, gỡ ảnh bìa khóa dòng ảnh trước rồi dự án (ADR-002); `ExecuteUpdate` không chạy interceptor nên nơi nào dùng nó phải đặt `updated_at` tường minh.
- Mã lỗi mới `image_too_large_to_process`, `project_deleted`, `storage_quota_exceeded` được thêm vào danh sách của C10 như thay đổi cộng thêm; hợp đồng cập nhật bằng `scripts/update-contract.ps1` rồi sinh lại client.
- Tên bước dùng thư mục test riêng (`Media`) để lọc đúng Unit.

## Các bước thực hiện

- [x] **Step 1** – Kiểm tra bộ chạy test hiện có (xUnit, Testcontainers, Vitest, Playwright) và ghi các lệnh theo Unit trong `unit-test-instructions.md`; xác nhận Docker đang chạy.
- [x] **Step 2** – Dữ liệu, mô hình (thực thể `MediaAsset`, `MediaUsage`; trường ảnh bìa của `Project`): bảng `media` gồm `id` (khóa), `file_name` (BR1.1, làm sạch tên), `storage_key` (duy nhất, khóa trong RustFS, BR1.5), `content_type` (luôn `image/webp`), `size_bytes` (BR1.2, NFR13.4), `width` và `height` (BR1.4, trả cho giao diện), `alt_vi` và `alt_en` (tối đa 300 ký tự, FR7A.1, BR7.1), `uploaded_at` (sắp xếp, BR2.2), `created_at` và `updated_at` (interceptor); bảng `media_usages` gồm `media_id` (khóa ngoại tới `media`, ON DELETE RESTRICT, BR3.2), `used_by_kind` (giá trị `project`, C9), `used_by_id` (C9), khóa chính ghép `(media_id, used_by_kind, used_by_id)` và chỉ mục duy nhất `(used_by_kind, used_by_id)` cho kind `project` (một ảnh bìa mỗi dự án, ADR-001); khóa ngoại `projects.cover_media_id` tới `media.id` ON DELETE RESTRICT (cột đã có); chỉ mục `ix_media_uploaded_at` trên `(uploaded_at DESC, id)` (NFR13.5). Migration chỉ cộng thêm, tương thích ngược (NFR12.1); kiểm tra dữ liệu `cover_media_id` hiện có sạch trước khi thêm khóa ngoại.
- [x] **Step 3** – Test dữ liệu (Testcontainers): migration chạy trên schema hiện có, khóa ngoại và RESTRICT hoạt động, chỉ mục duy nhất một ảnh bìa mỗi dự án, `updated_at` do interceptor đặt, rollback giữ tương thích (NFR12.1).
- [x] **Step 4** – Hạ tầng và repository (tầng Infrastructure): `MediaSettings` (endpoint, bucket, khóa, `MaxConcurrentProcessing`, hạn mức 2 GB, giới hạn điểm ảnh; NFR6.3, NFR13.2, NFR13.4), `MediaStore` qua `AWSSDK.S3` (put, get, delete, list; thời gian chờ 10 giây, thử lại đọc 2 lần và ghi 1 lần; tạo bucket nền thử lại 10 giây; NFR13.6), `ImageProcessor` bằng ImageSharp (nhận dạng bằng nội dung, thu nhỏ cạnh dài tối đa 2000, xóa metadata, WebP chất lượng khoảng 80, GIF lấy khung đầu, kiểm tra điểm ảnh trước khi giải mã, bắt `OutOfMemoryException`; BR1.1, BR1.3, BR1.4, NFR13.14), `ConcurrencyGate` (semaphore, chờ 30 giây rồi `429`; NFR13.15), `MediaRepository` (danh sách phân trang kèm `usageCount` bằng một truy vấn gộp, thêm, xóa có khóa dòng, danh sách nơi dùng kể cả dự án xóa mềm; BR2.2, BR3.2–BR3.4, NFR13.5). Thêm gói NuGet (AWSSDK.S3, SixLabors.ImageSharp) vào `Directory.Packages.props`, kiểm tra giấy phép ImageSharp khi cài (ghi vào `code-summary.md`).
- [x] **Step 5** – Test tầng Step 4: `ImageProcessor` với ảnh mẫu (JPEG có EXIF, PNG, WebP, GIF động, SVG, file đổi đuôi, ảnh vượt 40 triệu điểm ảnh, ảnh 5 MB); `MediaStore` với image RustFS thật qua Testcontainers (ghi, đọc, xóa, bucket tạo nền, RustFS tắt); `MediaRepository` với PostgreSQL thật (khóa dòng, xóa bị chặn, dự án xóa mềm, 24 mặc định và tối đa 100 mỗi trang); `ConcurrencyGate` (hết chỗ sau 30 giây, giả đồng hồ).
- [x] **Step 6** – Application (nghiệp vụ): `MediaService` (luồng tải theo `functional-spec.md` Luồng 1, quota 2 GB `storage_quota_exceeded`, tên file làm sạch, xóa tệp sau commit và xử lý mồ côi BR3.5, cập nhật alt), `IMediaUsageRegistrar` với Register, Unregister, Exists, ListUsages (C9), `ProjectCoverService` (đặt, thay, gỡ ảnh bìa trong một giao dịch, dự án xóa mềm: gỡ được nhưng không đặt được; đặt lại cùng ảnh không đổi; gọi làm mới C8 sau commit và nuốt lỗi; BR4.1–BR4.5, BR5.1–BR5.3), `PublicContentMapper` điền `cover { publicPath, alt }` với alt luôn là đối tượng song ngữ (BR6.3, C1c), `OrphanCleaner` và `MediaMetricsReporter` (hosted service theo mẫu `ContactRateLimiterReporter`; BR3.5, NFR13.8, NFR13.11–13.13).
- [x] **Step 7** – Test đơn vị Application (xUnit, kho và repository giả): mỗi nhánh của `MediaService` và `ProjectCoverService` theo BR1.x, BR3.x, BR4.x, BR5.x; hai luồng đua (xóa với đặt ảnh bìa) trên PostgreSQL thật; mapper `cover` với alt rỗng và có; dọn mồ côi không xóa khóa dưới 24 giờ.
- [x] **Step 8** – API: `MediaEndpoints` với `GET/POST /api/admin/media`, `DELETE /api/admin/media/{id}`, `GET /api/admin/media/{id}/usages`, `PUT /api/admin/media/{id}/alt`; endpoint ảnh bìa `GET /api/admin/projects/cover-options`, `PUT/DELETE /api/admin/projects/{id}/cover`; `GET /api/public/media/{id}.webp` đọc từ RustFS với `Cache-Control: public, max-age=31536000, immutable`; mã lỗi 400, 401, 403, 404, 409 (`media_in_use` kèm `usages`, `project_deleted`), 413 (`file_too_large`, `request_too_large`), 415, 422, 429 kèm `Retry-After`, 503 khi RustFS lỗi; `AdminBodyLimit` 5 MB cộng 64 KB; log cấu trúc không chứa cookie, khóa hay nội dung ảnh (NFR6.7, NFR13.10); đăng ký trong `Program.cs`; cập nhật hợp đồng bằng `scripts/update-contract.ps1` và sinh lại client trong `packages/api-client`.
- [x] **Step 9** – Test API (tích hợp, `AdminApiHost`): từng endpoint với 401, 403 (thiếu `X-Portfolio-Admin` hoặc Origin sai), 404, 409, 413, 415, 422, 429, 503; tải đúng 5 MB và 5 MB cộng 1 byte; tải nhiều ảnh trong đó có ảnh lỗi (ảnh hợp lệ vẫn lưu); ảnh công khai trả `image/webp` với cache dài hạn, không phục vụ tệp gốc; log không có dữ liệu nhạy cảm; hợp đồng khớp (`verify.ps1`).
- [x] **Step 10** – Admin, nền và màn hình Media: route `/media` trong `AdminShell` sau `RequireSession` (cho mục `nav.media` có sẵn trong `Sidebar.tsx` thêm `to`), `mediaApi.ts` trả `ApiResult<T>`, `MediaPage`, `MediaUploader` (bấm hoặc kéo thả, nút chọn file bằng bàn phím, hàng đợi mỗi file một yêu cầu, tiến độ, Thử lại; BR1.6, BR1.8), `MediaGrid` 2/3/4 cột và `MediaCard`, `ConfirmDeleteDialog`, `InUseDialog`, `SetCoverDialog` (`fieldset` và `legend`), `RemoveCoverDialog`, `AltForm` (Could), sao chép URL; hộp thoại `role="dialog"` có tên, khóa focus, Esc, trả focus về nút ba chấm, `aria-live`; chuỗi vi và en cùng khóa trong `messages.ts`; `data-testid` cho phần tử tương tác (BR2.x, FR7.9, NFR16.1).
- [x] **Step 11** – Test admin (Vitest, MSW) trong `src/__tests__/media`: tải nhiều file có file lỗi, trạng thái trống và đang tải, xóa được và bị chặn, đặt và gỡ ảnh bìa, lỗi 409 và 404 làm mới đúng danh sách, bàn phím và focus của hộp thoại, i18n vi và en, cập nhật test sidebar bị ảnh hưởng.
- [x] **Step 12** – Web: `ProjectCover` (16:9 cắt giữa, alt theo ngôn ngữ trang hoặc tên dự án, nền trung tính giữ chiều cao khi ảnh lỗi), dùng trong `ProjectCard` và trang chi tiết dự án; dự án không có ảnh bìa giữ bố cục không ảnh, không chừa khoảng trống; CSP `img-src 'self' data:` giữ nguyên; Vitest trong `src/__tests__/u5-media` (BR6.1–BR6.4).
- [x] **Step 13** – Cấu hình môi trường và triển khai: service `rustfs` trong `deploy/docker-compose.yml` (image `rustfs/rustfs` **phiên bản 1.0.7** do chủ dự án chốt, ghim theo tag `1.0.7` cộng digest lấy từ registry ở bước này, không dùng `latest`; cùng phiên bản này dùng cho Testcontainers và `docker-compose.e2e.yml`; các thông số khác của image như cổng S3, đường dẫn dữ liệu, điểm sức khỏe được kiểm chứng với đúng bản 1.0.7, địa chỉ 172.30.0.14, volume `mediadata`, `mem_limit` 192m, không `ports:`, console tắt, người dùng không phải root, healthcheck, `read_only` nếu cho phép); `api` thêm biến `Media__*` và không `depends_on` tới `rustfs`; `docker-compose.e2e.yml` thêm `rustfs`; `scripts/lib/compose-rules.ps1` (`ReservedMemoryMb` 448 xuống 256, `rustfs` vào `LongRunningWithHealthCheck`, `RUSTFS_ACCESS_KEY` và `RUSTFS_SECRET_KEY` vào bí mật chỉ cho `rustfs` và `api`) cùng test Pester và mẫu compose; `deploy/.env.example`; smoke test thêm `GET /api/public/media/{id}.webp` với id ngẫu nhiên kỳ vọng 404 problem+json; `tests/Portfolio.IntegrationTests` fixture RustFS; đo RAM RustFS cục bộ bằng `docker stats` và ghi vào `code-summary.md` (NFR9.1).
- [x] **Step 14** – E2E Playwright: `admin-u6-media.spec.ts` (tải ảnh, đường dẫn công khai mở được, đặt và gỡ ảnh bìa, xóa bị chặn rồi xóa được, axe cho màn hình và hộp thoại) và `web-u5-project-cover.spec.ts` (thẻ và trang chi tiết hiện ảnh bìa, dự án không ảnh, ảnh lỗi); cập nhật các spec admin bị ảnh hưởng.
- [x] **Step 15** – Tài liệu và truy vết: `deploy/README.md` (phần RustFS, Cache Rule `/api/public/media/*` chủ site thêm khi deploy, host `portfolio-preview` không hiện ảnh), `source-manifest.json`, `code-summary.md`, `traceability.json`; chạy `pwsh -File scripts/verify.ps1` đến khi xanh (cần Docker đang chạy).

Trong mỗi tầng: cài đặt trước, rồi viết và chạy test của tầng đó.

## Truy vết story tới bước

| Story | Bước |
|---|---|
| US7.1 (AC7.1.1–AC7.1.8) | 2–9, 10, 11, 14 |
| US7.2 (AC7.2.1–AC7.2.4) | 2, 4, 8–11, 14 |
| US7.3 (AC7.3.1–AC7.3.6) | 4–11, 14 |
| US7.4 (AC7.4.1–AC7.4.7) | 2, 6–11, 14 |
| US7.5 (AC7.5.1–AC7.5.4) | 6–11, 14 |
| US7.6 (AC7.6.1–AC7.6.4) | 6, 8, 12, 14 |
| US7.7 (AC7.7.1–AC7.7.2, Could) | 2, 6, 8, 10–12 |
| NFR9, NFR14, NFR15 (hạ tầng) | 8, 13, 15 |

## Assumptions

- Phiên bản RustFS là 1.0.7 theo quyết định của chủ dự án; nếu image 1.0.7 không có trên registry công khai hoặc khác kỳ vọng thì dừng và hỏi, không tự đổi sang bản khác.

- Không có phần tử dữ liệu nào ngoài `entities.md` và các yêu cầu đã duyệt: `publicPath` không là cột mà dẫn xuất từ `id` (không thêm cột).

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
