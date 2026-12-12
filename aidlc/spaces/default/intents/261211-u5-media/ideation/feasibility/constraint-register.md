# Constraint Register – U5 Media

Nguồn đầu vào: `ideation/intent-capture/intent-statement.md` và `feasibility-questions.md`. Ràng buộc chung của dự án (không AWS, không publish port, không commit secret, không ảnh hưởng Odoo `odoo-school`) lấy từ `aidlc/spaces/default/memory/project.md` và áp dụng cho U5.

## Kỹ thuật

| ID | Ràng buộc | Nguồn |
| --- | --- | --- |
| C-T1 | Ảnh lưu trên RustFS, truy cập qua S3 API chuẩn | `docs/technical-environment.md`; Q4 |
| C-T2 | Chỉ nhận JPEG, PNG, WebP, GIF tối đa 5 MB; nén và chuyển WebP; xóa EXIF | intent-statement.md; Q5 |
| C-T3 | Không publish port trong Docker Compose | project.md |
| C-T4 | Có lối thoát sang Garage hoặc R2 bằng cách đổi endpoint | Q4 |

## Tổ chức và vận hành

| ID | Ràng buộc | Nguồn |
| --- | --- | --- |
| C-O1 | Ngân sách RAM 448 MB dùng chung cho Umami và RustFS; đo thật trước khi mở cho dùng | Q3 |
| C-O2 | Không ảnh hưởng Odoo `odoo-school` trên VPS dùng chung | project.md |
| C-O3 | Route hostname media chưa có; chủ site tạo khi deploy | Q2 |
| C-O4 | Ảnh chưa có bản sao ngoài VPS đến khi làm sao lưu ở Operation | Q1 |
| C-O5 | Không đặt hạn thời gian | Q6 |

## Quy định và riêng tư

| ID | Ràng buộc | Nguồn |
| --- | --- | --- |
| C-R1 | Xóa thông tin ẩn (EXIF, như vị trí chụp) khỏi ảnh đã tải | Q5 |
| C-R2 | Không commit secret; khóa truy cập RustFS qua biến môi trường | project.md |
