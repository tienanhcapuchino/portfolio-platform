# Mockups – U6 Admin Content

Đầu vào: `inception/user-stories/stories.md` (US1.1–US12.4), `inception/requirements-analysis/requirements.md` (FR6A–FR6H, NFR17–NFR20) và [Q1]–[Q6] trong `refined-mockups-questions.md`. Bước Ideation "rough-mockups" không chạy trong intent này nên không có `wireframes.md` và `user-flow.md`; các màn hình dưới đây được thiết kế trực tiếp từ story và yêu cầu, không bịa nội dung của tài liệu vắng mặt. Khung admin (thanh bên, header, `[VI|EN]`, thông báo, ngăn kéo dưới `lg`), token và màn Media đã có ở `docs/inception/refined-mockups/mockups.md` và `docs/u5-media/inception/refined-mockups/mockups.md`, dùng lại và không vẽ lại. Nhãn trong hình minh họa bằng tiếng Việt; mọi nhãn và thông báo thật theo ngôn ngữ admin đang chọn (FR6.6, US11.2), mặc định tiếng Anh.

Thanh bên thêm các mục: Hồ sơ, Kinh nghiệm, Kỹ năng, Dự án, Trang chính sách (cạnh Tổng quan, Media, Tin nhắn có sẵn).

## A7. Hồ sơ  (US3.1)

```
+--------------------------------------------------------------+
| Hồ sơ                                         [ Lưu ]        |
| Đã lưu lần cuối 10:31 - hiện trên site ngay sau khi lưu      |
|--------------------------------------------------------------|
| [ English ] [ Tiếng Việt ! ]                                 |
| Tên *        [__________________]                            |
| Tiêu đề ngắn [__________________]                            |
| Tóm tắt      [__________________________________]            |
| Ảnh đại diện [thu nhỏ]  [ Chọn ảnh ]  [ Gỡ ảnh ]             |
| Liên kết     GitHub [_______]  LinkedIn [_______]            |
+--------------------------------------------------------------+
```
<!-- Text fallback: Màn hình Hồ sơ có tiêu đề, nút Lưu, dòng trạng thái lưu, hai tab ngôn ngữ, các ô tên, tiêu đề ngắn, tóm tắt, ảnh đại diện chọn từ thư viện và liên kết. Không có nút tạo mới hay xóa. -->

- Hồ sơ là một bản ghi duy nhất: không có nút Tạo hay Xóa, không có trạng thái nháp hay nút Xuất bản; lưu thành công là hiện trên site trong ≤ 10 giây (AC3.1.1, AC3.1.2). Hai tab ngôn ngữ theo [Q1]; tab ngôn ngữ thiếu tên có dấu "!" kèm chữ.
- Ảnh đại diện chọn qua hộp A9b (AC3.1.4); lưu xong ảnh được đăng ký là đang dùng (US8.1).
- Các trường "Tiêu đề ngắn", "Liên kết" (GitHub, LinkedIn) trong hình chỉ là ví dụ minh họa; danh sách trường chính thức chốt ở Functional Design (OQ-U6-1).
- Điều kiện lưu: tên ở ít nhất một ngôn ngữ (AC3.1.3); các điều kiện khác của Hồ sơ chờ OQ-U6-1, màn hình dành chỗ cho thông báo lỗi dưới từng ô.
- **Trạng thái:** đang tải (skeleton biểu mẫu), lỗi tải (thông báo và Thử lại), chưa lưu, đang lưu, đã lưu, lỗi lưu (giữ chữ, báo lỗi), xung đột phiên bản (A9c), có bản giữ ở trình duyệt (A9d).

## A8. Danh sách Dự án và thùng rác  (US1.1, US1.8, US1.9, US11.1; [Q4])

