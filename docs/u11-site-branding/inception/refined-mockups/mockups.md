# Mockups – U11 Site Branding

Đầu vào: `inception/requirements-analysis/requirements.md` (FR21–FR27, NFR21–NFR25) và [Q1]–[Q4] trong `refined-mockups-questions.md`. User Stories đã bỏ qua nên mỗi màn hình trích dẫn thẳng yêu cầu. Ideation bỏ qua Rough Mockups nên đây là lần vẽ đầu. Nhãn màn hình `S1`–`S6` chỉ dùng trong U11 (không trùng nhãn A-xx của U6). Chữ tiếng Việt là bản mặc định để duyệt; bản tiếng Anh tương ứng nằm trong bảng dịch ở Code Generation (FR6.6).

Thanh bên Admin thêm mục "Cài đặt giao diện" ngay sau "Media" (trước "Tin nhắn").

## S1. Cài đặt giao diện (A7 trong unit-of-work)  (FR26.1–FR26.6, FR21.1)

```
+---------------------------------------------------------------------+
| Cài đặt giao diện                                       [ Lưu ]     |
| Chưa lưu thay đổi  -  Public site cập nhật trong vài giây sau khi lưu |
|---------------------------------------------------------------------|
| 1. Logo                                      [ Khôi phục mặc định ] |
|   Logo dùng chung     [thu nhỏ]  [ Chọn ảnh ] [ Gỡ ảnh ]            |
|   Bản cho giao diện tối (không bắt buộc)  [thu nhỏ] [Chọn][Gỡ]      |
|   [ ] Đặt logo riêng cho Public site        (mở thêm 2 ô chọn ảnh) |
|   [ ] Đặt logo riêng cho Admin              (mở thêm 2 ô chọn ảnh) |
|   Hiện ở header Public site:  (o) Logo cạnh tên site                |
|                               ( ) Logo thay tên site                |
|---------------------------------------------------------------------|
| 2. Favicon                                   [ Khôi phục mặc định ] |
|   Ảnh vuông  [thu nhỏ]  [ Chọn ảnh ] [ Gỡ ảnh ]                     |
|   Cần ảnh vuông, tối thiểu N x N px (N chốt ở Functional Design)    |
|---------------------------------------------------------------------|
| 3. Theme                                     [ Khôi phục mặc định ] |
|   Public site:  [Claude*] [Ocean ] [Forest ] [Violet ] [Slate ]     |
|   Admin:        [Claude*] [Ocean ] [Forest ] [Violet ] [Slate ]     |
|   (mỗi thẻ có ô màu mẫu; dấu * ở đây là "Đang chọn" bằng chữ)       |
|---------------------------------------------------------------------|
| 4. Bản quyền                                 [ Khôi phục mặc định ] |
|   [ © {year} {name}. All rights reserved.                      ]    |
|   Dùng {year} cho năm hiện tại và {name} cho tên site.              |
|---------------------------------------------------------------------|
| Xem trước    ( ) Sáng  (o) Tối                                      |
|   +-------------- Public site --------------+ +----- Admin -------+ |
|   | [logo] Tên site     Dự án  CV  Liên hệ  | | [logo] |  Đăng nhập| |
|   | ...                                      | | Hồ sơ  |  [logo]   | |
|   | © 2026 Tên site. All rights reserved.    | | ©...   |  ©...     | |
|   +-----------------------------------------+ +-------------------+ |
+---------------------------------------------------------------------+
```
<!-- Text fallback: Màn hình Cài đặt giao diện có tiêu đề, nút Lưu duy nhất, dòng trạng thái chưa lưu; bốn nhóm Logo, Favicon, Theme, Bản quyền, mỗi nhóm có nút Khôi phục mặc định; nhóm Logo có logo dùng chung, bản tối không bắt buộc, hai hộp đánh dấu đặt logo riêng cho Public site và cho Admin, và lựa chọn kiểu hiển thị ở header; nhóm Theme có hai hàng thẻ theme, một cho Public site một cho Admin; nhóm Bản quyền có một ô văn bản với {year} và {name}; cuối trang có công tắc Sáng/Tối và hai khung xem trước thu nhỏ của Public site và Admin. -->

