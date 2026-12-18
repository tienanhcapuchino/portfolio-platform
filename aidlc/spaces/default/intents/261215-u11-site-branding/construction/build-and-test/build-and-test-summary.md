# Tóm tắt Build and Test – U11 site-branding

## Trạng thái build và điều kiện

- Build: thành công (`pwsh -File scripts/verify.ps1`, mã thoát 0, chủ dự án chạy 2026-12-18; bằng chứng của checkpoint skeleton `98bfd618…` đỏ 1 test không thuộc U11, bằng chứng `4b54b145-5f52-4aad-b500-21692933e6ca` xanh).
- Điều kiện: Docker đang chạy, Git Bash trong PATH (xem `build-instructions.md`).

## Loại test đã có

| Loại | Có | Ghi chú |
|---|---|---|
| Unit (xUnit, Vitest) | Có | `Branding` backend, `branding` admin, `u11-site-branding` web và design-tokens |
| Tích hợp (PostgreSQL thật) | Có | `integration-test-instructions.md` |
| E2E trình duyệt thật (Playwright, axe) | Có | 162/162 pass (2026-12-17), gồm ba spec U11 |
| Hợp đồng API | Có | bước `api contract` của `verify.ps1` |
| Lighthouse ma trận 5 × 2 | Mã có, chưa có số đo | chạy bằng `scripts/lighthouse.ps1` hoặc `test.yml` |
| Hiệu năng (p95), bảo mật (SAST/DAST) | Không tạo file riêng | chiến lược Standard; p95 xem ma trận |

## Độ phủ (từ `verify.ps1`, 2026-12-18)

| Phạm vi | Thực tế | Sàn |
|---|---|---|
| Backend | 94,64% (9862/10420) | 80% |
| Backend đăng nhập | 94,93% (1966/2071) | 90% |
| Web | 97,95% (1290/1317) | 80% |
| Admin | 90,91% (3042/3346) | 80% |

Sàn áp cho toàn dự án; không có số riêng cho mã U11. Bundle: web ≤ 142,9 KB mỗi trang (≤ 150 KB), admin 163,5 KB (≤ 250 KB).

## Target Verification Matrix

