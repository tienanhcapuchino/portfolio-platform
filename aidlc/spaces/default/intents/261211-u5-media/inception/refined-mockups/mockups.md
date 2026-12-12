# Mockups – U5 Media

Đầu vào: `ideation/rough-mockups/wireframes.md`, `ideation/rough-mockups/user-flow.md`, `inception/user-stories/stories.md` (US7.1–US7.7), `inception/requirements-analysis/requirements.md` và [Q1]–[Q2] trong `refined-mockups-questions.md`. Thiết kế khung admin (thanh bên, header, `[VI|EN]`, thông báo) và token dùng lại từ chương trình (`design-system-mapping.md`), không vẽ lại.

## A3. Media (admin)  (US7.1, US7.2, US7.3)

```
+----------------------------------------------------------------+
| Admin                                [VI|EN]  [Tài khoản]      |
+-------------+--------------------------------------------------+
| Tổng quan   | Media (24 ảnh)                  [ Tải lên ảnh ]  |
| Media  <    |--------------------------------------------------|
| Tin nhắn    | +----------------------------------------------+ |
|             | |  Kéo thả ảnh vào đây hoặc bấm "Chọn ảnh"     | |
|             | |  JPEG, PNG, WebP, GIF - tối đa 5 MB mỗi ảnh  | |
|             | +----------------------------------------------+ |
|             | Đang tải: anh-1.png  [=====>    ] 60%            |
|             | Lỗi: logo.svg - Không hỗ trợ SVG. Chọn JPEG...   |
|             | +--------+ +--------+ +--------+ +--------+      |
|             | | ảnh    | | ảnh    | | ảnh    | | ảnh    |      |
|             | | Dùng:1 | | Chưa   | | Dùng:2 | | Chưa   |      |
|             | | [...]  | | [...]  | | [...]  | | [...]  |      |
|             | +--------+ +--------+ +--------+ +--------+      |
|             | Trang 1/3  [Trước] [Sau]                         |
+-------------+--------------------------------------------------+
```
<!-- Text fallback: Màn hình Media có tiêu đề kèm tổng số ảnh, nút Tải lên, vùng kéo thả, danh sách tiến độ và lỗi theo từng file, lưới ảnh (mỗi ô có ảnh thu nhỏ, nhãn số nơi đang dùng, menu hành động), và phân trang. -->

- **Lưới:** 2 cột ở `xs` đến `md`, 3 cột ở `lg`, 4 cột ở `xl`; ô có ảnh thu nhỏ tỷ lệ 1:1 cắt giữa, nhãn "Dùng: n" hoặc "Chưa dùng" bằng chữ (không chỉ màu), và menu hành động (nút ba chấm, vùng chạm ≥ 44 px) gồm Sao chép URL, Đặt làm ảnh bìa dự án, Xóa; thêm Sửa mô tả khi US7.7 làm. [Q2]
- **Tên ảnh:** là tên file gốc người dùng chọn (đã làm sạch ký tự lạ), lưu cùng ảnh; cho phép trùng tên. Để phân biệt, nhãn truy cập, tiêu đề hộp thoại và menu luôn ghép thêm ngày giờ tải lên ngắn, ví dụ "anh-2.png (12/12 10:31)". Hai lần tải cùng một file là hai ảnh riêng (đường dẫn riêng).
- **Tải lên:** nút "Chọn ảnh" trong vùng thả là cách thay thế bàn phím; tiến độ mỗi file có tên file và `Progress`; file lỗi hiện thông báo riêng từng file kèm tên file, lý do và giới hạn, không chặn các file hợp lệ. (US7.1)
- **Phân trang:** 24 ảnh mỗi trang. Ở `xs` thanh bên là ngăn mở từ nút Menu (như các màn hình admin khác).
- **Sau khi tải lên đạt 100%:** hàng file chuyển sang "Đang xử lý ảnh…" cho đến khi máy chủ lưu xong; ảnh vượt giới hạn xử lý hiện lỗi "Ảnh quá lớn để xử lý; chọn ảnh nhỏ hơn" (AC7.1.5).
- **Trạng thái:** trống ("Chưa có ảnh nào. Tải ảnh đầu tiên."), đang tải (skeleton lưới), lỗi tải danh sách (thông báo và nút Thử lại), nhiều ảnh (phân trang có tổng số), 1 ảnh (lưới một ô).
- **Truy cập:** `h1` "Media"; `main` chứa lưới; điểm vào bàn phím là nút Tải lên; mỗi ô là phần tử có nhãn "Ảnh <tên>, dùng n nơi".

## A3a. Hộp thoại "Đặt làm ảnh bìa dự án"  (US7.4)

```
+---------------------------------------------+
| Đặt làm ảnh bìa dự án                  [x]  |
| [thu nhỏ ảnh]  anh-2.webp                   |
|                                             |
| Chọn dự án                                  |
| (o) Dự án A                                 |
| ( ) Dự án B   (đang dùng ảnh khác)          |
| ( ) Dự án C                                 |
|                                             |
|          [ Hủy ]   [ Đặt ảnh bìa ]          |
+---------------------------------------------+
```
<!-- Text fallback: Hộp thoại có tiêu đề, ảnh thu nhỏ và tên ảnh, nhóm chọn một dự án trong đó dự án đã có ảnh bìa ghi chú "đang dùng ảnh khác", và hai nút Hủy và Đặt ảnh bìa. -->

