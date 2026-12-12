# Câu hỏi Functional Design – u5-media

Đầu vào: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md` (US7.1–US7.7 và các tiêu chí AC7.x), `requirements.md` (FR7, FR7C, FR7A, NFR2, NFR6, NFR13 đến NFR16), `components.md` và `decisions.md` (ADR-001 đến ADR-005), `contract-summary.md` (C6, C5c, C9, C1c, C16). Phần lớn quy tắc đã chốt ở các stage trước nên được mang sang không hỏi lại: loại và kích thước file, xóa EXIF, ảnh mới mỗi lần tải, chặn xóa bằng giao dịch và khóa dòng, dự án xóa mềm vẫn giữ chỗ dùng, alt mặc định tên dự án, mã lỗi. Ảnh một dự án chỉ có một ảnh bìa nhưng một ảnh được dùng làm ảnh bìa cho nhiều dự án (AC7.5.1). Hai câu dưới chỉ chốt chi tiết xử lý ảnh mà người dùng nhìn thấy.

## Q1. [Nghiệp vụ] Ảnh lớn được xử lý thế nào khi chuyển sang WebP?

A. Thu nhỏ cạnh dài còn tối đa 2000 điểm ảnh (không phóng to ảnh nhỏ), chất lượng WebP khoảng 80; đủ nét cho ảnh bìa và ảnh minh họa, file nhẹ
B. Thu nhỏ cạnh dài còn tối đa 1600 điểm ảnh, chất lượng khoảng 75; nhẹ hơn nữa
C. Giữ nguyên kích thước, chỉ nén lại; ảnh gốc lớn cho file lớn
X. Other (please specify)

[Answer]: A

## Q2. [Nghiệp vụ] Ảnh GIF động được xử lý thế nào?

A. Chuyển thành ảnh WebP tĩnh từ khung đầu tiên (đơn giản, nhẹ, phù hợp ảnh bìa)
B. Giữ chuyển động, chuyển thành WebP động (nặng hơn và xử lý bộ nhớ phức tạp hơn)
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Thu nhỏ cạnh dài còn tối đa 2000 điểm ảnh (không phóng to ảnh nhỏ), chất lượng WebP khoảng 80.
- Q2: GIF động chuyển thành WebP tĩnh từ khung đầu tiên.

- Looks correct
- Request changes

[Answer]: Looks correct