Nguồn: `construction/u11-site-branding/nfr-requirements/*.md`. Bằng chứng theo thứ tự: bước `verify.ps1` xanh (V), E2E 162/162 (E), tên test trong mã. "Owning Stage" là giai đoạn nắm mục tiêu khi Build and Test không đo được tại đây.

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR2.7 | performance-requirements.md | Giá trị mới hiện ở public ≤ 10 giây sau khi lưu | Test bấm giờ `< 10_000` pass | E: `web-u11-branding.spec.ts` "a new look shows within 10 seconds…" | build-and-test | Met |
| NFR2.8 | performance-requirements.md | Cache dữ liệu web ≤ 5 phút | Hằng số 60 s ≤ 300 s | V: `branding-read.test.ts` "keeps the lifetime… under five minutes" | build-and-test | Met |
| NFR2.9 | reliability-requirements.md | Làm mới thử 3 lần; lưu vẫn thành công khi site không trả lời | Pass | V: `RevalidationNotifierTests` (3 lần, cảnh báo, không ném), `BrandingServiceTests` "A_failure_to_tell_the_site_does_not_fail_the_save" | build-and-test | Met |
| NFR2.10 | reliability-requirements.md | Mất tín hiệu: tự đúng ≤ 5 phút | Suy ra từ NFR2.8; không có test chạy lại API giữa lúc lưu | V: như NFR2.8 | build-and-test | Met |
| NFR2.11 | observability-requirements.md | Cảnh báo kèm thẻ khi hết 3 lần; mức thông tin kèm số lần thử khi thành công | Cảnh báo pass; mức thông tin khi thành công chưa có test | V: `RevalidationNotifierTests` "After_three_failures_one_warning…" | build-and-test | Unverified |
| NFR2.12 | performance-requirements.md | Trang đăng nhập admin tươi ≤ 60 s | Header `public, max-age=60` pass; hết hạn trình duyệt không đo | V: `BrandingApiTests`, `brand-marks.test.tsx` | build-and-test | Met |
| NFR5.3 | performance-requirements.md | Coverage ≥ 80% | 94,64% / 97,95% / 90,91% | V: bước `coverage floor` | build-and-test | Met |
| NFR5.4 | performance-requirements.md | `verify.ps1`, `ci.yml`, `test.yml` xanh | `verify.ps1` xanh; `ci.yml` chạy khi có PR; `test.yml` chưa chạy | V: exit 0; `test.yml` chưa chạy | ci-pipeline | Unverified |
| NFR21.1 | performance-requirements.md | 5 theme × 2 chế độ: Lighthouse Performance và Accessibility ≥ 95; không lỗi axe nghiêm trọng | axe pass; Lighthouse chưa đo | E: `web-u11-branding.spec.ts` "every theme… no serious accessibility problem"; `lighthouse.test.mjs` 12/12 (hàm ma trận) | build-and-test | Unverified |
| NFR21.2 | performance-requirements.md | CLS không tăng so với trước U11 | CLS < 0,1 tuyệt đối pass; chưa so sánh với số đo trước U11 | E: "the logo does not move the page when it arrives" | build-and-test | Unverified |
| NFR21.3 | performance-requirements.md | Tương phản ≥ 4,5:1 chữ thường, ≥ 3:1 chữ lớn, mọi theme và chế độ | Pass | V: `themes.test.ts` (`contrastRatio` mọi cặp) | build-and-test | Met |
| NFR21.4 | performance-requirements.md | Bundle trong giới hạn | web ≤ 142,9 KB; admin 163,5 KB | V: bước `bundle size` | build-and-test | Met |
| NFR22.1 | performance-requirements.md | Web chờ 1 giây; quá hạn dùng mặc định, không cache dưới thẻ | Thời hạn 1000 ms pass (mô phỏng TimeoutError); phần không cache chưa có test | V: `branding-read.test.ts` | build-and-test | Unverified |
| NFR22.2 | performance-requirements.md | Đăng nhập admin hiện ngay, chờ 1,5 s | Pass | V: `brand-marks.test.tsx`; E: `admin-u11-login-brand.spec.ts` | build-and-test | Met |
| NFR22.3 | performance-requirements.md | `GET /api/public/branding` p95 ≤ 50 ms | Chưa đo (chỉ test chức năng) | `BrandingApiTests` | performance-validation | Unverified |
| NFR22.4 | performance-requirements.md | Lưu cài đặt p95 ≤ 500 ms | Chưa đo (chỉ test chức năng) | `BrandingApiTests` | performance-validation | Unverified |
| NFR22.5 | scalability-requirements.md | Một bản ghi, tối đa 7 logo + 1 favicon | Pass | V: `SiteSettingsSchemaTests` (CHECK id cố định, bảy khóa ngoại) | build-and-test | Met |
| NFR22.6 | scalability-requirements.md | Số lượt chạm DB nhỏ hơn nhiều số lượt xem trang | Chỉ kiểm một lời gọi mỗi lần đọc và cấu hình cache; không đếm lượt chạm DB | V: `branding-read.test.ts` | performance-validation | Unverified |
| NFR22.7 | scalability-requirements.md | Hai tab ghi song song: lần sau nhận 409 | Pass | V: `BrandingApiTests`; E: "two tabs: the second Save meets the conflict box" | build-and-test | Met |
| NFR22.8 | scalability-requirements.md | Năm theme cố định | Pass | V: `themes.test.ts`, `BrandingRulesTests` | build-and-test | Met |
| NFR22.9 | reliability-requirements.md | Cài đặt không đọc được: trang 200 với giao diện mặc định | Pass (mức component/layout) | V: `branding-read.test.ts`, `site-components.test.tsx` | build-and-test | Met |
| NFR22.10 | reliability-requirements.md | Kết quả mặc định do lỗi không lưu cache dưới thẻ; lần đọc thành công kế tiếp thay được | Không có test lỗi rồi thành công | — | build-and-test | Unverified |
| NFR22.11 | reliability-requirements.md | Trang đăng nhập admin dùng mặc định khi đọc lỗi/HTML | Pass | V: `brand-marks.test.tsx`; E: `admin-u11-login-brand.spec.ts` | build-and-test | Met |
| NFR22.12 | reliability-requirements.md | Lưu và đăng ký ảnh cùng giao dịch, không bế tắc với Media | Test tuần tự pass; không có test chạy đồng thời với Media | V: `BrandingRepositoryTests` | build-and-test | Unverified |
| NFR22.13 | reliability-requirements.md | Tập thẻ hai phía khớp; route Tunnel mở rộng trước deploy | Tập thẻ pass; route Tunnel là checklist deploy | V: `RevalidationTagContractTests`, `tag-contract.test.ts` | deployment-execution | Unverified |
| NFR22.14 | observability-requirements.md | Web cảnh báo khi dùng mặc định, không ghi nội dung phản hồi | Pass | V: `branding-read.test.ts` | build-and-test | Met |
| NFR22.15 | observability-requirements.md | Log 409/413/422 kèm mã lỗi và `field`; 429 riêng kèm số đếm | Chỉ kiểm kết quả Ok/VersionConflict/Invalid; chưa kiểm `field`, 413, 429 riêng | V: `BrandingServiceTests` | build-and-test | Unverified |
| NFR22.16 | observability-requirements.md | Số liệu sức khỏe (thời gian xử lý, số đếm làm mới thất bại) | Không có kiểm tự động | — | observability-setup | Unverified |
| NFR22.17 | observability-requirements.md | Ngưỡng cảnh báo | Tài liệu runbook, không có kiểm tự động | — | observability-setup | Unverified |
| NFR23.1 | security-requirements.md | `Cache-Control: public, max-age=60` | Pass | V: `BrandingApiTests` | build-and-test | Met |
| NFR23.2 | security-requirements.md | Admin: thiếu quyền 401; thiếu header hoặc Origin sai 403 | Pass | V: `BrandingApiTests` | build-and-test | Met |
| NFR23.3 | security-requirements.md | Public chỉ trả trường hiển thị | Pass | V: `BrandingApiTests`, `BrandingServiceTests` | build-and-test | Met |
| NFR23.4 | security-requirements.md | Tên site và bản quyền là văn bản thuần ở cả hai site | Admin có Playwright; web chỉ có Vitest DOM | V: `BrandingRulesTests`, `copyright-cases`, `site-components.test.tsx`; E: `admin-u11-branding.spec.ts` | build-and-test | Met |
| NFR23.5 | security-requirements.md | Ảnh chỉ lấy từ Media bằng mã ảnh; không URL ngoài, không SVG | Mã ảnh lạ bị từ chối pass; không có test riêng cho SVG | V: `BrandingRulesTests` | build-and-test | Unverified |
| NFR23.6 | security-requirements.md | CSP không đổi, không thêm nguồn ảnh ngoài | Không có test "không đổi"; file CSP không bị sửa, test CSP cũ xanh, E2E không vi phạm CSP | V: `headers.test.ts`, `container-files.test.ts`; E: `watchPolicyViolations` | build-and-test | Met |
| NFR23.7 | security-requirements.md | Theme lạ bị từ chối 422 `invalid_theme` | Pass | V: `BrandingRulesTests`, `BrandingApiTests`, `branding-read.test.ts` | build-and-test | Met |
| NFR23.8 | security-requirements.md | Giới hạn tốc độ của endpoint public | Pass với hạn mức giả = 2 | V: `BrandingApiTests` "…draws from the counter of the other public reads…" | build-and-test | Met |
| NFR23.9 | security-requirements.md | `If-Match` bắt buộc; bấm đúp không lưu hai lần | Pass | V: `BrandingApiTests`; `settings-page.test.tsx` | build-and-test | Met |
| NFR23.10 | security-requirements.md | Log không có bí mật hay nội dung bản quyền; quét log E2E | Quét log ở test tích hợp pass; không có quét log trong E2E, không quét mã TOTP và mã khôi phục | V: `BrandingApiTests` "The_log_never_holds…" | build-and-test | Unverified |
| NFR23.11 | security-requirements.md | Lỗi dùng `application/problem+json` | Mã lỗi và `code` pass; chưa kiểm content-type | V: `BrandingApiTests` | build-and-test | Unverified |
| NFR23.12 | security-requirements.md | `fetch` public của admin dùng `credentials: 'omit'` | Pass | V: `brand-marks.test.tsx` | build-and-test | Met |
| NFR23.13 | observability-requirements.md | Sự kiện lưu có cấu trúc: thao tác, version trước/sau, kết quả, thời gian xử lý, nhóm đã đổi | Kết quả và nhóm pass; chưa kiểm version và thời gian xử lý | V: `BrandingServiceTests` | build-and-test | Unverified |
| NFR23.14 | observability-requirements.md | Log không bí mật, kể cả đường lỗi | Như NFR23.10 | V: `BrandingApiTests` | build-and-test | Unverified |
| NFR24.1 | performance-requirements.md | A7: bàn phím, nhãn, không chỉ màu, dùng từ 360 px, axe, Lighthouse Accessibility ≥ 95 | Bàn phím và axe pass (1280×800); chưa có 360 px và Lighthouse cho A7 | E: `admin-u11-branding.spec.ts` "keyboard: …" | build-and-test | Unverified |
| NFR24.2 | observability-requirements.md | Lỗi giao diện không gửi chữ đang soạn | Không có kiểm tự động | — | build-and-test | Unverified |
| NFR25.1 | reliability-requirements.md | Migration chỉ cộng thêm; image bản trước chạy đúng trên schema mới | SQL mô phỏng bản trước pass; không chạy image bản trước thật | V: `SiteSettingsSchemaTests` | build-and-test | Met |
| NFR25.2 | reliability-requirements.md | Rollback an toàn; ảnh đang dùng vẫn được bảo vệ | Down-migration và chặn xóa ảnh pass; chưa kiểm "site hiện giao diện trước U11 sau rollback" | V: `SiteSettingsSchemaTests` | build-and-test | Unverified |
| NFR25.3 | reliability-requirements.md | Client OpenAPI không khác biệt ngoài ý muốn | Pass | V: bước `api contract` | build-and-test | Met |

Tổng: 48 mục tiêu, 26 `Met`, 0 `Not Met`, 22 `Unverified`.

## Đánh giá sẵn sàng

- Build-ready: đạt.
- Test-ready: đạt về chức năng (backend 1449/1449, E2E 162/162, `verify.ps1` xanh); chưa đạt về số đo Lighthouse và p95.
- Deployment-ready: chưa; còn các mục `Unverified` ở trên, và route 4 của Tunnel phải mở rộng trước deploy (mục 3.8 của `deploy/README.md`).

## Giới hạn và việc còn lại

- Test trình duyệt thật: E2E chạy Chromium qua Playwright nên các mục E ở trên là bằng chứng trình duyệt thật; mục V chạy trong Node hoặc DOM giả lập (Vitest) là bằng chứng tích hợp, không phải trình duyệt.
- `CvApiTests.A_receiver_that_fails…` đỏ một lần khi máy tải nặng; đã pass khi chạy lại (18/18) và không thuộc U11.