```
+----------------------------------------------------------------+
| Dự án                                          [ Tạo Dự án ]   |
| [ Đang dùng (6) ] [ Thùng rác (2) ]                            |
|----------------------------------------------------------------|
| Tên dự án            Trạng thái theo ngôn ngữ   Cập nhật  ...    |
| Order Service        vi: Đã xuất bản, en: Nháp  12/12     [...] |
| Dịch vụ thanh toán   vi: Nháp, en: chưa có      11/12     [...] |
| Hệ thống báo cáo     vi: Đã xuất bản, en: Đã xuất bản 10/12 [...] |
+----------------------------------------------------------------+
Tab "Thùng rác":
| Tên dự án            Ngày xóa     [ Khôi phục ] [ Xóa hẳn ]    |
```
<!-- Text fallback: Danh sách Dự án có tiêu đề, nút Tạo Dự án, hai tab Đang dùng và Thùng rác kèm số lượng, bảng gồm tên, trạng thái xuất bản theo từng ngôn ngữ (ví dụ vi: Đã xuất bản, en: Nháp; ngôn ngữ chưa có ghi chưa có) và ngày cập nhật. Tab Thùng rác hiện tên, ngày xóa và các nút Khôi phục và Xóa hẳn. -->

- Mỗi dòng hiện tên và **trạng thái theo từng ngôn ngữ** bằng chữ, cùng một kiểu ở A8, A9 và A12: "vi: Đã xuất bản, en: Nháp"; ngôn ngữ chưa có nội dung ghi "chưa có" (thay cho cột "Ngôn ngữ" riêng; vẫn đáp ứng AC1.1.2, AC11.1.1), không chỉ màu. Cách lưu trạng thái theo từng ngôn ngữ chốt ở Functional Design (OQ-U6-5).
- **Gỡ xuất bản** đưa cả Dự án về nháp ở mọi ngôn ngữ (AC1.7.1); hộp xác nhận nêu rõ "Cả vi và en sẽ biến khỏi site trong ≤ 10 giây". Gỡ riêng một ngôn ngữ không có trong story nên không có trên màn hình. Toàn bộ dự án hiện trong một danh sách cuộn, không phân trang (AC11.1.3).
- Menu hành động mỗi dòng (nút ba chấm có nhãn "Hành động cho <tên>"): Sửa, Xuất bản hoặc Gỡ xuất bản (theo trạng thái), Xóa (đưa vào thùng rác).
- Tab "Thùng rác" dùng cùng bảng: cột tên, ngày xóa, nút Khôi phục và Xóa hẳn (AC1.8.4). "Xóa hẳn" mở hộp A13.
- Dưới `lg` bảng thành danh sách thẻ, mỗi dòng một thẻ.
- **Trạng thái:** trống ("Chưa có dự án nào. Tạo dự án đầu tiên."; thùng rác trống: "Thùng rác trống"), đang tải (skeleton cùng kích thước dòng), lỗi tải (thông báo và nút Thử lại), nhiều mục (phân trang theo số trang, 20 dòng mỗi trang, thanh chuyển trang dưới danh sách kèm tổng số mục, điều khiển trang là nút bấm được bằng bàn phím; thay cho một danh sách cuộn theo quyết định ngày 2026-12-13) (AC11.1.2, AC11.1.3).
- Khôi phục thành công: dự án trở lại tab Đang dùng với slug và nội dung cũ; thông báo "Đã khôi phục". Xóa mềm thành công: "Đã chuyển vào thùng rác". Cả hai gửi số phiên bản; lệch phiên bản thì dòng được tải lại và hiện thông báo xung đột (US7.3).

## A8b. Danh sách Kinh nghiệm  (US4.1–US4.3; [Q3])

```
+----------------------------------------------------------------+
| Kinh nghiệm                                [ Thêm kinh nghiệm ]|
|----------------------------------------------------------------|
| [::] Công ty ABC - Senior Backend Dev  (Work)   [^][v] [...]   |
| [::] Đại học XYZ - Kỹ sư phần mềm   (Education) [^][v] [...]   |
+----------------------------------------------------------------+
```
<!-- Text fallback: Danh sách Kinh nghiệm có tiêu đề, nút Thêm kinh nghiệm, mỗi dòng có tay nắm kéo, tên mục, loại Work hoặc Education, nút Lên và Xuống và menu hành động. -->

- Kéo thả bằng tay nắm "[::]" (dnd-kit), kèm nút Lên và Xuống cho bàn phím và trình đọc màn hình (AC4.3.2); mỗi lần đổi vị trí báo trong vùng `aria-live` ("Đã chuyển <tên> lên vị trí 2 trong 5"). Thứ tự lưu ngay khi thả; lệch phiên bản (hai tab cùng kéo) thì từ chối, tải lại thứ tự mới và hiện thông báo (AC4.3.3).
- "Thêm kinh nghiệm" và "Sửa" mở hộp thoại A8c; "Xóa" mở hộp A13. Mục mới nằm ở vị trí chốt ở Functional Design (AC4.1.1).
- **Trạng thái:** trống, đang tải, lỗi tải kèm Thử lại, nhiều mục; mục đang được kéo có viền nổi và nhãn "đang di chuyển".

