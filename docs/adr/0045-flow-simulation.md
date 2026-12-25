# ADR-0045: Mô phỏng luồng: renderer cố định, kịch bản JSON

- **Trạng thái:** Accepted
- **Ngày:** 24/12/2026
- **Người quyết định:** chủ dự án (đợt U15)

## Bối cảnh

Trang dự án trong prototype v7 có một mô phỏng luồng (khối lệnh, gói tin, bước, công tắc lỗi, log). Cách vẽ không thể nằm trong cơ sở dữ liệu, nhưng chữ của từng bước thì chủ dự án phải sửa được trong admin.

## Quyết định

1. Cách vẽ cố định trong code: danh sách đóng 5 renderer (`envelope`, `systems`, `pc-grid`, `cabinet-stepper`, `two-tanks`) chung một hợp đồng `contracts/flow/renderers.json`. Cảnh của `systems` (`factory`, `nvr`, `lanes`) cũng là danh sách đóng.
2. Kịch bản là JSON `version: 1`, lưu `jsonb` ở `projects.flow_scenario`, kiểm bằng `FlowScenarioRules` (API) và `parseFlow` (web).
3. `packages/flow-sim` dùng chung cho web và admin; đoạn vẽ là bản chuyển nguyên văn từ JS của prototype (`proto-stage.ts`), khớp parity từng bước. Văn bản của kịch bản đi qua hàm escape trước khi vào HTML.
4. Admin chỉ sửa chữ của kịch bản (và JSON nâng cao), không sửa hình.

## Hệ quả

- Thêm renderer hoặc cảnh mới là đổi code và hợp đồng cùng PR.
- Bản tĩnh (không script) dùng `staticCaptionOf`.
