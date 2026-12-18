# Requirements Analysis – Câu hỏi (U11 `u11-site-branding`)

Đầu vào: `intent-statement.md` và `scope-document.md` của Ideation (logo chung và riêng, favicon, 5 theme dựng sẵn chọn độc lập cho Public site và Admin, bản quyền có chỗ chèn năm và tên site, đổi hiện trong 10 giây, mặc định bằng giao diện hiện tại). Các câu dưới chỉ hỏi những gì Ideation chưa chốt. Tình trạng code hiện tại làm cơ sở: màu nằm trong gói design token với cặp sáng/tối cho mỗi màu; Public site là Next.js dựng trang từ API và làm mới theo thẻ cache; Admin là ứng dụng React tĩnh chỉ gọi API sau khi đăng nhập; Media chỉ nhận ảnh JPEG, PNG, WebP, GIF tối đa 5 MB và chuyển sang WebP; footer đang dựng dòng bản quyền từ năm hiện tại và tên site.

## Q1. [Chủ sản phẩm] Trang đăng nhập Admin có hiện logo và theme đã cấu hình không?

Admin chỉ gọi được API sau khi đăng nhập, nên để trang đăng nhập (chưa đăng nhập) hiện logo và theme thì API phải trả logo, theme và bản quyền công khai mà không cần đăng nhập. Những giá trị này không nhạy cảm vì Public site đã hiển thị chúng.

- A. Có: trang đăng nhập Admin cũng hiện logo, theme và bản quyền đã cấu hình (lấy qua API công khai)
- B. Không: trang đăng nhập luôn dùng giao diện mặc định; logo, theme và bản quyền riêng chỉ hiện sau khi đăng nhập
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A. Có: trang đăng nhập Admin cũng hiện logo, theme và bản quyền đã cấu hình (lấy qua API công khai)
## Q2. [Thiết kế] Ai quyết định màu của 5 theme dựng sẵn?

Theme hiện tại là một trong 5; bốn theme còn lại cần bảng màu đầy đủ (nền, chữ, nút chính, màu nhấn…) và phải đạt độ tương phản để Lighthouse và a11y không tụt.

- A. AI đề xuất bốn bảng màu mới (cùng gu với giao diện hiện tại), vẽ trong mockup ở Refined Mockups để bạn chọn và chỉnh
- B. Bạn cung cấp mã màu của bốn theme
- C. Lấy một số bảng màu quen thuộc làm cơ sở (ví dụ xanh, tím, xám trung tính, xanh lá) rồi AI chỉnh cho đạt tương phản
- D. Chưa xác định
- X. Other (please specify)

[Answer]: A. AI đề xuất bốn bảng màu mới (cùng gu với giao diện hiện tại), vẽ trong mockup ở Refined Mockups để bạn chọn và chỉnh
## Q3. [Thiết kế] Mỗi theme có cả chế độ sáng và tối không?

Public site hiện có nút chuyển sáng/tối cho khách truy cập.

- A. Có: mỗi theme có cả bản sáng và bản tối; nút chuyển sáng/tối của khách vẫn hoạt động trong mọi theme
- B. Mỗi theme chỉ một chế độ (do theme quy định); bỏ nút chuyển sáng/tối khi theme không hỗ trợ
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A. Có: mỗi theme có cả bản sáng và bản tối; nút chuyển sáng/tối của khách vẫn hoạt động trong mọi theme
## Q4. [Thiết kế] Logo hiện ở header Public site thế nào?

Header hiện hiện tên site bằng chữ.

- A. Logo đặt cạnh tên site (chữ vẫn có)
- B. Logo thay tên site; tên site chỉ còn là văn bản thay thế (alt) cho người dùng trình đọc màn hình
- C. Chủ site chọn một trong hai trong màn hình Cài đặt
- D. Chưa xác định
- X. Other (please specify)

[Answer]: C. Chủ site chọn một trong hai trong màn hình Cài đặt
## Q5. [Thiết kế] Định dạng ảnh cho logo và favicon ở bản đầu?

Thư viện ảnh (Media, U5) chỉ nhận JPEG, PNG, WebP, GIF tối đa 5 MB và chuyển sang WebP; chưa nhận SVG hay ICO. Favicon cần các kích thước nhỏ; hệ thống có thể tự sinh từ một ảnh vuông.

- A. Chỉ ảnh dạng raster qua Media; favicon lấy từ một ảnh vuông và hệ thống tự sinh các kích thước cần; không hỗ trợ SVG ở bản đầu
- B. Cần hỗ trợ SVG (phải mở rộng Media)
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A. Chỉ ảnh dạng raster qua Media; favicon lấy từ một ảnh vuông và hệ thống tự sinh các kích thước cần; không hỗ trợ SVG ở bản đầu
## Q6. [Chủ sản phẩm] Dòng bản quyền hiện ở đâu trong Admin?

Public site đã có dòng bản quyền ở footer; Admin chưa có. Mô tả ban đầu muốn bản quyền áp dụng cho cả hai site.

- A. Ở chân thanh bên (sidebar) sau khi đăng nhập
- B. Ở chân trang đăng nhập Admin
- C. Cả hai nơi
- D. Không hiện ở Admin; bản quyền chỉ áp dụng cho Public site
- E. Chưa xác định
- X. Other (please specify)

[Answer]: C. Cả hai nơi
## Q7. [Chủ sản phẩm] Có xem trước trước khi lưu không?

Đổi theme hoặc logo áp dụng ngay lên site đang chạy thật; một lựa chọn kém có thể làm site khó đọc cho đến khi sửa lại.

- A. Có: màn hình Cài đặt có khung xem trước (Public site và Admin) hiển thị theo giá trị đang chọn; chỉ khi bấm Lưu mới áp dụng thật
- B. Không xem trước; lưu là áp dụng, nhưng có nút khôi phục mặc định
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A. Có: màn hình Cài đặt có khung xem trước (Public site và Admin) hiển thị theo giá trị đang chọn; chỉ khi bấm Lưu mới áp dụng thật
## Q8. [Chủ sản phẩm] Khôi phục mặc định làm thế nào?

Mặc định là giao diện hiện tại của site (theme hiện tại, không logo ảnh, bản quyền theo mẫu hiện tại).

- A. Có nút khôi phục mặc định riêng cho từng nhóm (logo, favicon, theme, bản quyền)
- B. Một nút khôi phục mặc định cho tất cả
- C. Cả hai
- D. Không có nút khôi phục; chủ site tự đặt lại từng giá trị
- E. Chưa xác định
- X. Other (please specify)

[Answer]: A. Có nút khôi phục mặc định riêng cho từng nhóm (logo, favicon, theme, bản quyền)

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
