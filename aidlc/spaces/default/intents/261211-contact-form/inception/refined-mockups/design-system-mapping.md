# Design System Mapping – U8 Liên hệ

Đầu vào: `mockups.md`, `interaction-spec.md` (cùng thư mục), `stories.md`, `requirements.md`, [Q2]–[Q5] của `refined-mockups-questions.md`. Quyết định chung (shadcn/ui + Tailwind, gói design token dùng chung, thành phần sao vào từng ứng dụng, tương phản bắt buộc) giữ nguyên từ `docs/inception/refined-mockups/design-system-mapping.md`; chỉ liệt kê thành phần U8 dùng thêm.

## Ánh xạ thành phần

| Nhu cầu trong mockup | Thành phần shadcn/ui | Ứng dụng | Tùy biến cần làm |
|---|---|---|---|
| Ô Tên, Email, Nội dung, nhãn | `Input`, `Textarea`, `Label`, `Form` (react-hook-form + zod) | web | Lỗi bằng chữ dưới ô; `aria-invalid`, `aria-describedby`; quy tắc zod trùng quy tắc FR2.2 (độ dài, email) |
| Bộ đếm ký tự | `Textarea` + chữ phụ | web | Thông báo cho trình đọc màn hình chỉ khi gần giới hạn |
| Nút Gửi, nút kêu gọi | `Button` | web | Chiều cao tối thiểu 44 px; trạng thái đang gửi |
| Thông báo thành công và lỗi | `Sonner` (toast) | web, admin | Toast lỗi không tự ẩn; thành công tự ẩn sau tối thiểu 8 giây; vùng `aria-live`; hỗ trợ song ngữ ở web |
| Widget Turnstile | Thành phần riêng `TurnstileField` bọc script Cloudflare | web | Chủ đề sáng/tối theo giao diện; chiều rộng không tràn khung 360 px |
| Danh sách tin (từ `lg`) | `Table` hoặc danh sách `ul` với `Button` | admin | Mỗi dòng là nút chọn; dấu chưa đọc có chữ |
| Danh sách tin (dưới `lg`) | `Card` | admin | Mỗi thẻ là nút chọn; mở bước chi tiết toàn màn hình |
| Khung chi tiết tin | `Card` + vùng văn bản | admin | Nội dung chữ thuần, giữ xuống dòng |
| Huy hiệu tin chưa đọc | `Badge` | admin | Chữ ẩn cho trình đọc màn hình; "99+" khi tràn |
| Hộp xác nhận xóa | `AlertDialog` | admin | Mặc định focus Hủy; nêu tên người gửi |
| Phân trang | `Button` Trước/Sau (hoặc `Pagination`) | admin | Vô hiệu ở đầu hoặc cuối; nhãn rõ |
| Trạng thái trống, lỗi tải | `Alert` | admin | Nút Thử lại |
| Khung giữ chỗ khi tải | `Skeleton` | admin | Giữ kích thước, không nhảy bố cục |

## Token và breakpoint

- Dùng token hiện có (màu theo vai trò sáng/tối, thang khoảng cách 4 px, `target-min` 44 px, breakpoint `xs` 0, `sm` 480, `md` 768, `lg` 1024, `xl` 1280); U8 không thêm token mới.
- Màn Tin nhắn đổi bố cục tại `lg` (1024 px): từ `lg` hai khung, dưới `lg` hai bước. [Q1]
- Cột nội dung của trang Liên hệ tối đa 640 px từ `md`.

## Assumptions & Open Questions

None.
