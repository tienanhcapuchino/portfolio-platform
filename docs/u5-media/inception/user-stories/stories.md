# User Stories – U5 Media

Nguồn: `inception/requirements-analysis/requirements.md`, `personas.md`, `user-stories-questions.md` ([Q1] chia theo luồng chủ site, [Q2] tiêu chí từ chối cho tình huống biên). Story được đánh số nhóm 7 (Media) để không trùng US3.15 và US3.16 của chương trình gốc; hai story gốc đó được thay bằng US7.1 đến US7.3.

## Epic 7 – Media và ảnh bìa dự án

### US7.1 Tải ảnh lên
**As a** P4 Chủ site, **I want** tải một hoặc nhiều ảnh lên màn hình Media, **so that** tôi có ảnh để gắn vào dự án. **Ưu tiên:** Must. **Yêu cầu:** FR7.1, FR7.2, FR7.3, FR7.5, FR7.6, FR7.8, NFR6, NFR13, NFR14.
- **AC7.1.1** **Given** tôi chọn file JPEG, PNG, WebP hoặc GIF không quá 5 MB, **When** tôi tải lên, **Then** ảnh được lưu, tự nén, chuyển sang WebP, xóa thông tin ẩn (EXIF) và hiện trong lưới ảnh.
- **AC7.1.2** **Given** tôi chọn SVG, file có nội dung không phải ảnh dù đổi đuôi, hoặc loại khác, **When** tôi tải lên, **Then** bị từ chối với thông báo nêu tên file và lý do.
- **AC7.1.3** **Given** file lớn hơn 5 MB, **When** tôi tải lên, **Then** bị từ chối trước khi lưu, thông báo nêu tên file và giới hạn.
- **AC7.1.4** **Given** tôi chọn nhiều ảnh trong đó có ảnh lỗi, **When** tôi tải lên, **Then** các ảnh hợp lệ vẫn được lưu và ảnh lỗi được báo riêng từng file kèm lý do.
- **AC7.1.5** **Given** một ảnh có kích thước hoặc số điểm ảnh vượt giới hạn xử lý, **When** tôi tải lên, **Then** ảnh bị từ chối với lỗi rõ ràng và API không bị sập.
- **AC7.1.6** **Given** ảnh gốc đã được xử lý, **When** có người truy cập đường dẫn công khai, **Then** chỉ ảnh WebP đã xử lý được phục vụ, file gốc không được phục vụ.
- **AC7.1.7** **Given** đang tải, **When** có lỗi mạng hoặc máy chủ, **Then** lưới ảnh được giữ nguyên và có nút Thử lại.
- **AC7.1.8** **Given** người chưa đăng nhập hoặc không phải quản trị, **When** họ gọi endpoint tải ảnh lên, **Then** bị từ chối và không có ảnh nào được lưu (NFR6).

### US7.2 Xem và quản lý thư viện ảnh
**As a** P4 Chủ site, **I want** xem lưới ảnh với đường dẫn không đổi, số nơi đang dùng và nút sao chép URL, **so that** tôi dùng lại ảnh mà không lo đường dẫn đổi. **Ưu tiên:** Must. **Yêu cầu:** FR7.4, FR7.7, FR7.9, NFR16.
- **AC7.2.1** **Given** có ảnh đã tải, **When** tôi mở màn hình Media, **Then** tôi thấy lưới ảnh với số nơi đang dùng, nút Sao chép URL, Đặt làm ảnh bìa dự án và Xóa.
- **AC7.2.2** **Given** một ảnh đã tải, **When** tôi mở lại đường dẫn của nó sau khi đặt hoặc gỡ ảnh bìa và sau khi deploy, **Then** đường dẫn không đổi; tải cùng một file hai lần cho hai ảnh với hai đường dẫn riêng.
- **AC7.2.3** **Given** chưa có ảnh nào, **When** tôi mở màn hình Media, **Then** tôi thấy thông báo trống kèm nút Tải lên.
- **AC7.2.4** **Given** tôi chỉ dùng bàn phím và trình đọc màn hình, **When** tôi tải ảnh và xem lưới, **Then** mọi thao tác dùng được, tiến độ và lỗi được thông báo, và không có lỗi axe nghiêm trọng.

