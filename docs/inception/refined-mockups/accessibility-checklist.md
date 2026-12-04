# Accessibility Checklist – Portfolio cá nhân

Đầu vào: `mockups.md`, `interaction-spec.md`, `design-system-mapping.md` (cùng thư mục), `stories.md` (US1.3, US1.4, US1.17), `requirements.md` (NFR1, NFR8), `team-practices.md` (Testing Posture), `wireframes.md` (nay ở `docs/ideation/rough-mockups/`), và [Q1]–[Q8] trong `refined-mockups-questions.md`.

## Mức yêu cầu

- **Ngưỡng đo được (bắt buộc):** Lighthouse Accessibility ≥ 95 trên trang public (AC1.17.1, NFR1, NFR8); không có lỗi a11y nghiêm trọng theo axe trên các trang chính (AC1.17.2); mọi thành phần tương tác dùng được bằng bàn phím với vị trí focus rõ (AC1.17.3).
- **Tham chiếu thiết kế:** thiết kế theo WCAG 2.1 AA để làm hướng dẫn. Dự án **chưa cam kết tuân thủ WCAG chính thức** (NFR8, initiative-brief); danh sách dưới đây là tiêu chí kiểm tra của dự án, không phải tuyên bố tuân thủ.
- **Phạm vi:** trang public và admin. Admin áp dụng cùng danh sách, nhưng ngưỡng Lighthouse chỉ bắt buộc cho trang public.

## Danh sách kiểm tra

Cột "Kiểm tra bằng" cho biết ai/cái gì xác nhận: **axe** (`@axe-core/playwright`), **LH** (Lighthouse CI), **E2E** (Playwright), **Tay** (kiểm tra thủ công trước ra mắt).

### 1. Cấu trúc và ngôn ngữ

| # | Tiêu chí | Kiểm tra bằng |
|---|---|---|
| A1 | `lang` của mỗi trang đúng ngôn ngữ (`en` ở `/`, `vi` ở `/vi`); đoạn khác ngôn ngữ có `lang` riêng | axe, LH |
| A2 | Mỗi trang đúng một `h1`; các mục là `h2`, không nhảy cấp | axe, LH |
| A3 | Có landmark `header`, `nav`, `main`, `footer`; sidebar admin là `nav` có nhãn | axe |
| A4 | Liên kết "Bỏ qua tới nội dung" là điểm vào bàn phím đầu tiên, nhìn thấy khi focus | E2E |
| A5 | Tiêu đề trang (`<title>`) khác nhau theo trang và theo ngôn ngữ | LH |
| A6 | Liên kết có nhãn mô tả, không dùng "bấm vào đây"; nút `[EN|VI]` có `hreflang` và nhãn đầy đủ | axe, Tay |

### 2. Màu sắc và tương phản (sáng và tối)

| # | Tiêu chí | Kiểm tra bằng |
|---|---|---|
| B1 | Chữ thường ≥ 4.5:1; chữ lớn và thành phần giao diện ≥ 3:1, ở cả chế độ sáng và tối (AC1.3.3) | axe, LH |
| B2 | Vòng focus ≥ 3:1 so với nền, không bị `outline: none` | E2E, Tay |
| B3 | Không dùng màu làm tín hiệu duy nhất: trạng thái chọn, lỗi, bắt buộc, chưa lưu, tab thiếu nội dung đều có chữ hoặc biểu tượng | Tay |
| B4 | Nút chuyển sáng/tối có `aria-pressed` và nhãn rõ; chế độ theo hệ điều hành đổi theo khi chưa chọn thủ công [Q5] | E2E |
| B5 | Không nhấp nháy sai chế độ khi tải trang | E2E (ảnh chụp) |

### 3. Bàn phím và focus

| # | Tiêu chí | Kiểm tra bằng |
|---|---|---|
| C1 | Mọi điều khiển (menu, `[EN|VI]`, sáng/tối, form, tab, bộ lọc) focus được và kích hoạt được bằng bàn phím; thứ tự focus theo thứ tự đọc | E2E |
| C2 | Ngăn menu trên màn hình nhỏ: focus vào ngăn khi mở, `Esc` đóng, trả focus về nút menu, không bẫy focus khi đã đóng | E2E |
| C3 | Hộp xác nhận xóa: `role="alertdialog"`, focus bẫy trong hộp, mặc định focus Hủy, `Esc` đóng, trả focus về nút đã mở [Q8] | E2E |
| C4 | Tab ngôn ngữ và tab Soạn/Xem trước dùng mẫu tabs (mũi tên chuyển, `Tab` vào nội dung) | E2E |
| C5 | Danh sách kéo thả có nút Lên/Xuống tương đương; thông báo vị trí mới qua `aria-live` | E2E, Tay |
| C6 | Không có phím tắt đơn ký tự làm mất nội dung; phím tắt lưu không thay thế nút | Tay |

### 4. Vùng chạm và responsive

