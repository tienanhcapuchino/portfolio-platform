# Reliability Design – u3-lockout-limits

Đầu vào: `nfr-requirements/reliability-requirements.md` (NFR8.14–NFR8.20), `security-design.md` (U3), `reliability-design.md` của U2.

## Thiết kế

- **Migration cộng thêm** (NFR8.14): `AddLockoutAndSecurityEvents` thêm `admin_account.failed_attempts integer NOT NULL DEFAULT 0` và `locked_until timestamptz NULL`, và bảng `security_events` (khóa chính, `type` văn bản có ràng buộc ba giá trị, `occurred_at`, `account_id` có khóa ngoại tới `admin_account`). `Down` xóa bảng và hai cột. Test migration kiểm lên và xuống, và chạy câu lệnh chèn và cập nhật `admin_account` kiểu U2 (không nêu hai cột mới) trên schema mới để image U2 rollback vẫn chạy.
- **Fail-closed** (NFR8.15): lỗi đọc `locked_until` hay lỗi ghi bộ đếm làm request trả 500 qua bộ xử lý lỗi hiện có; không có đường nào bỏ qua cổng khóa khi lỗi.
- **Giao dịch khóa nguyên khối** (NFR8.16): cập nhật `locked_until`, xóa vé và chèn SecurityEvent nằm trong một giao dịch; lỗi giữa chừng hủy cả ba. Test ép lỗi ở lệnh chèn SecurityEvent và kiểm `locked_until` không đổi.
- **Deadlock** (NFR8.17): thứ tự khóa hàng cố định (`security-design.md` mục 3) làm deadlock không xảy ra; bộ xử lý bắt `PostgresException` `40P01` và thử lại giao dịch đúng một lần, sau đó 500.
- **Lần sai không bị mất** (NFR8.18): giao dịch lần sai dùng `CancellationToken.None`, mở sau khi giao dịch bước 2 đã hủy (cùng `DbContext` sau `ChangeTracker.Clear`), commit xong mới gửi phản hồi. Rủi ro chấp nhận: tiến trình chết đúng khoảng giữa kiểm mã và commit làm mất một lần đếm.
- **Khóa tự hết** (NFR8.19): so sánh `locked_until <= @now` với `@now` từ `TimeProvider`; không có tác vụ nền; test dùng `FakeTimeProvider`. Khởi động lại API không mất khóa (ở CSDL) nhưng đặt lại bộ đếm giới hạn tần suất trong bộ nhớ.
- **Rollback** (NFR8.20): image U2 chạy được trên schema U3 nhưng không còn thực thi khóa và giới hạn; hướng dẫn trong `deploy/README.md` ghi không rollback về U2 khi đang chịu tấn công.
- Không có retry hay circuit breaker nào khác: phụ thuộc duy nhất vẫn là PostgreSQL.

## Assumptions & Open Questions

### Assumptions

- Dùng lại `DbContext` có phạm vi request cho giao dịch riêng của lần sai là an toàn khi gọi sau khi giao dịch bước 2 đã đóng và `ChangeTracker.Clear`. [assumption]

### Open questions

None.

## Sources

- `construction/u3-lockout-limits/nfr-requirements/reliability-requirements.md`
- `construction/u2-two-factor/nfr-design/reliability-design.md`
- `construction/u3-lockout-limits/nfr-design/nfr-design-questions.md` ([Q1])