- Chỉ liệt kê dự án chưa xóa mềm. Dự án đã có ảnh bìa ghi chú "đang dùng ảnh khác; đặt mới sẽ thay thế" và, khi đặt xong, ảnh cũ trở về "Chưa dùng" nếu không còn nơi nào dùng (AC7.4.2). Nút "Đặt ảnh bìa" tắt cho đến khi chọn một dự án. Hộp này không có lối gỡ ảnh bìa (chỉ có một lối vào gỡ ở A3c).
- Hộp thoại chỉ dựng ở màn hình Media; khi danh sách dự án đang tải hiện skeleton, lỗi tải hiện thông báo và nút Thử lại.
- **Trạng thái:** không có dự án ("Chưa có dự án để gắn ảnh bìa", chỉ còn nút Đóng); đang lưu (nút có trạng thái đang xử lý, hộp không đóng); lỗi lưu (giữ hộp, thông báo lỗi, nút Thử lại); ảnh vừa bị xóa ở nơi khác (từ chối, đóng hộp, làm mới lưới, AC7.4.5); thành công (đóng hộp, thông báo "Đã đặt ảnh bìa, trang public cập nhật trong vài giây", số "Dùng" tăng).

## A3b. Xóa ảnh  (US7.3)

- Ảnh chưa dùng: `AlertDialog` "Xóa ảnh <tên>?", nút Hủy (focus mặc định) và Xóa (destructive).
- Ảnh đang dùng: hộp thông báo chặn "Không thể xóa: ảnh đang được dùng bởi" kèm danh sách tên dự án (ghi thêm "(đã xóa mềm)" nếu có), chỉ có nút Đóng, và dòng chỉ dẫn "Dùng 'Gỡ khỏi ảnh bìa dự án' trong menu của ảnh, rồi xóa lại". Hộp này không chứa nút gỡ.
- Trạng thái xóa: đang xóa (nút đang xử lý, hộp không đóng), lỗi xóa (giữ hộp, thông báo lỗi, nút Thử lại), thành công (đóng hộp, ảnh biến khỏi lưới, thông báo "Đã xóa ảnh").

## A3c. Gỡ ảnh bìa  (US7.5)

- **Lối vào duy nhất:** mục "Gỡ khỏi ảnh bìa dự án" trong menu hành động của ảnh; chỉ hiện khi ảnh đang là ảnh bìa của ít nhất một dự án. Không có lối gỡ ở hộp A3a hay A3b, nên không có hộp thoại lồng nhau.
- `AlertDialog` "Gỡ ảnh khỏi ảnh bìa dự án" liệt kê các dự án đang dùng ảnh này làm ảnh bìa (chọn một hoặc nhiều, ghi "(đã xóa mềm)" nếu có); Hủy là focus mặc định, nút "Gỡ ảnh bìa" tắt cho đến khi chọn. Thành công: số "Dùng" giảm, thông báo "Đã gỡ ảnh bìa, trang public cập nhật trong vài giây"; focus trả về nút ba chấm của ảnh.
- Trạng thái: đang xử lý, lỗi (giữ hộp, Thử lại), ảnh đã hết dùng ở nơi khác (đóng hộp, làm mới lưới).

## P1. Thẻ dự án và trang chi tiết dự án (site public)  (US7.6)

```
Thẻ dự án (danh sách)                Trang chi tiết dự án
+-----------------------+            +----------------------------------+
| [ảnh bìa 16:9 cắt giữa]|            | [ảnh bìa 16:9, rộng hết cột     ] |
| Tên dự án             |            | Tên dự án (h1)                   |
| Tóm tắt               |            | Mô tả, công nghệ, liên kết       |
+-----------------------+            +----------------------------------+
```
<!-- Text fallback: Thẻ dự án có ảnh bìa tỷ lệ 16:9 cắt giữa ở trên, rồi tên và tóm tắt; trang chi tiết có ảnh bìa 16:9 rộng hết cột, tiếp đó là tên dự án (h1), mô tả, công nghệ và liên kết. -->

- Ảnh bìa tỷ lệ 16:9, cắt giữa, không méo (`object-fit: cover`); `Card` giữ khung cố định để không giật bố cục. [Q1]
- **Trạng thái:** chưa có ảnh bìa (bố cục không ảnh, không chừa khoảng trống, FR7C.4); ảnh không tải được (nền trung tính cùng tỷ lệ); đang tải (nền trung tính, ảnh nạp lười ngoài khung nhìn).
- **Truy cập:** alt là mô tả của ảnh theo ngôn ngữ trang, nếu chưa có thì tên dự án (AC7.6.3).

## A3d. Sửa mô tả ảnh (US7.7, Could)

```
+---------------------------------------------+
| Mô tả ảnh                              [x]  |
| anh-2.png (12/12 10:31)                     |
| Mô tả tiếng Việt  [______________________] |
| Mô tả tiếng Anh   [______________________] |
|          [ Hủy ]   [ Lưu mô tả ]            |
+---------------------------------------------+
```
<!-- Text fallback: Hộp thoại có tên ảnh, hai ô nhập mô tả tiếng Việt và tiếng Anh có nhãn, và hai nút Hủy và Lưu mô tả. -->

- Hai ô có nhãn hiển thị; để trống thì trang public dùng tên dự án làm alt (AC7.6.3); lưu thành công đóng hộp và báo "Đã lưu mô tả"; lỗi lưu giữ hộp và Thử lại. Hộp đóng thì focus về nút ba chấm. Chỉ làm khi US7.7 không bị cắt.

## Bảng tương ứng story → màn hình

| Story | Màn hình |
|---|---|
| US7.1 | A3 (vùng tải lên, tiến độ, lỗi) |
| US7.2 | A3 (lưới, menu hành động) |
| US7.3 | A3, A3b |
| US7.4 | A3, A3a |
| US7.5 | A3, A3c |
| US7.6 | P1 |
| US7.7 | A3, A3d (Could) |

## Assumptions & Open Questions

- Mô tả ảnh (US7.7) chỉ làm khi story này không bị cắt. [assumption]
