# Code Summary – u11-site-branding

## Kết quả

Cài đặt giao diện của site (logo chung và riêng cho Public và Admin, bản sáng và tối; favicon; năm theme; tên site; bản quyền) do chủ site đặt trong màn A7. Cả 21 bước của kế hoạch đã được thực hiện. Người dùng chạy test theo quy ước của dự án; kết quả ghi ở mục "Kiểm chứng".

## Đã xây

- **Backend (.NET):** vùng `Branding` mới (Domain `SiteSettings`, `BrandingRules`; Application `BrandingService`; Infrastructure repository và cấu hình EF; Api endpoint C11 công khai và C12 trong admin), migration `AddSiteSettings` (bảng `site_settings`, nới `ck_media_usages_kind` và `ck_media_usages_role`), đăng ký chỗ dùng ảnh (`sitesettings`, vai trò `logo` và `favicon`), `GetDimensionsAsync`, thẻ làm mới `branding`.
- **design-tokens:** bốn theme mới (ocean, forest, violet, slate), mỗi theme sáng và tối; CSS sinh ra có khối `:root[data-theme]`.
- **Web:** hàm đọc riêng (không dùng `apiFetch`), `data-theme` trên `<html>`, logo ở dock, bản quyền ở footer, favicon, thẻ `branding` trong `STATIC_TAGS`.
- **Admin:** màn A7 (`/branding`), mục sidebar, `BrandingProvider`, logo và bản quyền ở sidebar và trang đăng nhập, `data-theme` của Admin.
- **Cấu hình:** `deploy/README.md` (route 4 của Tunnel và checklist deploy, hai tìm kiếm Seq), ma trận Lighthouse 5 theme × 2 chế độ, bộ lọc `ci.yml`, `compose-rules.ps1`.
- **Test:** xUnit đơn vị và tích hợp, Vitest (design-tokens, web, admin), ba spec Playwright.

## Ghi chú cho người duyệt

- Ô "Tên site" nằm trong nhóm "Tên site và bản quyền" (ngoài mockup S1) theo quyết định Q4 của Functional Design.
- Mẫu bản quyền mặc định khác gợi ý "All rights reserved." của mockup.
- Thêm ngoài kế hoạch: cột `created_at` (do `IAuditable`), ba CHECK "logo tối cần logo sáng" (`ck_site_settings_*_logo_light`), trường tùy chọn `detail` trong `FieldError` (cộng thêm tương thích ngược), khóa advisory `pg_advisory_xact_lock` cho lần lưu đầu tiên, tham số `minimum` của `ContentWriteHttp.TryReadVersion` (Branding dùng 0).
- Mã lỗi cấp trường nằm ở `BrandingIssueCodes`, không đưa vào `ErrorCodes.All`.
- `MediaUsageItem.Title` của `sitesettings` mang các vai trò (ví dụ "favicon, logo") vì `MediaUsageItem` chưa có trường vai trò.
- Giới hạn thân PUT giữ 4 KB như kế hoạch; nâng `AdminBodyLimit` nếu thực tế vượt.
- Một phản hồi 200 không phải JSON có thể bị cache tối đa 60 giây (giới hạn đã biết ở NFR Design).
- Lighthouse đo 16 lượt (trang chủ cho 9 cặp theme và chế độ còn lại; bảy trang ở claude sáng) thay vì 70; chế độ tối dùng cờ Chromium; theme được đặt bằng proxy Node trong `run.mjs`. Việc axe theo ma trận nằm ở E2E.
- Hủy rời trang ở A7: chặn bằng `beforeunload` và click liên kết trong app; nút Back của trình duyệt không bị chặn.
- E2E: không test được việc ngắt API cài đặt phía public (web đọc ở server); phía admin đã test bằng `page.route`. Test "logo lỗi tải thì hiện tên" để unit test `DockNav` lo.
- Việc của chủ dự án ở Operation: mở rộng route 4 của Cloudflare Tunnel thành `^/api/(admin|public/(media|branding))/` trước khi chạy `deploy.yml` (checklist trong `deploy/README.md`, mục 3.8); ghi lại biểu thức cũ để hoàn tác.

