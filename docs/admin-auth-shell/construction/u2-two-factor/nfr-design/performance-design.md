# Performance Design – u2-two-factor

Đầu vào: `nfr-requirements/performance-requirements.md`, `security-design.md` (U2), `performance-design.md` (U1).

## Thiết kế

- **Không có bước băm chậm** ở các endpoint `2fa/*`: chi phí chủ yếu là một vài câu SQL và một phép HMAC/AES nhỏ nên p95 ≤ 300 ms dễ đạt (NFR9.11). Kiểm bằng test tích hợp trên Testcontainers với ít nhất 50 lần gọi mỗi endpoint.
- **Số câu SQL của `verify`** (NFR9.12): đọc vé, đọc `TotpCredential` (hoặc không cần với mã khôi phục), cập nhật có điều kiện, xóa vé có điều kiện, chèn phiên, tổng không quá 6 trong một giao dịch ngắn; đọc vé và đọc khóa gộp bằng một truy vấn join khi tiện. Test đếm câu lệnh bằng `DbCommandInterceptor` trong bộ test.
- **Dọn vé hết hạn** (NFR9.13): một câu `DELETE ... WHERE id IN (SELECT id FROM pending_logins WHERE expires_at < now() LIMIT 100)` sau khi `login` thành công và ngoài giao dịch; không có tác vụ nền.
- **Giải mã khóa**: AES-GCM trên 20 byte, vài micro giây; không cần bộ nhớ đệm khóa đã giải mã (tránh giữ bí mật lâu trong bộ nhớ).
- **Mã QR ở trình duyệt** (NFR9.14) [Q1]: thư viện sinh QR nhỏ nạp lười (dynamic import) chỉ ở màn E1, nên không tăng bundle của trang đăng nhập; kiểm bởi ngân sách bundle admin trong `verify.ps1`.

## Assumptions & Open Questions

### Assumptions

- Test đếm câu lệnh chỉ chạy trên đường thành công; đường lỗi có thể ít hơn. [assumption]

### Open questions

None.

## Sources

- `construction/u2-two-factor/nfr-requirements/performance-requirements.md`
- `construction/u1-password-login/nfr-design/performance-design.md`
