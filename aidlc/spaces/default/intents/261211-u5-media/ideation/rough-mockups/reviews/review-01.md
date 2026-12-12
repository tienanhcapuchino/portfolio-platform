## Review

**Verdict:** READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-12-12T03:23:09Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261211-u5-media/ideation/rough-mockups/user-flow.md > Flow 2 và Flow 3; wireframes.md > A3a, A3b | Không có luồng gỡ ảnh bìa khỏi dự án. Ảnh đang dùng bị chặn xóa hẳn (ADR-009), hộp chặn chỉ liệt kê tên dự án, và Flow 2 chỉ có "đặt/thay". Muốn xóa một ảnh bìa, chủ site không có cách nào bỏ liên kết trong U5, vì trình sửa dự án thuộc U6. Ảnh bìa sai hoặc không mong muốn sẽ không xóa được. | Thêm hành động "Gỡ ảnh bìa" (ở hộp chặn xóa hoặc ở A3a), hoặc ghi rõ đây là hạn chế đã chấp nhận và hoãn sang U6. Cần mô tả cả việc số "Đang dùng" giảm khi thay hoặc gỡ ảnh bìa. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261211-u5-media/ideation/rough-mockups/wireframes.md > A3 (alt hai ngôn ngữ) | Wireframe có hiển thị alt và ghi "(Could)", nhưng không có chỗ nhập hay sửa alt (lúc tải lên hoặc sau đó). P1 lại phụ thuộc alt khi hiển thị. Nếu M5 bị cắt thì chưa rõ màn hình và alt fallback trông ra sao. | Nêu rõ vị trí nhập alt (VI/EN) trong luồng tải lên hoặc thẻ ảnh. Ghi trạng thái mặc định khi M5 bị cắt (ví dụ ẩn dòng alt và dùng tên dự án làm alt). | New |
| R-03 | Minor | aidlc/spaces/default/intents/261211-u5-media/ideation/rough-mockups/wireframes.md > A3a và P1; user-flow.md > Flow 2 | Thông báo "trang public cập nhật trong vài giây" không có thước đo kiểm chứng được. Hộp thoại chọn dự án chưa nói tới dự án đã xóa mềm hay dự án chưa xuất bản. Dự án đã có ảnh bìa được ghi chú nhưng không nói rõ ảnh cũ có được trả về trạng thái "không dùng". | Chốt ngưỡng cập nhật (ví dụ ≤ 60 giây) hoặc đổi sang cách nói không cam kết. Nêu rõ danh sách dự án trong hộp thoại gồm những dự án nào. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261211-u5-media/ideation/rough-mockups/wireframes.md > A3 (Trạng thái, Truy cập) | Tải nhiều file chỉ mô tả thanh tiến độ. Chưa rõ khi một phần file lỗi thì các file còn lại có tiếp tục không. Trạng thái tiến độ và lỗi chưa có yêu cầu thông báo cho trình đọc màn hình (ví dụ vùng `aria-live`). Giới hạn 5 MB chưa nói là kiểm tra ở client hay server. | Thêm một dòng về tải nhiều file có lỗi một phần và thông báo trạng thái cho người dùng bàn phím và trình đọc màn hình. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261211-u5-media/ideation/rough-mockups/wireframes.md > Assumptions & Open Questions | Quy tắc chặn xóa theo ADR-009 chỉ được ghi là giả định, chưa được người dùng xác nhận trong U5. Wireframe và flow đã dựa hẳn vào quy tắc này. | Xác nhận lại ở cổng duyệt này. Nếu khác, A3b và Flow 3 phải sửa. | New |

### Summary

Hai câu hỏi thiết kế (Q1, Q2) đã được trả lời và bám đúng phạm vi. Wireframe và flow phủ đủ ba màn hình admin và phần hiển thị public, mỗi màn có trạng thái trống, lỗi, ghi chú truy cập và bản mô tả thay thế cho sơ đồ ASCII. Điểm lớn nhất người duyệt cần cân nhắc là thiếu đường gỡ ảnh bìa, vì cộng với việc chặn xóa hẳn nó khiến ảnh đang dùng bị kẹt đến U6. Đây vẫn là bản READY mang tính tư vấn, các điểm còn lại chỉ là chỉnh nhẹ.
