# Initiative Brief – U8 Liên hệ

Căn cứ: `intent-statement.md`, `stakeholder-map.md`, `scope-document.md`, `intent-backlog.md`, `wireframes.md`, `user-flow.md` và `approval-handoff-questions.md`.

## Ý định và vấn đề

Làm Unit U8 `u8-contact`: site có kênh liên hệ và kênh đó chống lạm dụng ngay từ lần ra mắt đầu. Người gửi gồm nhà tuyển dụng, HR, khách hàng tiềm năng, đồng nghiệp và người đọc blog; người nhận là chủ site, đọc tin trong inbox của trang admin. Không có lý do khẩn: U8 là Unit kế tiếp theo kế hoạch.

## Kiểm chứng thị trường, khả thi, đội

Market Research, Feasibility & Constraints và Team Formation đã bỏ qua theo lựa chọn của chủ dự án (dự án một người, stack và ràng buộc đã chốt từ các công việc trước). Chủ dự án xác nhận không có rủi ro nghiêm trọng mới và không có ràng buộc nguồn lực.

## Phạm vi

- Trong phạm vi (đều Must): API nhận tin (kiểm tra hợp lệ, Turnstile ở máy chủ, giới hạn tần suất, hash IP), tự xóa tin sau 6 tháng, inbox admin (xem, đánh dấu đã đọc, xóa), trang liên hệ công khai (form, Turnstile, lỗi song ngữ, giữ nội dung khi lỗi).
- Ngoài phạm vi: trả lời tin trong admin, đính kèm file, email báo tin mới, phân luồng, gắn nhãn, tìm kiếm trong inbox.
- Thứ tự xây: dependency-first (API, rồi inbox admin, rồi trang công khai). Không có hạn chót cứng.

## Khái niệm thiết kế

Dùng lại wireframe P7 và A4 đã duyệt; lối vào gồm mục Liên hệ trên thanh điều hướng cộng nút kêu gọi ở trang chủ và trang CV; Tin nhắn dùng bố cục hai khung cho máy tính; giữ nút "Đánh dấu chưa đọc" và số tin chưa đọc ở thanh bên. Chi tiết: `wireframes.md`, `user-flow.md`.

## Chỉ số thành công

Tin hợp lệ tới inbox mà người gửi không mất nội dung khi lỗi tạm thời; spam bị chặn mà người gửi thật không bị chặn nhầm; chủ site đọc, đánh dấu đã đọc và xóa được tin (kiểm tay).

## Khuyến nghị Go/No-go

Go: chuyển sang Inception với phạm vi hiện tại (quyết định của chủ dự án).

## Assumptions & Open Questions

None.
