# So ảnh chụp chính site thay cho parity (cỡ M, 26/12/2026)

Nhánh: `docs/u15-deploy-record` · Unit: U15 · Trạng thái: đã deploy 27/12/2026

## Hiện trạng

| Chỗ                                              | Code hiện tại                                                                     | Cần đổi                   |
| ------------------------------------------------ | --------------------------------------------------------------------------------- | ------------------------- |
| `scripts/design-parity.ps1`, `tests/e2e/parity/` | Đo bản local với `prototype.html`; 337/386 ca đỏ sẵn, mỗi lượt 17–30 phút         | Gỡ                        |
| `tests/e2e/specs/`                               | Không có spec nào so ảnh                                                          | Thêm `web-visual.spec.ts` |
| `scripts/e2e.ps1`                                | Truyền lệnh `playwright test` riêng, đè mất `--update-snapshots` của file compose | Truyền cờ trong lệnh      |

## Tiêu chí chấp nhận

- [x] AC1: trang chủ, danh sách dự án, một case, CV, liên hệ, privacy, 404, footer và bảng lệnh được so ảnh ở 390 và 1440, sáng và tối, EN và VI.
- [x] AC2: chạy lại lần hai trên cùng dữ liệu thì xanh.
- [x] AC3: `e2e.ps1 -UpdateSnapshots` ghi được ảnh chuẩn.
- [x] AC4: không còn lệnh, script hay luật nào bảo chạy parity; `prototype.html` giữ làm tài liệu.

## Thiết kế

Quyết định ở [ADR-0046](../adr/0046-visual-snapshots.md). Phần đổi theo thời gian được che hoặc cố định: năm ở footer, sơ đồ lộ trình (mốc "Hôm nay" chạy theo tháng), ô Turnstile.

Ảnh chuẩn chỉ đúng với dữ liệu `seed-sample` trên database không có nội dung khác (CI là vậy). Trên database dev có nội dung riêng, spec này sẽ đỏ: chạy `e2e.ps1` với `-EnvFile` trỏ database tạm.

## Quyết định

- 26/12: chủ dự án duyệt thay parity bằng so ảnh chụp; đã tự xóa lệnh parity trong `.claude/settings.json`.

## Kiểm chứng (26/12, Claude chạy)

- `web-visual.spec.ts` trên database tạm: 72/72, so lại nhiều lượt liên tiếp đều xanh. Trước khi sửa `e2e.ps1`, cả 72 ca đỏ "snapshot doesn't exist" dù có `-UpdateSnapshots`.
- `quick.ps1` xanh; `verify.ps1 -Only "format,lint,typecheck,secret scan,script tests"` xanh.
- Chưa chạy: toàn bộ e2e và workflow `test.yml`.

## Sau deploy

- 27/12: lượt `deploy.yml` đầu (commit `9bb3942`) đỏ 16 ảnh contact và privacy: số phiếu liên hệ đổi theo ngày và ngày dưới chính sách là ngày nạp dữ liệu mẫu, nên ảnh chỉ khớp trong ngày chụp. Thiếu sót của thiết kế trên.
- Sửa trong PR #52: spec ghim hai chữ đó theo ảnh chuẩn, không chụp lại ảnh. Đỏ 16 trước sửa, 72/72 sau sửa; run `52046000261` xanh, lần đầu bộ ảnh chụp ở máy dev được so trên runner.
