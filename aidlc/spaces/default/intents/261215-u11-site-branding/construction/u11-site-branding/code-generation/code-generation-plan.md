# Code Generation Plan – u11-site-branding

## Summary

- Builds: cài đặt giao diện của site do chủ site đặt trong admin: logo (chung, riêng Public và Admin, bản sáng và tối), favicon, năm theme, tên site và bản quyền; API lưu có khóa phiên bản và đọc công khai, màn hình Cài đặt giao diện (A7) có xem trước, khôi phục từng nhóm và hộp xung đột; Public site, khung Admin và trang đăng nhập Admin dùng các giá trị đó, rơi về mặc định khi không đọc được
- Touches: `src/Portfolio.{Domain,Application,Infrastructure,Api}` (vùng Branding mới, Media, Revalidation), một migration cộng thêm, `packages/design-tokens` (năm theme), `packages/api-client`, `apps/web/src` (layout gốc, header, footer, favicon, thẻ làm mới), `apps/admin/src` (A7, thanh bên, trang đăng nhập), `deploy/README.md`, `scripts/lighthouse.ps1`, `deploy/lighthouse/run.mjs`, `.github/workflows/test.yml`, `tests/`
- Tests: khoảng 150 test: xUnit đơn vị và tích hợp (Testcontainers), Vitest cho design-tokens, web và admin, 3 spec Playwright kèm axe, ma trận Lighthouse 5 theme × 2 chế độ

## Quyết định thiết kế bám mã hiện có

- Vùng mới `Branding` đặt cạnh Content: `Portfolio.Domain/Branding` (`SiteSettings`, `BrandingRules`, `ThemeIds`), `Portfolio.Application/Branding` (`BrandingService`, mô hình, `IBrandingRepository`), `Portfolio.Infrastructure/Branding` (repository, cấu hình EF), `Portfolio.Api/Endpoints` (module `IEndpointModule` mới cho đọc công khai và cho nhóm `/api/admin`), đăng ký theo mẫu `AddPortfolioXxx` và `AddSingleton<IEndpointModule, …>` ở `Program.cs`.
- Ghi dùng `MapAdminGroup` (RequireAdmin, `AdminRequestFilter`), `If-Match` qua `ContentWriteHttp.TryReadVersion`, `409 version_conflict` kèm `current`, `422` có `errors[]` (thêm trường tùy chọn `detail`), giống Content ở U6. `AdminBodyLimit` mặc định 4 KB đủ cho thân cài đặt.
- Đọc công khai dùng `public-read` hiện có (`ContentEndpoints.RateLimitPolicyName`), trả `Cache-Control: public, max-age=60`; không dùng `no-cache` như các endpoint công khai khác vì [Q3] của NFR Requirements.
- Đăng ký ảnh dùng `IMediaUsageRegistrar` hiện có trong cùng giao dịch lưu; thêm hằng `sitesettings` vào `MediaUsageKinds`, `logo` và `favicon` vào `MediaUsageRoles`; thêm `GetDimensionsAsync` và nhánh `sitesettings` cho `MediaQueries.UsagesOfAsync`; migration nới `ck_media_usages_kind` và `ck_media_usages_role`.
- Làm mới dùng `HttpRevalidationNotifier` có sẵn (3 lần thử): thêm `RevalidationTags.Branding = "branding"` và `ForBrandingChange()`, thêm `Branding` vào `IsKnownTag`; phía web thêm `branding` vào `STATIC_TAGS` (`apps/web/src/lib/revalidation.ts`) trong cùng Unit.
- Theme: `packages/design-tokens/src/tokens.ts` giữ bảng `colors` hiện có làm theme `claude`; thêm `themes` (ocean, forest, violet, slate) cùng `ThemeId`; `css.ts` sinh thêm khối `:root[data-theme='<id>']` cho hai chế độ (theme `claude` không cần thuộc tính nên CSS hiện có không đổi); web đặt `data-theme` trên `<html>` ở `app/layout.tsx` (đã `force-dynamic`), admin đặt trên `<html>` bằng `ThemeProvider`.
- Web đọc C11 bằng hàm riêng (`lib/api/branding.ts`), không dùng `apiFetch`: `fetch` của Next.js với `next: { tags: ['branding','profile'], revalidate: SAFE_REVALIDATE_SECONDS }`, `AbortSignal.timeout(1000)`, không thử lại, không bộ ngắt mạch; mọi lỗi rơi về mặc định ở lớp ngoài (D-P3, D-R1, D-R2); cảnh báo mặc định giới hạn một dòng mỗi phút (D-O3).
- Admin: màn hình A7 theo mockups S1–S6 và `frontend-components.md`; hook đọc công khai dùng `fetch(..., { credentials: 'omit' })`, thời hạn 1,5 giây, kiểm tra kiểu nội dung JSON; ô "Tên site" nằm trong nhóm "Tên site và bản quyền" ([Q4] của Functional Design).
- Tên thư mục test riêng (`Branding`, `branding`, `u11-site-branding`) để lọc đúng Unit.
- AI không chạy test hay `verify.ps1`: ở các điểm đánh dấu "DỪNG" trong kế hoạch, AI đưa lệnh PowerShell, kết thúc lượt, chủ dự án chạy rồi AI đọc report (quy ước của chủ dự án).