## A8c. Hộp thoại Kinh nghiệm / Kỹ năng  (US4.1, US5.1; [Q3])

```
+---------------------------------------------+
| Thêm kinh nghiệm                       [x]  |
| [ English ] [ Tiếng Việt ! ]                |
| Loại *        (o) Work  ( ) Education       |
| Tên tổ chức * [___________________]         |
| Vị trí        [___________________]         |
| Từ [____] đến [____]  [ ] Hiện tại          |
| Mô tả         [___________________]         |
|             [ Hủy ]   [ Lưu ]               |
+---------------------------------------------+
```
<!-- Text fallback: Hộp thoại có tiêu đề, hai tab ngôn ngữ, nhóm chọn loại Work hoặc Education, các ô tên tổ chức, vị trí, thời gian, mô tả và hai nút Hủy và Lưu. -->

- Các trường trong hình (tên tổ chức, vị trí, thời gian, mô tả) chỉ là ví dụ minh họa theo thực thể Kinh nghiệm hiện có; danh sách trường chính thức của Kinh nghiệm và Kỹ năng chốt ở Functional Design (OQ-U6-1).
- **Khung Kỹ năng tối thiểu:** hộp "Thêm kỹ năng" có hai tab English/Tiếng Việt với ô "Tên *" và hai nút Hủy, Lưu; các trường khác (nhóm, mức độ) chỉ thêm nếu OQ-U6-1 chốt có.
- **Bản chưa lưu (R-02):** khi mở hộp sửa một mục (hoặc hộp "Thêm" khi có bản giữ của lần tạo mới chưa lưu) mà có bản giữ ở trình duyệt, `DraftRestoreBanner` hiện **ngay trong hộp**, trên các trường, với Khôi phục và Bỏ như A9d; "Khôi phục" điền các ô trong hộp nhưng chỉ lưu khi bấm Lưu; nếu mục đã đổi từ lúc giữ thì hộp chuyển sang chế độ so sánh A9c. Bản giữ của mục tạo mới chưa có ID được khóa theo loại nội dung, không theo ID. Xóa hẳn mục cũng xóa bản giữ của nó (AC4.2.2).
- **Trạng thái của hộp:** mặc định, có bản giữ, đang lưu, lỗi lưu (giữ chữ), xung đột phiên bản (so sánh A9c trong cùng hộp), phiên hết hạn (như A9: thông báo, chữ được giữ). Không có slug, không có trạng thái nháp (Q9 của yêu cầu).
- Lưu thành công đóng hộp, danh sách cập nhật và báo "Đã lưu, trang public cập nhật trong vài giây". Lưu lỗi giữ hộp và chữ; xung đột phiên bản mở A9c trên cùng hộp (không lồng hộp: A9c thay nội dung của hộp hiện tại thành chế độ so sánh).
- Truy cập: `role="dialog"` có tên; focus ban đầu vào ô đầu tiên; Esc đóng (hỏi xác nhận nếu có chữ chưa lưu); đóng thì focus về nút đã mở hộp.

## A8d. Danh sách Kỹ năng  (US5.1, US5.2)

- Cùng bố cục A8b nhưng không có thao tác kéo thả (yêu cầu chỉ đòi sắp xếp cho Kinh nghiệm, FR6A.5); mỗi dòng có tên, menu Sửa và Xóa. "Thêm kỹ năng" và Sửa mở hộp A8c; Xóa mở A13. Danh sách Kỹ năng phân trang 20 dòng mỗi trang như A8 (AC11.1.3); danh sách Kinh nghiệm A8b vẫn là một danh sách đủ mục.

## A9. Trình sửa Dự án  (US1.2–US1.7, US2.1–US2.3, US8.1, US8.2; [Q1])

