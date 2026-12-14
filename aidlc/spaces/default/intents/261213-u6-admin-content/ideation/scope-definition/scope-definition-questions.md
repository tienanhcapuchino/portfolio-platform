# Scope Definition – Câu hỏi làm rõ (U6 `u6-admin-content`)

## Sources

- [desc] Initial description: "bắt đầu U6 u6-admin-content"
- [scope] Workflow-selected scope: `feature`.
- [Q1] `intent-capture-questions.md` Q1: vấn đề cần giải quyết là chủ site không tự sửa được nội dung song ngữ và việc sửa dễ mất hoặc ghi đè dữ liệu.
- [Q3] `intent-capture-questions.md` Q3: thành công là nội dung đã xuất bản hiện trên site trong tối đa 10 giây sau khi lưu, lưu bản cũ đè bản mới hơn bị từ chối, bản nháp chưa lưu được giữ khi hết phiên.
- [Q7] `intent-capture-questions.md` Q7: bản đầu không làm blog (U7), không làm lại thư viện ảnh (dùng điểm đăng ký của U5), không làm nhiều biên tập viên.
- [memory:M1] `aidlc/spaces/default/memory/project.md#Mandated`: "ALWAYS chạy `pwsh -File scripts/verify.ps1` và để nó xanh trước khi đề nghị duyệt bất kỳ thay đổi nào. (affirmed 2026-12-02)"

Ngữ cảnh: danh sách trách nhiệm của U6 lấy từ tài liệu đã duyệt `docs/inception/units-generation/unit-of-work.md`. Các lựa chọn dưới đây là gợi ý từ tài liệu đó, bạn quyết định.

## Q1. [Chủ sản phẩm] Bản đầu của U6 làm những loại nội dung nào
Intent Capture đã xác định U6 cho phép chủ site tự sửa nội dung song ngữ. Tài liệu chương trình liệt kê năm loại nội dung có endpoint ghi trong U6. Bản đầu nên bao gồm loại nào?

- A. Cả năm: Hồ sơ (Profile), Kinh nghiệm (Experience), Kỹ năng (Skill), Dự án (Project) và trang chính sách (SitePage).
- B. Chỉ ba loại có danh sách trong admin: Dự án, Kinh nghiệm, Kỹ năng; Hồ sơ và trang chính sách để sau.
- C. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: A. Cả năm loại.

## Q2. [Chủ sản phẩm] Khả năng bắt buộc và khả năng có thể hoãn
Ba khả năng bảo vệ dữ liệu đã nằm trong số đo thành công (nội dung hiện trong 10 giây, từ chối lưu bản cũ đè bản mới, giữ bản nháp khi hết phiên) nên là bắt buộc. Tài liệu còn nêu các khả năng sau; khả năng nào có thể hoãn sang bản sau nếu U6 quá tải? (chọn tất cả đáp án phù hợp)

- A. Kéo thả để sắp xếp thứ tự Kinh nghiệm (`SortableList`).
- B. Xem trước (preview) khi soạn Markdown/MDX.
- C. Xóa mềm và khôi phục Dự án (thùng rác).
- D. Xuất bản chỉ một ngôn ngữ kèm cảnh báo.
- E. Không hoãn khả năng nào: tất cả đều bắt buộc.
- X. Other (please specify)

[Answer]: E. Không hoãn khả năng nào, làm hết.

## Q3. [Chủ sản phẩm] Khóa phiên bản cho Hồ sơ, Kinh nghiệm, Kỹ năng
Review thiết kế miền trước đó nêu cần thêm khóa phiên bản (từ chối lưu bản cũ đè bản mới) cho Hồ sơ, Kinh nghiệm, Kỹ năng; tài liệu giao việc này cho U6 và chờ chốt cách làm ở Functional Design (OQ-UG2). Về phạm vi, việc này nằm ở đâu?

- A. Nằm trong U6: Hồ sơ, Kinh nghiệm, Kỹ năng cũng từ chối lưu bản cũ, giống Dự án và trang chính sách. Cách làm chốt ở Functional Design.
- B. Ngoài U6: chỉ Dự án và trang chính sách có khóa phiên bản.
- C. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: A. Nằm trong U6.

## Q4. [Chủ sản phẩm] Thứ tự làm trong U6
Nên làm phần nào trước?

- A. Dependency-first: phần lưu dữ liệu an toàn trước (endpoint ghi, phiên bản, xuất bản, làm mới cache), rồi mới đến màn hình.
- B. Value-first: màn hình sửa Dự án trước vì đây là nội dung chủ site sửa nhiều nhất, rồi mở rộng sang các loại khác.
- C. Risk-first: phần khó nhất trước (xung đột phiên bản, giữ bản nháp khi hết phiên, đăng ký ảnh với U5).
- D. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: A. Dependency-first.

## Q5. [Chủ sản phẩm] Mốc thời gian cứng
Có mốc thời gian cứng nào gắn với khả năng cụ thể của U6 không?

- A. None: không có mốc cứng, làm theo thứ tự đã duyệt.
- B. Có mốc cứng (nêu khả năng nào và ngày nào).
- C. Not applicable (không áp dụng).
- X. Other (please specify)

[Answer]: A. None.

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