### US7.3 Xóa ảnh và chặn xóa ảnh đang dùng
**As a** P4 Chủ site, **I want** hệ thống chặn xóa ảnh đang được dùng và liệt kê nơi dùng, **so that** tôi không làm vỡ ảnh trên site. **Ưu tiên:** Must. **Yêu cầu:** FR7.10, FR7.11, FR7.12, NFR6, NFR16.
- **AC7.3.1** **Given** một ảnh không được dùng, **When** tôi bấm Xóa và xác nhận, **Then** ảnh bị xóa khỏi lưới và khỏi kho lưu.
- **AC7.3.2** **Given** một ảnh đang là ảnh bìa của một dự án, **When** tôi bấm Xóa, **Then** việc xóa bị chặn và thông báo liệt kê tên dự án đang dùng, không có nút xác nhận xóa.
- **AC7.3.3** **Given** một ảnh là ảnh bìa của dự án đã xóa mềm, **When** tôi bấm Xóa, **Then** việc xóa vẫn bị chặn cho đến khi dự án bị xóa hẳn hoặc được gỡ ảnh bìa.
- **AC7.3.4** **Given** tôi mở hộp xóa một ảnh vừa được đặt làm ảnh bìa ở nơi khác, **When** tôi xác nhận xóa, **Then** hệ thống từ chối với thông báo rõ và danh sách ảnh được làm mới. [Q2]
- **AC7.3.5** **Given** người chưa đăng nhập hoặc không phải quản trị, **When** họ gọi endpoint xóa ảnh, **Then** bị từ chối và ảnh không bị xóa (NFR6).
- **AC7.3.6** **Given** hộp xác nhận xóa hoặc hộp thông báo chặn xóa đang mở, **When** tôi dùng bàn phím, **Then** hộp có `role="dialog"` và tên, focus bị khóa trong hộp và vào nút an toàn (Hủy) trước, Esc đóng hộp, và khi đóng focus trả về nút ba chấm (menu hành động) của ảnh đã mở (NFR16).

### US7.4 Đặt ảnh bìa cho dự án
**As a** P4 Chủ site, **I want** đặt một ảnh làm ảnh bìa của một dự án ngay trong màn hình Media, **so that** dự án có ảnh trên site. **Ưu tiên:** Must. **Yêu cầu:** FR7C.1, FR7C.2, NFR2, NFR6, NFR16.
- **AC7.4.1** **Given** tôi chọn một ảnh, **When** tôi bấm "Đặt làm ảnh bìa dự án", chọn một dự án và xác nhận, **Then** dự án dùng ảnh đó làm ảnh bìa và tôi thấy thông báo thành công.
- **AC7.4.2** **Given** dự án đã có ảnh bìa, **When** tôi đặt ảnh mới, **Then** hộp thoại ghi chú ảnh mới sẽ thay thế, và ảnh cũ trở về trạng thái không dùng nếu không còn nơi nào khác dùng.
- **AC7.4.3** **Given** tôi đặt ảnh bìa thành công, **When** tôi tải trang public kế tiếp, **Then** trang hiện ảnh mới trong ≤ 10 giây.
- **AC7.4.4** **Given** chưa có dự án nào, **When** tôi mở hộp thoại, **Then** tôi thấy "Chưa có dự án để gắn ảnh bìa".
- **AC7.4.5** **Given** ảnh tôi chọn vừa bị xóa ở nơi khác, **When** tôi xác nhận đặt ảnh bìa, **Then** hệ thống từ chối với thông báo rõ và danh sách ảnh được làm mới. [Q2]
- **AC7.4.6** **Given** người chưa đăng nhập, **When** họ gọi endpoint đặt ảnh bìa, **Then** bị từ chối (chỉ quản trị).
- **AC7.4.7** **Given** hộp thoại đặt ảnh bìa đang mở, **When** tôi dùng bàn phím, **Then** hộp có `role="dialog"` và tên, focus bị khóa trong hộp, nhóm chọn dự án dùng `fieldset` và `legend`, Esc đóng hộp, và khi đóng focus trả về nút ba chấm (menu hành động) của ảnh đã mở (NFR16).