## Kiểm chứng (do chủ dự án chạy)

- Đã xanh: test đơn vị backend `Branding` và `RevalidationNotifierTests`; test tích hợp backend `Branding`; design-tokens 275 test; web `u11-site-branding` 91 test; admin (branding, shell, media, theme, auth) 198 test; `lighthouse.test.mjs` 12 test; `RevalidationTagContractTests` 2 test; `compose-rules.ps1` (sau khi phân loại hai biến Lighthouse).
- Đã xanh (2026-12-17): `pwsh -File scripts/e2e.ps1` 162/162 test (gồm ba spec U11) và `pwsh -File scripts/verify.ps1` (backend 1449/1449, script, lint, format, typecheck, sàn coverage, bundle).
- Sửa trong lúc kiểm chứng: `ThemeCardList` đọc sai cấu trúc palette; comment của `branding.ts` chứa từ bị test cấm; test `credentials` của `brand-marks` đo sai chỗ; lỗi CS8631 trong `BrandingApiTests`; `LIGHTHOUSE_THEMES` và `LIGHTHOUSE_MODES` thiếu trong `compose-rules.ps1`; nhãn aria của `ImagePicker`/nhóm khôi phục (axe) và trả focus sau khi đóng bộ chọn ảnh; import thừa `GROUPS`; hai test cũ của Unit trước (`ContentSchemaTests` thêm bảng `site_settings`, `MediaRepositoryTests` 5 → 6 câu lệnh); Prettier hai file.
- Lưu ý khi commit: `apps/admin/src/App.tsx` và `.github/workflows/test.yml` từng bị sửa bằng lệnh shell; hãy xem `git diff` của hai file này.

## Loop-back 1 của Build and Test (Step 22 đến 25, 2026-12-18)

Thêm test cho các mục tiêu `Unverified`; chưa chạy (chủ dự án chạy `verify.ps1` và `e2e.ps1`).

- **Đổi mã sản phẩm (chỉ ghi log, không đổi hành vi, ghi ở `memory.md` mục Deviations):** `BrandingService.Finish` nay ghi `VersionBefore`, `VersionAfter`, `Groups`, `Errors` (dạng `field:code`, không có `detail` và không có chữ người dùng) và `DurationMs` (NFR23.13, NFR22.15); `HttpRevalidationNotifier` ghi mức thông tin kèm thẻ và số lần thử khi thành công, và cảnh báo nay kèm thẻ (NFR2.11).
- **Test mới theo NFR:** NFR2.11, NFR23.13 (đơn vị); NFR22.12, NFR25.2 (tích hợp, Testcontainers); NFR22.15, NFR23.5, NFR23.10, NFR23.11, NFR23.14 (tích hợp API); NFR22.10, NFR22.1 (web); NFR24.2 (admin); NFR24.1 mức 360 px, NFR22.15 và NFR23.10 qua Seq (E2E).
- **Không phủ được bằng test tự động ở Unit này:** đếm số 429 (NFR22.15 "kèm số đếm": mã hiện chỉ ghi dòng tóm tắt 429 mức cảnh báo, không có bộ đếm riêng); mức Information cho 413 (mã dùng chung của nhóm admin ghi mức cảnh báo kèm `EventCode=body_too_large`); việc Next.js không lưu cache phản hồi lỗi (thuộc Next.js; test khẳng định phần của mã: lỗi quy về `null` ngoài `fetch`); Lighthouse A7 (NFR24.1) và số đo Lighthouse (NFR21.1, NFR21.2) do chủ dự án chạy `scripts/lighthouse.ps1`; NFR23.5 "không gọi ra ngoài" chỉ được chứng minh gián tiếp (chỉ nhận mã ảnh, địa chỉ web bị từ chối hoặc bị bỏ qua, SVG bị chặn ở Media: `MediaApiTests`).

## Quy trình

- Hai lần developer agent dùng shell để ghi file (`node -e` sửa `apps/admin/src/App.tsx`; `sed -i` sửa `.github/workflows/test.yml`); kết quả đã được đọc lại, chủ dự án nên xem `git diff` hai file này.
- Chưa có commit nào của U11; chủ dự án commit sau checkpoint.
