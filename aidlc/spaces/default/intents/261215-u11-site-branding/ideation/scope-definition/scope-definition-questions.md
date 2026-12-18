# Scope Definition – Câu hỏi làm rõ (U11 u11-site-branding)

Đầu vào: `intent-statement.md` của Intent Capture (logo dùng chung cộng logo riêng từng site, theme dựng sẵn chọn độc lập cho từng site, bản quyền một chuỗi, các điều bản đầu không làm). Các câu dưới chỉ hỏi những gì Intent Capture chưa chốt.

## Q1. [Chủ sản phẩm] Khả năng nào có thể hoãn sang sau nếu bản đầu quá tải? (select all that apply)

Ở Intent Capture bạn đã xác nhận cả logo, favicon, logo dark mode, theme và bản quyền. Câu này hỏi mức bắt buộc: chọn mọi khả năng bạn chấp nhận hoãn khi cần cắt phạm vi. Bỏ trống một mục nghĩa là mục đó bắt buộc.

- A. Favicon
- B. Logo dark mode
- C. Theme riêng cho trang Admin (Public site vẫn có theme)
- D. Logo riêng cho từng site (giữ logo dùng chung)
- E. Không hoãn khả năng nào, tất cả bắt buộc
- X. Other (please specify)

[Answer]: B. Logo dark mode

## Q2. [Chủ sản phẩm] Dòng bản quyền một chuỗi: năm có tự cập nhật không?

Mô tả ban đầu của bạn nói bản quyền "song ngữ", còn ở Intent Capture bạn chọn một chuỗi duy nhất cho cả hai ngôn ngữ. Footer hiện tự thay năm hiện tại và tên site trong mẫu. Câu này chốt cách xử lý để không mất việc tự cập nhật năm ngoài ý muốn.

- A. Chuỗi cố định do chủ site tự gõ (kể cả năm); năm không tự đổi
- B. Chuỗi có chỗ chèn năm tự cập nhật và tên site; chủ site sửa phần chữ còn lại
- C. Chuỗi cố định do chủ site gõ, nhưng năm vẫn tự cập nhật khi có chỗ chèn năm
- D. Chưa xác định
- X. Other (please specify)

[Answer]: B. Chuỗi có chỗ chèn năm tự cập nhật và tên site; chủ site sửa phần chữ còn lại

## Q3. [Chủ sản phẩm] Ưu tiên thứ tự làm trong Unit này?

- A. Dependency-first: phần lưu và đọc cài đặt (API, làm mới trang) trước, màn hình Cài đặt sau
- B. Value-first: logo và bản quyền (thấy ngay) trước, theme sau
- C. Risk-first: theme và kiểm tra Lighthouse/a11y trước vì rủi ro cao nhất
- D. Chưa xác định
- X. Other (please specify)

[Answer]: A. Dependency-first: phần lưu và đọc cài đặt (API, làm mới trang) trước, màn hình Cài đặt sau

## Q4. [Chủ sản phẩm] Có mốc thời gian cứng nào không?

Ở Intent Capture bạn nói có một đợt sắp tới cần bộ nhận diện riêng. Câu này hỏi đợt đó có ngày cụ thể không, vì ngày sẽ ảnh hưởng thứ tự với U12 và U14 đang chờ phía sau.

- A. Không có mốc cứng
- B. Có một ngày cụ thể (nêu ngày và khả năng gắn với nó ở Other)
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A. Không có mốc cứng

## Q5. [Thiết kế] Bản đầu có bao nhiêu theme dựng sẵn?

Ở Intent Capture bạn chọn theme dựng sẵn; "3 đến 5" chỉ là ví dụ lúc hỏi. Theme hiện tại của site luôn là một lựa chọn để chưa cấu hình thì giao diện không đổi.

- A. 3 theme (gồm theme hiện tại)
- B. 5 theme (gồm theme hiện tại)
- C. Chỉ 2 theme (theme hiện tại và một theme nữa)
- D. Chưa xác định; chốt ở Requirements Analysis
- X. Other (please specify)

[Answer]: B. 5 theme (gồm theme hiện tại)

## Q6. [Thiết kế] Kiểm tra Lighthouse và trợ năng (a11y) áp dụng cho trang nào?

Chỉ số thành công đã chốt là Lighthouse ≥ 95 và không có lỗi a11y nghiêm trọng. Câu này chốt phạm vi đo.

- A. Chỉ Public site, với mọi theme dựng sẵn
- B. Public site với mọi theme dựng sẵn và trang đăng nhập Admin với theme mặc định
- C. Cả Public site và Admin, với mọi theme dựng sẵn của từng bên
- D. Chưa xác định
- X. Other (please specify)

[Answer]: A. Chỉ Public site, với mọi theme dựng sẵn

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
