# User Flow – U5 Media

Đầu vào: `ideation/intent-capture/intent-statement.md`, `ideation/scope-definition/scope-document.md`, `ideation/scope-definition/intent-backlog.md`, `wireframes.md` và `rough-mockups-questions.md`.

## Flow 1: Tải ảnh lên

Persona: chủ site (quản trị).
Trigger: cần ảnh cho dự án.

1. Màn hình Media -> bấm Tải lên hoặc kéo thả -> hệ thống kiểm tra loại và kích thước.
2. Hợp lệ -> hệ thống nén, chuyển WebP, xóa thông tin ẩn, lưu -> ảnh hiện trong lưới với đường dẫn công khai.

Success outcome: ảnh xuất hiện trong lưới, nút Sao chép URL cho đường dẫn công khai ổn định.
Error paths:
- SVG, loại khác, hoặc lớn hơn 5 MB -> thông báo nêu tên file và giới hạn -> chọn file khác.
- Lỗi mạng hoặc máy chủ -> giữ lưới, hiện lỗi -> Thử lại.

## Flow 2: Đặt ảnh bìa cho dự án

Persona: chủ site.
Trigger: muốn dự án có ảnh bìa.

1. Màn hình Media -> bấm "Đặt làm ảnh bìa dự án" trên một ảnh -> hộp thoại chọn dự án.
2. Chọn dự án, bấm Đặt ảnh bìa -> hệ thống lưu, đăng ký ảnh đang dùng.
3. Site public -> thẻ dự án và trang chi tiết hiện ảnh bìa.

Success outcome: thông báo "Đã đặt ảnh bìa, trang public cập nhật trong vài giây"; ảnh hiện ở thẻ và trang chi tiết.
Bổ sung (approval-handoff Q1): dự án đã có ảnh bìa có thêm hành động "Gỡ ảnh bìa" để bỏ liên kết; ảnh cũ trở về trạng thái không dùng và xóa được.
Error paths:
- Lỗi lưu -> giữ hộp thoại, hiện lỗi -> Thử lại.
- Không có dự án -> "Chưa có dự án để gắn ảnh bìa".

## Flow 3: Xóa ảnh

Persona: chủ site.
Trigger: ảnh không còn cần.

1. Màn hình Media -> bấm Xóa -> hệ thống kiểm tra ảnh có đang được dùng.
2. Không dùng -> hộp xác nhận -> xóa; đang dùng -> hộp thông báo chặn, liệt kê nội dung đang dùng.

Success outcome: ảnh không dùng biến khỏi lưới; ảnh đang dùng vẫn còn và người dùng biết nội dung nào đang dùng.
Error paths:
- Lỗi xóa -> giữ ảnh, hiện lỗi -> Thử lại.

## Flow 4: Người xem thấy ảnh bìa

Persona: người xem site (nhà tuyển dụng).
Trigger: mở danh sách hoặc chi tiết dự án.

1. Trang danh sách dự án -> hiện thẻ có ảnh bìa; bấm thẻ -> trang chi tiết với ảnh bìa lớn.

Success outcome: ảnh hiện nhanh, đúng ngôn ngữ của trang.
Error paths:
- Ảnh không tải được -> nền trung tính, bố cục không giật.
- Dự án chưa có ảnh bìa -> bố cục không ảnh.

## Sơ đồ điều hướng

```
Admin: Media --> [Tải lên] --> lưới ảnh
                    |             |-- [Đặt làm ảnh bìa] --> hộp thoại --> lưu
                    |             |-- [Sao chép URL]
                    |             |-- [Xóa] --> xác nhận hoặc chặn
Site:  Danh sách dự án --> thẻ có ảnh bìa --> Chi tiết dự án
```
<!-- Text fallback: Trong admin, màn hình Media dẫn tới tải lên và lưới ảnh; từ mỗi ảnh có thể đặt ảnh bìa qua hộp thoại, sao chép URL hoặc xóa qua xác nhận hoặc chặn. Trên site, danh sách dự án có thẻ có ảnh bìa dẫn tới trang chi tiết dự án. -->

## Assumptions & Open Questions

None.
