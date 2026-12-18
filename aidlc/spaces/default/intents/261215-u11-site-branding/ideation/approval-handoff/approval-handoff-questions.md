# Approval & Handoff – Câu hỏi (U11 `u11-site-branding`)

## Sources

- [desc] Initial description: "Bắt đầu Unit U11 `u11-site-branding` (scope feature): admin cấu hình logo, theme (giao diện) và dòng bản quyền song ngữ cho cả Public site và trang Admin từ màn hình Cài đặt trong admin (A7). Chi tiết ở docs/inception/units-generation/unit-of-work.md (mục U11) và docs/inception/delivery-planning/bolt-plan.md (Bolt 8). Phụ thuộc U3, U5, U6."
- [scope] Workflow-selected scope: `feature`.
- [Q9-ic] `intent-capture-questions.md` Q9: chỉ chủ dự án quyết định và duyệt.
- [Q1-sd] `scope-definition-questions.md` Q1: chỉ logo dark mode có thể hoãn.
- [Q3-sd] `scope-definition-questions.md` Q3: dependency-first.
- [Q5-sd] `scope-definition-questions.md` Q5: 5 theme dựng sẵn.
- [Q6-sd] `scope-definition-questions.md` Q6: Lighthouse và a11y chỉ đo trên Public site.

Ngữ cảnh: Market Research, Feasibility, Team Formation và Rough Mockups đã được bỏ qua vì không áp dụng cho U11 (cấu hình nội bộ của portfolio, dùng stack đã có, một người làm, mockup tinh sẽ vẽ ở Refined Mockups). Các câu dưới đây xác nhận chuyển từ Ideation sang Inception.

## Q1. [Chủ dự án] Quyết định chuyển giai đoạn

Chủ dự án là người duy nhất quyết định phạm vi (Q9 của Intent Capture). Với phạm vi đã duyệt (logo, favicon, 5 theme dựng sẵn, bản quyền; chỉ logo dark mode có thể hoãn; làm theo dependency-first), có chuyển sang Inception không?

- A. Go: chuyển sang Inception với phạm vi đã duyệt.
- B. Chưa: quay lại chỉnh phạm vi trước.
- C. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: A. Go.

## Q2. [Chủ dự án] Rủi ro đã nhận biết

Ba rủi ro đã thấy ở Ideation: (1) 5 theme dựng sẵn phải đạt Lighthouse ≥ 95 và không lỗi a11y nghiêm trọng, nên một bảng màu có độ tương phản kém sẽ làm trượt chỉ số; (2) U11 đổi giao diện của site đang chạy thật, nên một logo hỏng hoặc theme khó đọc sẽ lộ ngay, và giảm nhẹ bằng giá trị mặc định bằng giao diện hiện tại khi chưa cấu hình; (3) kiểm tra Lighthouse và a11y chỉ đo Public site, nên theme của Admin không được đo tự động ở bản đầu. Bạn xử lý thế nào?

- A. Chấp nhận cả ba, giải quyết ở Inception và Construction.
- B. Chưa chấp nhận: cần giảm phạm vi hoặc thêm biện pháp trước.
- C. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: A. Chấp nhận cả ba.

## Q3. [Chủ dự án] Nguồn lực và lịch

Ai làm và có cam kết thời gian nào cho U11?

- A. Chủ dự án làm một mình cùng AI hỗ trợ; không có cam kết thời gian hay nguồn lực thêm.
- B. Có nguồn lực hoặc mốc thời gian cụ thể (nêu rõ).
- C. Not applicable (không áp dụng).
- X. Other (please specify)

[Answer]: A. Chủ dự án làm một mình cùng AI.

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