```
lg/xl (>=1024)
+--------------------------------------------------------------+
| Dự án > Sửa: Order Service    [ Hủy ] [ Lưu ] [ Xuất bản ]   |
| Trạng thái: vi: Nháp, en: chưa có - Đã lưu 10:31 (phiên bản 7)|
|--------------------------------------------------------------|
| Slug [order-service-rewrite]  (khóa sau lần xuất bản đầu)     |
| Ảnh bìa [thu nhỏ] [ Chọn ảnh ] [ Gỡ ảnh ]                    |
| [ English ] [ Tiếng Việt ! chưa điền đủ ]                    |
| Tiêu đề  [______________________]                            |
| Tóm tắt  [______________________]                            |
| Soạn (Markdown)  [Chèn ảnh][Chèn thành phần] | Xem trước     |
| [                                  ]         | [             ] |
+--------------------------------------------------------------+
Dưới lg: tab [Soạn] [Xem trước], mỗi lúc một khung
```
<!-- Text fallback: Trình sửa Dự án có breadcrumb, nút Hủy, Lưu và Xuất bản, dòng trạng thái và số phiên bản, ô slug, ảnh bìa, hai tab ngôn ngữ, ô tiêu đề và tóm tắt, vùng soạn Markdown bên trái kèm nút chèn ảnh và chèn thành phần và vùng xem trước bên phải. Dưới 1024px soạn và xem trước là hai tab. -->

- **Slug:** tự sinh từ tiêu đề tiếng Anh (hoặc tiếng Việt nếu tiếng Anh trống) khi đang tạo và chưa xuất bản; chủ site sửa tay được cho tới lần xuất bản đầu (AC1.3.1–AC1.3.4). Sau lần xuất bản đầu ô slug bị khóa (`readonly`, kèm chữ "Đã khóa vì Dự án từng được xuất bản", kể cả sau khi gỡ xuất bản, AC1.3.5). Cả hai tiêu đề trống: ô slug trống và bắt buộc tự nhập (AC1.3.3).
- **Xuất bản:** nút "Xuất bản" mở hộp chọn ngôn ngữ cần xuất bản (English, Tiếng Việt, hoặc cả hai) kèm kết quả kiểm tra điều kiện từng ngôn ngữ: ✓ hoặc "Thiếu: tóm tắt" bằng chữ (AC1.5.1–AC1.5.3); ngôn ngữ chưa đủ điều kiện bị tắt chọn và nêu trường thiếu. Xuất bản chỉ một ngôn ngữ hiện thêm cảnh báo "Ngôn ngữ English chưa có; khách mở bản này sẽ thấy thông báo thay vì lỗi 404" (AC1.6.1). Khi Dự án đã xuất bản, nút "Gỡ xuất bản" thay nút Xuất bản (AC1.7.1).
- **Soạn nội dung:** Markdown chuẩn với thanh công cụ có "Chèn ảnh" (mở A9b) và "Chèn thành phần" (danh sách thành phần có sẵn chờ OQ-U6-3, màn hình dành chỗ cho một danh sách nhỏ). Xem trước dựng cùng đầu ra HTML với site công khai (AC2.1.1, AC2.1.3). Thành phần không thuộc danh sách bị gạch chân lỗi ngay tại vị trí, kèm chữ "Thành phần không hỗ trợ" (AC2.2.2); lưu bị từ chối và thông báo chỉ vị trí (AC2.2.3). Không có ô dán URL ảnh ngoài (AC2.3.2).
- **Lỗi lưu:** lỗi trùng slug nêu slug, nội dung đang giữ nó và "đang ở danh sách" hoặc "đang ở thùng rác" (AC1.4.2, AC1.4.3); lỗi trường quá dài nêu tên trường và ngôn ngữ (AC1.1.3, AC12.1.3); nội dung quá lớn báo "Nội dung quá lớn" (HTTP 413, AC12.1.2); mọi lỗi nằm trong vùng `aria-live` và dưới ô liên quan, bằng ngôn ngữ admin.
- **Trạng thái lưu:** "Chưa lưu" / "Đang lưu…" / "Đã lưu, trang public cập nhật trong vài giây" / lỗi kèm Thử lại. Rời trang khi chưa lưu thì hỏi xác nhận.
- **Nút Hủy:** quay về danh sách và bỏ thay đổi chưa lưu; nếu có chữ chưa lưu thì hỏi xác nhận "Bỏ thay đổi chưa lưu?" (cùng quy tắc rời trang). Bản giữ ở trình duyệt chỉ được tạo khi phiên hết hạn hoặc đóng tab (US9.1), không tạo khi chủ site chủ động Hủy.
- **Phiên hết hạn khi đang sửa:** lưu trả 401, trình sửa giữ nguyên chữ, hiện thông báo trong `role="alert"` "Phiên đã hết hạn. Chữ của bạn đã được giữ ở trình duyệt, hãy đăng nhập lại", và đưa tới màn đăng nhập; sau đăng nhập lại, mở nội dung đó thì banner A9d hiện (US9.1).
- **Trạng thái trình sửa:** đang tải (skeleton), lỗi tải (Thử lại), nội dung không tồn tại (về danh sách), có bản giữ (A9d), xung đột (A9c).

