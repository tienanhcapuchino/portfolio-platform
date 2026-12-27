# Sửa nốt lỗi còn sót sau lô 14 và câu footer VI (lô 16, cỡ M, 27/12/2026)

Nhánh: `docs/u15-deploy-record` · Unit: U15 · Trạng thái: đã merge (PR #54) và deploy 27/12/2026

## Hiện trạng

| Chỗ                                              | Code hiện tại                                     | Cần đổi                                                        |
| ------------------------------------------------ | ------------------------------------------------- | -------------------------------------------------------------- |
| Ca NVR dưới 416px (`globals.css`, `.nv-sources`) | 30 vạch PostgreSQL dày 2,9 tới 4,1px              | mỗi vạch ít nhất 6px, giữ 30 vạch và nghĩa "29 of 30 in place" |
| Lưới 500 ô, nền sáng (`.nv-grid`)                | tương phản 2,58:1                                 | ít nhất 3:1 (WCAG 1.4.11); nền tối giữ nguyên nếu đã đạt       |
| Chữ SVG mô phỏng (`proto-stage.ts`)              | giãn chữ ở 320, 390 thì lố khung (PC QC, Factory) | trong khung, EN/VI, sáng/tối; soát mọi mô phỏng                |
| Ca NVR EN, giãn chữ ở 320                        | "pages", "recorder.", "records" đứng một mình     | không dòng nào một chữ                                         |
| `footer.copyright` VI                            | "Tự xây, tự deploy, tự vận hành."                 | "Do chính tôi xây dựng, triển khai và vận hành."               |

## Tiêu chí chấp nhận

- [x] AC1 (16a): ở 320, 360, 390, 415 mỗi vạch ngày rộng ít nhất 6px, đủ 30 vạch.
- [x] AC2 (16b): tương phản ô với nền thẻ ít nhất 3:1 ở cả hai nền.
- [x] AC3 (16c): giãn chữ WCAG 1.4.12 ở 320 và 390, chữ SVG của mọi mô phỏng nằm trong khung, EN/VI, sáng/tối.
- [x] AC4 (16d): giãn chữ ở 320, ca NVR không dòng nào chỉ có một chữ.
- [x] AC5 (16e): footer VI đúng câu mới; bản EN giữ nguyên.

## Task

- [x] 16a, 16b, 16c, 16d, 16e (mỗi việc: test đỏ trước, sửa, xanh).
- [ ] `quick.ps1` xanh; liệt kê ảnh `web-visual` đổi, **dừng chờ chủ dự án duyệt** rồi mới cập nhật.

Ngoài 5 việc trên không làm gì thêm. Không commit, push, merge, deploy khi chưa được bảo.

## Quyết định

- 27/12: chủ dự án chốt kế hoạch lô 16 (làm luôn, không dừng duyệt kế hoạch) và đổi câu footer VI, kể cả sửa các test đang kiểm câu cũ.

## Review

Không đụng xác thực, migration, secret hay hạ tầng.

## Kết quả kiểm chứng (27/12)

- Đỏ trước, xanh sau bằng `.verify-tmp/lo16/measure.ts` trên site local (cùng hàm đo với spec, `tests/e2e/support/`); spec e2e chưa chạy. 16e đỏ, xanh bằng vitest.
- 16a: 2,89 lên 7,03px ở 320. Từ 416 tới 430px vạch còn 5,4 tới 5,7px (ngoài phạm vi "dưới 416px").
- 16b: nền sáng 3,41 tới 3,62:1; nền tối 3,08 tới 3,17:1 (theme `safety` trước đó 2,97, đã sửa).
- 16c: ngoài PC QC và Factory còn sửa envelope, lanes, cabinet (EN) và camera (VI).
- `quick.ps1` xanh.
- `verify.ps1` xanh 13 bước (chủ dự án, 11:18). E2E lượt đầu 39 đạt, 76 đỏ: 72 ảnh do chạy trên database dev (lệnh thiếu `-EnvFile`); 4 ca giãn chữ đỏ vì chữ trên Linux rộng hơn (factory, two-tanks), đã sửa, đo lại bằng Chromium Linux 0 lỗi.

- 27/12 trên database tạm: ca NVR và mô phỏng xanh (lượt 43 đạt); `web-visual` đỏ đúng 32 ảnh VI vì câu footer (4 ảnh lượt đó lẫn cache cũ, đã xóa container web), chủ dự án cập nhật, 72/72. Claude soát: chỉ 32 ảnh VI đổi, dữ liệu mẫu.

## Thêm sau khi soát (27/12, chủ dự án chốt)

- [x] 16f: footer VI giữ liền "xây dựng", "triển khai", "vận hành" (khoảng trắng không ngắt); đo 320/360/375/390/414/430, có và không giãn chữ, tên thật và tên mẫu, Windows và Linux: không tách, không dòng một chữ.
- [x] 16g: viết lại hai mô tả thẻ ca NVR bản VI; bản EN giữ nguyên.
- Đỏ trước: 4 test vitest và phép đo footer. `quick.ps1` xanh. E2E trên database tạm: 107 đạt, đỏ đúng 16 ảnh VI ở 390 (câu footer ngắt dòng khác); chủ dự án duyệt và cập nhật, `web-visual` 72/72. Cả lô đổi 32 ảnh VI, không ảnh EN.

- `verify.ps1` 13 bước xanh trước 16f, 16g; lượt chạy lại sau đó bị dừng giữa bước integration test, không có summary. Chủ dự án bảo commit và mở PR; CI trên PR kiểm lại.

## Sau giao

- PR #54 merge thành `0bf1545`; CI của PR và workflow `test` trên `172ced5` xanh.
- Deploy: `deploy.yml` run `52075849550` xanh (27/12, 07:35 tới 08:04 UTC): smoke test đạt, không migration, bản trước là `cc723c5`.
- Sau deploy, Claude kiểm: trang chủ, Dự án, CV, Liên hệ ở EN và VI trả 200; `/vi` có câu footer mới và hai mô tả mới của ca camera.
