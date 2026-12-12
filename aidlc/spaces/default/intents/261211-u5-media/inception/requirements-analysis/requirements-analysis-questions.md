# Câu hỏi Requirements Analysis – U5 Media

Yêu cầu chung của chương trình đã duyệt ở `docs/inception/requirements-analysis/requirements.md` (FR7 Media, FR8.1 cập nhật ≤ 10 giây, NFR9 tài nguyên) và quy tắc chặn xóa ở ADR-009. Các câu dưới chỉ chốt những điểm còn mở của U5 từ Rough Mockups và lần quét mã.

## Q1. [Chủ site] Ảnh bìa của dự án đã xóa (xóa mềm, nằm trong thùng rác) có tính là "đang dùng" để chặn xóa ảnh không?

A. Có, vẫn chặn xóa cho đến khi dự án bị xóa hẳn hoặc được gỡ ảnh bìa
B. Không, dự án đã xóa mềm không còn tính là nơi dùng ảnh
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Ảnh bìa của dự án đã xóa mềm vẫn tính là "đang dùng" và chặn xóa ảnh cho đến khi dự án bị xóa hẳn hoặc được gỡ ảnh bìa.
- Q2: Đặt hoặc gỡ ảnh bìa hiện lên trang public trong ≤ 10 giây (như FR8.1).
- Q3: Tải nhiều ảnh: ảnh hợp lệ vẫn được lưu, ảnh lỗi báo riêng từng file kèm lý do.
- Q4: Chưa có alt thì dùng tên dự án; alt hai ngôn ngữ làm sau nếu bị cắt.

- Looks correct
- Request changes

[Answer]: Looks correct

## Q2. [Chủ site] "Trang public cập nhật trong vài giây" sau khi đặt hoặc gỡ ảnh bìa: dùng ngưỡng nào?

A. ≤ 10 giây, giống yêu cầu FR8.1 hiện có
B. ≤ 60 giây
X. Other (please specify)

[Answer]: A

## Q3. [Chủ site] Tải nhiều ảnh cùng lúc mà một vài ảnh lỗi (sai loại, quá 5 MB) thì xử lý thế nào?

A. Các ảnh hợp lệ vẫn được lưu; ảnh lỗi báo riêng từng file kèm lý do
B. Hủy cả lô, không lưu ảnh nào
C. Chỉ cho tải từng ảnh một
X. Other (please specify)

[Answer]: A

## Q4. [Chủ site] Khi chưa nhập mô tả ảnh (alt) hoặc phần alt hai ngôn ngữ bị cắt, trang public hiển thị thế nào?

A. Dùng tên dự án làm alt; alt hai ngôn ngữ để làm sau nếu cắt
B. Bắt buộc nhập alt khi đặt làm ảnh bìa
X. Other (please specify)

[Answer]: A
