# User Flow – U8 Liên hệ

Căn cứ: `intent-statement.md`, `scope-document.md` (value stream) và `intent-backlog.md`; bố cục theo `wireframes.md`.

## Luồng người gửi (happy path)

```
Header/CTA -> Trang Lien he -> Dien Ten, Email, Noi dung
   -> Turnstile qua -> bam Gui
   -> API kiem tra, gioi han tan suat, luu tin (hash IP)
   -> Thong bao cam on tai cho, form trong
```

<!-- Text fallback: Người gửi vào trang Liên hệ từ thanh điều hướng hoặc nút kêu gọi, điền tên, email và nội dung, qua Turnstile, bấm Gửi; API kiểm tra, giới hạn tần suất và lưu tin kèm hash IP; trang hiện lời cảm ơn tại chỗ và form trống. -->

## Nhánh lỗi của người gửi

| Điều kiện | Kết quả | Nội dung đã gõ |
| --- | --- | --- |
| Thiếu hoặc sai trường | Lỗi dưới ô, focus vào ô lỗi đầu tiên | Giữ nguyên |
| Turnstile không qua | Thông báo, cho thử lại | Giữ nguyên |
| Vượt giới hạn tần suất | Thông báo song ngữ trong trang | Giữ nguyên |
| Lỗi tạm thời ở máy chủ | Thông báo thử lại | Giữ nguyên |
| Bấm Gửi hai lần | Chỉ tạo một tin | – |

## Luồng chủ site (admin)

```
Dang nhap admin -> Tin nhan -> chon tin trong danh sach
   -> khung chi tiet hien noi dung, tin tu danh dau da doc
   -> [Danh dau chua doc] hoac [Xoa] (co xac nhan)
Tin qua 6 thang ke tu ngay nhan -> tu xoa
```

<!-- Text fallback: Chủ site đăng nhập admin, mở Tin nhắn, chọn một tin trong danh sách; khung chi tiết hiện nội dung và tin tự đánh dấu đã đọc; chủ site có thể đánh dấu chưa đọc hoặc xóa có xác nhận; tin quá 6 tháng kể từ ngày nhận tự xóa. -->

- Chủ site biết có tin mới bằng cách mở inbox trong admin; không có email báo tin (Intent Capture, intent-statement).

## Thông tin kiến trúc màn hình

- Public: Header (có mục Liên hệ) → Trang Liên hệ (form) và các nút kêu gọi ở trang chủ và trang CV.
- Admin: Khung admin → Tin nhắn (danh sách và chi tiết).

## Assumptions & Open Questions

None.