| # | Tiêu chí | Kiểm tra bằng |
|---|---|---|
| D1 | Mọi điều khiển cảm ứng ≥ 44×44 px (menu, `[EN|VI]`, sáng/tối, form liên hệ, nút admin) [Q2]; khoảng cách giữa nút liền kề ≥ 8 px | E2E (đo kích thước), Tay |
| D2 | Không có thanh cuộn ngang và không cắt nội dung ở 360, 480, 768, 1024, 1280 và 1920 px [Q1] | E2E (ảnh chụp) |
| D3 | Zoom chữ 200% và độ rộng 320 px vẫn dùng được, không mất nội dung hay chức năng | Tay |
| D4 | Khối mã và bảng cuộn trong khung riêng, khung cuộn được bằng bàn phím | E2E, Tay |

### 5. Form và thông báo

| # | Tiêu chí | Kiểm tra bằng |
|---|---|---|
| E1 | Mỗi ô có `<label>` hiển thị; không chỉ dùng placeholder | axe |
| E2 | Lỗi bằng chữ dưới ô, gắn `aria-describedby` và `aria-invalid`; sau khi gửi lỗi focus vào ô lỗi đầu tiên | E2E |
| E3 | Kết quả gửi, thông báo giới hạn tần suất, trạng thái lưu qua vùng `aria-live="polite"` (lỗi nghiêm trọng: `role="alert"`) | E2E, Tay |
| E4 | Widget Turnstile dùng được bằng bàn phím; thất bại cho thử lại, nội dung giữ nguyên | E2E (khóa kiểm thử), Tay |
| E5 | Thông báo lỗi mô tả cách sửa, không chỉ "Lỗi" | Tay |
| E6 | Đăng nhập admin: lỗi chung không lộ tài khoản tồn tại; mã khôi phục có nút Sao chép/Tải về dùng được bằng bàn phím | E2E |

### 6. Nội dung không phải chữ và chuyển động

| # | Tiêu chí | Kiểm tra bằng |
|---|---|---|
| F1 | Ảnh có `alt` song ngữ (admin bắt buộc nhập alt trước khi đưa ảnh vào bài); ảnh trang trí có `alt=""` | axe, E2E |
| F2 | Sơ đồ kiến trúc có mô tả chữ liền kề | Tay |
| F3 | Khối mã có nhãn ngôn ngữ; nội dung đọc được bằng trình đọc màn hình | Tay |
| F4 | Tôn trọng `prefers-reduced-motion`; không hiệu ứng tự chạy quá 5 giây mà không có cách dừng | E2E, Tay |
| F5 | Ảnh lỗi dùng khung giữ chỗ cùng tỷ lệ, không làm nhảy bố cục | E2E (ảnh chụp) |

### 7. Trình đọc màn hình

| # | Tiêu chí | Kiểm tra bằng |
|---|---|---|
| G1 | Luồng chính được thử bằng ít nhất một trình đọc màn hình trên desktop và một trên điện thoại trước ra mắt: mở trang chủ, đổi ngôn ngữ, tải CV, gửi form liên hệ | Tay |
| G2 | Nút sáng/tối, `[EN|VI]`, tải CV đọc ra nhãn đủ ý (ngôn ngữ, định dạng, chế độ) | Tay |

## Phân công kiểm tra tự động

| Công cụ | Chạy ở | Phạm vi |
|---|---|---|
| Lighthouse CI | `test.yml` | Trang public; Performance, Accessibility, Best Practices, SEO đều ≥ 95 (AC1.17.1) |
| `@axe-core/playwright` | `test.yml` (E2E) | Các trang chính ở cả hai ngôn ngữ, cả chế độ sáng và tối; không có lỗi nghiêm trọng (AC1.17.2) |
| Playwright E2E + `toHaveScreenshot()` | `test.yml` | Hai bản mới nhất của Chrome, Edge, Firefox (desktop); Safari iOS, Chrome Android (điện thoại) [Q3] |
| Kiểm tra thủ công | Trước lần deploy thật đầu tiên (Operation) | Các mục ghi "Tay" |

## Assumptions & Open Questions

### Assumptions

- Việc dùng WCAG 2.1 AA làm hướng dẫn thiết kế (không tuyên bố tuân thủ), ngưỡng khoảng cách 8 px giữa nút và kích thước kiểm tra 320 px/zoom 200% là đề xuất của bước này; chưa được chủ site xác nhận riêng. [assumption]

### Open questions

- **OQ-AC1** Cam kết tuân thủ WCAG chính thức nằm trong mục "làm sau" (NFR8); chưa có quyết định.
- **OQ-AC2** Các tiêu chí ghi "Tay" (G1 trình đọc màn hình, D3, F2, F3) chưa có chủ và thời điểm cụ thể; chốt ở Delivery Planning cùng danh sách kiểm tra ra mắt.

## Sources

- `inception/user-stories/stories.md`
- `inception/requirements-analysis/requirements.md`
- `inception/practices-discovery/team-practices.md`
- `inception/refined-mockups/mockups.md`
- `inception/refined-mockups/interaction-spec.md`
- `inception/refined-mockups/design-system-mapping.md`
- `docs/ideation/rough-mockups/wireframes.md`
- `inception/refined-mockups/refined-mockups-questions.md` ([Q1]–[Q8])
