# Unit of Work Story Map – U5 Media

Đầu vào: `unit-of-work.md`, `unit-of-work-dependency.md` (cùng thư mục), `inception/user-stories/stories.md`, `inception/refined-mockups/mockups.md` và `inception/domain-design/components.md`.

## Bảng story → Unit

| Story | Unit | Directory | Ghi chú |
|---|---|---|---|
| US3.15 | U5 | u5-media | Story gốc của chương trình về tải ảnh; được thay bằng US7.1 trong intent này |
| US3.16 | U5 | u5-media | Story gốc về quản lý và xóa media; được thay bằng US7.2 và US7.3 |
| US7.1 | U5 | u5-media | Tải ảnh (A3, MediaUploader) |
| US7.2 | U5 | u5-media | Lưới ảnh và quản lý (A3, MediaGrid) |
| US7.3 | U5 | u5-media | Xóa và chặn xóa (A3b) |
| US7.4 | U5 | u5-media | Đặt ảnh bìa (A3a) |
| US7.5 | U5 | u5-media | Gỡ ảnh bìa (A3c) |
| US7.6 | U5 | u5-media | Ảnh bìa trên site (P1, ProjectCover) |
| US7.7 | U5 | u5-media | Sửa mô tả ảnh, Could (A3d) |

Reached through: màn hình Media trong admin và trang dự án của site; các màn hình này do chính U5 xây (`unit-of-work.md`, mục Trách nhiệm).

## Bảng màn hình → Unit

| Màn hình hoặc thành phần | Unit |
|---|---|
| A3 Media, A3a, A3b, A3c, A3d | U5 |
| P1 thẻ và trang chi tiết dự án có ảnh bìa | U5 |
| MediaUploader, MediaGrid, MediaCard, SetCoverDialog, RemoveCoverDialog, ProjectCover | U5 |

## Thứ tự bên trong Unit

Do Delivery Planning chốt theo "rủi ro trước": kho ảnh qua RustFS, theo dõi chỗ dùng, màn hình admin, ảnh bìa, rồi alt hai ngôn ngữ (Could).

## Coverage

US3.15 và US3.16 là story gốc đã được US7.1 đến US7.3 thay thế: không xây riêng, tiêu chí của chúng được phủ bởi US7.1 đến US7.3. Mọi story được gán Unit U5; Unit U5 có đủ các hàng. Không có story nằm ngoài Construction.

## Assumptions & Open Questions

None.
