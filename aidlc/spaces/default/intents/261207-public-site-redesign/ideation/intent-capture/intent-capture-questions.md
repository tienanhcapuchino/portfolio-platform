# Intent Capture – Câu hỏi làm rõ: làm lại giao diện public site kiểu Magic UI

## Sources

- [desc] Initial description: "chọn hướng A, làm lại kiểu Magic UI. hãy làm trên nhánh mới chứ không làm trực tiếp trên main, theo đúng quy trình AIDLC"
- [scope] Workflow-selected scope: `feature`.

## Q1. [Sản phẩm] Vấn đề giao diện hiện tại là gì?

Bối cảnh: giao diện public site hiện là CSS thuần tối giản (đã gỡ hiệu ứng và thành phần Magic UI của template). Câu trả lời quyết định phần nào của site phải làm lại trước.

- A. Trang chủ/hero thiếu ấn tượng thị giác, nhìn như bản wireframe
- B. Thẻ dự án, trang blog và trang chi tiết nhàm, thiếu chiều sâu
- C. Toàn site phẳng và thiếu thống nhất (header, footer, màu, chữ)
- D. Chưa xác định
- X. Other (please specify)

[Answer]: A, B, C

## Q2. [Sản phẩm] Ai là người xem chính cần gây ấn tượng? (chọn tất cả phù hợp)

- A. Recruiter / HR cần xem nhanh CV và tải CV
- B. Tech lead / CTO đọc case study và blog kỹ thuật
- C. Cả hai nhóm ngang nhau
- D. Chưa xác định
- X. Other (please specify)

[Answer]: C

## Q3. [Sản phẩm] Thành công trông như thế nào? (chọn tất cả phù hợp)

- A. Trông chuyên nghiệp, có hero, timeline kinh nghiệm, thẻ dự án sinh động theo phong cách Magic UI
- B. Vẫn giữ Lighthouse ≥ 95 ở cả bốn mục và không bị lỗi bố cục ở 360–1920 px
- C. Giữ nguyên dữ liệu từ API, song ngữ EN `/` và VI `/vi`, sáng/tối, và các bài kiểm thử hiện có vẫn xanh
- D. Chưa xác định
- X. Other (please specify)

[Answer]: A, B, C

## Q4. [Sản phẩm] Vì sao làm bây giờ?

- A. Giao diện hiện tại "không chấp nhận được" nên cần sửa trước khi công khai
- B. Chuẩn bị gửi link portfolio kèm CV cho nhà tuyển dụng
- C. Cả A và B
- D. Chưa xác định
- X. Other (please specify)

[Answer]: C

## Q5. [Sản phẩm] Ai quyết định phạm vi và ai chỉ góp ý?

- A. Chỉ chủ site quyết định; không có người góp ý khác
- B. Chủ site quyết định; có người khác góp ý (ghi rõ ai ở mục Other)
- C. Không xác định
- X. Other (please specify)

[Answer]: A

## Q6. [Sản phẩm] Bản đầu tiên này KHÔNG làm gì? (chọn tất cả phù hợp)

- A. Không đổi API, dữ liệu, admin site hay hạ tầng
- B. Không thêm trang hoặc tính năng mới ngoài những trang public hiện có
- C. Không thêm thư viện animation nặng làm hỏng Lighthouse hoặc chính sách CSP
- D. Chưa xác định
- X. Other (please specify)

[Answer]: A, B, C

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct

## Assumption Confirmation

Assumptions to confirm:

- Chưa có yêu cầu về nhịp báo cáo hay kênh liên lạc; bản này không ghi nhận chúng. [assumption]

- A. Accept assumptions
- B. Convert to follow-up questions

[Answer]: A. Accept assumptions
