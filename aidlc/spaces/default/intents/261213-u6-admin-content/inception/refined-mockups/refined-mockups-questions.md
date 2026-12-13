# Câu hỏi Refined Mockups – U6 Admin Content

Hệ thống thiết kế đã chốt ở `docs/inception/refined-mockups/design-system-mapping.md` (shadcn/ui + Tailwind, gói token dùng chung, breakpoint `xs/sm/md/lg/xl`, vùng chạm 44 px, `AlertDialog` cho xác nhận xóa, `Tabs` cho tab ngôn ngữ và Soạn/Xem trước, dnd-kit kèm nút Lên/Xuống cho kéo thả, `BilingualEditor`, `SortableList`). Khung admin (thanh bên, header, `[VI|EN]`, thông báo) và màn Media của U5 đã có. U6 dùng lại tất cả, không hỏi lại. Bước Ideation "rough-mockups" không chạy trong intent này nên chưa có `wireframes.md` và `user-flow.md`; các màn hình dưới đây được thiết kế trực tiếp từ `stories.md` và `requirements.md`. Các câu dưới chỉ chốt phần mới của U6.

## Q1. [Thiết kế] Trình sửa Dự án và trang chính sách bố trí hai ngôn ngữ thế nào? (US1.2, US6.1)

Lý do hỏi: cả hai ngôn ngữ phải sửa trong cùng một màn hình, nhưng có thể là tab hoặc hai cột.

A. Hai tab "English" và "Tiếng Việt" (tab thiếu nội dung có dấu "!" kèm chữ), các trường chung (slug, ảnh bìa) ở trên tab; từ `lg` soạn và xem trước hai cột, dưới `lg` hai tab Soạn/Xem trước
B. Hai ngôn ngữ nằm cạnh nhau cùng lúc (hai cột), xem trước mở bằng nút riêng
X. Other (please specify)

[Answer]: A

## Q2. [Thiết kế] Màn hình xung đột khi lưu bản cũ hiển thị thế nào? (US7.2)

Lý do hỏi: chủ site cần thấy chữ của mình bên cạnh bản mới mà không mất chữ đang soạn.

A. Hộp thoại lớn chia hai cột "Bản của tôi" và "Bản mới trên máy chủ" (trường khác nhau được đánh dấu), hai nút "Tải bản mới" (có xác nhận mất chữ) và "Sao chép chữ của tôi"; hộp được đọc ra cho trình đọc màn hình
B. Banner cố định trên đầu trình sửa, bản mới mở trong khung trượt bên phải
X. Other (please specify)

[Answer]: A

## Q3. [Thiết kế] Kinh nghiệm và Kỹ năng được sửa ở đâu? (US4.1, US5.1)

Lý do hỏi: hai loại này không có slug và nháp, biểu mẫu ngắn; có thể sửa ngay trên danh sách hoặc ở trang riêng.

A. Hộp thoại (Dialog) mở từ danh sách cho cả tạo và sửa; danh sách vẫn thấy phía sau
B. Trang sửa riêng cho từng mục, có nút quay lại danh sách
X. Other (please specify)

[Answer]: A

## Q4. [Thiết kế] Thùng rác Dự án nằm ở đâu? (US1.8, US1.9)

Lý do hỏi: AC1.8.4 yêu cầu một bộ lọc hoặc tab chỉ hiện Dự án đã xóa mềm, với Khôi phục và Xóa hẳn.

A. Hai tab trong danh sách Dự án: "Đang dùng" và "Thùng rác" (kèm số lượng), cùng một bảng, cùng trạng thái trống/đang tải/lỗi
B. Một trang riêng "Thùng rác" liên kết từ danh sách Dự án
X. Other (please specify)

[Answer]: A

## Q5. [Thiết kế] Hộp thoại chọn ảnh từ thư viện khi soạn nội dung hoạt động thế nào? (US2.3, AC3.1.4)

Lý do hỏi: chỉ chọn được ảnh có trong thư viện (không dán URL ngoài); lưới ảnh của U5 có phân trang 24 ảnh.

A. Dialog dùng lại lưới ảnh của màn Media (ô ảnh 1:1, phân trang 24 ảnh, tên kèm ngày giờ tải), chọn một ảnh rồi bấm "Chèn"; trạng thái trống dẫn tới màn Media
B. Dialog chỉ có danh sách tên ảnh dạng bảng nhỏ, không có ảnh thu nhỏ
X. Other (please specify)

[Answer]: A

## Q6. [Thiết kế] Bản chưa lưu được giữ ở trình duyệt hiển thị lại thế nào sau khi đăng nhập? (US9.1, US9.2)

Lý do hỏi: khôi phục không được lặng lẽ ghi đè, và phải rõ ràng cho cả người dùng bàn phím.

A. Mở lại nội dung thì hiện banner trên đầu trình sửa "Có bản chưa lưu từ <thời gian>" với hai nút "Khôi phục" và "Bỏ"; chữ chỉ vào trình sửa khi bấm Khôi phục (nếu nội dung đã đổi thì vào màn xung đột của Q2)
B. Tự động đưa chữ đã giữ vào trình sửa và hiện thông báo "Đã khôi phục bản chưa lưu"
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Hai tab English và Tiếng Việt; từ lg soạn và xem trước hai cột, dưới lg hai tab Soạn/Xem trước.
- Q2: Xung đột hiện trong hộp thoại hai cột Bản của tôi và Bản mới, với Tải bản mới và Sao chép chữ của tôi.
- Q3: Kinh nghiệm và Kỹ năng tạo và sửa trong hộp thoại mở từ danh sách.
- Q4: Thùng rác Dự án là tab thứ hai trong danh sách Dự án, kèm số lượng.
- Q5: Hộp chọn ảnh dùng lại lưới Media (ô 1:1, 24 ảnh mỗi trang).
- Q6: Bản giữ ở trình duyệt hiện banner Khôi phục hoặc Bỏ, không tự khôi phục.

- Looks correct
- Request changes

[Answer]: Looks correct