## Các bước thực hiện

- [ ] **Step 1** – Kiểm tra bộ chạy test hiện có (xUnit, Testcontainers, Vitest, Playwright; Docker đang chạy) và ghi lệnh theo Unit vào `unit-test-instructions.md`; không thêm gói mới. Thêm hằng cho Branding: `ThemeIds` (claude, ocean, forest, violet, slate; C13), `LogoDisplayModes` (besideName, replacesName), `BrandingLimits` (tên 120, bản quyền 500, cạnh favicon tối thiểu 256).
- [ ] **Step 2** – Dữ liệu và mô hình: bảng `site_settings` (entity `SiteSettings`, BR21.1): `id` (khóa chính cố định, ràng buộc kiểm tra để chỉ một bản ghi), `version` (≥ 1, mặc định 1), `site_name` (≤ 120, null được), `copyright_text` (≤ 500, null được), `logo_display_mode` (`besideName` hoặc `replacesName`), `public_theme_id` và `admin_theme_id` (một trong năm mã, mặc định `claude`), `shared_logo_media_id`, `shared_logo_dark_media_id`, `public_logo_media_id`, `public_logo_dark_media_id`, `admin_logo_media_id`, `admin_logo_dark_media_id`, `favicon_media_id` (khóa ngoại tới `media_assets`, `ON DELETE RESTRICT`), `updated_at` (interceptor hiện có; mọi cột theo `entities.md`, FR21.1, FR22.1, FR22.2, FR23.1, FR24.2, FR25.1, ADR-U11-002, ADR-U11-003); `media_usages`: nới `ck_media_usages_kind` thêm `sitesettings` và `ck_media_usages_role` thêm `logo`, `favicon` (FR22.5, ADR-U11-006). Migration `AddSiteSettings` chỉ cộng thêm, tương thích ngược để image trước vẫn chạy (NFR25.1), có kiểm tra trước và sau; `Down` chỉ trả ràng buộc cũ khi không còn dòng dùng giá trị mới.
- [ ] **Step 3** – Test dữ liệu (Testcontainers, `Branding/Persistence`): migration chạy trên schema hiện có kèm dữ liệu U5 và U6, bảng và khóa ngoại đúng, không tạo được bản ghi thứ hai, ràng buộc giá trị theme và kiểu hiển thị, `updated_at` do interceptor đặt, xóa ảnh đang được `site_settings` tham chiếu bị chặn, image trước đọc được schema mới.
- [ ] **Step 4** – Domain: `SiteSettings` (khóa phiên bản BR21.1, mặc định BR21.5, thay cả bản), `BrandingRules`: kiểm tra theme (BR24.1), kiểu hiển thị (BR22.4), bản tối cần bản sáng (BR22.3), bỏ khoảng trắng hai đầu và độ dài theo ký tự Unicode (BR25.3), ký tự điều khiển và xuống dòng (BR25.4), chỗ chèn: mẫu một cặp ngoặc không lồng, chỉ `{year}` và `{name}`, ca biên `{}`, `{ year }`, `{Year}`, `{{year}}`, `{year` (BR25.1), thay một lượt `{year}` và `{name}` (BR25.2), phân giải tên site dự phòng (BR21.4), chọn logo theo site và chế độ sáng tối (BR22.1, BR22.2), quy tắc favicon vuông và ≥ 256 px (BR23.1). Thêm `sitesettings`, `logo`, `favicon` vào `MediaUsageKinds` và `MediaUsageRoles`.
- [ ] **Step 5** – Test Domain (xUnit, `Branding/Domain`): từng nhánh quy tắc ở Step 4, gồm ranh giới 120 và 500, bảng ca biên chỗ chèn dùng chung (lưu thành một tệp dữ liệu `contracts/branding/placeholder-cases.json` để Vitest ở web và admin dùng lại), thay một lượt khi tên chứa `{year}`, logo riêng thắng chung, bản tối rơi về bản sáng, favicon 255 và 256 px.
- [ ] **Step 6** – Repository và hạ tầng (Infrastructure): `BrandingRepository` (đọc bản ghi duy nhất hoặc mặc định version 0, lưu trong giao dịch: tạo ở version 1 khi `If-Match: 0`, tăng một khi đã có, từ chối khi sai phiên bản, hai lần lưu đầu đua nhau thì lần sau xung đột); `MediaUsageRegistrar` đăng ký loại `sitesettings` vai trò `logo` và `favicon` (thay cả tập của từng vai trò trong cùng giao dịch lưu, không đụng dòng của nội dung, BR22.5); `GetDimensionsAsync` (id, đường dẫn công khai, width, height, chữ thay thế vi và en; ảnh không có thì vắng mặt); nhánh `sitesettings` trong `MediaQueries.UsagesOfAsync` và giá trị `sitesettings` của `kind` ở `MediaUsageItem`; cấu hình EF `site_settings`.
- [ ] **Step 7** – Test repository (Testcontainers, `Branding/Persistence`): khóa phiên bản (hai ghi đua nhau, hai lần lưu đầu đua nhau), đăng ký chỗ dùng theo vai trò không xóa dòng của role khác, đổi ảnh hủy đăng ký ảnh cũ nhưng giữ dòng của ảnh còn trường khác dùng, `GetDimensionsAsync` bỏ qua ảnh đã xóa, danh sách chỗ dùng của Media nêu `sitesettings`, ảnh bị xóa giữa lúc kiểm tra và lúc đăng ký cho `media_not_found` (BR22.6).
- [ ] **Step 8** – Application (nghiệp vụ): `BrandingService`: `GetAdminAsync` (dạng thô kèm `MediaRef` có `path`, `width`, `height`), `SaveAsync` (thứ tự kiểm tra: `If-Match`, rồi mọi trường; gom mọi lỗi `invalid_theme`, `invalid_display_mode`, `media_not_found`, `logo_light_required`, `favicon_not_square`, `favicon_too_small`, `too_long`, `unknown_placeholder` kèm `detail`, `invalid_characters`; không lưu gì khi có lỗi; BR21.3), `GetPublicAsync(lang)` (DTO công khai dựng thủ công: giá trị đã quyết, `siteName` đã phân giải, chữ thay thế theo `lang`, không số phiên bản hay mã ảnh riêng; BR21.2, BR21.4); `RevalidationTags.ForBrandingChange()` gọi sau commit và nuốt lỗi (BR21.6); sự kiện Serilog có cấu trúc mỗi lần lưu, không kèm chữ người dùng (D-O1); thêm `ErrorCodes` mới.
- [ ] **Step 9** – Test Application (xUnit, kho giả, `Branding/Application`): mỗi nhánh của `BrandingService`; thứ tự lỗi (phiên bản trước trường); gom nhiều lỗi cùng lúc; mặc định khi chưa có bản ghi; phân giải tên site từ Hồ sơ; DTO công khai không có trường ngoài lược đồ; làm mới lỗi không làm hỏng việc lưu; sự kiện log không chứa chữ tên site hay bản quyền.
- [ ] **Step 10** – API: module endpoint công khai `GET /api/public/branding?lang=` (`public-read`, `Cache-Control: public, max-age=60`, `lang` lạ dùng `en`) và module admin `GET` và `PUT /api/admin/branding` (RequireAdmin, `If-Match`, `409` kèm `current`, `422` có `errors[]`, `413`); đăng ký trong `Program.cs`; cập nhật hợp đồng bằng `scripts/update-contract.ps1` và sinh lại client trong `packages/api-client`.
- [ ] **Step 11** – Test API (tích hợp, `Branding/Api`): từng endpoint với 401, 403 (thiếu `X-Portfolio-Admin` hoặc Origin sai), 409, 413, 422 (mọi mã lỗi), 429 qua proxy tin cậy giả cho đường công khai, `Cache-Control`; phản hồi công khai so khớp lược đồ, không có trường lạ; log không có mật khẩu, mã, phiên, cookie hay chữ người dùng; hợp đồng khớp (`verify.ps1`).
- [ ] **Step 12** – Design tokens và theme: `themes` cho ocean, forest, violet, slate (sáng và tối, mọi token của `colors`), `ThemeId` và `themeIds`, `css.ts` sinh khối `:root[data-theme]` (OQ-U11-4: bảng màu cụ thể đo tương phản ngay trong test), chạy `pnpm run build:css` để cập nhật `css/tokens.css`; theme `claude` sinh đúng CSS hiện có (BR24.1). Mọi cặp chữ và nền của mỗi theme đạt ≥ 4,5:1 cho chữ thường và ≥ 3:1 cho chữ lớn và thành phần giao diện, hai chế độ (BR24.3, NFR21.3).
- [ ] **Step 13** – Test design-tokens (Vitest, `packages/design-tokens/src/__tests__/u11-site-branding`): kiểm tra tương phản tự động cho mọi cặp token của năm theme × hai chế độ (nằm trong `pnpm -r test:coverage` nên `verify.ps1` chạy), CSS sinh ra khớp tệp trong repo, theme `claude` không đổi so với bản trước, danh sách `themeIds` khớp enum backend (đọc từ hợp đồng).
- [ ] **Step 14** – Web: `lib/api/branding.ts` (hàm đọc riêng D-P3, kiểm tra lược đồ, mặc định, cảnh báo giới hạn một dòng mỗi phút), `app/layout.tsx` đặt `data-theme` trên `<html>` và khai báo favicon (ảnh vuông của Media hoặc `icon.svg`), `SiteHeader`/`DockNav` hiện logo theo BR22.1, BR22.2, BR22.4 (cạnh tên, thay tên, chữ thay thế, ảnh lỗi tải thì hiện tên, `width` và `height`), `SiteFooter` hiện bản quyền thay `{year}` và `{name}` một lượt (BR25.2), `siteNameOf` dùng tên đã phân giải, thêm `branding` vào `STATIC_TAGS`, chuỗi vi và en, CSS cho logo.
- [ ] **Step 15** – Test web (Vitest, `src/__tests__/u11-site-branding`): hàm đọc (thành công, hết hạn 1 giây, 5xx, không phải JSON, sai lược đồ, không thử lại), mặc định không lưu dưới thẻ, theme đặt trên `<html>`, header ba kiểu, footer thay chỗ chèn và thoát ký tự (chuỗi tấn công hiển thị nguyên chữ), favicon, `STATIC_TAGS` có `branding`, bảng ca biên chỗ chèn, giới hạn cảnh báo một dòng mỗi phút.
- [ ] **Step 16** – Admin: route `/branding` (A7) và mục "Cài đặt giao diện" trong `Sidebar`; `brandingApi.ts` (`ApiResult<T>`, `If-Match`), `BrandingSettingsPage` với `LogoGroup`, `FaviconGroup` (kiểm tra vuông và ≥ 256 px ở trình duyệt), `ThemeGroup` (thẻ chọn bằng nhóm radio, không chỉ bằng màu), `TextGroup` ("Tên site và bản quyền", kiểm tra chỗ chèn bằng cùng bảng ca biên), `PreviewPane`, `ImagePicker` dùng lại `MediaPickerDialog`, hộp xác nhận khôi phục từng nhóm và rời trang, `ConflictDialog` chỉ thông báo ([Q5]); `useBranding` đọc công khai (`credentials: 'omit'`, 1,5 giây, kiểm tra JSON) cho `SidebarBrand`, `SidebarFooter` và `LoginBrand` (trang đăng nhập hiện mặc định ngay), `ThemeProvider` đặt `data-theme` của Admin; thông báo chặn xóa ảnh ở trang Media nêu "Cài đặt giao diện" và vai trò; chuỗi vi và en cùng khóa; `data-testid` cho phần tử tương tác (BR26.x, BR27.x, NFR24).
- [ ] **Step 17** – Test admin (Vitest, MSW, `src/__tests__/branding`): tải, lỗi và thử lại, soạn từng nhóm, xem trước, khôi phục một nhóm chỉ có hiệu lực khi lưu, lưu một lần chống bấm đúp, `422` đánh dấu trường và đưa tiêu điểm, `409` hộp xung đột và hai lựa chọn, cảnh báo rời trang, favicon sai kích thước, bản tối thiếu bản sáng, `{...}` lạ, thanh bên và trang đăng nhập (mặc định khi lỗi, quá hạn, nhận HTML, đọc lại sau lưu), i18n vi và en, cập nhật test sidebar và `fakeMedia` bị ảnh hưởng.
- [ ] **Step 18** – Cấu hình môi trường và triển khai: `deploy/README.md` (hàng 4 của bảng route thành `^/api/(admin\|public/(media\|branding))/`, ghi biểu thức cũ, checklist deploy theo thứ tự ghi ở Infrastructure Design gồm bước kiểm tra và hoàn tác route 4, hai tìm kiếm Seq kèm truy vấn); `deploy/lighthouse/run.mjs`, `scripts/lighthouse.ps1` và `.github/workflows/test.yml` lặp theo 5 theme × 2 chế độ (đặt theme trong stack e2e qua API admin seed); kiểm tra `docker-compose.e2e.yml` không cần đổi; không thêm port, bí mật hay thay đổi tài nguyên.
- [ ] **Step 19** – Test hợp đồng tập thẻ: test khẳng định `STATIC_TAGS` của web và `RevalidationTags` của API cùng chứa `branding` (NFR22.13), đặt ở job backend và web theo bộ lọc đường dẫn của hai tệp, thêm đường dẫn vào bộ lọc của `ci.yml` nếu cần.
- [ ] **Step 20** – E2E Playwright (`scripts/e2e.ps1`, cần Docker): `admin-u11-branding.spec.ts` (đặt logo, favicon, theme, tên site, bản quyền; xem trước; khôi phục nhóm; hai tab gây xung đột; chặn xóa ảnh đang dùng; chuỗi tấn công; bàn phím và axe cho A7 và trang đăng nhập), `web-u11-branding.spec.ts` (giá trị mới hiện trong ≤ 10 giây, theme trong HTML đầu tiên không nháy, mặc định khi ngắt API cài đặt và trang kế tiếp trả đúng theme khi API trở lại, logo không xê dịch bố cục, axe và Lighthouse trên ma trận 5 theme × 2 chế độ), `admin-u11-login-brand.spec.ts` (logo, theme, bản quyền ở trang đăng nhập; mặc định khi API cài đặt lỗi; đăng nhập không bị chặn); cập nhật các spec admin và web bị ảnh hưởng.
- [ ] **Step 21** – Tài liệu và truy vết: `source-manifest.json`, `code-summary.md` (gồm ghi chú: ô "Tên site" ngoài mockup S1; mẫu bản quyền mặc định khác gợi ý "All rights reserved." của mockup; việc của chủ dự án với route 4 của Tunnel; phản hồi 200 không phải JSON bị cache tối đa 60 giây), `traceability.json`; **DỪNG** và đưa lệnh `pwsh -File scripts/verify.ps1` cho chủ dự án tự chạy (cần Docker đang chạy), rồi đọc report họ để lại; lỗi thì sửa và lặp lại đến khi xanh. AI không tự chạy verify.