- **Một nút Lưu** cho cả màn hình, lưu cả bản một lần [Q4]. Nếu một nhóm không hợp lệ thì không lưu gì: lỗi hiện ngay dưới nhóm đó, focus chuyển vào ô lỗi đầu tiên, mọi giá trị đang chọn giữ nguyên, tiêu đề nhóm có dấu "!" kèm chữ "cần sửa" (FR26.5; NFR24).
- **Khôi phục mặc định** từng nhóm [Q4 của Requirements]: bấm thì mở hộp xác nhận S4 nêu tên nhóm; xác nhận chỉ đưa nhóm về mặc định **trong màn hình** (chưa lưu), có thể hoàn lại bằng cách rời trang không lưu; áp dụng thật khi bấm Lưu (FR26.4).
- Logo riêng cho Public site hoặc Admin: bỏ đánh dấu thì ảnh riêng bị gỡ khỏi bản đang soạn, dùng lại logo chung (FR22.1). Bản tối chỉ là ảnh phụ: khi giao diện tối mà không có bản tối thì dùng bản thường (FR22.2).
- Chọn ảnh mở hộp chọn ảnh dùng lại `ImagePickerDialog` của U6 (S2). Ô thu nhỏ có chữ thay thế nêu tên ảnh; ảnh không tải được hiện ô "Không tải được ảnh" kèm nút Chọn lại (FR22.4 và R-07).
- Hai hàng thẻ theme [Q1]: mỗi thẻ là một nút radio có nhãn "Public site: Ocean", có ô màu mẫu (nền, chữ, nút chính) và dấu "Đang chọn" bằng chữ, không chỉ màu hay viền (NFR24). Hai hàng hoạt động độc lập (FR24.2).
- Ô bản quyền là văn bản thuần một dòng; `{year}` và `{name}` là chỗ chèn (đề xuất cần xác nhận ở Functional Design, OQ-U11-5; giới hạn độ dài ở OQ-U11-3); trường hợp ô trống thì dùng mẫu mặc định (FR25.3). Thông báo lỗi nêu giới hạn độ dài khi vượt.
- **Favicon** áp cho cả Public site và Admin (một favicon chung của site, khớp FR23); chưa đặt thì cả hai dùng `icon.svg` hiện tại. Ô chọn favicon chỉ có ô thu nhỏ, khung xem trước không vẽ favicon vì nó nằm ngoài trang (tab của trình duyệt).
- **Xem trước** [Q2]: hai khung thu nhỏ dựng ngay trong trang bằng chính các token của theme đang chọn, phản ánh cả giá trị chưa lưu; công tắc Sáng/Tối chỉ đổi khung xem trước, không đổi chế độ của người đang dùng Admin. Khung xem trước là hình minh họa (`aria-hidden`, kèm một dòng mô tả bằng chữ ngay trên) nên trình đọc màn hình không đọc nội dung giả (NFR24).
- **Trạng thái:** đang tải (skeleton các nhóm), lỗi tải (thông báo và Thử lại; không hiện biểu mẫu rỗng), chưa lưu, đang lưu (nút Lưu vô hiệu, chống bấm đúp, FR26.6), đã lưu ("Đã lưu, Public site cập nhật trong vài giây"), lỗi xác thực (như trên), xung đột phiên bản (S5), mất kết nối (giữ giá trị, thông báo và Thử lại), phiên hết hạn (giữ giá trị, hướng dẫn đăng nhập lại).
- Rời màn hình khi có thay đổi chưa lưu thì hỏi "Bỏ thay đổi chưa lưu?" (FR26.5).
- Dưới `lg`: các nhóm xếp dọc, hai hàng thẻ theme tự xuống dòng, hai khung xem trước xếp dọc; dùng được từ 360 px (NFR24).

## S2. Hộp chọn ảnh cho logo và favicon  (FR22.1, FR22.5, FR22.6, FR23.1)

Dùng lại `ImagePickerDialog` và `MediaGrid` của U6/U5 (không vẽ lại). Khác biệt:

