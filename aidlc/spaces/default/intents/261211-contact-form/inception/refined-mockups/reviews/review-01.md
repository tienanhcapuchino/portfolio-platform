## Review

**Verdict:** READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-12-11T03:50:31Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261211-contact-form/inception/refined-mockups/interaction-spec.md > Gửi tin ở `/contact` (hàng "API 429" và "API trả lỗi trường") | FR1.4 nêu token Turnstile chỉ dùng được một lần, nhưng chỉ hàng 413/400/503 ghi "Turnstile làm mới". Với 429 và lỗi trường, spec chỉ nói "nội dung giữ nguyên"; nếu widget không làm mới thì lần gửi lại kế tiếp sẽ bị từ chối vì token cũ. | Ghi rõ mọi lần gửi thất bại sau khi đã gọi API (kể cả 429 và lỗi trường) đều làm mới Turnstile, và nút Gửi chờ token mới. Áp dụng cùng quy tắc cho trạng thái `error` của ContactForm. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261211-contact-form/inception/refined-mockups/interaction-spec.md + design-system-mapping.md > Thông báo (Sonner) | Mockup nền đã duyệt quy định toast thành công tự ẩn sau 5 giây và có nút đóng. U8 đổi thành tối thiểu 8 giây mà không nêu là thay đổi; chưa nói toast lỗi (không tự ẩn) có nút đóng dùng được bằng bàn phím hay không. Lỗi lặp lại sẽ xếp chồng toast. | Nêu 8 giây là điều chỉnh có chủ đích so với mockup nền (hoặc quay về giá trị nền). Thêm nút đóng bằng bàn phím cho toast lỗi và quy tắc gộp hoặc thay toast lỗi cũ khi có toast mới. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261211-contact-form/inception/refined-mockups/mockups.md > P7 và accessibility-checklist.md > U2 | Checklist U2 yêu cầu ô bắt buộc có chữ "bắt buộc", không chỉ dấu `*`, nhưng wireframe P7 chỉ vẽ `*`. Sau khi gửi thành công, form trống nhưng không nói focus đi đâu (toast không nhận focus). | Cập nhật nhãn P7 theo U2. Ghi vị trí focus sau thành công, ví dụ về ô Tên hoặc đầu form. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261211-contact-form/inception/refined-mockups/mockups.md > A4 và Khung admin | Dưới 1024 px sidebar là `Sheet` theo mockup nền, nhưng U8 không nói huy hiệu tin chưa đọc hiện ở đâu khi ngăn đóng (US3.1 AC3.1.4 yêu cầu thấy số ở thanh bên). Ngoài ra chưa nêu: xóa tin cuối cùng của trang cuối làm trang trống thì phân trang xử lý ra sao. | Chỉ định chỗ hiện huy hiệu khi sidebar thu gọn (ví dụ trên nút mở menu). Thêm hành vi lùi về trang trước khi trang hiện tại hết tin sau khi xóa. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261211-contact-form/inception/refined-mockups/interaction-spec.md > ContactForm trạng thái `submitting` | Spec ghi "ô nhập chỉ đọc" khi đang gửi nhưng mockups.md (trạng thái đang gửi) chỉ nêu nút vô hiệu; hai tài liệu chưa khớp. | Thống nhất một mô tả trạng thái đang gửi ở cả hai tài liệu. | New |

### Summary

Mọi story giao diện (US1.1 đến US1.4, US2.2, US3.1 đến US3.4) đều có màn hình hoặc trạng thái tương ứng. Các trạng thái lỗi 429/503/413/400/không có IP tin cậy, honeypot, luồng xóa, huy hiệu và phân trang được phủ. Câu trả lời Q1 đến Q5 được phản ánh đúng, các thành phần shadcn/ui đều tồn tại, sơ đồ ASCII có text fallback. Khoảng trống đáng chú ý nhất là việc làm mới token Turnstile sau lỗi 429 hoặc lỗi trường; các điểm còn lại là chỉnh sửa nhỏ, không chặn kỹ thuật, nên kết quả là READY.
