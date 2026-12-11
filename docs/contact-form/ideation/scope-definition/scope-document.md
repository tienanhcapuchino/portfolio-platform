# Scope Document – U8 Liên hệ

Căn cứ: `intent-statement.md` (Intent Capture) và các câu trả lời trong `scope-definition-questions.md` (Q1–Q6).

## Phạm vi (in scope)

Phạm vi tối thiểu có giá trị, cũng là phạm vi của lần ra mắt đầu, gồm (Q1, Q6):

- Trang liên hệ với form tên, email, nội dung; có xác minh Turnstile.
- Nhận tin ở API, kèm giới hạn tần suất và hash IP (không lưu IP thô).
- Màn Tin nhắn trong admin: xem, đánh dấu đã đọc, xóa.
- Tự xóa tin sau 6 tháng (Must trong U8, Q2).

Các mục Must (Q3):

- Form có kiểm tra hợp lệ ở trình duyệt và ở API, báo lỗi song ngữ và giữ nguyên nội dung người dùng đã nhập khi lỗi.
- Xác minh Turnstile ở trình duyệt và ở máy chủ.
- Giới hạn tần suất ở API (lớp thứ hai) và hash IP.
- Inbox admin: xem, đánh dấu đã đọc, xóa.

## Ngoài phạm vi (out of scope)

Theo Intent Capture (intent-statement, Q6 của stage đó), lần đầu không làm:

- Trả lời tin từ trong admin.
- Đính kèm file trong form.
- Email báo tin mới, phân luồng thư, gắn nhãn và tìm kiếm trong inbox.

## Thứ tự và thời hạn

- Thứ tự xây: dependency-first, API và dữ liệu trước, rồi inbox admin, rồi trang công khai (Q4).
- Không có hạn chót cứng (Q5).

## Value stream

Người gửi mở trang liên hệ → điền form và qua Turnstile → API kiểm tra, giới hạn tần suất, lưu tin kèm hash IP → chủ site mở inbox admin, đọc, đánh dấu đã đọc hoặc xóa → tin tự xóa sau 6 tháng nếu chưa xóa tay.

## Assumptions & Open Questions

None.
