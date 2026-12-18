# Accessibility Checklist – U11 Site Branding

Đầu vào: `mockups.md`, `interaction-spec.md`, `design-system-mapping.md` (cùng thư mục), `inception/requirements-analysis/requirements.md` (FR21–FR27, NFR21–NFR25) và [Q1]–[Q4] trong `refined-mockups-questions.md`.

"Kiểm tra bằng": **axe** (`@axe-core/playwright`), **LH** (Lighthouse CI), **E2E** (Playwright), **UT** (kiểm thử đơn vị), **Tay** (thủ công). Theo NFR21 và quyết định ở Scope Definition, axe và Lighthouse chạy trên Public site với **mọi theme** (ma trận 5 theme × 2 chế độ); với Admin, axe chạy trên màn hình Cài đặt (S1) và trang đăng nhập với theme mặc định, không chạy ma trận Admin × 5 theme (R-08).

| # | Tiêu chí | Yêu cầu | Kiểm tra bằng |
|---|---|---|---|
| C1 | Mọi cặp token chữ và nền (kể cả các cặp `-foreground`) của cả 5 theme ở cả chế độ sáng và tối đạt ≥ 4,5 đến 1; mọi thành phần giao diện (`border` của vùng tương tác, `input`, `focus-ring`, `success`, `danger`) đạt ≥ 3 đến 1 với nền kề. Bộ kiểm tra tự động trên chính bảng màu chạy ở Code Generation và là cổng của OQ-U11-4; các màu chính của bốn theme mới đã đo ≥ 4,92 đến 1 ở bước thiết kế | FR24.4, NFR21 | UT |
| C2 | Public site với từng theme ở từng chế độ: không có lỗi axe nghiêm trọng, Lighthouse Accessibility ≥ 95 và các chỉ số Lighthouse khác ≥ 95 | NFR21, NFR8 | axe, LH |
| C3 | Logo không làm trang xê dịch: ảnh có `width` và `height` hoặc khung giữ chỗ; CLS không tăng so với trước U11 | FR22.7, NFR21 | LH |
| C4 | Logo thay tên site có `alt` là tên site; logo cạnh tên có `alt` rỗng (không đọc đôi); logo là liên kết có tên truy cập | FR22.3 | axe, E2E |
| C5 | Ảnh logo lỗi: hiện tên site bằng chữ, không hiện biểu tượng ảnh hỏng, không xê dịch bố cục | FR22.4 | E2E |
| C6 | Màn hình S1 có đúng một `h1`; nội dung trong `main`; mỗi nhóm là `fieldset` với `legend` hoặc có tiêu đề đúng cấp | FR26.1 | axe |
| C7 | Mọi điều khiển của S1 làm được bằng bàn phím và có nhãn: chọn ảnh, gỡ ảnh, hộp đánh dấu, radio, thẻ theme, nút khôi phục, nút Lưu | FR26, NFR24 | E2E, axe |
| C8 | Thẻ theme là `radiogroup` có nhãn nêu site và tên theme; lựa chọn đang dùng có chữ "Đang chọn", không chỉ viền hay màu; phím mũi tên đổi thẻ | FR24.1, NFR24 | E2E, Tay |
| C9 | Lỗi xác thực của S1 nằm trong `role="alert"` hoặc `aria-live`; ô lỗi có `aria-invalid` và `aria-describedby`; nhóm lỗi có dấu "!" và chữ "cần sửa"; focus vào ô lỗi đầu tiên | FR26.5, NFR24 | E2E, axe |
| C10 | Hộp xác nhận khôi phục và bỏ thay đổi là `alertdialog` có tên và mô tả, khóa focus, Esc đóng, trả focus về nút đã mở; focus ban đầu vào nút an toàn | FR26.4, FR26.5 | E2E |
| C11 | Hộp xung đột mở bằng `alertdialog`, đọc ra khi mở, focus vào "Giữ giá trị của tôi để xem lại" | FR21.5 | E2E |
| C12 | Khung xem trước là `aria-hidden` và có một dòng mô tả bằng chữ trong vùng `aria-live="polite"`; không có điều khiển nào bên trong khung nhận focus | FR26.3, NFR24 | axe, Tay |
| C13 | Công tắc Sáng/Tối của xem trước có nhãn, chỉ đổi khung xem trước và không đổi chế độ của trang Admin | FR26.3 | E2E |
| C14 | Trạng thái đang tải, lỗi tải kèm Thử lại, đang lưu, đã lưu đều có chữ và được thông báo cho trình đọc màn hình; skeleton ẩn khỏi trình đọc | FR26.5 | E2E |
| C15 | Nút Lưu khóa khi đang lưu; bấm đúp không tạo hai lần lưu | FR26.6 | E2E |
| C16 | S1 dùng được từ 360 px, không cuộn ngang; nút cao tối thiểu 44 px | NFR24 | E2E, Tay |
| C17 | Trang đăng nhập Admin với logo, theme và bản quyền: một `h1`, ảnh logo có `alt` đúng, bản quyền đọc được, tương phản đạt; khi API công khai lỗi vẫn đăng nhập được với giao diện mặc định | FR27, NFR22 | axe, E2E |
| C18 | Dòng bản quyền là văn bản thuần: chuỗi có ký tự đặc biệt hoặc thẻ HTML hiện nguyên chữ, không được thực thi | FR25.4, NFR23 | UT, E2E |
| C19 | Chọn favicon không vuông hoặc quá nhỏ cho thông báo lỗi bằng chữ nêu kích thước tối thiểu | FR23.3 | E2E |
| C21 | Public site khi cài đặt không đọc được (API lỗi, chậm, dữ liệu hỏng): trang vẫn dựng, không lỗi 5xx, tên site bằng chữ, theme Claude, bản quyền mặc định, không xê dịch bố cục; axe không có lỗi nghiêm trọng | NFR22, FR21.3 | E2E, axe |
| C22 | Đóng hoặc tải lại tab khi S1 có thay đổi chưa lưu hiện cảnh báo của trình duyệt; sau "Giữ giá trị của tôi" ở hộp xung đột nút Lưu bật và lưu đè được | FR26.5, FR21.5 | E2E |
| C20 | Nút chuyển sáng/tối của khách Public site hoạt động ở cả 5 theme và lựa chọn của khách được giữ khi chủ site đổi theme | FR24.1, FR24.5 | E2E |
