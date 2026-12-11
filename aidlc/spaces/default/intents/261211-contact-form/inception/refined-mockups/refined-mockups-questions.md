# Refined Mockups – Câu hỏi (U8 liên hệ)

Căn cứ: `wireframes.md`, `user-flow.md`, `stories.md` (US1.1–US4.1), `requirements.md`, và mockup đã duyệt của công việc trước (`docs/inception/refined-mockups/`: P7, A4, bố cục dùng chung, ánh xạ shadcn/ui, breakpoint 480/768/1024/1280, vùng chạm 44 px). Chỉ hỏi những điểm mà U8 phải chốt thêm hoặc đang lệch với quyết định cũ.

## Q1. [Hỏi người dùng] Màn Tin nhắn dưới 1024 px

Quyết định cũ: admin responsive từ 360 px, bảng chuyển thành thẻ dưới `lg`. Quyết định ở Rough Mockups của U8: admin chỉ máy tính.

- A. Theo U8: màn Tin nhắn thiết kế cho từ 1024 px trở lên; dưới 1024 px không thiết kế riêng (hiển thị như có thể)
- B. Theo quyết định cũ: dưới 1024 px danh sách và chi tiết thành hai bước (danh sách rồi màn chi tiết), bảng thành thẻ
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Q2. [Hỏi người dùng] Thông báo gửi thành công và lỗi trên trang Liên hệ

- A. Khung `Alert` nằm ngay trong trang, trên nút Gửi, trong vùng `aria-live`; lỗi không tự ẩn
- B. Toast (`Sonner`) ở góc màn hình
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Q3. [Hỏi người dùng] Kiểu widget Turnstile

- A. Managed: Cloudflare tự quyết hiện hay không; widget nằm giữa ô Nội dung và nút Gửi, đổi sáng/tối theo giao diện
- B. Invisible: không hiện widget, chỉ hiện thông báo khi cần
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q4. [Hỏi người dùng] Số tin chưa đọc ở thanh bên admin

- A. Huy hiệu số cạnh mục Tin nhắn, kèm chữ ẩn cho trình đọc màn hình ("3 tin chưa đọc")
- B. Chỉ một chấm báo có tin chưa đọc, không hiện số
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q5. [Hỏi người dùng] Một dòng trong danh sách tin

- A. Người gửi, trích nội dung và ngày nhận (khớp wireframe U8)
- B. Người gửi, email, trích nội dung và ngày nhận (khớp mockup A4 cũ)
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
