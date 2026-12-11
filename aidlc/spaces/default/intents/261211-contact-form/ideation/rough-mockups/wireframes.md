# Wireframes – U8 Liên hệ

Căn cứ: `intent-statement.md` (vấn đề, người gửi, chỉ số thành công), `scope-document.md` và `intent-backlog.md` (bốn mục Must: API nhận tin, tự xóa 6 tháng, inbox admin, trang liên hệ). Câu trả lời của `rough-mockups-questions.md`: dùng lại wireframe P7 và A4 đã duyệt làm nền (Q1), lối vào gồm thanh điều hướng cộng nút kêu gọi (Q2), bố cục hai khung cho Tin nhắn (Q3), admin chỉ máy tính (Q4), trợ năng theo mức dự án (Q5).

## Thông tin chung

- Public: trang Liên hệ dùng được trên mọi cỡ màn hình, từ điện thoại.
- Admin: màn Tin nhắn thiết kế cho máy tính; không thiết kế cách hiển thị màn hẹp của admin.
- Trợ năng: dùng được bằng bàn phím, mọi ô có nhãn, lỗi bằng chữ (không chỉ màu), thông báo trạng thái đọc được bằng trình đọc màn hình.

## Lối vào trang Liên hệ

```
Header public:  [Logo]  Home  Projects  Blog  CV  [Lien he]  [EN|VI] [sang/toi]

Trang chu / Trang CV:
+------------------------------------------+
| ...noi dung trang...                     |
|            [ Lien he voi toi ]  (CTA)    |
+------------------------------------------+
```

<!-- Text fallback: Mục Liên hệ nằm trên thanh điều hướng của mọi trang công khai; ngoài ra trang chủ và trang CV có thêm nút kêu gọi dẫn tới trang Liên hệ. -->

- **Trợ năng:** mục Liên hệ trong `nav`; nút CTA là liên kết có chữ rõ, vào được bằng phím Tab.

## P7. Trang Liên hệ

```
+------------------------------------------------+
| [Header public]                                |
|------------------------------------------------|
| h1  Contact                                    |
|                                                |
| Ten *                                          |
| [......................................]       |
| Email *                                        |
| [......................................]       |
|   (loi ngay duoi o, bang chu)                  |
| Noi dung *                                     |
| [......................................]       |
| [......................................]       |
|                                                |
| [ Turnstile ]                                  |
|                                                |
| [ Gui ]     Ghi chu: Chinh sach rieng tu       |
|                                                |
| Vung thong bao (aria-live): cam on / loi       |
+------------------------------------------------+
```

<!-- Text fallback: Trang Liên hệ có tiêu đề h1, ba ô Tên, Email, Nội dung với nhãn phía trên, lỗi hiện ngay dưới ô bằng chữ, xác minh Turnstile, nút Gửi, ghi chú dẫn tới Chính sách riêng tư và một vùng thông báo trạng thái. -->

- **Trạng thái:**
  - thiếu hoặc sai trường: lỗi cụ thể dưới ô (cả khi API từ chối), giữ nguyên nội dung đã gõ;
  - Turnstile không qua: thông báo và cho thử lại, nội dung còn nguyên;
  - vượt giới hạn tần suất: thông báo song ngữ trong trang, nội dung còn nguyên;
  - đang gửi: nút vô hiệu và hiện "Đang gửi…"; bấm đúp chỉ tạo một tin;
  - gửi thành công: thông báo cảm ơn tại chỗ, form trống, không chuyển trang;
  - lỗi tạm thời ở máy chủ: thông báo thử lại, nội dung còn nguyên.
- **Trợ năng:** h1 "Contact"; landmark `header`, `nav`, `main`, `footer`; điểm vào bàn phím là ô Tên; mỗi ô có label; lỗi bằng chữ và nhận focus ở ô đầu tiên bị lỗi.

## A4. Tin nhắn (admin, máy tính)

```
+----------------------------------------------------------------+
| [Logo] Portfolio Admin                       [VI|EN] [tai khoan]|
|----------------------------------------------------------------|
| Sidebar      | Tin nhan                                         |
| Dashboard    | +-----------------------+------------------------+|
| ...          | | Danh sach             | Chi tiet               ||
| Tin nhan (3) | | * Nguoi gui A  09/12  | Tu: Nguoi gui A        ||
| ...          | |   Trich noi dung...   | Email: a@example       ||
|              | |   Nguoi gui B  08/12  | Nhan luc: 09/12 10:30  ||
|              | |   Trich noi dung...   |                        ||
|              | |                       | Noi dung day du ...    ||
|              | |                       | [Danh dau chua doc]    ||
|              | |                       | [Xoa]                  ||
|              | +-----------------------+------------------------+|
|              | Ghi chu: tin tu xoa sau 6 thang ke tu ngay nhan   |
+----------------------------------------------------------------+
```

<!-- Text fallback: Màn Tin nhắn có hai khung cạnh nhau: bên trái là danh sách tin (người gửi, trích nội dung, ngày, dấu chưa đọc), bên phải là chi tiết tin được chọn kèm nút Đánh dấu chưa đọc và Xóa; dưới cùng có ghi chú tin tự xóa sau 6 tháng. -->

- **Hành vi:** chọn một tin ở danh sách thì khung chi tiết hiện tin đó và tin tự đánh dấu đã đọc; có nút "Đánh dấu chưa đọc"; Xóa có hộp xác nhận nêu tên người gửi.
- **Trạng thái:**
  - không có tin: "Hộp thư trống";
  - chưa chọn tin: khung chi tiết hiện lời nhắc chọn một tin;
  - đang tải hoặc lỗi tải: thông báo và cho thử lại.
- **Trợ năng:** h1 "Tin nhắn"; landmark `main` và `nav` của khung admin; điểm vào bàn phím là danh sách tin, chọn tin bằng phím mũi tên hoặc Tab và Enter; hộp xác nhận xóa giữ focus trong hộp.

## Assumptions & Open Questions

None.
