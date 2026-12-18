# Kết quả test – U11 site-branding

Do chủ dự án chạy; AI chỉ đọc kết quả.

## Build

| Lệnh | Kết quả |
|---|---|
| `pwsh -File scripts/verify.ps1` (qua `aidlc engine bolt checkpoint --action verify`, 2026-12-18 14:37–14:49 UTC) | Thành công, mã thoát 0, dòng cuối `verify passed` |

Một lần chạy trước đó của cùng lệnh (14:21–14:33 UTC) đỏ ở bước `backend tests`: 1 test `CvApiTests.A_receiver_that_fails_does_not_touch_the_download_and_is_only_logged` (nhận 500, kỳ vọng 200). Test này thuộc U5/U6, không thuộc U11; chạy riêng `CvApiTests` cho 18/18 pass và lần verify sau xanh hoàn toàn, nên coi là flaky khi máy tải nặng.

## Test

| Lệnh | Tổng | Pass | Fail | Bỏ qua |
|---|---|---|---|---|
| Backend trong `verify.ps1` (unit + tích hợp, lần chạy 2026-12-17) | 1449 | 1449 | 0 | 0 |
| Unit backend trong lần chạy 2026-12-18 | 844 | 844 | 0 | 0 |
| `pwsh -File scripts/e2e.ps1` (2026-12-17) | 162 | 162 | 0 | 0 |
| Test script PowerShell và Node trong `verify.ps1` | 48 + 43 + 12 + 37 + node (39, 5, 12) | tất cả | 0 | 1 (liên kết tượng trưng, chỉ chạy trên Linux) |
| Vitest design-tokens | 275 | 275 | 0 | 0 |
| Vitest web `u11-site-branding` | 91 | 91 | 0 | 0 |
| Vitest admin (branding, shell, media, theme, auth) | 198 | 198 | 0 | 0 |

Test `auth/recheck` của admin từng đỏ một lần do thời gian và pass khi chạy lại.

## Độ phủ (`verify.ps1`, 2026-12-18)

| Phạm vi | Thực tế | Sàn | Kết quả |
|---|---|---|---|
| Backend | 94,64% (9862/10420) | 80% | ok |
| Backend đăng nhập | 94,93% (1966/2071) | 90% | ok |
| Web | 97,95% (1290/1317) | 80% | ok |
| Admin | 90,91% (3042/3346) | 80% | ok |

Lệnh đo: `scripts/checks/coverage.ps1` trong `verify.ps1`, mã thoát 0 cho cả bốn dòng.

## Bundle

Web mỗi trang ≤ 142,9 KB (giới hạn 150 KB), admin 163,5 KB (giới hạn 250 KB).

## Lỗi đã sửa trong lúc kiểm chứng

Không còn lỗi mở. Đã sửa: `ThemeCardList` đọc sai cấu trúc palette; comment của `branding.ts` chứa từ bị test cấm; test `credentials` của `brand-marks`; CS8631 trong `BrandingApiTests`; biến Lighthouse thiếu trong `compose-rules.ps1`; nhãn aria của `ImagePicker` và nhóm khôi phục (axe); trả focus sau khi đóng bộ chọn ảnh; import thừa `GROUPS`; hai test của Unit trước (`ContentSchemaTests` thêm bảng `site_settings`, `MediaRepositoryTests` 5 → 6 câu lệnh); Prettier hai file.

## Mục tiêu chưa có bằng chứng

22 mục tiêu `Unverified` được liệt kê trong `build-and-test-summary.md` (Target Verification Matrix). Chưa chạy: Lighthouse ma trận 5 × 2 (`scripts/lighthouse.ps1`) và `test.yml`.

## Loop-Back Log

### Loop-back 1 — 2026-12-18T15:30:00Z

- **Diagnosis:** build và test xanh, nhưng 22 mục tiêu `Unverified`. Phần lớn là mục tiêu có test chỉ kiểm một nửa hoặc chưa có test.
- **Root-cause stage:** code-generation, Unit u11-site-branding (thiếu test; mã sản phẩm không đổi).
- **Planned fix:** thêm test cho NFR22.10 (lỗi rồi thành công thay được mặc định, không cache dưới thẻ `branding`), NFR22.1 (phần không cache), NFR22.12 (lưu song song với thao tác Media), NFR22.15 và NFR23.13 (log có `field`, 413, 429 riêng, version trước và sau, thời gian xử lý), NFR23.5 (từ chối SVG), NFR23.10 (quét log không có mã TOTP, mã khôi phục), NFR23.11 (`application/problem+json`), NFR24.1 (A7 ở 360 px), NFR24.2, NFR25.2 (giao diện về mặc định sau rollback), NFR2.11 (mức thông tin khi làm mới thành công). Sau đó chủ dự án chạy `pwsh -File scripts/lighthouse.ps1` cho NFR21.1, NFR21.2, NFR24.1. p95 (NFR22.3, NFR22.4, NFR22.6), NFR22.16 và NFR22.17 (observability-setup), NFR22.13 và NFR5.4 giữ cho giai đoạn sau.
- **Estimated impact:** effort trung bình (một lượt Code Generation, Plan Approval lại, chạy lại `verify.ps1`); financial cost 0; risk thấp.