## A9b. Hộp chọn ảnh từ thư viện  (US2.3, AC3.1.4; [Q5])

```
+--------------------------------------------------------+
| Chọn ảnh                                          [x]  |
| +------+ +------+ +------+ +------+                    |
| | ảnh  | | ảnh  | | ảnh  | | ảnh  |                    |
| | tên1 | | tên2 | | tên3 | | tên4 |                    |
| +------+ +------+ +------+ +------+                    |
| Trang 1/3  [Trước] [Sau]                               |
|                          [ Hủy ]   [ Chèn ]            |
+--------------------------------------------------------+
```
<!-- Text fallback: Hộp thoại có tiêu đề, lưới ảnh thu nhỏ 1:1 có tên, phân trang và hai nút Hủy và Chèn; nút Chèn tắt đến khi chọn một ảnh. -->

- Dùng lại lưới và phân trang 24 ảnh của màn Media (A3 của U5); mỗi ô là một lựa chọn duy nhất (`radiogroup`), tên kèm ngày giờ tải; "Chèn" tắt đến khi chọn. Tên nút đổi theo ngữ cảnh: "Chèn" (nội dung), "Đặt ảnh bìa" (ảnh bìa), "Đặt ảnh đại diện" (Hồ sơ).
- Chỉ ảnh có trong thư viện được liệt kê; không có ô nhập URL (AC2.3.1, AC2.3.2). **Trạng thái:** trống ("Thư viện chưa có ảnh", nút "Đến màn Media"), đang tải (skeleton lưới), lỗi tải (Thử lại).

## A9c. Hộp xung đột phiên bản  (US7.2, US7.3, US9.2; [Q2])

```
+------------------------------------------------------------------+
| Nội dung đã đổi ở nơi khác                                  [x]  |
| Bản của tôi                       | Bản mới trên máy chủ         |
| Tiêu đề: Order Service            | Tiêu đề: Order Service v2  * |
| Tóm tắt: ...                      | Tóm tắt: ...                 |
|     [ Sao chép chữ của tôi ]        [ Tải bản mới ]              |
+------------------------------------------------------------------+
```
<!-- Text fallback: Hộp thoại có tiêu đề Nội dung đã đổi ở nơi khác, hai cột Bản của tôi và Bản mới trên máy chủ với các trường khác nhau được đánh dấu bằng chữ, và hai nút Sao chép chữ của tôi và Tải bản mới. -->

- Hộp hiện khi lưu bị từ chối vì bản cũ; chữ đang soạn được giữ nguyên trong trình sửa phía sau (AC7.2.1, AC7.2.2). Trường khác nhau đánh dấu bằng chữ "(đã đổi)" và viền, không chỉ màu.
- "Tải bản mới" nhắc xác nhận "Chữ đang soạn sẽ mất" rồi nạp bản mới; "Sao chép chữ của tôi" chép các trường đang soạn vào clipboard để tự gộp (AC7.2.3), có phương án dự phòng (ô chọn sẵn) khi Clipboard API bị chặn.
- Cũng dùng cho: khôi phục bản giữ khi nội dung đã đổi (AC9.2.1), và xóa mềm, khôi phục, xóa hẳn hoặc đổi thứ tự bằng bản cũ (AC7.3.1): khi đó mục được tải lại và chỉ hiện thông báo xung đột (không có hộp so sánh khi thao tác không mang chữ đang soạn).
- Truy cập: `role="alertdialog"` có tên, thông báo được đọc ra khi mở (AC7.2.4, AC12.3.4), focus ban đầu vào "Sao chép chữ của tôi"; Esc đóng và giữ nguyên chữ.

