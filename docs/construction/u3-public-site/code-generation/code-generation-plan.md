# Code Generation Plan – u3-public-site

## Summary

- Builds: web public (Next.js) với trang chủ, danh sách và chi tiết dự án, CV, chính sách, 404/503, đổi ngôn ngữ, sáng/tối, SEO; cộng API sinh CV PDF, điểm kiểm CV sinh được, sự kiện tải CV và bản gọi thật của `IRevalidationNotifier`
- Touches: `apps/web/src/**`, `src/Portfolio.{Domain,Application,Infrastructure,Api}`, `tests/**`, `packages/api-client`, `deploy/**` (Compose, ảnh api, README, `.env.example`), `scripts/**`
- Tests: khoảng 150 test (Standard: xUnit và Testcontainers cho backend, Vitest + Testing Library + MSW cho web, Playwright cho E2E), cộng script đo; sàn 80% line coverage backend và web

## Đầu vào và điều chỉnh so với thiết kế

Đầu vào: `functional-design/*` (PS1–PS37, W1–W6), `nfr-requirements/*`, `nfr-design/*`, `infrastructure-design/*`, `inception/contract-design/contract-summary.md` (C1, C3, C8, C11), mã U1/U2 hiện có.

Một điều chỉnh đã được chủ dự án quyết định ở bước này (ghi trong audit), thay cho các câu trả lời Q3 (NFR Design) và Q1 (Infrastructure Design) và các phần liên quan trong `nfr-design/*` và `infrastructure-design/*`:

- **Tải CV đi thẳng tới API qua route tunnel có sẵn** `tienanh2709.id.vn ^/api/public/` → `http://api:8080` (`deploy/README.md` mục 3.4, route 8), URL `/api/public/cv.pdf?lang=` như PS31. Không có route handler `/cv.pdf` trong web (bỏ LC5), không có `ClientAddress__InternalClients`, không địa chỉ tĩnh `172.30.0.14` cho web, không đổi `ClientAddress`/`public-read` của U2. Địa chỉ khách của `cv-download` do cloudflared gắn `CF-Connecting-IP` (đã là proxy tin cậy `172.30.0.10`). Lưu lượng dựng trang của web tới API không qua proxy tin cậy nên vẫn được miễn `public-read` như hiện nay.
- Mọi phần khác của thiết kế giữ nguyên (CSP nonce, `app/[locale]` + rewrite, `apiFetch` với ngắt mạch và last-good, HMAC làm mới, QuestPDF + Be Vietnam Pro, logger tự viết, cache mặc định Next.js). Các điểm Next.js chưa kiểm chứng được kiểm bằng spike ở Bước 1.

## Các bước

Thứ tự theo hợp đồng test-after: mỗi tầng được cài đặt rồi viết và chạy test của chính tầng đó. Mã backend ở `src/`, mã web ở `apps/web/src/`, test web ở `apps/web/src/__tests__/u3/`, test backend ở `tests/Portfolio.UnitTests/PublicSite/` và `tests/Portfolio.IntegrationTests/PublicSite/`.

