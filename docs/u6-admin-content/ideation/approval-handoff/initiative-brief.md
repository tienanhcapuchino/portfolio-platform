# Initiative Brief – U6 `u6-admin-content`

## Sources

- [Q1-ic] `intent-capture-questions.md` Q1: vấn đề cần giải quyết.
- [Q2-ic] `intent-capture-questions.md` Q2: người dùng là chủ site, một quản trị viên.
- [Q3-ic] `intent-capture-questions.md` Q3: số đo thành công.
- [Q4-ic] `intent-capture-questions.md` Q4: lý do làm lúc này.
- [Q7-ic] `intent-capture-questions.md` Q7: các điều bản đầu không làm.
- [Q1-sd] `scope-definition-questions.md` Q1: cả năm loại nội dung.
- [Q2-sd] `scope-definition-questions.md` Q2: không hoãn khả năng nào.
- [Q3-sd] `scope-definition-questions.md` Q3: khóa phiên bản cho cả năm loại nằm trong U6.
- [Q4-sd] `scope-definition-questions.md` Q4: dependency-first.
- [Q1-ah] `approval-handoff-questions.md` Q1: Go.
- [Q2-ah] `approval-handoff-questions.md` Q2: chấp nhận ba rủi ro.
- [Q3-ah] `approval-handoff-questions.md` Q3: chủ dự án làm một mình cùng AI.

## Intent and Problem

- Chủ site không tự sửa được nội dung song ngữ (vi/en) trong admin, và việc sửa cần được bảo vệ khỏi mất dữ liệu và ghi đè. Tham chiếu intent-statement (`ideation/intent-capture/intent-statement.md`). [Q1-ic]
- Người dùng trực tiếp: chủ site, một quản trị viên, đồng thời là người quyết định duy nhất (stakeholder-map). [Q2-ic]
- U6 là Unit kế tiếp sau U5 `u5-media` và là nơi U5 chờ để đăng ký và hủy đăng ký ảnh đang dùng. [Q4-ic]

## Market Validation Summary

- Không thực hiện: U6 là công cụ nội bộ cho một quản trị viên, không có định vị thị trường. Stage Market Research đã được bỏ qua.

## Feasibility and Risk Highlights

- Stage Feasibility đã được bỏ qua: ràng buộc kỹ thuật đã chốt ở cấp chương trình.
- Rủi ro đã nhận biết và được chủ dự án chấp nhận, giải quyết ở Inception và Construction: [Q2-ah]
  - Phạm vi lớn mà không khả năng nào được phép hoãn nên U6 có thể kéo dài. [Q2-sd]
  - U6 đổi nội dung trên site đang chạy thật, nên lỗi lưu hoặc làm mới sẽ lộ ngay.
  - Cách làm khóa phiên bản cho Hồ sơ, Kinh nghiệm, Kỹ năng chưa chốt; chốt ở Functional Design. [Q3-sd]

## Scope Boundary

- Trong phạm vi: cả năm loại nội dung; nháp và xuất bản; xuất bản một ngôn ngữ kèm cảnh báo; từ chối lưu bản cũ đè bản mới; xóa mềm và khôi phục Dự án; kéo thả Kinh nghiệm; soạn Markdown/MDX có xem trước; giữ bản nháp khi hết phiên; đăng ký ảnh với U5. [Q1-sd] [Q2-sd] [Q3-sd]
- Ngoài phạm vi: blog (U7), làm lại thư viện ảnh, nhiều biên tập viên. [Q7-ic]
- Số đo thành công: nội dung đã xuất bản hiện trên site trong tối đa 10 giây sau khi lưu; lưu bản cũ đè bản mới bị từ chối; bản nháp chưa lưu được giữ khi hết phiên. [Q3-ic]
- Chi tiết: scope-document và intent-backlog trong `ideation/scope-definition/`. Thứ tự làm: dependency-first. [Q4-sd]

## Concept Visuals

- Không thực hiện ở Ideation: màn hình A1 và A2 đã có mockup tinh được duyệt ở cấp chương trình (`docs/inception/refined-mockups/`). Stage Rough Mockups đã được bỏ qua.

## Team Plan

- Chủ dự án làm một mình cùng AI, không có cam kết thời gian hay nguồn lực thêm. Stage Team Formation đã được bỏ qua. [Q3-ah]

## Go/No-Go Recommendation

- Go: chủ dự án quyết định chuyển sang Inception với phạm vi đã duyệt. [Q1-ah]

## Assumptions & Open Questions

None.
