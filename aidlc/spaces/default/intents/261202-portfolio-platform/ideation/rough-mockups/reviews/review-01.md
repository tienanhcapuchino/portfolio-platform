## Review

**Reviewer:** aidlc-product-lead-agent
**Iteration:** 1
**Date:** 2026-12-02T04:02:11Z
**Verdict:** READY
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261202-portfolio-platform/ideation/rough-mockups/wireframes.md > Quy ước chung (Chống bot) và rough-mockups-questions.md > Q8 | Q8 chọn C (Bot Fight Mode và rate limit chung theo IP cho mọi trang public) và câu hỏi nêu rõ mục đích là "vẽ trạng thái chặn/thử lại". Wireframe chỉ vẽ trạng thái bị chặn cho tải CV (P6) và form liên hệ (P7). Với các trang còn lại (Home, Projects, Blog), người xem bị chặn hoặc vượt giới hạn thấy gì thì chưa được vẽ. | Thêm một mục trạng thái dùng chung cho mọi trang public, ví dụ trang "Quá nhiều yêu cầu, thử lại sau" song ngữ. Mục này cần nêu rõ người xem thật bị chặn nhầm có đường thoát nào. Hoặc ghi một assumption rằng Cloudflare trả trang mặc định và chốt ở Inception. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261202-portfolio-platform/ideation/rough-mockups/wireframes.md > A2 (ô Slug) và Quy ước chung (nút [EN\|VI]) | Nút `[EN\|VI]` được cam kết "giữ nguyên trang đang xem". Ô Slug trong trình sửa Dự án/Blog nằm dưới hai tab ngôn ngữ nhưng không rõ slug có riêng cho mỗi ngôn ngữ hay dùng chung. Câu trả lời này quyết định cách ánh xạ `/projects/x` sang `/vi/projects/y`, cũng như 404 và SEO. | Ghi rõ slug dùng chung hay riêng từng ngôn ngữ. Nếu riêng, ghi cách chuyển ngôn ngữ ánh xạ sang slug tương ứng. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261202-portfolio-platform/ideation/rough-mockups/wireframes.md > A0 Vào admin | Luồng admin có 2FA, khóa tạm và mã 2FA sai. Chưa có màn hoặc ghi chú cho lần thiết lập 2FA đầu tiên, mất thiết bị/mã khôi phục, hoặc phiên hết hạn khi đang sửa bài. Chủ site là người dùng admin duy nhất nên bị khóa là rủi ro vận hành thật. | Thêm một dòng cho mỗi trường hợp trên: thiết lập 2FA, khôi phục khi mất thiết bị, phiên hết hạn. Nếu để sang Inception thì ghi vào Assumptions & Open Questions. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261202-portfolio-platform/ideation/rough-mockups/wireframes.md > P1 Trợ năng và Quy ước chung (Trợ năng) | Q6 và Q9 hoãn cam kết bàn phím và screen reader, nhưng P1 ghi "điểm vào bàn phím đầu tiên là link Bỏ qua tới nội dung". Wireframe hiện không phân biệt phần nào bắt buộc ở bản đầu và phần nào chỉ là mong muốn. | Ghi chú rằng skip link và các ghi chú trợ năng theo từng màn là hướng thiết kế, không phải cam kết nghiệm thu. Tiêu chí nghiệm thu bản đầu chỉ là Lighthouse Accessibility ≥ 95. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261202-portfolio-platform/ideation/rough-mockups/wireframes.md > P1 và user-flow.md > F5 | Trang chủ theo Q2-C không còn khối Giới thiệu và Học vấn mà template và Q1 có. Bảng UTM theo công ty phụ thuộc quy ước đặt tên `utm_campaign` (F1 chỉ ví dụ `<cong-ty>`). Cả hai chưa được ghi thành quyết định hoặc assumption. | Ghi chú Giới thiệu/Học vấn chỉ nằm ở /cv, hoặc bổ sung vào trang chủ. Ghi quy ước định dạng `utm_campaign` (slug công ty) làm assumption cho Inception. | New |

### Summary

Bộ wireframe và user-flow bao phủ đủ trang public và admin trong scope, và khớp các câu trả lời Q1–Q9, gồm thứ tự trang chủ Q2-C, đường dẫn Q3, hai bản CV Q4 và mâu thuẫn Q6/Q9 đã được giải. Mỗi màn đều có trạng thái rỗng/lỗi và ghi chú trợ năng đúng yêu cầu stage. Điểm đáng cân nhắc trước khi duyệt là trạng thái bị chặn cho các trang public ngoài CV và form, cùng vài khoảng trống nhỏ về slug song ngữ và khôi phục 2FA. Không có điểm nào chặn việc chuyển sang Inception.
