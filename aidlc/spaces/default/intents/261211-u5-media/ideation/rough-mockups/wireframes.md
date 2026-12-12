# Wireframes – U5 Media

Đầu vào: `ideation/intent-capture/intent-statement.md`, `ideation/scope-definition/scope-document.md`, `ideation/scope-definition/intent-backlog.md` và `rough-mockups-questions.md`. Màn hình Media (A3) đã có mô tả ở `docs/ideation/rough-mockups/wireframes.md` và `docs/inception/refined-mockups/mockups.md`; tài liệu này mở rộng A3 với phần ảnh bìa dự án (Q1) và phần hiển thị trên site (Q2). Khung admin (thanh bên, header, hộp xác nhận, thông báo) đã có từ U4 và không vẽ lại.

## A3. Media (admin)

```
+----------------------------------------------------------------+
| [Menu]  Admin                         [VI|EN]  [Tài khoản]     |
+--------------+-------------------------------------------------+
| Tổng quan    | Media                          [ Tải lên ảnh ]  |
| Media  <     | ----------------------------------------------- |
| Tin nhắn     | Kéo thả ảnh vào đây hoặc bấm Tải lên            |
| ...          | JPEG, PNG, WebP, GIF, tối đa 5 MB               |
|              |                                                 |
|              | +--------+ +--------+ +--------+ +--------+     |
|              | | ảnh 1  | | ảnh 2  | | ảnh 3  | | ảnh 4  |     |
|              | | alt    | | alt    | | alt    | | alt    |     |
|              | | Đang   | |        | |        | |        |     |
|              | | dùng:2 | |        | |        | |        |     |
|              | | [Copy] | | [Copy] | | [Copy] | | [Copy] |     |
|              | | [Bìa]  | | [Bìa]  | | [Bìa]  | | [Bìa]  |     |
|              | | [Xóa]  | | [Xóa]  | | [Xóa]  | | [Xóa]  |     |
|              | +--------+ +--------+ +--------+ +--------+     |
+--------------+-------------------------------------------------+
```
<!-- Text fallback: Màn hình Media có header admin, thanh bên với mục Media đang chọn, vùng kéo thả để tải ảnh, và lưới ảnh; mỗi ảnh có mô tả (alt), số nơi đang dùng, nút Sao chép URL, nút Đặt làm ảnh bìa dự án và nút Xóa. -->

- Mỗi ảnh có: mô tả (alt) hai ngôn ngữ (Could), nút Sao chép URL, nút "Đặt làm ảnh bìa dự án", nút Xóa, và số nơi đang dùng.
- **Trạng thái:**
  - Trống: "Chưa có ảnh nào. Tải ảnh đầu tiên." kèm nút Tải lên.
  - Đang tải: thanh tiến độ cho từng file; danh sách tải lên có tên file.
  - Lỗi file: thông báo nêu tên file và giới hạn (loại JPEG, PNG, WebP, GIF; tối đa 5 MB); SVG và loại khác bị từ chối trước khi lưu.
  - Lỗi mạng hoặc máy chủ: giữ danh sách, nút Thử lại.
  - Nhiều ảnh: danh sách phân trang hoặc cuộn có giới hạn, hiện tổng số ảnh.
- **Truy cập:** `h1` là "Media"; vùng `main` chứa lưới; thanh bên là `nav` có nhãn; điểm vào bàn phím là nút Tải lên; vùng thả có nút thay thế cho người không dùng chuột.

## A3a. Hộp thoại đặt ảnh bìa dự án

```
+--------------------------------------------+
| Đặt làm ảnh bìa dự án                  [x] |
| Ảnh: ảnh 2                                  |
| Chọn dự án:                                 |
| ( ) Dự án A      ( ) Dự án B                |
| ( ) Dự án C                                 |
|                                             |
|              [ Hủy ]   [ Đặt ảnh bìa ]      |
+--------------------------------------------+
```
<!-- Text fallback: Hộp thoại có tiêu đề, tên ảnh, danh sách dự án chọn một, nút Hủy và nút Đặt ảnh bìa. -->

- Dự án đã có ảnh bìa: hiện ghi chú "Đang dùng ảnh khác; đặt mới sẽ thay thế".
- Dự án đã có ảnh bìa có nút "Gỡ ảnh bìa" (cần xác nhận); gỡ hoặc thay thì ảnh cũ giảm số "Đang dùng" và có thể xóa được (approval-handoff Q1).
- **Trạng thái:** không có dự án nào: "Chưa có dự án để gắn ảnh bìa"; lỗi lưu: giữ hộp thoại và hiện lỗi với nút Thử lại; thành công: đóng hộp thoại, thông báo "Đã đặt ảnh bìa, trang public cập nhật trong vài giây".
- **Truy cập:** `role="dialog"` có tên; khóa focus trong hộp thoại; Esc để đóng; trả focus về nút "Đặt làm ảnh bìa dự án"; nhóm lựa chọn dùng `fieldset` và `legend`.

## A3b. Xóa ảnh

- Ảnh không được dùng: hộp xác nhận nêu tên ảnh, sau đó xóa.
- Ảnh đang được dùng: hộp thông báo chặn xóa, liệt kê nội dung đang dùng ảnh (ví dụ tên dự án) và không có nút xác nhận xóa. Việc chặn hẳn đã chốt ở ADR-009.
- **Truy cập:** hộp xác nhận là `dialog`, focus vào nút an toàn (Hủy), Esc để đóng.

## P1. Thẻ dự án và trang chi tiết dự án (site public)

```
Danh sách dự án                      Chi tiết dự án
+----------------------+             +----------------------------+
| [ ảnh bìa 16:9     ] |             | [  ảnh bìa lớn           ] |
| Tên dự án            |             | Tên dự án                  |
| Tóm tắt              |             | Mô tả, công nghệ, liên kết |
+----------------------+             +----------------------------+
```
<!-- Text fallback: Thẻ dự án trong danh sách có ảnh bìa tỉ lệ 16:9, tên và tóm tắt; trang chi tiết có ảnh bìa lớn ở đầu, rồi tên, mô tả, công nghệ và liên kết. -->

- Ảnh phục vụ qua đường dẫn công khai ổn định, định dạng WebP.
- **Trạng thái:** dự án chưa có ảnh bìa: thẻ và trang không chừa chỗ trống, hiện bố cục không ảnh; ảnh lỗi tải: hiện nền trung tính, giữ chiều cao để không giật bố cục.
- **Truy cập:** ảnh bìa dùng mô tả (alt) theo ngôn ngữ trang; khi chưa có alt thì dùng tên dự án; `h1` là tên dự án ở trang chi tiết.

## Assumptions & Open Questions

- Quy tắc xóa ảnh đang dùng (chặn hẳn) lấy từ ADR-009 trong tài liệu đã duyệt; chưa xác nhận lại trong U5. [assumption]
- Số lượng ảnh dự kiến nhỏ (vài chục), nên lưới đơn giản với phân trang là đủ. [assumption]
