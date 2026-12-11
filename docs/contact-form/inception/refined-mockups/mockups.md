# Refined Mockups – U8 Liên hệ

Đầu vào: `wireframes.md` và `user-flow.md` (Ideation), `stories.md` (US1.1–US4.1), `requirements.md` (FR1–FR4, NFR1–NFR10), câu trả lời [Q1]–[Q5] của `refined-mockups-questions.md`. Mockup nền: P7 và A4 đã duyệt ở `docs/inception/refined-mockups/mockups.md`; tài liệu này mở rộng chúng cho U8 và thay thế phần của chúng khi lệch. Wireframe dùng chữ không dấu trong khung ASCII để giữ thẳng hàng; nhãn thật có dấu.

## Quyết định thiết kế

| Chủ đề | Quyết định | Nguồn |
|---|---|---|
| Breakpoint, vùng chạm, sáng/tối | Giữ nguyên bảng chung đã duyệt (480/768/1024/1280, vùng chạm 44 px, sáng/tối) | mockup nền |
| Admin dưới 1024 px | Màn Tin nhắn responsive từ 360 px: dưới 1024 px danh sách và chi tiết thành hai bước, bảng thành thẻ; thay quyết định "admin chỉ máy tính" của Rough Mockups | [Q1] |
| Thông báo ở trang Liên hệ | Toast; thành công và lỗi đều nằm trong vùng `aria-live`; toast lỗi không tự ẩn | [Q2] |
| Turnstile | Chế độ Managed, nằm giữa ô Nội dung và nút Gửi, đổi sáng/tối theo giao diện | [Q3] |
| Số tin chưa đọc | Huy hiệu số cạnh mục Tin nhắn, kèm chữ ẩn cho trình đọc màn hình | [Q4] |
| Dòng danh sách tin | Người gửi, trích nội dung, ngày nhận, dấu chưa đọc (không hiện email trong danh sách) | [Q5] |

## Lối vào (US1.1)

```
Header (>=1024):  Ten  Projects Blog CV [Lien he] [EN|VI][o]
Header (<1024):   Ten                  [EN|VI][o][=]   -> ngan menu co muc Lien he

Trang chu / CV (cuoi phan mo dau):
   [ Lien he voi toi ]   (nut chinh, >=44px)
```

<!-- Text fallback: Mục Liên hệ nằm trong thanh điều hướng ngang từ 1024 px và trong ngăn menu dưới 1024 px; trang chủ và trang CV có nút chính "Liên hệ với tôi" dẫn tới trang Liên hệ. -->

- Mục điều hướng và nút kêu gọi chỉ hiện khi cờ `FEATURE_CONTACT` bật.
- **Trợ năng:** mục là liên kết trong `nav`; nút kêu gọi là liên kết có chữ rõ, cao tối thiểu 44 px.

## P7. Trang Liên hệ `/contact` (US1.2, US1.3, US1.4, US2.2)

```
xs/sm (<768) , 1 cot                     md+ , cot noi dung toi da 640 px, can giua
+--------------------------+             +--------------------------------------+
| h1 Contact               |             | h1 Contact                           |
| mo ta ngan 1-2 dong      |             | mo ta ngan 1-2 dong                  |
| Ten (bat buoc)           |             | Ten (bat buoc)                       |
| [____________________]   |             | [__________________________________] |
| Email (bat buoc)         |             | Email (bat buoc)                     |
| [____________________]   |             | [__________________________________] |
|  (loi bang chu)          |             |  (loi bang chu)                      |
| Noi dung (bat buoc) 0/5000|            | Noi dung (bat buoc)       0/5000     |
| [____________________]   |             | [__________________________________] |
| [____________________]   |             | [__________________________________] |
| [ Turnstile (managed) ]  |             | [ Turnstile (managed) ]              |
| [ Gui ]                  |             | [ Gui ]                              |
| Thong tin chi dung de... |             | Thong tin chi dung de phan hoi; tin  |
| tu xoa sau 6 thang.      |             | tu xoa sau 6 thang. Chinh sach       |
| Chinh sach rieng tu      |             | rieng tu                              |
+--------------------------+             +--------------------------------------+
(o an honeypot: khong hien, khong nhan focus)
```

<!-- Text fallback: Trang Liên hệ có tiêu đề h1, mô tả ngắn, ba ô Tên, Email, Nội dung (có bộ đếm ký tự 0/5000) với nhãn phía trên và lỗi bằng chữ dưới ô, widget Turnstile giữa ô Nội dung và nút Gửi, rồi nút Gửi và ghi chú quyền riêng tư kèm liên kết Chính sách riêng tư; một cột trên màn hình hẹp, cột nội dung tối đa 640 px trên màn hình rộng; ô honeypot ẩn hoàn toàn. -->

- **Trạng thái:**
  - ban đầu: nút Gửi bật; Turnstile chạy; focus vào ô Tên khi mở trang;
  - nhập sai (rỗng, email sai quy tắc, ngoài độ dài): lỗi cụ thể dưới ô, focus vào ô lỗi đầu tiên, nội dung còn nguyên (AC1.3.1–AC1.3.4);
  - Turnstile chưa cấp token hoặc không qua: toast lỗi không tự ẩn, nút Gửi vẫn dùng được để thử lại sau khi widget làm mới (AC1.4.4);
  - đang gửi: nút vô hiệu, chữ "Đang gửi…", ba ô nhập chuyển sang chỉ đọc, bấm đúp chỉ một lần gửi (AC1.4.1);
  - sau mọi lần gửi lỗi đã gọi API (kể cả 429 và lỗi trường), Turnstile được làm mới để lần gửi lại có token mới;
  - thành công: toast cảm ơn song ngữ (tự ẩn sau tối thiểu 8 giây), form trống, Turnstile làm mới, không chuyển trang (AC1.2.2);
  - 429, 503, 413, 400, không có IP tin cậy: toast lỗi chung song ngữ như AC1.4.2, AC1.4.3, nội dung còn nguyên, không tự ẩn;
  - cờ tắt: 404 như mọi trang không tồn tại (AC1.1.3).
