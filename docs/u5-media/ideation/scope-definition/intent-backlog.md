# Intent Backlog – U5 Media

Đầu vào: `scope-document.md`, `ideation/intent-capture/intent-statement.md`, `ideation/feasibility/feasibility-assessment.md`, `ideation/feasibility/constraint-register.md`. Đây là proto-Unit; Units Generation chốt Unit chính thức.

## Backlog

| ID | Proto-Unit | Kết quả nhìn thấy được | MoSCoW | Phụ thuộc | Thứ tự |
| --- | --- | --- | --- | --- | --- |
| M1 | Kho ảnh | Tải một ảnh, ảnh được kiểm tra, nén, xóa EXIF, lưu RustFS, đường dẫn công khai hoạt động | Must | U2, U4 đã xong | 1 |
| M2 | Theo dõi ảnh đang dùng | Xóa ảnh đang dùng thì bị chặn | Must | M1 | 2 |
| M3 | Màn hình Media | Quản lý ảnh trong admin | Must | M1 | 3 |
| M4 | Ảnh bìa dự án | Chọn và gỡ ảnh bìa trong admin, site hiển thị | Must | M2, M3 | 4 |
| M5 | Alt hai ngôn ngữ | Mô tả ảnh tiếng Việt và tiếng Anh | Could | M1 | 5 |

## Value stream

Chủ site chọn ảnh, hệ thống kiểm tra và nén, lưu RustFS, ảnh có đường dẫn công khai, chủ site gắn ảnh bìa cho dự án, người xem site thấy ảnh.

## Assumptions & Open Questions

None.
