# Ba sửa ở màn hẹp và hình ca NVR ở trang chủ (lô 14, cỡ M, 26/12/2026)

Nhánh: `docs/u15-deploy-record` · Unit: U15 · Trạng thái: đã deploy 27/12/2026

## Hiện trạng

| Chỗ                                      | Code hiện tại                                     | Cần đổi                                          |
| ---------------------------------------- | ------------------------------------------------- | ------------------------------------------------ |
| `#w-cap` (dòng trạng thái tường dụng cụ) | `text-wrap: pretty` (globals.css)                 | `balance`                                        |
| `.rm-s b` (site-v7.css)                  | `nowrap`, giãn chữ ở 320 thì tràn khỏi `.rm-plot` | căn về trong mép khi không vừa                   |
| `.pb-m` (site-v7.css)                    | lưới 2 cột, "~40,000" rộng hơn ô ở 320            | cho ô xuống một cột khi không vừa                |
| CV `.role-body`                          | 72ch (dòng tới 92 ký tự)                          | 68ch                                             |
| Ca NVR (`CaseFigures.tsx`)               | hai con số trong hai thẻ                          | phương án C: lưới 500 ô, 30 ngày, đường tín hiệu |

## Tiêu chí chấp nhận

- [x] AC1: dòng cuối của `#w-cap` có từ 2 từ trở lên ở 320, 360, 390, 430, EN và VI.
- [x] AC2: ở 320 khi giãn chữ (WCAG 1.4.12), Home và trang dự án không cuộn ngang, chữ trong `.pb-m` và `.rm-plot` không tràn.
- [x] AC3: dòng chữ CV ở 1440 không quá 68ch.
- [x] AC4: ca NVR theo đặc tả lô 14: hai thẻ, đúng 500 ô và 30 vạch, không thêm JavaScript, hình có `aria-hidden`, chữ đọc được.

## Task

- [x] 14a, 14b, 14c, 14d (mỗi việc: test đỏ trước, xanh sau).
- [x] Verify, e2e, ảnh chụp ca NVR, so ảnh, chờ chủ dự án duyệt.

## Quyết định

- 26/12: chủ dự án chọn phương án C cho ca NVR (đặc tả trong tin lô 14 là kế hoạch đã duyệt).

- 26/12: chủ dự án soát chữ tiếng Việt: con số 60px/700 xuống 42px/600 (desktop), mô tả line-height 1,6, chú thích 14px; font đúng (không fallback, không đậm giả). "đồng bộ" giữ liền bằng khoảng trắng không ngắt.

- 26/12: soát lần hai (chủ dự án đồng ý gửi): không dòng nào của hình còn một chữ; thẻ "Hiện tại" nền navy cả sáng lẫn tối (khác mockup ở nền sáng); lưới 500 ô tối đa 29rem; bản đồ kinh nghiệm dưới 30rem chỉ ghi số năm đầu và cuối, "PC QC" xuống dưới đường của nó.

## Review

Không đụng xác thực, migration, secret hay hạ tầng.

## Kết quả kiểm chứng (26/12)

- `quick.ps1` xanh 10 bước; `verify.ps1` xanh 13 bước; E2E liên quan (10 spec, `-Isolated`): 128 đạt.
- `web-visual`: 66 đạt, 6 khác (`home-390` sáng/tối EN và VI, `home-1440` sáng/tối VI), đều do dòng trạng thái tường dụng cụ (14a).
- Ảnh ca NVR và ảnh so với mockup: `.verify-tmp/lo14/`.

## Kết quả kiểm chứng sau lần soát hai (26/12, 23:18)

- `quick.ps1` xanh; `verify.ps1` xanh 13 bước; E2E liên quan 141 đạt; `web-visual` 66 đạt, đúng 6 ảnh Home của 14a khác.
- Trên site local: 10 cỡ màn, EN/VI, sáng/tối không có lỗi; tương phản trên thẻ navy từ 5,1:1. Ảnh: `.verify-tmp/lo14/final/`.
- 26/12: chủ dự án duyệt 6 ảnh Home; đã cập nhật, `web-visual` 72/72.

## Để sau deploy

Deploy `cc723c5` ngày 27/12. Hai câu mới của ca camera chưa sửa trong admin lúc ghi.

- 30 vạch mảnh trên điện thoại.
- Lưới 500 ô nhạt ở nền sáng.
- Chữ SVG của mô phỏng PC QC và Factory lố khung khi giãn chữ ở 320.
- Vài chữ lẻ cuối dòng ở ca NVR tiếng Anh khi giãn chữ ở 320.

Cả bốn đã sửa ở [lô 16](261227-lot16-post-deploy.md), deploy 27/12 (`0bf1545`).
