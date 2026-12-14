# Unit of Work Story Map – U6 Admin Content

Đầu vào: `unit-of-work.md`, `unit-of-work-dependency.md` (cùng thư mục), `inception/user-stories/stories.md`, `inception/refined-mockups/mockups.md` và `inception/domain-design/components.md`.

## Bảng story → Unit

| Story | Unit | Directory | Ghi chú |
|---|---|---|---|
| US1.1 | U6 | u6-admin-content | Tạo Dự án (A8, A9) |
| US1.2 | U6 | u6-admin-content | Sửa Dự án song ngữ (A9) |
| US1.3 | U6 | u6-admin-content | Slug tự sinh và khóa sau lần xuất bản đầu (A9) |
| US1.4 | U6 | u6-admin-content | Báo lỗi trùng slug (A9) |
| US1.5 | U6 | u6-admin-content | Xuất bản Dự án (A9) |
| US1.6 | U6 | u6-admin-content | Xuất bản một ngôn ngữ (A9) |
| US1.7 | U6 | u6-admin-content | Gỡ xuất bản Dự án (A9) |
| US1.8 | U6 | u6-admin-content | Xóa mềm và khôi phục Dự án (A8, A13) |
| US1.9 | U6 | u6-admin-content | Xóa hẳn Dự án khỏi thùng rác (A8, A13) |
| US2.1 | U6 | u6-admin-content | Soạn Markdown có xem trước (A9; endpoint xem trước của Content) |
| US2.2 | U6 | u6-admin-content | Thành phần có sẵn trong nội dung (Content kiểm tra, PublicSite dựng) |
| US2.3 | U6 | u6-admin-content | Chèn ảnh từ thư viện ảnh (A9b) |
| US3.1 | U6 | u6-admin-content | Sửa Hồ sơ (A7) |
| US4.1 | U6 | u6-admin-content | Tạo và sửa Kinh nghiệm (A8b, A8c) |
| US4.2 | U6 | u6-admin-content | Xóa hẳn Kinh nghiệm (A13) |
| US4.3 | U6 | u6-admin-content | Sắp xếp Kinh nghiệm bằng kéo thả (A8b) |
| US5.1 | U6 | u6-admin-content | Tạo và sửa Kỹ năng (A8c, A8d) |
| US5.2 | U6 | u6-admin-content | Xóa hẳn Kỹ năng (A13) |
| US6.1 | U6 | u6-admin-content | Sửa trang chính sách (A12) |
| US6.2 | U6 | u6-admin-content | Xuất bản và gỡ xuất bản trang chính sách (A12) |
| US7.1 | U6 | u6-admin-content | Từ chối lưu bản cũ (Content) |
| US7.2 | U6 | u6-admin-content | Giải quyết xung đột khi lưu bị từ chối (A9c) |
| US7.3 | U6 | u6-admin-content | Xóa, khôi phục và đổi thứ tự kiểm tra phiên bản (A9c) |
| US8.1 | U6 | u6-admin-content | Đăng ký ảnh đang dùng cùng lúc lưu (Content, Media) |
| US8.2 | U6 | u6-admin-content | Ảnh bìa nhất quán qua hai đường ghi (Content, Media) |
| US8.3 | U6 | u6-admin-content | Chặn xóa ảnh đang dùng (A3b-U6) |
| US9.1 | U6 | u6-admin-content | Giữ chữ chưa lưu ở trình duyệt (A9d) |
| US9.2 | U6 | u6-admin-content | Khôi phục bản giữ không ghi đè bản mới (A9c, A9d) |
| US10.1 | U6 | u6-admin-content | Thấy nội dung mới trong 10 giây (CacheRefresh, PublicSite) |
| US10.2 | U6 | u6-admin-content | Không thấy nội dung nháp (P9-U6) |
| US10.3 | U6 | u6-admin-content | Thông báo khi thiếu ngôn ngữ (P9-U6) |
| US11.1 | U6 | u6-admin-content | Xem danh sách nội dung (A8, A8b, A8d, A12) |
| US11.2 | U6 | u6-admin-content | Thông báo theo ngôn ngữ giao diện admin |
| US12.1 | U6 | u6-admin-content | Giới hạn kích thước nội dung (API, nginx admin, Cloudflare) |
| US12.2 | U6 | u6-admin-content | Bảo mật ghi nội dung |
| US12.3 | U6 | u6-admin-content | Trợ năng cho màn hình U6 |
| US12.4 | U6 | u6-admin-content | Chất lượng và bảo trì |

Reached through: các màn hình admin và trang công khai do chính U6 xây (`unit-of-work.md`, mục Trách nhiệm); U6 là Unit loại `service` nên mọi story đều có Unit xây màn hình hoặc endpoint của nó.

## Bảng màn hình → Unit

| Màn hình hoặc thành phần | Unit |
|---|---|
| A7 Hồ sơ | U6 |
| A8 Danh sách Dự án và thùng rác | U6 |
| A8b Danh sách Kinh nghiệm, A8c Hộp thoại Kinh nghiệm / Kỹ năng, A8d Danh sách Kỹ năng | U6 |
| A9 Trình sửa Dự án, A9b Hộp chọn ảnh, A9c Hộp xung đột phiên bản, A9d Banner bản chưa lưu | U6 |
| A12 Danh sách và trình sửa trang chính sách | U6 |
| A13 Hộp xác nhận xóa | U6 |
| A3b-U6 Chặn xóa ảnh đang được nội dung dùng | U6 |
| P9-U6 Site công khai: thông báo thiếu ngôn ngữ và nội dung nháp | U6 |

## Thứ tự bên trong Unit

Do Delivery Planning chốt theo dependency-first: phần lưu an toàn (khóa phiên bản, slug, đăng ký ảnh, giới hạn body, làm mới cache) trước, rồi màn hình soạn, xem trước, bản giữ ở trình duyệt và phần trang công khai.

## Coverage

Cả 37 story (US1.1 đến US12.4) được gán Unit U6; Unit U6 có đủ các hàng. Không có story nằm ngoài Construction và không có story bị hoãn.

## Assumptions & Open Questions

None.
