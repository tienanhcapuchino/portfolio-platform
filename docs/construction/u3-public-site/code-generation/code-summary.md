# Tóm tắt Code Generation – U3 `u3-public-site`

Scope `feature`, kiểu `ui`, nhánh `unit/u3-public-site`. Test-after; sàn 80% line coverage (backend, web) và Lighthouse >= 95 không bị hạ.

Điều chỉnh của chủ dự án (thắng nfr-design và infrastructure-design khi khác nhau): tải CV đi thẳng từ trình duyệt tới API qua route tunnel `^/api/public/` -> `http://api:8080`, URL `/api/public/cv.pdf?lang=`. Không có route handler `/cv.pdf` ở web, không có `ClientAddress__InternalClients`, không có IP tĩnh cho web, không đổi `ClientAddress` hay `public-read` của U2. Các phần khác của thiết kế giữ nguyên (nonce CSP, `app/[locale]` với rewrite, apiFetch có breaker và last-good, HMAC revalidate, QuestPDF, logger tự viết; logger cho phép `apiDurationMs` và `outcome`).

## 1. Đã xây dựng

Backend (.NET 10)
- CV: `Application/Cv` (quy tắc PS14/PS36, `CvContentFingerprint`, `UtmCampaign`, `CvDownloaded`, `ICvPdfService`), `Infrastructure/Cv` (`CvPdfService` với cache hai mục, một lần sinh đồng thời mỗi ngôn ngữ, timeout 10 giây; `QuestPdfCvRenderer` dùng QuestPDF 2026.9.2 Community và font Geist trong `Cv/Fonts`).
- `Api/Endpoints/CvEndpoints.cs`: `GET /api/public/cv.pdf` (no-store, chính sách `cv-download` 10/phút) và `GET /api/public/cv/availability`; sự kiện `CvDownloaded` chỉ khi tải thành công.
- Làm mới nội dung: `Application/Revalidation` (chữ ký HMAC-SHA256 trên `<ts>.<thân>`, tag), `Infrastructure/Revalidation/HttpRevalidationNotifier` (2 giây mỗi lần, 3 lần, nghỉ 200/500 ms, chạy sau khi lưu).
- `api.Dockerfile`, `Directory.Packages.props`, hợp đồng `packages/api-client` (OpenAPI, `schema.d.ts`).

Web (Next.js 16, React 19)
- Nền tảng: `lib/config`, `security-headers` (CSP nonce), `locale-path`, `proxy.ts` (nonce, rewrite không tiền tố sang `/en`, 308 cho `/en`, tường `/internal`, rewrite `/api/public` chỉ khi `PROXY_PUBLIC_API=1`), `logger`, `api/api-fetch` (2 giây mỗi lần, thử lại một lần, hạn 4,5 giây, breaker 5 lỗi/10 giây, last-good <= 200), `api/content`, `i18n` (en, vi), `startup`, `seo`, `sitemap`.
- Điểm làm mới `app/internal/revalidate/route.ts` + `lib/revalidation.ts` (kiểm chữ ký và lệch thời gian, `revalidateTag(tag, { expire: 0 })`).
- Thành phần: `SiteHeader`, `SiteNav` (ngăn kéo, Escape, bẫy focus), `LanguageSwitch`, `ThemeToggle`, `SiteFooter`, `LanguageNotice`, `ErrorPage`, `CvDownloadButton`, `CvAction`, `ProjectCard`, `TagFilter`, `HomeSections`, `MarkdownContent` + `safe-url` (chống XSS, cache LRU 100).
- Trang: `/`, `/vi`, `/projects`, `/projects/[slug]`, `/cv`, `/privacy` (cả hai ngôn ngữ), not-found, error, `robots.ts`, `sitemap.xml` (503 + Retry-After khi API lỗi).
- Đã xóa phần template U1 (`page.tsx`, `navbar`, `section/*`, `api-status`, `profile.ts`, `utils.ts`, ba test U1 tương ứng).

Hạ tầng và script
- Compose: biến môi trường web/api, `REVALIDATE_SECRET` bắt buộc, `NODE_OPTIONS`, tmpfs, service `webload`, `lighthouse` đo 5 trang; `docker-compose.e2e.yml` đặt `PROXY_PUBLIC_API=1`.
- `deploy/lighthouse/run.mjs` đo nhiều trang; `smoke.mjs` kiểm `<h1>`; `deploy/load/web-load.mjs`; `deploy/README.md` mục 1.7.
- Script: `scripts/measure-web.ps1`, `check-bundle-size.ps1` (+ `lib/bundle-size.mjs`, 150 KB gz mỗi trang), cập nhật `verify.ps1`, `e2e.ps1`, `lighthouse.ps1`, `lib/compose-rules.ps1`, `lib/test-secret.ps1`; `.gitleaks.toml` cho phép hằng số test.
- Test: `tests/Portfolio.UnitTests/PublicSite`, `tests/Portfolio.IntegrationTests/PublicSite`, `apps/web/src/__tests__/u3` (171 test), `scripts/tests/u3-public-site.tests.ps1` (12 test), `tests/e2e/specs/u3-public-site.spec.ts`.

U3 không thêm migration hay mô hình dữ liệu.

