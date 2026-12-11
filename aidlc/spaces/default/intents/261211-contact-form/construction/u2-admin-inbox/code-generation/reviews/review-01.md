## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-11T09:29:43Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261211-contact-form/construction/u2-admin-inbox/code-generation/traceability.json > coverage AC3.4.5 | Spec E2E `tests/e2e/specs/admin-u5-inbox.spec.ts` chưa từng chạy (`code-summary.md` cũng ghi như vậy), nhưng AC3.4.5 vẫn được đánh `OK` và trỏ vào chính spec này. Axe trên màn Tin nhắn, Esc và focus của `dialog` trên trình duyệt thật, hai bố cục thật và dữ liệu mẫu đi qua image deploy đều chưa được kiểm chứng. Lần rà soát này chỉ xác nhận spec được Playwright nhận (`playwright test --list` có 2 test trong project `admin-inbox`) và không chạy `scripts/e2e.ps1` vì script đặt lại dữ liệu admin cục bộ. | Chạy `pwsh -File scripts/e2e.ps1` (hoặc workflow `test.yml`) và sửa cho xanh trước khi merge. Cho đến lúc đó, coi AC3.4.5 và NFR4 là chưa kiểm chứng. | New |
| R-02 | Minor | apps/admin/src/features/messages/MessagesScreen.tsx > state `confirming` và điều kiện hiện `DeleteMessageDialog` | `confirming` chỉ được xóa trong `cancelDelete` và `confirmDelete`, không được xóa khi tin đang mở đổi. Nếu bấm Xóa rồi dùng nút Back của trình duyệt, hộp biến mất nhưng `confirming` vẫn giữ mã tin. Chọn lại tin đó thì hộp xác nhận xóa tự bật lên dù người dùng không bấm Xóa. | Đặt `confirming` về null khi `id` trên địa chỉ đổi, và thêm một test Vitest cho chuỗi Xóa, Back, chọn lại tin. | New |
| R-03 | Minor | apps/admin/src/features/shell/Sidebar.tsx > `SIDEBAR_ITEMS` | Màn Tin nhắn là trang đầu tiên ngoài trang chủ, nhưng không có liên kết nào quay về `/`: sidebar không có mục trang chủ và logo `admin-logo` chỉ là `span`. Người dùng chỉ quay về được bằng Back hoặc gõ địa chỉ. `code-summary.md` đã ghi nhận nhưng để ngoài phạm vi. | Chủ dự án quyết định: cho logo hoặc một mục sidebar liên kết về `/`, hoặc ghi lại là chấp nhận. | New |
| R-04 | Minor | apps/admin/src/features/auth/AuthProvider.tsx > `loadSession` (kiểm tra `generation`) | `logout` tăng `generation` trước khi gọi API. Nếu thông tin phiên đang tải, người dùng bấm Đăng xuất và đăng xuất thất bại, kết quả `getSession` bị bỏ. Trạng thái kẹt ở `session: null, loadFailed: false`, nên không có nút Thử lại cho đến khi tải lại trang. Trước thay đổi này kết quả đó vẫn được áp dụng. Đây là trường hợp hiếm. | Chỉ bỏ kết quả khi phiên thực sự đã kết thúc hoặc được mở lại (ví dụ dùng bộ đếm riêng cho `endSession` và `openShell`), hoặc đặt `loadFailed` khi bỏ kết quả. | New |
| R-05 | Minor | tests/e2e/playwright.config.ts > `projects` | Không có project nào khớp `admin-u4-*.spec.ts` (`playwright test --list` không liệt kê spec nào trong số đó, và project `chromium` bỏ qua mọi `admin-uN-`). Lỗi có từ trước, nhưng Unit này đổi sidebar và khung admin mà các spec shell đó phủ, nên phần này không có kiểm tra E2E nào. | Thêm project cho `admin-u4-*` vào chuỗi (ở Unit này hoặc ghi thành việc riêng), rồi chạy chúng. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u2-admin-inbox/code-generation/code-summary.md > Test | Kết quả `verify passed`, tổng số test và độ phủ chưa được lần rà soát này xác minh lại: không chạy `scripts/verify.ps1` vì thư mục làm việc đang được dùng chung. Chỉ chạy được các lệnh theo Unit và `typecheck` của admin, tất cả đều đạt (xem bảng dưới). Sàn độ phủ 80% không được đo lại. | Trước khi duyệt, xem log `verify.ps1` gần nhất hoặc chạy lại trên cây cuối cùng. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `dotnet test` Portfolio.UnitTests, filter `Portfolio.UnitTests.Inbox` | Passed 23, Failed 0 | Quy tắc phân trang và trích đoạn đạt |
| `dotnet test` Portfolio.IntegrationTests, filter `Inbox`, `Contact.ContactSchemaTests`, `Admin` | Passed 187, Failed 0 | Inbox, chỉ mục, migration và toàn bộ test admin cũ đạt sau khi tách `MapAdminGroup` |
| `pnpm --filter admin exec vitest run src/__tests__/inbox src/__tests__/shell` | 5 file, 63 test đạt | Đường 401, màn Tin nhắn và sidebar đạt trên jsdom |
| `pnpm --filter admin run typecheck` | Đạt | Không lỗi kiểu |
| `playwright test --list` (tests/e2e) | 117 test; `admin-inbox` có 2 test; không có spec `admin-u4-*` | Project mới được nối đúng; spec chưa được chạy |
| `scripts/e2e.ps1`, `scripts/verify.ps1` | Không chạy | Xem các phát hiện ở trên |

### Summary

Không tìm được lỗi chặn. `MapAdminGroup` giữ nguyên chính sách, bộ lọc và tag của nhóm admin cũ; migration chỉ thêm chỉ mục và chỉ mục `received_at` vẫn đầy đủ; tên, email, nội dung chỉ được hiển thị dạng chữ và không đi vào log trong các nhánh đã kiểm. Điểm cần cân nhắc chính là E2E và axe của màn Tin nhắn chưa từng chạy, cùng một lỗi nhỏ khiến hộp xác nhận xóa có thể tự mở lại.
