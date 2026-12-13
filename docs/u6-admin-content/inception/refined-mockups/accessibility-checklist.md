# Accessibility Checklist – U6 Admin Content

Đầu vào: `mockups.md`, `interaction-spec.md`, `design-system-mapping.md` (cùng thư mục), `inception/user-stories/stories.md` (US1.1–US12.4), `inception/requirements-analysis/requirements.md` (NFR8, NFR20) và [Q1]–[Q6] trong `refined-mockups-questions.md`. Danh sách chung ở `docs/inception/refined-mockups/accessibility-checklist.md` và của U5 vẫn áp dụng; dưới đây chỉ thêm tiêu chí riêng của U6. Dự án chưa cam kết tuân thủ WCAG chính thức; đây là tiêu chí kiểm tra của dự án. Mục tiêu theo NFR8: không có lỗi axe nghiêm trọng, Lighthouse Accessibility ≥ 95.

"Kiểm tra bằng": **axe** (`@axe-core/playwright`), **LH** (Lighthouse CI), **E2E** (Playwright), **Tay** (thủ công).

| # | Tiêu chí | Story | Kiểm tra bằng |
|---|---|---|---|
| C1 | Mỗi màn hình U6 (Hồ sơ, danh sách, trình sửa) có đúng một `h1`; nội dung nằm trong `main`; không nhảy cấp tiêu đề | US11.1, US12.3 | axe |
| C2 | Mọi thao tác của danh sách và trình sửa, kể cả sắp xếp Kinh nghiệm, làm được bằng bàn phím | US12.3, US4.3 | E2E |
| C3 | Nút Lên/Xuống thay thế kéo thả có nhãn nêu tên mục; mỗi lần đổi vị trí được thông báo trong `aria-live`; nút đầu và cuối bị tắt đúng hướng | US4.3 | E2E, Tay |
| C4 | Mọi hộp thoại (Kinh nghiệm, Kỹ năng, chọn ảnh, xuất bản, xóa, xung đột) có `role="dialog"` hoặc `alertdialog` và tên, khóa focus, Esc đóng, trả focus về nút đã mở; không hộp lồng hộp. Ghi chú diễn giải: AC12.3.2 viết `role="dialog"`; dự án chấp nhận `alertdialog` là biến thể của `dialog` cho hộp xác nhận xóa và hộp xung đột | US12.3 | E2E, axe |
| C5 | Hộp xóa mềm và xóa hẳn đặt focus ban đầu vào nút Hủy; nội dung nêu tên mục; hộp xóa hẳn nói rõ không hoàn tác được | US1.8, US1.9, US4.2, US5.2 | E2E |
| C6 | Lỗi và cảnh báo (trùng slug, thiếu trường khi xuất bản, nội dung quá lớn, trường quá dài, xung đột) nằm trong vùng `aria-live` hoặc `role="alert"`, trình đọc màn hình đọc ra mà không phải di chuyển focus; lỗi không tự ẩn | US12.3, US7.2, US1.4, US1.5, US12.1 | E2E, Tay |
| C7 | Ô nhập lỗi có `aria-invalid` và `aria-describedby` trỏ tới chữ lỗi; lỗi nêu tên trường và ngôn ngữ | US1.1, US12.1 | axe, E2E |
| C8 | Tab ngôn ngữ dùng `tablist` và `tab`; tab thiếu nội dung có dấu "!" và chữ "chưa điền đủ", không chỉ màu | US1.2, US1.5 | axe, Tay |
| C9 | Trạng thái xuất bản theo từng ngôn ngữ ("vi: Đã xuất bản, en: Nháp", ngôn ngữ chưa có ghi "chưa có") và "(đã đổi)" trong hộp xung đột đều là chữ, không chỉ màu | US11.1, US7.2 | Tay, axe |
| C10 | Ô slug bị khóa dùng `readonly` kèm chữ giải thích; ô slug trống bắt buộc có nhãn "Nhập slug" | US1.3 | axe, E2E |
| C11 | Vùng soạn Markdown là `textarea` có nhãn; xem trước là vùng có nhãn; phím Tab không bị giữ trong vùng soạn; nút thanh công cụ có nhãn chữ | US2.1 | axe, E2E |
| C12 | Thành phần không hợp lệ trong nội dung được đánh dấu bằng chữ và nêu vị trí, không chỉ gạch chân màu | US2.2 | E2E, Tay |
| C13 | Hộp chọn ảnh dùng `radiogroup` có tên; đổi trang được thông báo ("Trang 2/3"); ảnh có tên kèm ngày giờ để phân biệt | US2.3 | E2E, axe |
| C14 | Hộp xung đột mở bằng `alertdialog`, nội dung được đọc ra khi mở, focus ban đầu vào "Sao chép chữ của tôi"; có dự phòng ô chọn sẵn khi Clipboard API bị chặn | US7.2 | E2E, Tay |
| C15 | Banner bản giữ nằm trong vùng `role="status"` (`aria-live="polite"`) có nhãn nên được đọc ra khi xuất hiện, không cướp focus, cả khi nằm trong hộp thoại Kinh nghiệm hoặc Kỹ năng; Khôi phục và Bỏ dùng được bằng bàn phím; thông báo phiên hết hạn nằm trong `role="alert"` | US9.1, US9.2 | E2E, Tay |
| C16 | Tab Đang dùng/Thùng rác thông báo số dòng khi đổi tab; dưới `lg` bảng thành thẻ vẫn đọc được từng dòng với đủ nhãn | US1.8, US11.1 | E2E, Tay |
| C17 | Bốn trạng thái danh sách (trống, đang tải, lỗi kèm Thử lại, nhiều mục) đều có chữ và được thông báo cho trình đọc màn hình; skeleton có `aria-busy` | US11.1 | E2E, Tay |
| C18 | Thông báo lỗi và cảnh báo theo ngôn ngữ admin đang chọn, một ngôn ngữ tại một thời điểm, thuộc tính `lang` của thông báo đúng | US11.2 | E2E |
| C19 | Trang thông báo "chưa có ở ngôn ngữ này" trên site có chữ rõ, liên kết đổi ngôn ngữ dùng được bằng bàn phím và có `lang` đúng | US10.3, US1.6 | axe, E2E |
| C20 | Mọi thành phần mới dùng được ở chế độ sáng và tối với tương phản chữ ≥ 4.5:1 và thành phần ≥ 3:1; vòng focus ≥ 3:1 | Tất cả | axe, Tay |
| C21 | Hoạt ảnh (kéo thả, mở hộp, banner) tôn trọng `prefers-reduced-motion` | Tất cả | Tay |
| C22 | Vùng chạm các nút và nút menu hành động ≥ 44 px ở mọi breakpoint | Tất cả | Tay |
| C23 | Không có lỗi axe nghiêm trọng và Lighthouse Accessibility ≥ 95 trên các màn hình U6 và các hộp thoại | US12.3 | axe, LH |

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

None.

## Sources

- `mockups.md`, `interaction-spec.md`, `design-system-mapping.md` (cùng thư mục)
- `inception/user-stories/stories.md`
- `inception/requirements-analysis/requirements.md`
- `docs/inception/refined-mockups/accessibility-checklist.md`
- `docs/u5-media/inception/refined-mockups/accessibility-checklist.md`
