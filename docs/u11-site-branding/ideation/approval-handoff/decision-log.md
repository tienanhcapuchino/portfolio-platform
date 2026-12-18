# Decision Log – Ideation, U11 `u11-site-branding`

## Sources

- [Q1-ic] đến [Q10-ic]: `intent-capture-questions.md` (đầu vào: intent-statement và stakeholder-map).
- [Q1-sd] đến [Q6-sd]: `scope-definition-questions.md` (đầu vào: scope-document và intent-backlog).
- [Q1-ah] đến [Q3-ah]: `approval-handoff-questions.md`.

## Decisions

| Giai đoạn con | Quyết định | Nguồn |
|---|---|---|
| Intent Capture | Lý do: vừa muốn tự đổi không cần deploy, vừa cần bộ nhận diện riêng cho một đợt sắp tới | [Q1-ic] |
| Intent Capture | Người dùng: chỉ chủ site, đổi hiếm | [Q2-ic] |
| Intent Capture | Logo chọn từ Media; mặc định dùng chung, đặt riêng được cho từng site; có bản dark mode và favicon | [Q3-ic] [Q10-ic] |
| Intent Capture | Theme: chọn trong vài bộ dựng sẵn; Public site và Admin chọn độc lập | [Q4-ic] [Q5-ic] |
| Intent Capture | Bản quyền: một chuỗi cho cả hai ngôn ngữ | [Q6-ic] |
| Intent Capture | Thành công: đổi hiện trong 10 giây không cần deploy; Lighthouse ≥ 95 và không lỗi a11y nghiêm trọng; chưa cấu hình thì y hệt hiện tại | [Q7-ic] |
| Intent Capture | Bản đầu không làm theme theo lịch, CSS hoặc phông riêng, branding theo trang hoặc ngôn ngữ | [Q8-ic] |
| Intent Capture | Chỉ chủ dự án quyết định và duyệt | [Q9-ic] |
| Workflow | Bỏ qua Market Research, Feasibility, Team Formation, Rough Mockups vì không áp dụng hoặc làm ở Inception | [scope] |
| Scope Definition | Chỉ logo dark mode có thể hoãn; mọi khả năng còn lại bắt buộc | [Q1-sd] |
| Scope Definition | Bản quyền có chỗ chèn năm tự cập nhật và tên site (xử lý điểm bản quyền "song ngữ" mở ở Intent Capture) | [Q2-sd] |
| Scope Definition | Thứ tự dependency-first | [Q3-sd] |
| Scope Definition | Không có mốc thời gian cứng | [Q4-sd] |
| Scope Definition | 5 theme dựng sẵn, gồm theme hiện tại | [Q5-sd] |
| Scope Definition | Lighthouse và a11y chỉ đo trên Public site | [Q6-sd] |
| Approval & Handoff | Go sang Inception | [Q1-ah] |
| Approval & Handoff | Chấp nhận ba rủi ro đã nêu | [Q2-ah] |
| Approval & Handoff | Chủ dự án làm một mình cùng AI | [Q3-ah] |

## Assumptions & Open Questions

None.
