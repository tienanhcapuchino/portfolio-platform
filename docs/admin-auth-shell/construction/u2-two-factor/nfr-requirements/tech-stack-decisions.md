# Tech Stack Decisions – u2-two-factor

Đầu vào: `functional-spec.md` và `rules.md` (U2), `requirements.md`, `technology-stack.md` (codekb), và [Q1]–[Q2]. Stack đã chốt không hỏi lại.

## Dùng lại

.NET 10, EF Core + PostgreSQL, `System.Security.Cryptography` (AesGcm, HMACSHA1, HMACSHA256, HKDF, RandomNumberGenerator, FixedTimeEquals), Serilog/Seq, xUnit + Testcontainers, Vitest, Playwright + axe, react-router, Tailwind 4 của admin.

## Quyết định mới

| ID | Quyết định | Lý do | Phương án khác đã loại |
|---|---|---|---|
| NFR6.4 | TOTP tự cài đặt (khoảng 40 dòng: HMAC-SHA1 của .NET, cắt động, Base32 tự viết) kiểm bằng vector RFC 6238 và RFC 4648 [Q1] | Không thêm phụ thuộc cho phần xác thực; thuật toán nhỏ, có vector chuẩn | Gói Otp.NET |
| NFR1.19 | Mã hóa khóa TOTP bằng AES-256-GCM chuẩn của .NET; HKDF dẫn xuất khóa HMAC cho mã khôi phục | Không thêm gói; một khóa cấu hình | Data Protection key ring (cần lưu trên đĩa, container chỉ đọc) |
| NFR9.17 | Dựng mã QR ở trình duyệt từ `otpauthUri` bằng thư viện nhỏ hoặc mã tự viết; chọn ở Code Generation theo kích thước bundle và CSP, kèm văn bản thay thế | Máy chủ không dựng ảnh; khóa không rời trình duyệt qua dịch vụ ngoài | Dịch vụ QR bên ngoài (lộ khóa) |
| NFR6.5 | Không thêm dịch vụ, cổng hay container (NFR9) | Ràng buộc dự án | — |

## Ràng buộc kèm theo

| ID | Ràng buộc |
|---|---|
| NFR4.5 | Coverage ≥ 90% cho module đăng nhập, nay gồm TOTP, mã khôi phục, `SecretProtector`, vé chờ, lệnh `reset-admin-2fa` và các tệp `features/auth/**` của admin (L2, E1); mở rộng bộ lọc namespace/thư mục đã có của U1; ≥ 80% phần còn lại. |
| NFR5.6 | E2E Playwright: thiết lập 2FA qua giao diện, đăng nhập bằng TOTP tự tính, đăng nhập bằng mã khôi phục, mã khôi phục dùng hai lần, vé hết hạn; Compose E2E đặt `AdminAuth__EncryptionKey` thử cố định và `AdminAuth__SecureCookie` tắt; E2E của U1 chuyển sang đi qua bước 2. |
| NFR7.3 | axe không có lỗi nghiêm trọng ở L2 và E1; mã QR có văn bản thay thế, khóa nhập tay là văn bản chọn được; Lighthouse Accessibility ≥ 95 cho trang đăng nhập. |
| NFR6.6 | Thêm gói nào cũng cập nhật `Directory.Packages.props` hoặc `pnpm-lock.yaml`; `verify.ps1` xanh, build `-warnaserror`; CSP của admin giữ nguyên. |

## Assumptions & Open Questions

### Assumptions

- Thư viện dựng QR (nếu dùng) phải tương thích CSP `default-src 'self'`; nếu cần nới CSP thì dừng và hỏi lại. [assumption]

### Open questions

None.

## Sources

- `construction/u2-two-factor/functional-design/rules.md`
- `construction/u1-password-login/nfr-requirements/tech-stack-decisions.md`
- `inception/requirements-analysis/requirements.md`
