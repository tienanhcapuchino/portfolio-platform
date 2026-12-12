# Initiative Brief – U5 Media

Tổng hợp từ `ideation/intent-capture/intent-statement.md`, `ideation/intent-capture/stakeholder-map.md`, `ideation/feasibility/feasibility-assessment.md`, `ideation/feasibility/constraint-register.md`, `ideation/scope-definition/scope-document.md`, `ideation/scope-definition/intent-backlog.md`, `ideation/rough-mockups/wireframes.md` và `approval-handoff-questions.md`.

## Ý định

Cho chủ site tải ảnh lên, lưu trên RustFS với đường dẫn công khai ổn định, quản lý trong admin và dùng làm ảnh bìa dự án, để site có ảnh thật. Việc này mở đường cho U6 (trình sửa nội dung) và U7 (blog). Chủ site là người duy nhất quyết định và làm việc.

## Kiểm chứng thị trường

Không áp dụng; Market Research đã bỏ qua (việc nội bộ, không có thị trường bên ngoài).

## Tính khả thi và rủi ro nổi bật

Khả thi. Rủi ro chính: ảnh trên production chưa có bản sao ngoài VPS đến Operation (đã chấp nhận); RAM của RustFS trong ngân sách 448 MB dùng chung, cần đo thật; lối thoát sang Garage hoặc R2 nếu RustFS lỗi nặng; route hostname media do chủ site tạo khi deploy.

## Ranh giới phạm vi

Trong: tải và kiểm tra ảnh, nén WebP và xóa EXIF, lưu RustFS với đường dẫn ổn định, theo dõi ảnh đang dùng và chặn xóa, màn hình Media, đặt và gỡ ảnh bìa dự án, hiển thị trên site; alt hai ngôn ngữ là Could. Ngoài: sao lưu R2, trình sửa dự án (U6), ảnh bài viết (U7). Thứ tự: rủi ro trước.

## Hình dung giao diện

Màn hình Media, hộp thoại đặt ảnh bìa, xóa ảnh, thẻ và trang chi tiết dự án có ảnh bìa (`wireframes.md`).

## Kế hoạch đội

Một người; không có Team Formation.

## Khuyến nghị

**Go.** Chuyển sang Inception với các rủi ro đã chấp nhận. Điểm mở còn lại cho Inception: ngưỡng cập nhật "vài giây", alt khi cắt M5, tải nhiều file lỗi một phần, xác nhận lại quy tắc chặn xóa (ADR-009).

## Assumptions & Open Questions

None.
