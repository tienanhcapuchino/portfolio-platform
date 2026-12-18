# Initiative Brief – U11 `u11-site-branding`

## Sources

- [Q1-ic] `intent-capture-questions.md` Q1: lý do làm.
- [Q2-ic] `intent-capture-questions.md` Q2: người dùng là chủ site, đổi hiếm.
- [Q3-ic] `intent-capture-questions.md` Q3: logo, logo riêng từng site, bản dark mode, favicon.
- [Q4-ic] `intent-capture-questions.md` Q4: theme dựng sẵn.
- [Q5-ic] `intent-capture-questions.md` Q5: theme của hai site chọn độc lập.
- [Q6-ic] `intent-capture-questions.md` Q6: bản quyền một chuỗi.
- [Q7-ic] `intent-capture-questions.md` Q7: số đo thành công.
- [Q8-ic] `intent-capture-questions.md` Q8: các điều bản đầu không làm.
- [Q9-ic] `intent-capture-questions.md` Q9: chỉ chủ dự án quyết định và duyệt.
- [Q10-ic] `intent-capture-questions.md` Q10: mặc định dùng chung một logo, cho phép đặt riêng.
- [Q1-sd] `scope-definition-questions.md` Q1: chỉ logo dark mode có thể hoãn.
- [Q2-sd] `scope-definition-questions.md` Q2: bản quyền có chỗ chèn năm và tên site.
- [Q3-sd] `scope-definition-questions.md` Q3: dependency-first.
- [Q4-sd] `scope-definition-questions.md` Q4: không có mốc cứng.
- [Q5-sd] `scope-definition-questions.md` Q5: 5 theme dựng sẵn.
- [Q6-sd] `scope-definition-questions.md` Q6: Lighthouse và a11y chỉ đo trên Public site.
- [Q1-ah] `approval-handoff-questions.md` Q1: Go.
- [Q2-ah] `approval-handoff-questions.md` Q2: chấp nhận ba rủi ro.
- [Q3-ah] `approval-handoff-questions.md` Q3: chủ dự án làm một mình cùng AI.

## Intent and Problem

- Logo, giao diện (theme) và dòng bản quyền của Public site và trang Admin đang nằm cứng trong code, nên mỗi lần đổi phải sửa code và deploy lại; chủ site muốn tự đổi trong Admin và cần bộ nhận diện riêng cho một đợt sắp tới. Tham chiếu intent-statement (`ideation/intent-capture/intent-statement.md`). [Q1-ic]
- Người dùng trực tiếp: chủ site, đồng thời là người quyết định duy nhất, đổi các giá trị này hiếm (stakeholder-map, `ideation/intent-capture/stakeholder-map.md`). [Q2-ic] [Q9-ic]

## Market Validation Summary

- Không thực hiện: U11 là cấu hình nội bộ của portfolio, không có định vị thị trường. Stage Market Research đã được bỏ qua.

## Feasibility and Risk Highlights

- Stage Feasibility đã được bỏ qua: U11 dùng lại stack đã có (design token, Media, API đọc công khai, khung Admin).
- Rủi ro đã nhận biết và được chủ dự án chấp nhận, giải quyết ở Inception và Construction: [Q2-ah]
  - 5 theme dựng sẵn phải đạt Lighthouse ≥ 95 và không có lỗi a11y nghiêm trọng, nên bảng màu có độ tương phản kém sẽ làm trượt chỉ số. [Q5-sd] [Q6-sd]
  - U11 đổi giao diện của site đang chạy thật, nên logo hỏng hoặc theme khó đọc lộ ngay; giảm nhẹ bằng giá trị mặc định bằng giao diện hiện tại khi chưa cấu hình. [Q7-ic]
  - Kiểm tra Lighthouse và a11y chỉ đo Public site, nên theme Admin không được đo tự động ở bản đầu. [Q6-sd]

## Scope Boundary

- Trong phạm vi: logo chọn từ Media (mặc định dùng chung, đặt riêng được cho từng site); favicon; 5 theme dựng sẵn cho Public site và theme riêng cho Admin chọn độc lập; dòng bản quyền một chuỗi có chỗ chèn năm và tên site; đổi trong Admin thì Public site hiện trong vòng 10 giây; chưa cấu hình thì giao diện y hệt hiện tại; Lighthouse ≥ 95 và không lỗi a11y nghiêm trọng trên Public site. [Q3-ic] [Q4-ic] [Q5-ic] [Q10-ic] [Q7-ic] [Q2-sd] [Q5-sd] [Q6-sd]
- Có thể hoãn khi quá tải: bản logo cho giao diện tối (dark mode). [Q1-sd]
- Ngoài phạm vi: theme tự đổi theo lịch, nhập CSS tùy ý hoặc tải phông chữ riêng, branding khác nhau theo trang hoặc ngôn ngữ. [Q8-ic]
- Chi tiết: scope-document và intent-backlog trong `ideation/scope-definition/`. Thứ tự làm: dependency-first. Không có mốc cứng. [Q3-sd] [Q4-sd]

## Concept Visuals

- Không thực hiện ở Ideation: màn hình Cài đặt (A7) sẽ có mockup tinh ở Refined Mockups trong Inception. Stage Rough Mockups đã được bỏ qua.

## Team Plan

- Chủ dự án làm một mình cùng AI, không có cam kết thời gian hay nguồn lực thêm. Stage Team Formation đã được bỏ qua. [Q3-ah]

## Go/No-Go Recommendation

- Go: chủ dự án quyết định chuyển sang Inception với phạm vi đã duyệt. [Q1-ah]

## Assumptions & Open Questions

None.
