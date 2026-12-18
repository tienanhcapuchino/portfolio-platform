# Domain Design – Câu hỏi (U11 `u11-site-branding`)

Đầu vào: `requirements.md` (FR21–FR27, NFR21–NFR25), các tệp Refined Mockups đã duyệt, danh mục thành phần của chương trình (PublicSite, AdminApp, Content, Media, Identity, …) và mã hiện có: `Profile` (tên site hiện lấy từ Hồ sơ), `MediaUsage` và `IMediaUsageRegistrar` (đăng ký chỗ dùng ảnh, chặn xóa ảnh đang dùng), thẻ làm mới cache của Public site (`profile`, `pages`, …). Phần còn lại (một endpoint đọc công khai dùng chung cho Public site và trang đăng nhập Admin, thêm thẻ cache `branding`, ảnh logo và favicon đăng ký như một "chỗ dùng" mới của Media) là một hướng duy nhất nên mình ghi thẳng vào thiết kế, chỉ hỏi hai điều có hai hướng khả thi.

## Q1. [Kiến trúc] Ai sở hữu bản cài đặt giao diện (SiteSettings)?

- A. Một thành phần mới `Branding`: sở hữu thực thể `SiteSettings` (một bản ghi duy nhất, có số phiên bản), việc đọc công khai, việc ghi của Admin, danh sách 5 theme và kiểm tra hợp lệ; gọi Media để đăng ký ảnh đang dùng và làm mới cache Public site. Lý do tách: không có ngôn ngữ, không có nháp hay xuất bản, đổi hiếm và theo nhịp khác nội dung.
- B. Đặt vào thành phần `Content` sẵn có như một thực thể nữa. Ít thành phần hơn nhưng làm `Content` (vốn đã rất lớn) lẫn thêm một việc không phải nội dung song ngữ.
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A. Một thành phần mới `Branding`: sở hữu thực thể `SiteSettings` (một bản ghi duy nhất, có số phiên bản), việc đọc công khai, việc ghi của Admin, danh sách 5 theme và kiểm tra hợp lệ; gọi Media để đăng ký ảnh đang dùng và làm mới cache Public site
## Q2. [Kiến trúc] Tên site dùng cho `{name}` và tiêu đề ở Admin lấy từ đâu? (OQ-U11-5)

Hiện tên site của Public site lấy từ Hồ sơ (tên đầy đủ theo ngôn ngữ).

- A. Tiếp tục lấy từ Hồ sơ (`Profile.FullName` theo ngôn ngữ đang xem); `SiteSettings` không có trường tên site. Public site đã có sẵn; Admin lấy qua endpoint đọc công khai kèm tên theo ngôn ngữ.
- B. Thêm trường "Tên site" riêng vào `SiteSettings` (một chuỗi chung cho hai ngôn ngữ); tách khỏi tên người trong Hồ sơ nhưng chủ site phải nhập thêm một giá trị.
- C. Chưa xác định
- X. Other (please specify)

[Answer]: B. Thêm trường "Tên site" riêng vào `SiteSettings` (một chuỗi chung cho hai ngôn ngữ); tách khỏi tên người trong Hồ sơ nhưng chủ site phải nhập thêm một giá trị

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
