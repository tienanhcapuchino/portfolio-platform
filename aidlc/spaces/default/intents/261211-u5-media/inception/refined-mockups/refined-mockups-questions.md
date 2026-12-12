# Câu hỏi Refined Mockups – U5 Media

Hệ thống thiết kế đã chốt ở `docs/inception/refined-mockups/design-system-mapping.md`: shadcn/ui và Tailwind, gói token dùng chung, `AlertDialog` cho xác nhận xóa, `Progress` cho tiến độ tải, `Card` cho thẻ dự án, `MediaUploader` và `ConfirmDeleteDialog` là thành phần riêng đã có mô tả. Breakpoint `xs/sm/md/lg/xl`, vùng chạm 44 px, mục tiêu axe và Lighthouse đã chốt. U5 dùng lại tất cả, không hỏi lại. Các câu dưới chỉ chốt phần mới.

## Q1. [Thiết kế] Ảnh bìa dự án hiển thị theo tỷ lệ nào, và ảnh khác tỷ lệ xử lý ra sao?

A. Tỷ lệ 16:9 cho cả thẻ và đầu trang chi tiết; ảnh khác tỷ lệ được cắt giữa (cover), không méo
B. Giữ tỷ lệ gốc của ảnh, thẻ có chiều cao tối đa
X. Other (please specify)

[Answer]: A

## Q2. [Thiết kế] Lưới ảnh trong màn hình Media bố trí thế nào theo breakpoint?

A. 2 cột ở `xs` đến `md`, 3 cột ở `lg`, 4 cột ở `xl`; mỗi ô có ảnh thu nhỏ, số nơi dùng và menu hành động
B. Dạng bảng giống danh sách tin nhắn, ảnh thu nhỏ nhỏ ở cột đầu
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Ảnh bìa 16:9 ở cả thẻ và đầu trang chi tiết; ảnh khác tỷ lệ được cắt giữa, không méo.
- Q2: Lưới ảnh 2 cột ở xs đến md, 3 cột ở lg, 4 cột ở xl; mỗi ô có ảnh thu nhỏ, số nơi dùng và menu hành động.

- Looks correct
- Request changes

[Answer]: Looks correct