### US7.5 Gỡ ảnh bìa khỏi dự án
**As a** P4 Chủ site, **I want** gỡ ảnh bìa khỏi một dự án, **so that** tôi sửa được ảnh bìa sai và xóa được ảnh đó. **Ưu tiên:** Must. **Yêu cầu:** FR7C.3, NFR2, NFR6, NFR16.
- **AC7.5.1** **Given** một ảnh đang là ảnh bìa của một hoặc nhiều dự án, **When** tôi chọn "Gỡ khỏi ảnh bìa dự án" trong menu của ảnh, chọn dự án cần gỡ và xác nhận, **Then** dự án không còn ảnh bìa và trang public hiện bố cục không ảnh trong ≤ 10 giây.
- **AC7.5.2** **Given** tôi vừa gỡ ảnh bìa và ảnh không còn nơi nào khác dùng, **When** tôi xem số nơi đang dùng, **Then** số giảm và ảnh xóa được.
- **AC7.5.3** **Given** người chưa đăng nhập hoặc không phải quản trị, **When** họ gọi endpoint gỡ ảnh bìa, **Then** bị từ chối và ảnh bìa không đổi (NFR6).
- **AC7.5.4** **Given** hộp xác nhận gỡ ảnh bìa đang mở, **When** tôi dùng bàn phím, **Then** hộp có `role="dialog"` và tên, focus bị khóa trong hộp, Esc đóng hộp, và khi đóng focus trả về nút ba chấm (menu hành động) của ảnh đã mở (NFR16).

### US7.6 Người xem thấy ảnh bìa dự án
**As a** P1 Recruiter/HR hoặc P2 Tech lead/CTO, **I want** thấy ảnh bìa trong danh sách dự án và trang chi tiết, **so that** tôi hiểu nhanh dự án. **Ưu tiên:** Must. **Yêu cầu:** FR7C.4, FR7C.5, FR7C.6, NFR15.
- **AC7.6.1** **Given** dự án có ảnh bìa, **When** tôi mở danh sách dự án, **Then** thẻ dự án hiện ảnh bìa; **When** tôi mở trang chi tiết, **Then** ảnh bìa lớn hiện ở đầu trang.
- **AC7.6.2** **Given** dự án chưa có ảnh bìa, **When** tôi mở thẻ hoặc trang chi tiết, **Then** bố cục không ảnh, không có khoảng trống.
- **AC7.6.3** **Given** ảnh chưa có mô tả (alt), **When** trang hiển thị ảnh bìa, **Then** alt là tên dự án; khi có alt theo ngôn ngữ thì dùng alt đó. [Q4]
- **AC7.6.4** **Given** ảnh bìa không tải được, **When** trang hiển thị, **Then** hiện nền trung tính và giữ chiều cao để bố cục không giật.

### US7.7 Mô tả ảnh hai ngôn ngữ
**As a** P4 Chủ site, **I want** nhập mô tả (alt) tiếng Việt và tiếng Anh cho mỗi ảnh, **so that** người dùng trình đọc màn hình nghe đúng ngôn ngữ. **Ưu tiên:** Could (có thể để lại sau). **Yêu cầu:** FR7A.1.
- **AC7.7.1** **Given** một ảnh trong màn hình Media, **When** tôi nhập alt tiếng Việt và tiếng Anh rồi lưu, **Then** alt được giữ sau khi tải lại và trang public dùng alt đúng ngôn ngữ.
- **AC7.7.2** **Given** story này bị cắt, **When** trang hiển thị ảnh bìa, **Then** áp dụng AC7.6.3.

## INVEST

Mỗi story đứng độc lập được ở mức quản trị (US7.1 là tiền đề của các story còn lại, nhưng kiểm thử riêng được), nhỏ, có giá trị rõ và kiểm chứng được bằng tiêu chí trên. US7.7 là Could nên tách riêng để cắt được.

## Assumptions & Open Questions

None.
