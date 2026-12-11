# Intent Backlog – U8 Liên hệ

Căn cứ: `intent-statement.md`, `scope-document.md` và câu trả lời Q1–Q6 của Scope Definition. Thứ tự là dependency-first (Q4). Ưu tiên theo MoSCoW; mọi mục trong phạm vi đều là Must (Q2, Q3, Q6).

| # | Proto-Unit | Nội dung | MoSCoW | Phụ thuộc |
| --- | --- | --- | --- | --- |
| 1 | API nhận tin | Lưu tin; kiểm tra hợp lệ ở API; xác minh Turnstile ở máy chủ; giới hạn tần suất; hash IP (không lưu IP thô) | Must | – |
| 2 | Tự xóa sau 6 tháng | Xóa tin quá 6 tháng kể từ ngày nhận | Must | 1 |
| 3 | Inbox admin | Màn Tin nhắn: xem, đánh dấu đã đọc, xóa tay | Must | 1 |
| 4 | Trang liên hệ công khai | Form tên, email, nội dung; kiểm tra ở trình duyệt; widget Turnstile; báo lỗi song ngữ và giữ nội dung khi lỗi | Must | 1 |

Ngoài backlog (không làm lần đầu): trả lời tin trong admin, đính kèm file, email báo tin, phân luồng, gắn nhãn, tìm kiếm trong inbox.

## Assumptions & Open Questions

None.