## 2. Kết quả spike Bước 1 (chạy thật trên Next 16.4.6, image đã build)

- a. Fetch gắn tag được cache: 2 lần tải lại trang chủ không tạo lần gọi API nào; sau khi gọi revalidate có chữ ký với `expire: 0` thì tiêu đề đổi từ v1 sang v2.
- b. API tắt: trang đã từng thấy vẫn trả 200 từ last-good (nội dung v2, 222 ms). Dự án chưa từng thấy trả 500 với thân rỗng (error boundary dựng phía trình duyệt, có meta noindex). Đây là lệch so với thiết kế, xem mục 4.
- c. Nonce CSP có trên 13/13 thẻ script của trang động; nonce không lộ ra trong HTML.
- d. Khác: markdown có `<script>` bị escape, liên kết `javascript:` bị bỏ; dự án không tồn tại cho 404; `/vi/projects/en-only` hiện thông báo kèm noindex; đường dẫn lạ cho 404 có layout; `/internal/revalidate` kèm header Cloudflare cho 404; chữ ký đúng/sai/lệch thời gian cho 200/401/401.

## 3. Kết quả lệnh (đã chạy thật)

- `pwsh -File scripts/verify.ps1`: xanh. Backend unit 223, integration 155; coverage backend 95,56% (2817/2948), web 97,76% (787/805), admin 100%; bundle <= 139,2 KB gz mỗi trang.
- Bốn lệnh theo Unit: `Portfolio.UnitTests.PublicSite` 67 đạt; `Portfolio.IntegrationTests.PublicSite` 26 đạt; vitest u3 171 đạt (8 file); `u3-public-site.tests.ps1` 12 chạy, 0 lỗi.
- E2E (Docker): 43/43 đạt, gồm tải PDF trên image api alpine thật, liên kết không-JS trả `%PDF`, và 429.
- Lighthouse (trung vị 3 lần, 5 trang: `/`, `/vi`, `/projects`, `/projects/sample-full`, `/cv`): performance 96-99, accessibility 98-100, best-practices 100, seo 100. Performance dao động mạnh trên máy này (từng lần 78-99), vì vậy dùng trung vị.
- `measure-web.ps1`: 3000 request đều 200, p50 15 ms, p95 38 ms, max 138 ms; RAM đỉnh của web 117,3 MiB trên 448 MiB; CPU trung bình 100,8% (giới hạn 1,5 CPU); 0 lần khởi động lại. Chưa có ngưỡng CPU trong script.
- Kiểm luật Compose: đạt cả 3 tổ hợp. Sensor `traceability`: đạt (87 hàng, không gap/orphan).

## 4. Lệch so với thiết kế (nói rõ)

1. Font Geist thay Be Vietnam Pro; bỏ GeistMono để giữ điểm Lighthouse performance.
2. `cv-download` dùng `Scope: Shared` thay vì `PerClient` (không đổi `ClientAddress` theo quyết định chủ dự án).
3. Không gắn `traceparent` cho fetch có cache.
4. Log `ok` của apiFetch ở mức debug.
5. Trang 503 khi API chết và chưa có last-good có status thật 500 (error boundary, noindex): server component không đặt được 503, còn 200+noindex có nguy cơ làm mất index. Chỉ route sitemap trả 503 thật.
6. Matcher của proxy loại `_next/static` và `_next/image`.
7. Sự kiện CV không phát cho request Range.
8. QuestPDF không cần gói apk; font nằm trong output publish (`/app/fonts`).
9. Ba truy vấn nhỏ thay vì một cho dữ liệu CV.
10. Rewrite `PROXY_PUBLIC_API` chỉ cho e2e, lighthouse và load (không có tunnel ở đó).
11. Kiểm bundle loại polyfill `nomodule` (tính cả thì 177 KB, loại thì 139 KB).
12. Smoke test trang chủ kiểm `<h1>` thay cho chuỗi "API operational".
13. Cải thiện hợp đồng cần ghi nhận khi duyệt: C3 thêm `cv/availability`; C8 chữ ký gồm timestamp; C11 thêm `ICvDownloadedPublisher`/`Handler`; `public-read` không đổi; logger cho phép `apiDurationMs` và `outcome`.
14. Quy trình: tôi dùng Bash (`sed -i`, `node -e`) để ghi `source-manifest.json` và vài sửa nhỏ, lệch so với "chỉ ghi file bằng Write/Edit".

## 5. Chưa chạy hoặc chưa kiểm chứng

- Ảnh chụp nền (`toHaveScreenshot`) chưa thêm vì chưa có baseline.
- `test.yml` và CI trên GitHub chưa chạy; quét Trivy chưa chạy.
- Chưa kiểm tra trên VPS hay Cloudflare thật (route tunnel `^/api/public/`, tường `/internal`); chỉ kiểm bằng stack Compose cục bộ.
- RSS, blog, form liên hệ ngoài phạm vi U3 (đánh N/A trong traceability).

## 6. Ngoài phạm vi của tôi

- `packages/design-tokens/*` có thay đổi trong working tree nhưng không do tôi sửa (không đưa vào manifest).
- `aidlc-state.md` và audit shard thay đổi từ trước, tôi không động tới.