## A9d. Banner bản chưa lưu ở trình duyệt  (US9.1, US9.2; [Q6])

```
+----------------------------------------------------------------+
| Có bản chưa lưu từ 11/12 21:40 trên thiết bị này.              |
|                                    [ Khôi phục ]  [ Bỏ ]       |
+----------------------------------------------------------------+
```
<!-- Text fallback: Banner trên đầu trình sửa nêu thời điểm bản chưa lưu và hai nút Khôi phục và Bỏ. -->

- Hiện khi mở lại nội dung có bản giữ chưa quá 7 ngày. "Khôi phục" đưa chữ vào trình sửa nhưng chỉ lưu khi chủ site bấm Lưu (AC9.2.2); nếu nội dung đã đổi từ lúc giữ thì mở A9c thay vì ghi đè (AC9.2.1). "Bỏ" xóa bản giữ sau xác nhận một bước.
- Bản giữ chỉ chứa chữ nội dung đang soạn, không chứa mật khẩu, mã xác thực hay mã phiên (AC9.1.4); tự xóa khi lưu thành công hoặc sau 7 ngày (AC9.1.3).
- Truy cập: banner nằm trong vùng `role="status"` (`aria-live="polite"`) có nhãn nên được đọc ra khi xuất hiện; focus không bị cướp.
- Vị trí: đầu trình sửa với trình sửa toàn trang (Dự án, trang chính sách, Hồ sơ); trong hộp thoại với Kinh nghiệm và Kỹ năng (A8c).

## A12. Danh sách và trình sửa trang chính sách  (US6.1, US6.2)

```
+----------------------------------------------------------------+
| Trang chính sách                                               |
| Quyền riêng tư (/privacy)     vi: Đã xuất bản, en: Đã xuất bản [Sửa] |
| <trang chính sách khác>       vi: Nháp, en: Nháp       [Sửa]   |
+----------------------------------------------------------------+
```
<!-- Text fallback: Danh sách các trang chính sách có sẵn, mỗi dòng có tên, đường dẫn cố định, trạng thái nháp hoặc đã xuất bản và nút Sửa; không có nút tạo mới hay xóa. -->

- Chỉ có thao tác Sửa: không có nút Tạo hay Xóa (AC6.1.1). Trình sửa dùng bố cục A9 nhưng không có ô slug (slug cố định, hiện ở dạng chữ), không có ảnh bìa, không có ô tóm tắt; điều kiện xuất bản chỉ là tiêu đề và nội dung (AC6.2.1). Gỡ xuất bản đưa về nháp và trang biến khỏi site trong ≤ 10 giây (AC6.2.3).
- Trang ở nháp hoặc chưa có ngôn ngữ nào đủ điều kiện: site hiện thông báo thay vì lỗi 404 (AC6.2.2, xem P9).

## A13. Hộp xác nhận xóa  (US1.9, US4.2, US5.2; US1.8)

- Xóa mềm Dự án: `AlertDialog` "Chuyển <tên> vào thùng rác?"; nêu rằng ảnh bìa vẫn tính là đang dùng và có thể khôi phục; Hủy là focus mặc định. Khi Dự án đang xuất bản ở ít nhất một ngôn ngữ, thêm cảnh báo bằng chữ "Dự án đang xuất bản; trang công khai sẽ biến khỏi site trong ≤ 10 giây" (AC1.8.1, NFR2).
- Xóa hẳn Dự án (từ thùng rác), Kinh nghiệm, Kỹ năng: `AlertDialog` "Xóa hẳn <tên>?" nói rõ **thao tác không hoàn tác được** (AC1.9.1, AC4.2.1, AC5.2.1); với Dự án thêm "Slug <slug> sẽ được giải phóng"; với Kinh nghiệm và Kỹ năng thêm "Bản chưa lưu của mục này ở trình duyệt cũng bị xóa" (AC4.2.2). Nút Hủy là focus mặc định, nút Xóa hẳn là `destructive`.
- Trạng thái: đang xóa (nút đang xử lý, hộp không đóng), lỗi xóa (giữ hộp, Thử lại), xung đột phiên bản (đóng hộp, tải lại mục, thông báo như A9c, AC1.9.3).

