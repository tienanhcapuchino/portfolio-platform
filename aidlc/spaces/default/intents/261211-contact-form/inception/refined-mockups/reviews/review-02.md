## Review

**Verdict:** READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-12-11T03:52:30Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261211-contact-form/inception/refined-mockups/interaction-spec.md > Gửi tin ở `/contact` (hàng "API 429" và "API trả lỗi trường") | FR1.4 nêu token Turnstile chỉ dùng được một lần, nhưng chỉ hàng 413/400/503 ghi "Turnstile làm mới". Với 429 và lỗi trường, spec chỉ nói "nội dung giữ nguyên"; nếu widget không làm mới thì lần gửi lại kế tiếp sẽ bị từ chối vì token cũ. | Ghi rõ mọi lần gửi thất bại sau khi đã gọi API (kể cả 429 và lỗi trường) đều làm mới Turnstile, và nút Gửi chờ token mới. Áp dụng cùng quy tắc cho trạng thái `error` của ContactForm. | Resolved (reviewer) |
| R-02 | Minor | aidlc/spaces/default/intents/261211-contact-form/inception/refined-mockups/interaction-spec.md + design-system-mapping.md > Thông báo (Sonner) | Mockup nền đã duyệt quy định toast thành công tự ẩn sau 5 giây và có nút đóng. U8 đổi thành tối thiểu 8 giây mà không nêu là thay đổi; chưa nói toast lỗi (không tự ẩn) có nút đóng dùng được bằng bàn phím hay không. Lỗi lặp lại sẽ xếp chồng toast. | Nêu 8 giây là điều chỉnh có chủ đích so với mockup nền (hoặc quay về giá trị nền). Thêm nút đóng bằng bàn phím cho toast lỗi và quy tắc gộp hoặc thay toast lỗi cũ khi có toast mới. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261211-contact-form/inception/refined-mockups/mockups.md > P7 và accessibility-checklist.md > U2 | Checklist U2 yêu cầu ô bắt buộc có chữ "bắt buộc", không chỉ dấu `*`, nhưng wireframe P7 chỉ vẽ `*`. Sau khi gửi thành công, form trống nhưng không nói focus đi đâu (toast không nhận focus). | Cập nhật nhãn P7 theo U2. Ghi vị trí focus sau thành công, ví dụ về ô Tên hoặc đầu form. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261211-contact-form/inception/refined-mockups/mockups.md > A4 và Khung admin | Dưới 1024 px sidebar là `Sheet` theo mockup nền, nhưng U8 không nói huy hiệu tin chưa đọc hiện ở đâu khi ngăn đóng (US3.1 AC3.1.4 yêu cầu thấy số ở thanh bên). Ngoài ra chưa nêu: xóa tin cuối cùng của trang cuối làm trang trống thì phân trang xử lý ra sao. | Chỉ định chỗ hiện huy hiệu khi sidebar thu gọn (ví dụ trên nút mở menu). Thêm hành vi lùi về trang trước khi trang hiện tại hết tin sau khi xóa. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261211-contact-form/inception/refined-mockups/interaction-spec.md > ContactForm trạng thái `submitting` | Spec ghi "ô nhập chỉ đọc" khi đang gửi nhưng mockups.md (trạng thái đang gửi) chỉ nêu nút vô hiệu; hai tài liệu chưa khớp. | Thống nhất một mô tả trạng thái đang gửi ở cả hai tài liệu. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261211-contact-form/inception/refined-mockups/accessibility-checklist.md > U4 và M7 | Checklist chưa có tiêu chí kiểm tra các điều đã thêm ở vòng này: nút đóng toast dùng được bằng bàn phím, toast mới thay toast cũ cùng loại, và huy hiệu hiện trên nút mở Sheet dưới 1024 px. QA có thể bỏ sót chúng. | Thêm các ý này vào U4 (hoặc một dòng mới) và M7/M4, kèm cột "Kiểm tra bằng" (E2E hoặc Tay). Không chặn READY. | New |

> R-01 Reviewer note: interaction-spec.md đã có quy tắc chung: mọi lần gửi đã gọi API mà không thành công (kể cả 429 và lỗi trường) đều làm mới Turnstile; mockups.md P7 lặp lại cùng quy tắc.

> R-02 Reviewer note: 8 giây được nêu là thay đổi có chủ ý so với mockup nền 5 giây; mọi toast có nút đóng dùng được bằng bàn phím; toast cũ cùng loại được thay thế, không xếp chồng.

> R-03 Reviewer note: Wireframe P7 dùng nhãn "(bat buoc)" khớp U2; focus về ô Tên sau khi gửi thành công đã ghi trong interaction-spec.md.

> R-04 Reviewer note: Huy hiệu hiện cả trên nút mở Sheet dưới 1024 px (mockups.md và interaction-spec.md); xóa tin cuối của trang cuối thì lùi về trang trước, hoặc "Hộp thư trống" nếu hết tin.

> R-05 Reviewer note: mockups.md P7 trạng thái đang gửi nay nêu ba ô chuyển sang chỉ đọc, khớp interaction-spec.md (`submitting`).

### Summary

Cả năm phát hiện trước đã được xử lý, và bốn tài liệu (mockups, interaction-spec, design-system-mapping, accessibility-checklist) nhất quán về thời gian toast 8 giây, làm mới Turnstile, trạng thái đang gửi và huy hiệu ở Sheet. Chỉ còn một điểm nhỏ là checklist chưa phủ các hành vi mới thêm; kỹ thuật có thể bắt đầu mà không cần hỏi lại.