- Tiêu đề hộp theo ô đang chọn ("Chọn logo dùng chung", "Chọn ảnh favicon").
- Chỉ ảnh raster có sẵn trong Media; không có SVG (FR22.6).
- Chọn ảnh làm favicon mà ảnh không vuông hoặc nhỏ hơn mức tối thiểu: hộp không đóng, hiện lỗi dưới lưới "Ảnh phải vuông và tối thiểu N x N px; ảnh này là W x H px" (FR23.3).
- Trạng thái: như U6 (đang tải, trống "Chưa có ảnh nào, hãy tải ảnh ở trang Media", lỗi tải và Thử lại).
- **Ở trang Media**: xóa một ảnh đang làm logo hoặc favicon bị chặn bằng chính thông báo "đang dùng" của U6, nêu thêm tên chỗ dùng: "Ảnh này đang được dùng làm Logo dùng chung trong Cài đặt giao diện. Gỡ ảnh khỏi cài đặt rồi mới xóa được." (chữ bổ sung này cần có ở bảng dịch; FR22.5, FR7.4). Nếu ảnh vẫn mất vì lý do khác, ô logo hiện trạng thái `broken` (S1).

## S3. Header và footer của Public site  (FR22.3, FR22.4, FR25.1–FR25.3)

```
Kiểu "Logo cạnh tên site":
+------------------------------------------------+
| [logo]  Tên site            Dự án  CV  Liên hệ |
+------------------------------------------------+
Kiểu "Logo thay tên site" (tên site vẫn có trong alt):
+------------------------------------------------+
| [   logo   ]                Dự án  CV  Liên hệ |
+------------------------------------------------+
Chưa có logo ảnh (mặc định như hiện tại):
+------------------------------------------------+
| Tên site                    Dự án  CV  Liên hệ |
+------------------------------------------------+
Footer: © 2026 Tên site. All rights reserved.
```
<!-- Text fallback: Header Public site có ba kiểu: logo cạnh tên site, logo thay tên site với tên site làm chữ thay thế, và chưa có logo thì chỉ có tên site như hiện tại; footer hiện dòng bản quyền đã cấu hình. -->

- Logo là liên kết về trang chủ như tên site hiện nay; kiểu "thay tên" có `alt` là tên site, kiểu "cạnh tên" có `alt` rỗng vì tên đã có bằng chữ (tránh đọc đôi).
- Logo có chiều cao tối đa theo header, giữ tỷ lệ ảnh, `width` và `height` khai báo sẵn nên trang không xê dịch (FR22.7; NFR21). Ảnh logo không tải được thì hiện tên site bằng chữ, không hiện biểu tượng ảnh hỏng và không xê dịch bố cục (R-07).
- Giao diện tối dùng bản logo tối nếu có, không thì bản thường (FR22.2).
- Footer: dòng bản quyền là văn bản thuần, chỗ chèn năm và tên site được thay khi dựng trang (FR25.1, FR25.4).
- **Cài đặt không đọc được** (API lỗi, chậm quá thời hạn chờ hoặc trả dữ liệu hỏng, NFR22): trang vẫn dựng bình thường, không lỗi 5xx và không xê dịch bố cục; header hiện tên site bằng chữ, theme Claude, footer dùng bản quyền mặc định. Giá trị cài đặt đã lưu gần nhất không được giữ lại để dùng thay thế (đơn giản, nhất quán với Admin); thời hạn chờ cụ thể chốt ở NFR Requirements. Trạng thái này đúng với mọi trang Public site và có kiểm tra E2E (C21).

## S4. Hộp xác nhận (khôi phục mặc định, bỏ thay đổi)  (FR26.4, FR26.5)

```
+-----------------------------------------------+
| Khôi phục nhóm "Theme" về mặc định?           |
| Public site sẽ dùng theme Claude và Admin sẽ  |
| dùng theme Claude. Chưa áp dụng cho tới khi   |
| bạn bấm Lưu.                                  |
|                    [ Hủy ]  [ Khôi phục ]     |
+-----------------------------------------------+
| Bỏ thay đổi chưa lưu?                         |
|                    [ Ở lại ]  [ Bỏ thay đổi ] |
+-----------------------------------------------+
```
<!-- Text fallback: Hộp xác nhận khôi phục mặc định nêu tên nhóm và hệ quả, có nút Hủy và Khôi phục; hộp bỏ thay đổi chưa lưu có nút Ở lại và Bỏ thay đổi. -->

- `AlertDialog`; focus ban đầu vào nút an toàn (Hủy, Ở lại). Nội dung nêu rõ nhóm nào và giá trị mặc định là gì.

## S5. Xung đột phiên bản  (FR21.5)

Dùng lại `ConflictDialog` của U6, nhưng vì cài đặt là một bản duy nhất nên hộp chỉ có hai nút và **không có hộp thứ hai**:

