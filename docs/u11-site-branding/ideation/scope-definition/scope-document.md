# Scope Document – U11 `u11-site-branding`

## Sources

- [Q1] `scope-definition-questions.md` Q1: chỉ logo dark mode có thể hoãn; mọi khả năng còn lại bắt buộc.
- [Q2] `scope-definition-questions.md` Q2: bản quyền là chuỗi có chỗ chèn năm tự cập nhật và tên site, chủ site sửa phần chữ còn lại.
- [Q3] `scope-definition-questions.md` Q3: làm theo thứ tự dependency-first.
- [Q4] `scope-definition-questions.md` Q4: không có mốc thời gian cứng.
- [Q5] `scope-definition-questions.md` Q5: 5 theme dựng sẵn, gồm theme hiện tại.
- [Q6] `scope-definition-questions.md` Q6: Lighthouse và a11y chỉ đo trên Public site, với mọi theme dựng sẵn.
- [Q1-ic] `intent-capture-questions.md` Q1: vừa muốn tự đổi không cần deploy, vừa cần bộ nhận diện riêng cho một đợt sắp tới.
- [Q3-ic] `intent-capture-questions.md` Q3: logo, logo riêng từng site, bản dark mode, favicon.
- [Q4-ic] `intent-capture-questions.md` Q4: theme dựng sẵn.
- [Q5-ic] `intent-capture-questions.md` Q5: theme của hai site chọn độc lập.
- [Q6-ic] `intent-capture-questions.md` Q6: bản quyền một chuỗi cho cả hai ngôn ngữ.
- [Q7-ic] `intent-capture-questions.md` Q7: số đo thành công.
- [Q8-ic] `intent-capture-questions.md` Q8: các điều bản đầu không làm.
- [Q10-ic] `intent-capture-questions.md` Q10: mặc định dùng chung một logo, cho phép đặt riêng cho từng site.

## Upstream

- Phạm vi dưới đây dựa trên `intent-statement` (`ideation/intent-capture/intent-statement.md`): vấn đề, số đo thành công và các điều bản đầu không làm.

## In Scope

- Chủ site đặt logo cho Public site và Admin từ một màn hình Cài đặt trong Admin; logo chọn từ thư viện ảnh (Media). Mặc định dùng chung một logo, có thể đặt logo riêng cho từng site. [Q3-ic] [Q10-ic]
- Chủ site đặt favicon. [Q3-ic] [Q1]
- Chủ site đặt bản logo cho giao diện tối (dark mode); đây là khả năng duy nhất có thể hoãn. [Q3-ic] [Q1]
- Chủ site chọn theme cho Public site trong 5 theme dựng sẵn (gồm theme hiện tại) bằng một lần bấm; Admin cũng có theme riêng chọn độc lập. [Q4-ic] [Q5-ic] [Q5] [Q1]
- Chủ site đặt dòng bản quyền một chuỗi dùng cho cả hai ngôn ngữ; chuỗi có chỗ chèn năm tự cập nhật và tên site, chủ site sửa phần chữ còn lại. [Q6-ic] [Q2]
- Đổi logo, theme hoặc bản quyền trong Admin thì Public site hiện thay đổi trong vòng 10 giây, không cần deploy lại. [Q7-ic]
- Khi chưa cấu hình gì, giao diện của cả hai site giống hệt hiện tại. [Q7-ic]
- Điểm Lighthouse ≥ 95 (gồm Accessibility ≥ 95) và không có lỗi a11y nghiêm trọng trên Public site với mọi theme dựng sẵn. [Q7-ic] [Q6]

## Out of Scope

- Theme tự đổi theo lịch hoặc theo ngày. [Q8-ic]
- Nhập CSS tùy ý hoặc tải phông chữ riêng. [Q8-ic]
- Branding khác nhau theo từng trang hoặc từng ngôn ngữ. [Q8-ic]

## Minimum Viable Scope

- Bản đầu gồm toàn bộ mục In Scope; chỉ logo dark mode có thể hoãn khi quá tải. [Q1]
- Kiểm tra Lighthouse và a11y không áp dụng cho Admin ở bản đầu. [Q6]

## Sequencing and Dependencies

- Thứ tự làm: dependency-first, tức phần lưu và đọc cài đặt (API, làm mới trang Public) trước, màn hình Cài đặt trong Admin sau. [Q3]
- Phụ thuộc vào thư viện ảnh Media (U5, đã xong) để chọn logo và favicon. [Q3-ic]

## Timeline Constraints

- Không có mốc thời gian cứng gắn với khả năng nào của U11. [Q4]

## Assumptions & Open Questions

None.
