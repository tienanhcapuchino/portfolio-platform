# Scope Document – U5 Media

Đầu vào: `ideation/intent-capture/intent-statement.md`, `ideation/feasibility/feasibility-assessment.md`, `ideation/feasibility/constraint-register.md` và `scope-definition-questions.md` (Q1–Q2).

## Trong phạm vi

| Hạng mục | MoSCoW | Nguồn |
| --- | --- | --- |
| Tải ảnh JPEG, PNG, WebP, GIF tối đa 5 MB; từ chối loại khác | Must | intent-statement.md; Q1 |
| Nén, chuyển WebP, xóa EXIF | Must | intent-statement.md; constraint-register.md (C-R1); Q1 |
| Lưu RustFS; đường dẫn công khai ổn định | Must | intent-statement.md; Q1 |
| Theo dõi ảnh đang dùng; chặn xóa ảnh đang dùng | Must | intent-statement.md; Q1 |
| Màn hình Media trong admin và thành phần tải ảnh lên | Must | intent-statement.md; Q1 |
| Chọn ảnh bìa cho dự án đã có, site hiển thị ảnh đó | Must | intent-statement.md; Q1 |
| Gỡ ảnh bìa khỏi dự án (để ảnh bìa đã đặt vẫn xóa được) | Must | approval-handoff-questions.md (Q1); rough-mockups review R-01 |
| Mô tả ảnh (alt) hai ngôn ngữ | Could (để lại sau nếu phải cắt) | intent-statement.md; Q1 |

## Ngoài phạm vi

| Hạng mục | Lý do | Nguồn |
| --- | --- | --- |
| Sao lưu ảnh lên R2 | Việc hạ tầng, làm ở Operation; rủi ro đã chấp nhận | intent-statement.md; constraint-register.md (C-O4) |
| Trình sửa nội dung dự án | Thuộc U6 | intent-statement.md |
| Ảnh cho bài viết | Thuộc U7 | intent-statement.md |

## Điều kiện hoàn thành

Đạt các thước đo của `intent-statement.md`, gồm đã deploy lên production và tải được ảnh thật ở đó. Điều kiện deploy: tạo route hostname media và đo RAM thật của RustFS (constraint-register.md: C-O1, C-O3).

## Thứ tự làm

Rủi ro trước: lưu và phục vụ ảnh qua RustFS chạy được trước, rồi màn hình admin và ảnh bìa (Q2).

## Assumptions & Open Questions

None.