## A3b-U6. Chặn xóa ảnh đang được nội dung dùng  (US8.3)

- Mở rộng hộp "chặn xóa" của U5 (A3b): danh sách nội dung đang dùng ảnh nay gồm Dự án (kể cả trong thùng rác, ghi "(trong thùng rác)"), trang chính sách và Hồ sơ; chỉ có nút Đóng. Hộp vẫn không chứa nút gỡ.

## P9-U6. Site công khai: thông báo thiếu ngôn ngữ và nội dung nháp  (US10.1–US10.3)

- Khi khách mở bản ngôn ngữ chưa xuất bản của một Dự án hoặc trang chính sách, site hiện trang thông báo "Bản này chưa có ở ngôn ngữ bạn chọn" kèm nút đổi sang ngôn ngữ đang có, không phải lỗi 404 (AC10.3.1, AC1.6.2, AC6.2.2). Slug giữ nguyên khi đổi ngôn ngữ (AC10.3.2).
- Nội dung nháp, Dự án trong thùng rác không xuất hiện ở trang, danh sách, RSS và sitemap (AC10.2.1, AC10.2.2). Thiết kế khung thông báo dùng lại P9 của chương trình.

## Bảng tương ứng story → màn hình

| Story | Màn hình |
|---|---|
| US1.1, US1.2 | A8, A9 |
| US1.3, US1.4 | A9 (ô slug, lỗi trùng slug) |
| US1.5, US1.6, US1.7 | A9 (hộp Xuất bản, Gỡ xuất bản), A8 (menu) |
| US1.8 | A8 (tab Thùng rác), A13 |
| US1.9 | A8 (tab Thùng rác), A13 |
| US2.1, US2.2 | A9, A12 (vùng soạn và xem trước) |
| US2.3 | A9b |
| US3.1 | A7, A9b |
| US4.1, US4.2, US4.3 | A8b, A8c, A13 |
| US5.1, US5.2 | A8d, A8c, A13 |
| US6.1, US6.2 | A12, A9 |
| US7.1 | Hành vi lưu của A7, A8c, A9, A12 (không có màn riêng) |
| US7.2 | A9c |
| US7.3 | A9c, A8, A8b, A13 |
| US8.1, US8.2 | A9, A9b, A7 (đăng ký ảnh khi lưu, không có màn riêng) |
| US8.3 | A3b-U6 |
| US9.1, US9.2 | A9d, A9c |
| US10.1, US10.2, US10.3 | P9-U6 (và hành vi làm mới site, không có màn riêng) |
| US11.1 | A8, A8b, A8d |
| US11.2 | Mọi thông báo của A7–A13 |
| US12.1 | A9 (thông báo 413 và 422), A9 (lỗi trường quá dài) |
| US12.2, US12.4 | Không có giao diện riêng |
| US12.3 | Mọi màn hình A7–A13 (xem `accessibility-checklist.md`) |

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

- **OQ-U6-1** Danh sách trường và điều kiện lưu của Hồ sơ, Kinh nghiệm, Kỹ năng (A7, A8c) chốt ở Functional Design; mockup chỉ dành chỗ cho các trường dự kiến.
- **OQ-U6-3** Danh sách thành phần có sẵn trong nút "Chèn thành phần" (A9) chốt ở Functional Design.
- **OQ-U6-5** Cách lưu trạng thái xuất bản theo từng ngôn ngữ của Dự án và trang chính sách (hiển thị "vi: Đã xuất bản, en: Nháp" ở A8, A9, A12) chốt ở Functional Design; mockup chỉ cố định cách hiển thị và quy tắc Gỡ xuất bản gỡ cả Dự án (AC1.7.1).
- **OQ-U6-4** Giới hạn độ dài các trường ngắn (A9) chốt ở Functional Design; mockup chưa hiện bộ đếm ký tự.

## Sources

- `inception/user-stories/stories.md`
- `inception/requirements-analysis/requirements.md`
- `inception/refined-mockups/refined-mockups-questions.md` ([Q1]–[Q6])
- `docs/inception/refined-mockups/mockups.md` (khung admin, A1, A2, P9 của chương trình)
- `docs/u5-media/inception/refined-mockups/mockups.md` (màn Media A3, A3b)
