# Accessibility Checklist – U5 Media

Đầu vào: `mockups.md`, `interaction-spec.md`, `design-system-mapping.md` (cùng thư mục), `inception/user-stories/stories.md` (US7.1–US7.7), `inception/requirements-analysis/requirements.md` (NFR16) và [Q1]–[Q2] trong `refined-mockups-questions.md`. Danh sách chung ở `docs/inception/refined-mockups/accessibility-checklist.md` vẫn áp dụng; dưới đây chỉ thêm tiêu chí riêng của U5. Dự án chưa cam kết tuân thủ WCAG chính thức; đây là tiêu chí kiểm tra của dự án.

"Kiểm tra bằng": **axe** (`@axe-core/playwright`), **LH** (Lighthouse CI), **E2E** (Playwright), **Tay** (thủ công).

| # | Tiêu chí | Story | Kiểm tra bằng |
|---|---|---|---|
| M1 | Màn hình Media có đúng một `h1` "Media"; lưới nằm trong `main`; không nhảy cấp tiêu đề | US7.2 | axe |
| M2 | Vùng tải lên có nút thật "Chọn ảnh" dùng được bằng bàn phím; không chỉ kéo thả | US7.1 | E2E |
| M3 | Tiến độ mỗi file là `Progress` có `aria-valuenow` và nhãn tên file; kết quả và lỗi từng file được thông báo trong vùng `aria-live`; lỗi không tự ẩn | US7.1 | E2E, Tay |
| M4 | Nhãn "Dùng: n" hoặc "Chưa dùng" là chữ, không chỉ màu; mỗi ô có nhãn truy cập "Ảnh <tên>, dùng n nơi" | US7.2 | axe, Tay |
| M5 | Menu hành động mở bằng Enter hoặc Space, di chuyển bằng mũi tên, Esc đóng và trả focus về nút ba chấm; nút ba chấm có nhãn nêu tên ảnh; vùng chạm ≥ 44 px | US7.2 | E2E |
| M6 | Mọi hộp thoại (đặt ảnh bìa, xóa, chặn xóa, gỡ ảnh bìa, sửa mô tả) có `role="dialog"` hoặc `alertdialog` và tên, khóa focus trong hộp, Esc đóng, trả focus về nút ba chấm của ảnh đã mở; không có hộp lồng hộp | US7.3 đến US7.5 | E2E, axe |
| M7 | Hộp xóa và hộp gỡ đặt focus ban đầu vào nút Hủy; hộp chặn xóa chỉ có nút Đóng | US7.3, US7.5 | E2E |
| M8 | Nhóm chọn dự án dùng `fieldset` và `legend`; ghi chú "đang dùng ảnh khác" là chữ | US7.4 | axe, Tay |
| M9 | Ảnh thu nhỏ trong lưới có alt là tên ảnh hoặc mô tả; ảnh bìa trên site có alt theo ngôn ngữ trang, mặc định tên dự án | US7.6, US7.7 | axe, E2E |
| M10 | Ảnh bìa có kích thước hoặc tỷ lệ khai báo để không dịch chuyển bố cục; nền giữ chỗ khi lỗi đạt tương phản | US7.6 | LH, Tay |
| M11 | Toast thành công và lỗi nằm trong vùng `aria-live`; toast lỗi không tự ẩn | US7.4, US7.5 | E2E |
| M12 | Mọi thành phần mới dùng được ở chế độ sáng và tối với tương phản chữ ≥ 4.5:1 và thành phần ≥ 3:1 | Tất cả | axe, Tay |
| M13 | Hoạt ảnh tôn trọng `prefers-reduced-motion` (tiến độ, mở hộp) | Tất cả | Tay |
| M15 | Đổi trang lưới được thông báo ("Trang 2/3") trong vùng `aria-live`; Sao chép URL có phương án dự phòng (ô chọn sẵn) khi Clipboard API bị chặn | US7.2 | E2E, Tay |
| M16 | Trạng thái skeleton, lỗi tải danh sách, đang xử lý ảnh sau khi tải đạt 100% và vùng kéo thả (dragover) đều có nhãn chữ và thông báo cho trình đọc màn hình | US7.1, US7.2 | E2E, Tay |
| M14 | Không có lỗi axe nghiêm trọng trên màn hình Media, các hộp thoại và trang dự án có ảnh bìa | Tất cả | axe |

## Assumptions & Open Questions

None.