- [x] **Bước 1. Chuẩn bị và spike kỹ thuật** (NFR12.13–NFR12.16, NFR1.14, NFR6.26). Xác nhận hai lệnh test hiện có chạy được (`dotnet test` đơn vị, `pnpm --filter web test`); thêm thư viện: `QuestPDF` vào `Directory.Packages.props` và `src/Portfolio.Infrastructure`, `react-markdown` và `remark-gfm` vào `apps/web`; cấu hình thư mục test U3. Spike (ghi kết quả ở `code-summary.md`, sửa bước sau nếu khác thiết kế): (a) trên Next.js 16.4 xác nhận `revalidateTag(tag, { expire: 0 })`, `fetch` có `next.tags`/`revalidate: 60`, và hủy bằng `AbortSignal` không làm hỏng cache; (b) CSP nonce với trang dựng động và route `[locale]`; (c) QuestPDF sinh PDF tiếng Việt có dấu trong ảnh `dotnet/aspnet:10.0-alpine` chạy `read_only`, không root, 448 MB (nếu musl không chạy: đổi nền sang Debian theo `infrastructure-specification.md`). Kiểm giấy phép QuestPDF đã ghi ở nfr-design.
- [x] **Bước 2. Backend – quy tắc CV và điểm kiểm sinh được** (PS14, PS36, NFR1.15, NFR1.16). `src/Portfolio.Application/Cv/`: `CvAvailability` (quy tắc PS14 trên dữ liệu Profile, Experience, Skill đã lọc theo ngôn ngữ), `CvData`, `CvContentFingerprint` (SHA-256 nội dung, gồm số lượng và thứ tự), `ICvDataReader`. `src/Portfolio.Infrastructure/Cv/CvDataReader.cs` (một truy vấn đọc, chỉ các cột cần; không đổi schema). Test đơn vị: PS14 mọi nhánh, dấu nhận dạng đổi khi sửa/xóa/đổi thứ tự; test tích hợp reader trên PostgreSQL thật.
- [x] **Bước 3. Backend – sinh CV PDF** (PS31, NFR1.14, NFR1.18, NFR9.15, NFR9.16, NFR12.15). `src/Portfolio.Infrastructure/Cv/`: `CvPdfDocument` (bố cục QuestPDF một trang A4, phông Be Vietnam Pro đăng ký từ tệp), `CvPdfService` (single-flight theo ngôn ngữ bằng `ConcurrentDictionary<string, Lazy<Task<…>>>`, tối đa hai mục, `Task.Run` + `WaitAsync(10s)`, cổng `SemaphoreSlim(1)`, không cache lỗi); tệp phông và giấy phép OFL ở `src/Portfolio.Infrastructure/Cv/Fonts/` (sao chép vào ảnh); `deploy/api.Dockerfile` (gói `apk`, `XDG_CACHE_HOME=/tmp`, thư mục `/app/fonts`). Test: sinh PDF thật (trang đầu có chữ tiếng Việt), đồng thời hai yêu cầu chỉ sinh một lần, đổi dữ liệu thì sinh lại, lỗi/treo trả lỗi và không cache.
- [x] **Bước 4. Backend – endpoint CV, sự kiện tải, giới hạn tần suất** (PS31–PS36, NFR6.25, NFR6.30, NFR6.32, NFR1.16, NFR1.17). `src/Portfolio.Api/Endpoints/CvEndpoints.cs`: `GET /api/public/cv.pdf?lang=&utm_campaign=` (header PS31/NFR6.30, `no-store`, 422/404 `cv_unavailable`, 429, 500) và `GET /api/public/cv/availability` → `{en, vi}`; chuẩn hóa `utm_campaign` (PS34) ở `src/Portfolio.Application/Cv/UtmCampaign.cs`; `ICvDownloadedPublisher` và `ICvDownloadedHandler` (mặc định không làm gì, ghi log mức Debug) ở `src/Portfolio.Application/Cv/`, chỉ phát cho GET 200 đầy đủ (PS33); chính sách `cv-download` (`AnchoredFixedWindowLimiter` 10/phút theo IP khách, `Scope: PerClient`) trong `appsettings.json` và `RateLimitingRegistration.cs`, cấu hình sai thì API không khởi động; log Warning cho 429 và Error cho 500. Cập nhật OpenAPI bằng `scripts/update-contract.ps1` và `packages/api-client`. Test API: 200, 404/422/429, header, sự kiện chỉ khi 200, hai IP độc lập, availability không sinh PDF.
- [x] **Bước 5. Backend – thông báo làm mới nội dung** (PS22, PS23, PS37, NFR3.11, NFR6.28, NFR6.2). `src/Portfolio.Infrastructure/Revalidation/HttpRevalidationNotifier.cs` thay `NoOpRevalidationNotifier` khi có cấu hình: `POST` tới `WEB_REVALIDATE_URL`, chữ ký HMAC-SHA256 trên `"<X-Timestamp>.<body>"`, chờ 2 giây, tối đa 3 lần (200/500 ms), chạy sau khi lưu và không chặn phản hồi lưu, lỗi cuối ghi Warning; `RevalidationTags` ánh xạ lưu → thẻ (PS37: tám thẻ, gồm đổi slug, gỡ xuất bản, xóa mềm); đăng ký DI và kiểm khởi động (`REVALIDATE_SECRET` ≥ 32 ký tự khi bật ở production). Test: chữ ký, thử lại, lỗi không làm hỏng lưu, ánh xạ PS37, khởi động thiếu khóa.
- [x] **Bước 6. Web – nền tảng** (PS1, PS2, PS20, PS29, NFR3.10, NFR3.12, NFR6.26, NFR6.2, NFR7.4, NFR10.12). `apps/web/src/proxy.ts` và `src/lib/security-headers.ts` (viết lại `/…` → `/en/…`, chuyển 308 `/en/...` → `/...` trừ các đường dẫn loại, chặn `/internal/*` ngoài `INTERNAL_HOSTS`, nonce CSP có thêm nguồn Umami); cây `src/app/[locale]/`; `src/lib/api/` (`apiFetch`: thời gian chờ 2 giây, thử lại, hạn tổng 4,5 giây, ngắt mạch 5 lỗi/10 giây, kho last-good ≤ 200 mục, thẻ cache, `traceparent`); `src/lib/logger.ts` (JSON, danh sách trường cho phép, Seq Warning+ bất đồng bộ); `src/instrumentation.ts` (kiểm `REVALIDATE_SECRET`, warm-up); `src/lib/i18n/` (`en.ts`, `vi.ts`, kiểm tập khóa bằng test); client từ `packages/api-client`. Test: header theo loại trang, rewrite/308, ngắt mạch, last-good, logger không lộ dữ liệu, khóa i18n khớp.
- [x] **Bước 7. Web – điểm làm mới `/internal/revalidate`** (PS22, NFR2.2, NFR6.28, NFR6.29). `src/app/internal/revalidate/route.ts`: giới hạn thân 4 KB, kiểm thời gian ±60 giây, HMAC `timingSafeEqual`, tám thẻ, `revalidateTag(tag, { expire: 0 })`, trường `paths` bị bỏ qua, mọi lỗi 401 như nhau. Test: chữ ký sai/thiếu/quá hạn/thân lớn, giữ chữ ký đổi `X-Timestamp` thì 401, thẻ lạ bị bỏ qua, sau làm mới yêu cầu kế tiếp nhận dữ liệu mới.
- [x] **Bước 8. Web – thành phần dùng chung** (PS6–PS11, PS9, PS10, PS17, AC1.3–AC1.4, AC1.17). `src/components/layout/` (RootLayout, SkipLink, SiteHeader, PrimaryNav, MobileDrawer, MenuButton, LanguageSwitch, ThemeToggle với đoạn chạy sớm dùng nonce, SiteFooter), `src/components/markdown/MarkdownContent.tsx` (không HTML thô, danh sách phần tử cho phép, `urlTransform` chặn `javascript:`, `data:`, `//`, `\`, ảnh chỉ đường dẫn Media, `rel="noopener noreferrer nofollow"`), `LanguageNotice`, `ErrorPage` (404, 503); mọi phần tử tương tác có `data-testid`. Test: menu bàn phím và trả focus, chuyển sáng/tối, ngôn ngữ, bộ test XSS Markdown, thông báo P9 `noindex`.
- [x] **Bước 9. Web – các trang** (PS3–PS5, PS12–PS19, PS24–PS28, W1–W6, AC1.1–AC1.2, AC1.5–AC1.7, AC1.9, AC1.13–AC1.15, AC2.2). `src/app/[locale]/page.tsx` (Hero có `CvDownloadButton`, MetricsStrip, ProductionSystem, FeaturedProjects, ExperienceTimeline, SkillGroups), `projects/page.tsx` + `TagFilter`, `projects/[slug]/page.tsx` (ProjectHeader, MetricList, ContentSection, TableOfContents), `cv/page.tsx`, `privacy/page.tsx`, `not-found.tsx`, `sitemap.ts`, `robots.ts` (cập nhật bản của U1), metadata SEO (canonical bỏ `utm_*` và `tag`, `hreflang`, `noindex` cho P9/503), `CvDownloadButton` (trạng thái default/loading/rate-limited/error/unavailable, `utm_campaign` từ URL hoặc `sessionStorage`), tải Umami có điều kiện theo `UMAMI_WEBSITE_ID` và `UMAMI_SCRIPT_ORIGIN`, tính năng blog/liên hệ/RSS tắt mặc định (PS16). Test (Vitest + Testing Library + MSW): từng trang ở hai ngôn ngữ, thiếu ngôn ngữ (P9), API lỗi/chậm/trống, Profile thiếu, CV không sinh được, lọc tag, các trạng thái của nút CV, sitemap và robots.
- [x] **Bước 10. Hạ tầng cấu hình và script** (NFR1.12, NFR1.13, NFR9.17, NFR6.29, NFR6.2). `deploy/docker-compose.yml` (web: `REVALIDATE_SECRET: ${REVALIDATE_SECRET:?…}`, `INTERNAL_HOSTS`, `SEQ_URL`, `SEQ_API_KEY`, `UMAMI_*`, `NODE_OPTIONS=--max-old-space-size=224`, tmpfs `.next/cache:size=64m` và `/tmp:size=16m`; api: `WEB_REVALIDATE_URL`, `REVALIDATE_SECRET`), `deploy/docker-compose.e2e.yml` và dịch vụ Lighthouse (giá trị thử, ghi chú rõ), `deploy/.env.example`, `deploy/README.md` (biến mới, Cloudflare zone, giám sát), `scripts/check-bundle-size.ps1` (ngưỡng 150 KB mỗi trang, gắn vào `scripts/verify.ps1`), `scripts/measure-web.ps1` (50 rps, p95 ≤ 200 ms), `scripts/lib/compose-rules.ps1` cho các luật Compose mới, test script `scripts/tests/u3-public-site.tests.ps1`.
- [x] **Bước 11. Kiểm thử E2E và trợ năng** (NFR5.6, NFR8.4, NFR8.5, NFR1.11, NFR6.26). `tests/e2e/specs/u3-*.spec.ts`: hai ngôn ngữ × hai chế độ, chuyển ngôn ngữ giữ trang, P9, 404, tải CV (kể cả 429 và tắt JavaScript), menu bàn phím, `/internal/revalidate` qua host công khai giả lập trả 404, không vi phạm CSP trong console, header, `@axe-core/playwright` không có serious/critical, cấu hình Lighthouse cho năm trang.
- [x] **Bước 12. Chạy kiểm tra và hoàn thiện** (cổng chất lượng). Chạy `pwsh -File scripts/verify.ps1` đến khi xanh (build `-warnaserror`, `dotnet test`, lint, typecheck, `pnpm test`, coverage ≥ 80% backend và web); chạy `scripts/e2e.ps1`, `scripts/lighthouse.ps1` (≥ 95), `scripts/measure-web.ps1` và `docker stats` khi máy dev có Docker và `deploy/.env`; ghi kết quả (kể cả phần không chạy được và lý do) vào `code-summary.md`; ghi các thay đổi hợp đồng cần cập nhật khi duyệt (C3 thêm `cv/availability`, C8 chữ ký gồm dấu thời gian, C11 giao diện `ICvDownloadedPublisher`/`Handler`) và các điểm còn mở của review (`public-read` không đổi nhờ quyết định tải CV thẳng; bộ lọc trường logger gồm `apiDurationMs`, `outcome`).

## Truy vết yêu cầu → bước

| Yêu cầu | Bước |
|---|---|
| AC1.1, AC1.2 (ngôn ngữ, đổi ngôn ngữ, thiếu bản) | 6, 8, 9 |
| AC1.3, AC1.4 (sáng/tối, vùng chạm, menu) | 8, 11 |
| AC1.5 (trang chủ, số liệu, hệ thống production, làm mới) | 7, 9 |
| AC1.6, AC1.7 (danh sách, chi tiết dự án) | 6, 9 |
| AC1.9, AC1.10 (CV, sự kiện tải, giới hạn) | 2, 3, 4, 9 |
| AC1.13 (chính sách riêng tư, Markdown an toàn) | 8, 9 |
| AC1.14, AC1.15 (SEO, sitemap, Umami) | 9 |
| AC1.17 (trợ năng) | 8, 11 |
| AC2.2 (`utm_campaign`) | 4, 9 |
| AC3.12 (làm mới sau khi lưu) | 5, 7 |
| AC4.10.3 (header bảo mật) | 6, 11 |
| NFR1 (hiệu năng), NFR2 | 3, 6, 7, 10, 12 |
| NFR3 (thời gian chờ, ngắt mạch, làm mới) | 5, 6 |
| NFR5, NFR8 (test, trợ năng) | mọi bước, 11 |
| NFR6, NFR7 (bảo mật, log) | 4, 5, 6, 7, 8 |
| NFR9, NFR10, NFR12 (tài nguyên, quan sát, công nghệ) | 1, 3, 6, 10 |

## Assumptions

- Unit không thêm bảng, cột hay migration: CV đọc từ Profile, Experience, Skill của U2. Không có phần tử mô hình dữ liệu nào ngoài yêu cầu, nên kế hoạch không có dòng `Adds:`.
- Danh sách chính xác tệp và tên lớp là đề xuất theo cấu trúc U1/U2; developer có thể điều chỉnh tên miễn là giữ ranh giới đã thiết kế (LC1–LC12) và ghi lại ở `code-summary.md`.
- Các workflow `test.yml`, `deploy.yml`, `rollback.yml` chưa tồn tại và không do U3 dựng; U3 chỉ cung cấp nội dung kiểm trong `verify.ps1`, E2E và Lighthouse.
- Cập nhật các hợp đồng C3, C8, C11 trong tài liệu `inception/` và `docs/` làm khi chủ dự án duyệt Unit, không tự sửa trong bước này.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "Với mỗi tầng có thể test (Domain, Application, API của backend; logic và component của UI), chúng tôi cài đặt tầng đó trước, rồi viết và chạy test của chính tầng đó trước khi chuyển sang tầng kế tiếp.",
  "scope": "feature",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: Chủ dự án chọn Q4 = A (\"Viết code xong mới viết test cho từng lớp (test-after) – mặc định của framework\"); khớp với `scripts/verify.ps1` chạy test sau build và với mặc định của org.md.\n- **Ordering**: Với mỗi tầng có thể test (Domain, Application, API của backend; logic và component của UI), chúng tôi cài đặt tầng đó trước, rồi viết và chạy test của chính tầng đó trước khi chuyển sang tầng kế tiếp.\n- Độ phủ: sàn **80% line coverage cho toàn bộ backend và toàn bộ UI** (web + admin). Ngưỡng này không được hạ ở bước Build and Test để cho một bước qua.\n- Trước khi đề nghị duyệt bất kỳ thay đổi nào: `pwsh -File scripts/verify.ps1` (gồm build `-warnaserror`, `dotnet test`, `pnpm -r lint`, `typecheck`, `pnpm test`) phải xanh.\n- Trước khi merge PR của mỗi Unit: chạy workflow `test.yml` (test đầy đủ, E2E, Trivy, Lighthouse) và nó phải xanh.\n- `ci.yml` chạy tự động trên mỗi PR: build + lint/format/typecheck; lỗi thì chặn merge.\n- Công cụ: backend xUnit + Testcontainers (cần Docker đang chạy); UI Vitest + React Testing Library + MSW; E2E Playwright (+ `@axe-core/playwright`, `toHaveScreenshot()`); contract test bằng sinh lại client từ OpenAPI rồi `git diff`/`tsc`; Lighthouse CI.\n- E2E chạy trên chính Docker image sẽ deploy (`docker-compose.e2e.yml`), dữ liệu seed cố định, Turnstile test key, tài khoản admin seed + `storageState`; môi trường test không có Cloudflare Access.\n- Ngưỡng chất lượng khác: Lighthouse ≥ 95 (gồm Accessibility ≥ 95); không có lỗi a11y nghiêm trọng (axe)."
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
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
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
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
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
  "input_sha256": "sha256:dc73bd24304346a13a176b64b4bbb8a33113fda148673e0adb71865fc30b4d81",
  "contract_sha256": "sha256:7991bdef1687b67d3ad08ee1d318be28c17cb464ff94d61199dcb021bbfb59ca"
}
```
