# Interaction Spec – U8 Liên hệ

Đầu vào: `mockups.md` (cùng thư mục), `stories.md`, `requirements.md`, `wireframes.md`, `user-flow.md`, `refined-mockups-questions.md` ([Q1]–[Q5]). Nguyên tắc chung (giữ nội dung, không chỉ bằng màu, giảm chuyển động, hộp xác nhận xóa mặc định focus Hủy) lấy từ `docs/inception/refined-mockups/interaction-spec.md` đã duyệt.

## Hành vi cấp trang

### Gửi tin ở `/contact`  (US1.2–US1.4)

| Tình huống | Hành vi |
|---|---|
| Bấm Gửi khi có ô sai | Không gọi API; lỗi dưới ô theo FR2.2; focus vào ô lỗi đầu tiên |
| Bấm Gửi khi chưa có token Turnstile | Toast lỗi không tự ẩn "chưa xác minh xong"; không gọi API |
| Bấm Gửi hợp lệ | Nút vô hiệu và "Đang gửi…"; gọi API một lần |
| API 201 | Toast cảm ơn, form trống, Turnstile làm mới |
| API trả lỗi trường | Lỗi hiện dưới đúng ô theo mã lỗi theo trường; nội dung giữ nguyên; Turnstile làm mới (token chỉ dùng một lần) |
| API 429 | Toast "gửi quá nhiều lần, thử lại sau" kèm thời gian chờ; nội dung giữ nguyên; Turnstile làm mới |
| Quy tắc chung | Mọi lần gửi đã gọi API mà không thành công đều làm mới Turnstile, để lần gửi lại có token mới |
| API 413, 400, 503, không có IP tin cậy | Toast lỗi tạm thời chung, cho thử lại; nội dung giữ nguyên; Turnstile làm mới |
| Mất mạng | Cùng thông báo lỗi tạm thời; nội dung giữ nguyên; Turnstile làm mới |
| Toast | Mọi toast có nút đóng dùng được bằng bàn phím; thành công tự ẩn sau tối thiểu 8 giây (dài hơn mockup nền 5 giây vì thông báo là phản hồi duy nhất của việc gửi; đây là thay đổi có chủ ý của U8); toast lỗi không tự ẩn; khi có toast mới thì toast cũ cùng loại được thay thế, không xếp chồng |
| Sau gửi thành công | Focus trở về ô Tên ở form trống; toast được đọc qua vùng `aria-live` |
| Gửi lại sau khi tin đã lưu nhưng phản hồi mất | Có thể tạo tin thứ hai (chấp nhận, FR1.4) |
| Ô honeypot bị điền (bot) | Phía trang không hiện gì khác thường; API trả phản hồi giống thành công |

### Chọn và xử lý tin ở A4  (US3.1–US3.3)

| Tình huống | Hành vi |
|---|---|
| Mở màn Tin nhắn | Danh sách 20 tin mới nhất; chưa chọn tin; focus ở danh sách |
| Chọn tin chưa đọc | Chi tiết hiện, tin đã đọc, huy hiệu giảm một |
| Bấm "Đánh dấu chưa đọc" | Tin về chưa đọc, huy hiệu tăng một; chi tiết vẫn mở |
| Bấm Xóa | Hộp xác nhận nêu tên người gửi; nút mặc định Hủy |
| Xác nhận xóa thành công | Tin biến khỏi danh sách; chi tiết về lời nhắc chọn tin; toast "Đã xóa" |
| Xóa hoặc đánh dấu lỗi | Toast lỗi không tự ẩn; tin giữ nguyên trạng thái trước đó |
| Chuyển trang danh sách | Trang kế tiếp tải; vị trí cuộn về đầu danh sách; tin đang chọn bỏ chọn |
| Dưới 1024 px | Chọn tin mở bước chi tiết toàn màn hình; nút "Quay lại danh sách" trả focus về dòng đã chọn; huy hiệu chưa đọc hiện cả ở nút mở sidebar (Sheet) và ở mục Tin nhắn bên trong |
| Xóa tin cuối của trang cuối | Danh sách tự lùi về trang liền trước; nếu không còn tin thì hiện "Hộp thư trống" |

