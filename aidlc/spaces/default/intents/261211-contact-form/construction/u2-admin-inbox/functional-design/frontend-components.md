# Frontend Components – u2-admin-inbox

Đầu vào: `mockups.md` A4, `interaction-spec.md`, `rules.md`, `functional-spec.md`. Nằm trong ứng dụng admin hiện có.

## Cây thành phần

```
AdminShell
  Sidebar
    mục Tin nhắn + UnreadBadge
  nút mở sidebar (<1024 px) + UnreadBadge
  MessagesScreen
    MessageList
      dòng tin (nút chọn)
      điều khiển phân trang
    MessageDetail
      DeleteMessageDialog
    ghi chú tự xóa sau 6 tháng
```

## Thuộc tính và trạng thái

| Thành phần | Nhận | Trạng thái | Phát ra |
|---|---|---|---|
| MessagesScreen | `page`, `selectedId` từ URL | đang tải, trống, sẵn sàng, lỗi | đổi URL |
| MessageList | `items`, `page`, `total`, `selectedId` | theo MessagesScreen | `onSelect(id)`, `onPage(n)` |
| MessageDetail | `messageId` | chưa chọn, đang tải, hiện tin, lỗi | `onToggleRead`, `onDelete` |
| DeleteMessageDialog | tên người gửi, `open` | đóng, mở, đang xóa | `onConfirm`, `onCancel` |
| UnreadBadge | `count` | ẩn, số, 99+ | không |

Số chưa đọc được giữ ở một chỗ trong khung admin để sidebar, nút mở sidebar và màn Tin nhắn dùng chung (BR7.1).

## Địa chỉ

- Danh sách: đường dẫn màn Tin nhắn kèm số trang.
- Chi tiết: cùng đường dẫn kèm mã tin; dưới 1024 px địa chỉ này là bước thứ hai.

## Tương tác và trợ năng

- Danh sách là `ul`, dòng đang mở có `aria-current`; dấu chưa đọc có chữ "Chưa đọc" ẩn.
- Nút "Quay lại danh sách" (dưới 1024 px) trả focus về dòng đã chọn.
- `DeleteMessageDialog` là `AlertDialog`, focus mặc định ở Hủy, `Esc` đóng.
- Toast lỗi không tự ẩn.
- Mọi chữ có vi và en theo bộ từ điển hiện có.

## Điểm nối API

Dùng client sinh từ hợp đồng; thao tác ghi gửi kèm header chống CSRF như các lời gọi admin hiện có. Màn hình không có form nhập liệu.

## Assumptions & Open Questions

None.
