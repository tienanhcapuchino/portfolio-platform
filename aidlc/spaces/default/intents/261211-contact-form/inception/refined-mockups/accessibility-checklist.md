# Accessibility Checklist – U8 Liên hệ

Đầu vào: `mockups.md`, `interaction-spec.md`, `design-system-mapping.md` (cùng thư mục), `stories.md` (AC1.2.5, AC3.4.5), `requirements.md` (NFR4, NFR5), `refined-mockups-questions.md`. Mức yêu cầu giữ nguyên từ `docs/inception/refined-mockups/accessibility-checklist.md`: thiết kế theo WCAG 2.1 AA làm hướng dẫn, dự án chưa cam kết tuân thủ WCAG chính thức; danh sách này là tiêu chí kiểm tra của dự án.

## Ngưỡng đo được

- Lighthouse Accessibility ≥ 95 cho `/contact` (AC1.2.5, NFR4).
- Không có lỗi axe nghiêm trọng ở `/contact` và màn Tin nhắn (AC1.2.5, AC3.4.5).
- Thao tác trọn vẹn bằng bàn phím ở cả hai màn.

Cột "Kiểm tra bằng": **axe** (`@axe-core/playwright`), **LH** (Lighthouse CI), **E2E** (Playwright), **Tay** (kiểm tra thủ công).

## Trang Liên hệ `/contact`

| # | Tiêu chí | Kiểm tra bằng |
|---|---|---|
| U1 | Một `h1`; landmark `header`, `nav`, `main`, `footer`; `lang` đúng ngôn ngữ | axe, LH |
| U2 | Mỗi ô có `label` hiển thị; ô bắt buộc nêu bằng chữ "bắt buộc", không chỉ dấu `*` | axe, Tay |
| U3 | Lỗi bằng chữ dưới ô, `aria-invalid="true"` và `aria-describedby`; focus vào ô lỗi đầu tiên | E2E |
| U4 | Toast thành công và lỗi nằm trong vùng `aria-live`; toast lỗi không tự ẩn; thành công tự ẩn sau tối thiểu 8 giây | E2E |
| U5 | Thứ tự Tab: Tên, Email, Nội dung, Turnstile, Gửi, liên kết Chính sách riêng tư; vòng focus ≥ 3:1 | E2E, Tay |
| U6 | Ô honeypot ẩn khỏi trình đọc màn hình và không nhận focus | E2E, axe |
| U7 | Widget Turnstile có nhãn; khi không dùng được bằng bàn phím có thông báo thay thế | Tay |
| U8 | Không dùng màu làm tín hiệu duy nhất (lỗi, trạng thái gửi) ở cả sáng và tối; tương phản chữ ≥ 4.5:1 | axe, Tay |
| U9 | Vùng chạm ≥ 44×44 px cho nút Gửi, nút kêu gọi, liên kết điều hướng trên màn hình cảm ứng | E2E, Tay |
| U10 | Bố cục dùng được ở 360 px, không cuộn ngang; phóng to chữ 200% không mất nội dung | Tay |
| U11 | Bộ đếm ký tự không làm trình đọc màn hình đọc từng ký tự | Tay |

## Màn Tin nhắn (admin)

| # | Tiêu chí | Kiểm tra bằng |
|---|---|---|
| M1 | Một `h1` "Tin nhắn"; sidebar là `nav` có nhãn; khu nội dung là `main` | axe |
| M2 | Danh sách là `ul`; mỗi dòng là nút chọn; tin đang mở có `aria-current` | axe, E2E |
| M3 | Dấu chưa đọc có chữ "Chưa đọc" cho trình đọc màn hình, không chỉ chấm màu | Tay |
| M4 | Huy hiệu có chữ ẩn "N tin chưa đọc"; "99+" đọc là "hơn 99 tin chưa đọc" | Tay |
| M5 | Chọn, đánh dấu, xóa bằng bàn phím; hộp xác nhận giữ focus trong hộp, mặc định Hủy, `Esc` đóng, trả focus về dòng cũ hoặc dòng kế | E2E |
| M6 | Nội dung tin hiển thị chữ thuần, không chạy script hay HTML | E2E |
| M7 | Dưới 1024 px: bước chi tiết có nút "Quay lại danh sách", focus trả về dòng đã chọn | E2E |
| M8 | Toast lỗi khi xóa hoặc đánh dấu thất bại nằm trong vùng `aria-live` và không tự ẩn | E2E |
| M9 | Tương phản chữ ≥ 4.5:1, vùng chạm ≥ 44 px; bố cục dùng được từ 360 px | axe, Tay |

## Assumptions & Open Questions

None.
