# Nhãn sơ đồ mô phỏng và chữ trong tủ ở màn hẹp (lô 13, cỡ M, 26/12/2026)

Nhánh: `docs/u15-deploy-record` · Unit: U15 · Trạng thái: đã deploy 27/12/2026

## Hiện trạng

| Chỗ                                              | Code hiện tại                                                      | Cần đổi                                   |
| ------------------------------------------------ | ------------------------------------------------------------------ | ----------------------------------------- |
| Sáu hình điện thoại `.stg.nr` (`proto-stage.ts`) | viewBox rộng 360, chữ co theo khung: 13 px còn khoảng 9,8 px ở 320 | Khung sát mép dưới 23rem, nhãn 13 → 14 px |
| Tủ Smart Cabinet (`cabinetArt`)                  | viewBox rộng 212, chữ 11 px, rộng tối đa 11rem: khoảng 9,1 px      | 13rem, chữ 13 px                          |

## Tiêu chí chấp nhận

- [x] AC1: ở 320, 360, 390 mọi chữ đang hiện trong hình điện thoại và tủ hiển thị từ 12 px, không lòi hộp, không đè nhau, không ra ngoài hình.
- [x] AC2: dưới 23rem khung sơ đồ sát hai mép, trang không cuộn ngang.
- [x] AC3: từ 768 trở lên cỡ chữ hiển thị không nhỏ hơn trước; bản rộng `.stg.wd` và ảnh thu nhỏ tủ ở trang Projects không đổi.
- [x] AC4: lô 1–12 vẫn đúng.

## Task

- [x] 13a: `tests/e2e/specs/web-u15-sim-labels.spec.ts`, thấy đỏ trước (AC1, AC3).
- [x] 13b: khung sát mép (AC2).
- [x] 13c: nhãn 14 px, chỉnh NVR và badge của envelope (AC1).
- [x] 13d: chữ tủ (AC1).
- [x] 13e: kiểm chứng, ảnh chụp, so ảnh, chờ duyệt.

## Quyết định

- 26/12: chủ dự án duyệt kế hoạch, chọn "sát mép" cách A.
- 26/12: nhãn 14 px chỉ áp dưới 48rem, vì NVR vẫn hiện bản điện thoại ở 768.
- 26/12: dòng phụ của hộp Processor xuống hai dòng, cách nhau 15; ô nhận diện của NVR rộng 112, badge phong bì 136; chữ màn hình tủ bắt đầu ở x 31.

## Review (bắt buộc: đổi `deploy/e2e.Dockerfile`)

Đã chạy 26/12 (agent `reviewer`, diff chưa commit):

- Bốn ảnh `case-390` đổi: đúng dự kiến, chờ duyệt.
- Hai dòng trong hộp Processor cách nhau 13, nhỏ hơn cỡ chữ 14: đã sửa thành 15, spec thêm kiểm tra khoảng cách dòng (đỏ trước, xanh sau).
- `deploy/e2e.Dockerfile`: không có vấn đề.

## Kết quả kiểm chứng (26/12)

- `verify.ps1`: xanh cả 13 bước. E2E liên quan (10 spec, `-Isolated`): 125 đạt. Hai lượt này chạy trước khi sửa khoảng cách dòng.
- Sau khi sửa: `quick.ps1` xanh, `web-u15-sim-labels` 11 đạt, `web-visual` 68 đạt và 4 ảnh `case-390` khác.
- 26/12: chủ dự án duyệt 4 ảnh `case-390`; đã cập nhật bằng `-UpdateSnapshots`.
