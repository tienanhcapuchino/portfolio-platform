# Scope Definition – Câu hỏi làm rõ (U8 liên hệ)

Đầu vào: `intent-statement.md` của Intent Capture (vấn đề, người gửi, chỉ số thành công, các mục ngoài phạm vi đã chốt).

## Q1. [Chủ sản phẩm] Phạm vi tối thiểu có giá trị

Phạm vi nhỏ nhất của U8 mà bạn vẫn coi là ra mắt được là gì?

- A. Trang liên hệ với form (tên, email, nội dung) có Turnstile, API nhận tin kèm giới hạn tần suất và hash IP, và màn Tin nhắn trong admin (xem, đã đọc, xóa)
- B. Như A nhưng chưa có màn Tin nhắn trong admin (xem tin trực tiếp trong database)
- C. Như A cộng thêm tự xóa tin sau 6 tháng ngay trong lần này
- D. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q2. [Chủ sản phẩm] Tự xóa tin sau 6 tháng

Việc tự xóa tin sau 6 tháng nằm ở đâu so với lần ra mắt đầu?

- A. Bắt buộc trong U8 (Must): chính sách riêng tư đã ghi 6 tháng nên phải làm cùng lúc
- B. Nên có trong U8 nhưng có thể làm ngay sau ra mắt (Should)
- C. Để sang Unit khác, U8 chỉ cho xóa tay
- D. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q3. [Chủ sản phẩm] Phân loại Must và Nice-to-have

Chọn những mục là **Must** của U8 (chọn tất cả phù hợp, ví dụ `A, B`). Mục không chọn là Nice-to-have.

- A. Form có kiểm tra hợp lệ ở trình duyệt và ở API, báo lỗi song ngữ và giữ nguyên nội dung người dùng đã nhập khi lỗi
- B. Xác minh Turnstile ở trình duyệt và ở máy chủ
- C. Giới hạn tần suất ở API (lớp thứ hai) và hash IP (không lưu IP thô)
- D. Inbox admin: xem, đánh dấu đã đọc, xóa
- X. Other (please specify)

[Answer]: A, B, C, D

## Q4. [Chủ sản phẩm] Thứ tự làm

Bạn muốn xây U8 theo thứ tự nào?

- A. Dependency-first: API và dữ liệu trước, rồi inbox admin, rồi trang công khai (form)
- B. Value-first: trang công khai và API trước (kênh nhận tin chạy sớm), inbox admin sau
- C. Risk-first: phần chống lạm dụng (Turnstile, giới hạn tần suất, CSP cho Turnstile) trước, rồi phần còn lại
- D. Not yet defined: để Delivery Planning quyết
- X. Other (please specify)

[Answer]: A

## Q5. [Chủ sản phẩm] Hạn chót

- A. Không có hạn chót cứng
- B. Có hạn chót (ghi ngày và lý do ở Other)
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q6. [Chủ sản phẩm] Xác nhận: tự xóa 6 tháng có nằm trong phạm vi tối thiểu không

Ở Q1 bạn chọn phạm vi tối thiểu "đủ bộ" (A, không liệt kê tự xóa), còn ở Q2 bạn chọn tự xóa 6 tháng là Must trong U8. Hai câu này chưa khớp hẳn: phạm vi tối thiểu có gồm tự xóa không?

- A. Có: phạm vi tối thiểu gồm cả tự xóa sau 6 tháng (Q2 quyết)
- B. Không: tự xóa là Must nhưng làm sau, không chặn lần ra mắt đầu của form
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