## Đặc tả thành phần

### Form liên hệ (`ContactForm`)

| Field | Value |
|---|---|
| Component | ContactForm |
| Description | Form gửi tin công khai: Tên, Email, Nội dung, honeypot, Turnstile, Gửi |
| Category | form |

**States**

| State | Mô tả |
|---|---|
| idle | Ba ô trống, Turnstile đang tải hoặc đã sẵn sàng, nút Gửi bật |
| invalid | Ô sai có lỗi bằng chữ và `aria-invalid="true"`, focus ở ô lỗi đầu tiên |
| submitting | Nút vô hiệu, "Đang gửi…", ô nhập chỉ đọc |
| success | Form trống, toast cảm ơn |
| error | Toast lỗi, nội dung còn nguyên, Turnstile làm mới |

**Props**: `onSubmit(token)`, `locale` (vi hoặc en), `disabled`.
**Events**: `submit`, `fieldError(field)`.
**Accessibility**: nhãn `label`, lỗi qua `aria-describedby`, toast trong vùng `aria-live`, điểm vào bàn phím là ô Tên, thứ tự Tab: Tên, Email, Nội dung, Turnstile, Gửi, liên kết Chính sách riêng tư.

### Turnstile widget (`TurnstileField`)

| Field | Value |
|---|---|
| Component | TurnstileField |
| Description | Widget Cloudflare Turnstile chế độ Managed; đổi sáng/tối theo giao diện |
| Category | form |

**States**: loading, ready (có token), expired (token hết hạn, làm mới tự động), failed (không tải được, toast lỗi).
**Accessibility**: nhãn rõ cho vùng xác minh; khi widget không dùng được bằng bàn phím thì có thông báo thay thế.

### Danh sách tin (`MessageList`) và chi tiết (`MessageDetail`)

| Field | Value |
|---|---|
| Component | MessageList, MessageDetail |
| Description | Danh sách phân trang 20 tin, mới nhất trước; khung chi tiết của tin đang chọn |
| Category | data-display |

**States**

| State | Mô tả |
|---|---|
| loading | Khung giữ chỗ |
| empty | "Hộp thư trống" |
| ready | Danh sách; chi tiết hiện lời nhắc chọn hoặc tin đang chọn |
| error | Thông báo và nút Thử lại |

**Props**: `page`, `pageSize` (20), `selectedId`, `onSelect`, `onDelete`, `onToggleRead`.
**Accessibility**: danh sách `ul`, mỗi dòng là nút chọn có `aria-current`; chữ "Chưa đọc" cho trình đọc màn hình; nội dung chi tiết là chữ thuần.

### Huy hiệu tin chưa đọc (`UnreadBadge`)

| Field | Value |
|---|---|
| Component | UnreadBadge |
| Description | Số tin chưa đọc cạnh mục Tin nhắn |
| Category | status |

**States**: none (ẩn khi 0), count (1–99), overflow ("99+").
**Accessibility**: chữ ẩn "N tin chưa đọc"; cập nhật khi mở hoặc đổi trạng thái tin, không tự đọc lại liên tục.

### Hộp xác nhận xóa (`DeleteMessageDialog`)

| Field | Value |
|---|---|
| Component | DeleteMessageDialog |
| Description | Xác nhận xóa vĩnh viễn một tin, nêu tên người gửi |
| Category | dialog |

**States**: closed, open, deleting (nút vô hiệu), error (toast, hộp đóng).
**Accessibility**: `AlertDialog`; focus mặc định nút Hủy; giữ focus trong hộp; `Esc` đóng; trả focus về dòng cũ hoặc dòng kế sau khi đóng.

## Assumptions & Open Questions

None.