- "Tải bản mới": nội dung hộp nêu ngay "Các giá trị bạn đang chọn sẽ bị mất"; bấm là nạp bản mới nhất vào màn hình, trạng thái về `default`.
- "Giữ giá trị của tôi": đóng hộp, màn hình giữ nguyên giá trị đang chọn, **số phiên bản nền được cập nhật lên bản mới nhất** (lấy ngầm từ API), nút Lưu vẫn bật; lần bấm Lưu kế tiếp lưu đè bản mới bằng giá trị của chủ site (một lựa chọn chủ động). Nếu lấy số phiên bản nền thất bại thì nút Lưu tắt kèm thông báo "Không cập nhật được, hãy thử lại" và nút Thử lại.

Nội dung nêu "Cài đặt đã đổi ở nơi khác"; hộp là `alertdialog`, focus vào "Giữ giá trị của tôi". Cách hiển thị khác biệt giữa hai bên (nếu có) chốt ở Functional Design (OQ-U11-1).

## S6. Admin: thanh bên và trang đăng nhập  (FR22.4, FR25.2, FR27.1, FR27.2)

```
Thanh bên sau khi đăng nhập:        Trang đăng nhập:
+---------------------+             +-------------------------------+
| [logo] Tên site     |             |            [logo]             |
| Tổng quan           |             |        Đăng nhập Admin        |
| Hồ sơ  Kinh nghiệm  |             |  Tài khoản [______________]   |
| ...                 |             |  Mật khẩu  [______________]   |
| Media               |             |            [ Đăng nhập ]      |
| Cài đặt giao diện   |             |                               |
| Tin nhắn            |             | © 2026 Tên site. All rights...|
| ------------------- |             +-------------------------------+
| © 2026 Tên site ... |
+---------------------+
```
<!-- Text fallback: Thanh bên Admin có logo và tên site ở đầu, các mục điều hướng gồm Cài đặt giao diện sau Media, và dòng bản quyền ở chân; trang đăng nhập có logo ở giữa phía trên, biểu mẫu đăng nhập và dòng bản quyền ở chân. -->

- Logo của Admin theo FR22.1: logo riêng của Admin nếu có, không thì logo chung, không thì tên site bằng chữ.
- Theme của Admin áp ngay khi khung Admin tải. Trang đăng nhập là ứng dụng tĩnh nên **chấp nhận một khoảnh khắc ngắn hiện giao diện mặc định** rồi đổi sang giao diện đã cấu hình khi API công khai trả lời (theme mặc định không làm đau mắt; quyết định này nhẹ hơn việc giữ trang trống chờ API và không chặn đăng nhập). Giá trị theme của lần trước được giữ ở trình duyệt để tránh nháy ở lần mở sau (cách làm chốt ở NFR Design); trang đăng nhập lấy logo, theme và bản quyền qua API công khai (FR27.1). Khi API đó lỗi hoặc chậm quá thời hạn chờ, trang đăng nhập hiện giao diện mặc định (không có logo ảnh, theme Claude, bản quyền mặc định) và việc đăng nhập không bị chặn hay chậm hơn (FR27.2; NFR22; thời hạn chờ cụ thể chốt ở NFR Requirements, R-01).
- Tên site ở Admin lấy từ cùng API công khai (nguồn chốt ở Functional Design, OQ-U11-3).
- Ở chân thanh bên, dòng bản quyền nhỏ, có thể xuống nhiều dòng, không cắt chữ.
- Dưới `lg`, thanh bên là ngăn kéo (Drawer có sẵn): logo ở đầu ngăn kéo, bản quyền ở chân ngăn kéo.

## Câu hỏi mở phát sinh ở Refined Mockups

- **OQ-U11-5** Cú pháp chỗ chèn trong chuỗi bản quyền (đề xuất `{year}` và `{name}`, khớp `footer.copyright` hiện có), hành vi khi chủ site gõ sai hoặc xóa chỗ chèn, và nguồn "tên site" dùng cho `{name}`, thanh bên Admin và trang đăng nhập (FR21.1 chưa có trường tên site riêng; hiện tên site lấy từ Hồ sơ). Chốt ở Functional Design. (Phát sinh từ nhận xét R-04 của bước đánh giá Requirements và Refined Mockups; `requirements.md` đã duyệt không đổi.)