- **Trợ năng:** h1 "Contact"; landmark `header`, `nav`, `main`, `footer`; mỗi ô có `label`, `aria-invalid` và `aria-describedby` trỏ tới lỗi; toast nằm trong vùng `aria-live`; bộ đếm ký tự không đọc từng ký tự (chỉ thông báo khi sắp chạm giới hạn).

## Khung admin (US3.1)

```
+-----------------------------------------------------------+
| [Logo] Portfolio Admin                        [tai khoan] |
|-----------------------------------------------------------|
| Dashboard   |                                              |
| ...         |    noi dung man hinh                         |
| Tin nhan (3)|                                              |
+-----------------------------------------------------------+
```

<!-- Text fallback: Thanh bên admin có mục Tin nhắn kèm huy hiệu số tin chưa đọc, nằm trong khung admin dùng chung. -->

- Huy hiệu hiện số tin chưa đọc (từ 100 trở lên hiện "99+"); không có tin chưa đọc thì không hiện huy hiệu. Chữ ẩn cho trình đọc màn hình: "3 tin chưa đọc".
- Dưới 1024 px sidebar là ngăn (Sheet) theo mockup nền; khi ngăn đóng, huy hiệu cũng hiện trên nút mở ngăn để số tin chưa đọc không bị ẩn.

## A4. Tin nhắn (US3.1–US3.4)

```
lg+ (>=1024): hai khung
+------------------------+--------------------------------+
| Danh sach              | Chi tiet                       |
| * Nguoi gui A   09/12  | Tu: Nguoi gui A                |
|   Trich noi dung...    | Email: a@example.com           |
|   Nguoi gui B   08/12  | Nhan luc: 09/12/2026 10:30     |
|   Trich noi dung...    | Noi dung day du (chu thuan)    |
| [< Truoc] 1/3 [Sau >]  | [Danh dau chua doc]  [Xoa]     |
+------------------------+--------------------------------+
Ghi chu: tin tu xoa sau 6 thang ke tu ngay nhan.

< lg (<1024): hai buoc
Buoc 1: danh sach (the)      Buoc 2: chi tiet (toan man hinh)
 +--------------------+       +--------------------------+
 | * A    09/12       |       | [< Quay lai danh sach]   |
 |   Trich noi dung.. |  -->  | Tu / Email / Nhan luc    |
 | B   08/12          |       | Noi dung day du          |
 | [< Truoc] [Sau >]  |       | [Danh dau chua doc][Xoa] |
 +--------------------+       +--------------------------+
```

<!-- Text fallback: Màn Tin nhắn từ 1024 px có hai khung: bên trái danh sách tin (người gửi, trích nội dung, ngày, dấu chưa đọc, phân trang 20 tin), bên phải chi tiết tin với nút Đánh dấu chưa đọc và Xóa; dưới 1024 px chia thành hai bước: danh sách dạng thẻ rồi màn chi tiết toàn màn hình có nút quay lại; cả hai có ghi chú tin tự xóa sau 6 tháng. -->

- **Hành vi:** chọn tin thì khung chi tiết hiện đủ nội dung và tin tự đánh dấu đã đọc, số trên huy hiệu giảm; "Đánh dấu chưa đọc" đưa tin về chưa đọc; Xóa mở hộp xác nhận nêu tên người gửi, nút xác nhận "Xóa tin nhắn này", nút mặc định được focus là Hủy; xóa xong khung chi tiết về lời nhắc chọn tin (hoặc về danh sách ở màn hẹp). Nội dung luôn hiện là chữ thuần, xuống dòng giữ nguyên.
- **Trạng thái:** hộp thư trống ("Hộp thư trống"); chưa chọn tin (lời nhắc chọn một tin); đang tải (khung giữ chỗ); lỗi tải (thông báo và nút Thử lại); lỗi khi xóa hoặc đánh dấu (toast lỗi không tự ẩn, nội dung tin còn nguyên); trang cuối có ít hơn 20 tin thì không hiện nút Sau.
- **Trợ năng:** h1 "Tin nhắn"; danh sách là `ul` với mỗi dòng là nút chọn có `aria-current` cho tin đang mở; điểm vào bàn phím là danh sách, mũi tên hoặc Tab và Enter để chọn; hộp xác nhận giữ focus bên trong và trả focus về dòng cũ hoặc dòng kế sau khi đóng; dấu chưa đọc có chữ "Chưa đọc" cho trình đọc màn hình (không chỉ chấm màu).

## Bảng story → màn hình

| Story | Màn hình |
|---|---|
| US1.1 | Lối vào (header, nút kêu gọi) |
| US1.2, US1.3, US1.4, US2.2 | P7 |
| US2.1, US2.3, US2.4, US4.1 | Không có màn hình; phản hồi lỗi hiển thị trên P7 |
| US3.1 | Khung admin (huy hiệu), A4 danh sách |
| US3.2, US3.3, US3.4 | A4 chi tiết, hộp xác nhận, các trạng thái |

## Sources

- `wireframes.md`, `user-flow.md`, `stories.md`, `requirements.md`, `refined-mockups-questions.md` Q1–Q5, mockup nền `docs/inception/refined-mockups/mockups.md`

## Assumptions & Open Questions

None.
