# Logical Components – u2-admin-inbox

Đầu vào: `functional-spec.md`, `tech-stack-decisions.md`.

| Thành phần | Nằm ở | Trách nhiệm | Phạm vi hỏng |
|---|---|---|---|
| Endpoint inbox | API hiện có, nhóm admin | Danh sách, chi tiết, đánh dấu, xóa, đếm chưa đọc | Chỉ inbox |
| Truy vấn và lưu tin | Application và Infrastructure | Đọc, đổi thời điểm đọc, xóa trên bảng của u1 | Chỉ inbox |
| Màn Tin nhắn | Ứng dụng admin | Route, hai bố cục, trạng thái | Chỉ màn đó |
| Bộ giữ số chưa đọc | Khung admin | Một nguồn cho sidebar và màn Tin nhắn | Lỗi thì giữ giá trị cũ hoặc ẩn |

## Gắn vào ứng dụng admin hiện có

- Mục "Tin nhắn" trong sidebar đổi từ mục mờ thành liên kết; test đang đếm số mục mờ phải cập nhật theo.
- Ngăn sidebar dưới 1024 px đóng khi chọn mục.
- Thêm route cho danh sách và cho chi tiết tin; số trang là tham số truy vấn, mã tin là một đoạn đường dẫn.
- Toast cần loại không tự ẩn cho lỗi; hộp xác nhận mở thì phím Esc chỉ đóng hộp.
- Chọn lại đúng tin đang mở phải được tính là một lần mở (đánh dấu đã đọc).

## Sources

- `functional-spec.md`; mã ứng dụng admin hiện có.

## Assumptions & Open Questions

None.
