# Interaction Spec – đăng nhập admin và khung admin (U4)

Đầu vào: `mockups.md` (cùng thư mục), `stories.md`, `requirements.md`, `wireframes.md`, `user-flow.md`, `team-practices.md`, [Q1]–[Q3].

## Luồng và chuyển trạng thái

| Từ | Sự kiện | Tới | Ghi chú |
|---|---|---|---|
| L1 | Gửi đúng, đã bật 2FA | L2 (TOTP) | Tạo trạng thái chờ 5 phút, chưa có phiên (AC1.1.1, AC1.1.5) |
| L1 | Gửi đúng, chưa bật 2FA | E1 bước 1 | Khóa TOTP mới (AC2.1.1) |
| L1 | Gửi sai | L1 | Alert lỗi chung (AC1.1.2) |
| L1/L2 | Trả `account_locked` | L3 (cùng thẻ) | Alert khóa kèm giờ HH:mm (AC3.1.3) |
| L2 | Mã đúng | H1 | Tạo phiên; sau mã khôi phục có nhắc "Còn N mã" (AC1.3.1, AC5.2.1) |
| L2 | Quay lại | L1 | Xóa tiến độ bước 1 (AC1.2.4) |
| L2 / E1 | Quá 5 phút | L1 | Alert thông tin (AC1.1.5) |
| E1 bước 3 | Tick "đã lưu" rồi Vào khung admin | H1 | 2FA có hiệu lực tại đây (AC2.1.5) |
| Bất kỳ trang admin | Trả `session_expired` hoặc `unauthenticated` | L1 | Toast thông tin; sau đăng nhập luôn về H1 (AC4.1.2) |
| H1 | Đăng xuất | L1 | Toast; phiên hủy phía máy chủ (AC4.1.3) |

## Quy tắc tương tác

- **Gửi form:** Enter gửi; nút khóa khi đang gửi (AC1.1.4); lỗi mạng giữ nguyên dữ liệu đã nhập (trừ mật khẩu).
- **Focus:** mở L1 thì focus vào Email; đổi bước hoặc chế độ thì focus vào ô đầu của nội dung mới; Alert lỗi hiện thì focus chuyển vào Alert (`role="alert"`) với khóa và lỗi gửi, còn lỗi từng ô thì focus ô lỗi đầu tiên.
- **Thông báo giọng đọc:** Alert lỗi và khóa `role="alert"`; thông tin, toast, cảnh báo mã, xác nhận sao chép `role="status"` (`aria-live="polite"`).
- **Toast:** tự ẩn sau 6 giây, bấm đóng được, không chứa thao tác bắt buộc, dừng đếm khi di chuột hoặc focus vào toast.
- **Ngôn ngữ:** `[VI|EN]` đổi ngay không tải lại trang, ghi nhớ vào bộ nhớ trình duyệt, đặt `lang` của `html` (AC6.1.1–AC6.1.2). Thông báo lỗi dịch theo mã lỗi của API (AC6.1.3).
- **Sáng/tối (Could):** mặc định theo hệ điều hành, nút chuyển nhớ lựa chọn (AC5.1.4).
- **Chuyển động:** không có hoạt cảnh bắt buộc; hiệu ứng ≤ 150 ms và về 0 khi `prefers-reduced-motion`.
- **Sao chép mã khôi phục:** nút Sao chép đưa cả 10 mã vào clipboard; Tải .txt tạo file cục bộ ở trình duyệt, không gửi lên máy chủ.
- **Không lưu mật khẩu, mã hay mã khôi phục** vào `localStorage` hay `sessionStorage`; chỉ giữ cờ ngôn ngữ, sáng/tối và cờ "đã đóng nhắc còn N mã" trong `sessionStorage` (AC5.2.2; không chứa bí mật), cờ này mất khi đóng tab (NFR2).

## Thành phần (theo mẫu component-spec)

| Thành phần | Mục đích | Biến thể | Trạng thái |
|---|---|---|---|
| `LoginCard` | Chứa L1, L2, L3 | bước 1, TOTP, mã khôi phục | mặc định, đang gửi, lỗi, khóa |
| `OtpInput` | Nhập mã 6 số | một trường logic, sáu ô hiển thị | trống, đầy, lỗi |
| `StatusAlert` | Thông báo trong trang | lỗi, cảnh báo, thông tin | có thể đóng hoặc không |
| `Toast` | Hết phiên, đăng xuất | thông tin | hiện, ẩn |
| `SetupWizard` | E1 | bước 1, 2, 3 | từng bước, lỗi, hoàn tất |
| `RecoveryCodeList` | 10 mã khôi phục | — | sao chép, tải, đã tick |
| `AdminShell` | Header, sidebar, vùng chính | rộng, ngăn kéo | đang tải, lỗi |
| `SidebarItem` | Mục điều hướng | bật, mờ (sắp có) | mặc định, đang chọn |
| `LanguageToggle`, `ThemeToggle` | Chuyển ngôn ngữ, sáng/tối | — | `aria-pressed` |

## Assumptions & Open Questions

### Assumptions

- Toast tự ẩn sau 6 giây và dừng khi hover/focus; Tải .txt tạo ở trình duyệt. [assumption]

### Open questions

- Thiết lập 2FA E1 dùng chung hạn 5 phút của trạng thái chờ (AC1.1.5): người dùng có thể lưu 10 mã rồi bị hết hạn ở bước hoàn tất. Mockup chỉ giảm bất ngờ bằng đồng hồ và thông báo riêng; có nên tách hạn dài hơn cho E1 hay không chốt ở Domain Design.
- Định dạng mã khôi phục `xxxx-xxxx` trong mockup chỉ là minh họa; định dạng thật chốt ở Functional Design (OQ0).
- Kỹ thuật chặn `beforeunload` và hành vi trên trình duyệt chặn hộp thoại: chốt ở Code Generation.

## Sources

- `inception/refined-mockups/mockups.md`
- `inception/user-stories/stories.md`
- `inception/requirements-analysis/requirements.md`
- `ideation/rough-mockups/wireframes.md`
- `ideation/rough-mockups/user-flow.md`
- `inception/practices-discovery/team-practices.md`
- `inception/refined-mockups/refined-mockups-questions.md` ([Q1]–[Q3])