**Loop-back 1 của Build and Test (2026-12-18):** build và test xanh nhưng 22 mục tiêu chất lượng chưa có bằng chứng. Các Step 22 đến 25 chỉ thêm test (không đổi hành vi sản phẩm) cho các mục thiếu bằng chứng; chúng giữ nguyên Step 1 đến 21 đã xong.

- [x] **Step 22** – Test backend bổ sung (xUnit và Testcontainers, `Branding`): NFR2.11 (làm mới thành công ghi mức thông tin kèm số lần thử, thẻ `branding`); NFR22.12 (lưu cài đặt chạy đồng thời với đăng ký và xóa ảnh của Media: không bế tắc, không dòng chỗ dùng mồ côi hay thiếu); NFR22.15 (từ chối 409, 413, 422 ghi mức thông tin kèm mã lỗi và `field`, 429 của đọc công khai ghi riêng kèm số đếm và không có `field`; không ghi giá trị nhập); NFR23.13 (sự kiện lưu có version trước và sau, thời gian xử lý, nhóm đã đổi, không có chữ tên site hay bản quyền); NFR23.5 (ảnh SVG hoặc không phải ảnh raster hợp lệ bị từ chối như `media_not_found` hoặc lỗi trường tương ứng, không gọi ra ngoài); NFR23.10 và NFR23.14 (quét log của một lượt lưu lỗi và thành công không có mã TOTP, mã khôi phục, mật khẩu, mã phiên, cookie); NFR23.11 (mọi lỗi của C12 trả `application/problem+json` kèm `traceId`); NFR25.2 (sau Down-migration, đọc công khai của bản trước trả giao diện trước U11 và ảnh đang dùng vẫn không xóa được trước khi Down). Mã sản phẩm không đổi trừ khi một test lộ ra lỗi thật; khi đó ghi vào `memory.md` và sửa.
- [x] **Step 23** – Test web và admin bổ sung (Vitest): NFR22.10 và NFR22.1 (đọc lỗi cho mặc định, lần đọc thành công kế tiếp thay được mặc định và lần đọc lỗi không lưu cache dưới thẻ `branding`; khẳng định kiểu `no-store` hoặc không cache cho kết quả lỗi, và thời hạn chờ 1 giây bằng `AbortSignal` thật với đồng hồ giả); NFR24.2 (lỗi giao diện của A7 không gửi chữ đang soạn ra ngoài, kể cả `console` và báo lỗi). Dùng `src/__tests__/u11-site-branding` và `src/__tests__/branding`.
- [x] **Step 24** – E2E Playwright bổ sung: NFR24.1 (A7 ở khung nhìn 360 px: không cuộn ngang, mọi điều khiển dùng được bằng bàn phím, axe không lỗi nghiêm trọng); NFR22.15 và NFR23.10 (E2E quét log của api sau luồng lưu: không có mã TOTP, mã khôi phục, mật khẩu, mã phiên, cookie hay chữ tên site và bản quyền). Thêm vào `admin-u11-branding.spec.ts`.
- [ ] **Step 25** – Cập nhật `unit-test-instructions.md`, `source-manifest.json`, `code-summary.md` và `traceability.json`; **DỪNG** và đưa lệnh `pwsh -File scripts/verify.ps1` và `pwsh -File scripts/e2e.ps1` cho chủ dự án tự chạy, rồi đọc report. Sau khi xanh, chủ dự án chạy `pwsh -File scripts/lighthouse.ps1` (ma trận 5 theme × 2 chế độ) để lấy số đo cho NFR21.1, NFR21.2 và NFR24.1. p95 (NFR22.3, NFR22.4, NFR22.6) thuộc performance-validation, NFR22.16 và NFR22.17 thuộc observability-setup, NFR22.13 và NFR5.4 thuộc các giai đoạn sau; không đổi trong Unit này.

