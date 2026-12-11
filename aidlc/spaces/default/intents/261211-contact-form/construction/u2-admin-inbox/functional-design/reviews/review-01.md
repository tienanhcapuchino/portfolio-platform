## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-11T08:40:21Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261211-contact-form/construction/u2-admin-inbox/functional-design/rules.md > BR1.1 (và functional-spec.md > W1 đến W3) | BR1.1 yêu cầu: gọi inbox bị 401 thì màn hình chuyển tới đăng nhập. Thiết kế không nói chuyển bằng cách nào. apps/admin/src/features/auth/AuthProvider.tsx không có lối công khai nào để kết thúc phiên từ một lời gọi khác: `endSession` là hàm nội bộ, còn `recheck()` bỏ qua nếu lần kiểm tra trước chưa quá 30 giây. Nếu không bổ sung, phiên hết hạn giữa chừng sẽ rơi vào BR5.2 (toast lỗi, Thử lại mãi không được). | Ghi trong frontend-components.md cách mọi lời gọi inbox (danh sách, số chưa đọc, chi tiết, đánh dấu, xóa) báo 401 cho AuthProvider để về L1 kèm toast hết phiên, gồm phần phải thêm vào AuthProvider, và thêm bước này vào luồng ở functional-spec.md. | New |
| R-02 | Major | aidlc/spaces/default/intents/261211-contact-form/construction/u2-admin-inbox/functional-design/frontend-components.md > Cây thành phần và Địa chỉ | Phần ghép vào khung admin hiện có còn thiếu. (1) Sidebar.tsx hiện vẽ `nav.messages` là mục mờ `aria-disabled`, không phải liên kết, và u4-shell.test.tsx khẳng định có 8 mục mờ. (2) Drawer chỉ đóng khi bấm đóng, Esc, bấm nền hoặc màn hình rộng ra; khi chọn Tin nhắn dưới 1024 px ngăn vẫn mở và trang phía sau bị `inert`. (3) App.tsx không có route nào cho màn này, `path="*"` đẩy về `/`, và AdminShell được bọc riêng trong từng route, nên chưa rõ số chưa đọc nằm ở đâu để không bị tải lại hay mất khi đổi trang. (4) Đường dẫn và tên tham số cho số trang, mã tin không được nêu. | Ghi: mục Tin nhắn thành liên kết thật có `aria-current` (7 mục còn lại giữ mờ); chọn mục thì đóng ngăn và focus đi đâu; mẫu địa chỉ cụ thể (đường dẫn, tham số trang, mã tin); nơi giữ số chưa đọc (ví dụ một khung chung bọc `/` và màn Tin nhắn). | New |
| R-03 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u2-admin-inbox/functional-design/frontend-components.md > Tương tác và trợ năng | "Toast lỗi không tự ẩn" và `AlertDialog` đều chưa có sẵn. Toast.tsx chỉ có `show(text)`, luôn tự ẩn sau 6 giây, dùng `role="status"`, và bắt Esc ở mức document để đóng toast mới nhất, nên Esc trong hộp xác nhận có thể đóng luôn cả toast lỗi. apps/admin/src/components/ui chỉ có button, input, label. | Thêm vào cây thành phần: phần mở rộng Toast (loại lỗi không tự ẩn, Esc khi hộp đang mở chỉ đóng hộp) và thành phần hộp xác nhận phải tạo mới. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u2-admin-inbox/functional-design/functional-spec.md > Giao diện dữ liệu (hợp đồng C2) | Cột lỗi hứa 503 `storage_unavailable` khi lỗi lưu trữ, nhưng hiện lỗi DB không được endpoint bắt sẽ thành 500 (ErrorHandlingMiddleware.cs). Khi DB ngừng, bước kiểm tra phiên (AdminSessionAuthenticationHandler) lỗi trước cả endpoint, nên vẫn trả 500. | Nêu rõ 503 áp dụng cho lỗi lưu trữ trong thao tác inbox (endpoint tự bắt), còn lỗi ở bước xác thực giữ 500 và giao diện xử lý như lỗi không nhận diện (BR5.2); hoặc mô tả cách đổi cả trường hợp đó thành 503. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u2-admin-inbox/functional-design/rules.md > BR3.3 (và frontend-components.md > MessageDetail) | "Không tự đánh dấu đã đọc lại cho đến khi được chọn lại": MessageDetail chỉ nhận `messageId` lấy từ URL, nên bấm lại đúng dòng đang mở không đổi gì. Ngược lại, nếu thành phần bị dựng lại khi cửa sổ qua mốc 1024 px thì W2 chạy lại và tin bị đánh dấu đã đọc dù người dùng không chọn lại. | Định nghĩa "chọn lại" (ví dụ phải chọn tin khác hoặc đóng chi tiết rồi mở) và nêu rằng việc tự đánh dấu gắn với hành động chọn, không gắn với việc thành phần được dựng lại. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u2-admin-inbox/functional-design/functional-spec.md > Dữ liệu mẫu cho E2E | Chưa nói tin mẫu được tạo bằng cách nào. Form công khai không dùng được cho việc này: deploy/docker-compose.e2e.yml chưa bật cờ liên hệ (phần cấu hình đó thuộc U3) và hạn mức là 3 tin mỗi giờ. scripts/e2e.ps1 hiện seed bằng lệnh trong image API (`seed-sample`, `seed-admin`). | Nêu cơ chế: lệnh seed trong image API chỉ chạy ở Development, Testing, E2E (mở rộng `seed-sample` hoặc lệnh mới), nơi gọi nó, và cách tránh các ca xóa hoặc đánh dấu làm hỏng dữ liệu của ca khác. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Cảm biến của stage (traceability, required-sections, upstream-coverage, linter, type-check) | Không chạy | Lượt review này chỉ được ghi đúng file review. Đã đối chiếu tay: 15 mã AC3.x trong traceability.json khớp stories.md, mọi BR được trỏ tới đều có trong rules.md. |

### Summary

Không tìm thấy lỗi Critical: các quy tắc khớp hợp đồng C2 và thực thể của u1, và đủ 15 tiêu chí chấp nhận được truy vết. Hai điểm Major đều ở chỗ nối với ứng dụng admin hiện có (xử lý 401 và gắn màn mới vào khung, sidebar, route), nên được chốt trước hoặc trong bước lập kế hoạch Code Generation.