Trong mỗi tầng: cài đặt trước, rồi viết test của tầng đó; việc chạy test do chủ dự án làm. Sau Step 3, 5, 7, 9, 11, 13, 15, 17 và 20 AI **DỪNG**, đưa lệnh theo Unit tương ứng trong `unit-test-instructions.md`, kết thúc lượt và chờ chủ dự án chạy rồi báo xong; AI đọc kết quả và sửa lỗi nếu có trước khi sang tầng kế tiếp.

## Truy vết yêu cầu tới bước

| Yêu cầu | Bước |
|---|---|
| FR21.1, FR21.5 (cài đặt duy nhất, khóa phiên bản) | 2–11, 16, 17, 20 |
| FR21.2, FR21.3 (quyền, mặc định) | 4–11, 14–17, 20 |
| FR21.4 (hiện ≤ 10 giây) | 8–11, 14, 15, 19, 20 |
| FR22.1–FR22.7 (logo) | 2–11, 14–17, 20 |
| FR23.1–FR23.3 (favicon) | 2–11, 14–17, 20 |
| FR24.1–FR24.6 (theme) | 12–15, 16, 17, 20 |
| FR25.1–FR25.5 (bản quyền) | 4–11, 14–17, 20 |
| FR26.1–FR26.6 (màn hình A7) | 16, 17, 20 |
| FR27.1, FR27.2 (trang đăng nhập) | 16, 17, 20 |
| NFR21 (chất lượng với mọi theme) | 12, 13, 18, 20 |
| NFR22 (suy giảm êm) | 14–17, 20 |
| NFR23 (bảo mật) | 8–11, 14–17, 20 |
| NFR24 (trợ năng A7) | 16, 17, 20 |
| NFR25 (triển khai, kiểm thử) | 2, 3, 10, 11, 18, 19, 21 |

## Assumptions

- Mọi bảng, cột và ràng buộc ở Step 2 đã có trong `entities.md` và `rules.md`; không có phần tử dữ liệu nào ngoài các yêu cầu đã duyệt.
- Mã lỗi `unknown_placeholder`, `invalid_characters` và trường `detail` của `errors[]` là phần cộng thêm tương thích ngược của C12 đã nêu ở Functional Design.
- Bảng màu bốn theme mới (OQ-U11-4) do AI đề xuất ngay ở Step 12 và được bảo vệ bằng kiểm tra tương phản; chủ dự án xem và chỉnh bằng cách nhận xét sau khi `verify.ps1` xanh.
- Tên site chỉ áp cho logo chữ, chữ thay thế, bản quyền ở header, footer, thanh bên và trang đăng nhập; `<title>`, nhãn Home của DockNav và JSON-LD giữ hành vi hiện tại (BR21.4).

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
