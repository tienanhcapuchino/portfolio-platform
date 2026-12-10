# Security Requirements – u2-two-factor

Đầu vào: `functional-spec.md` và `rules.md` (U2), `requirements.md` (NFR1–NFR5, NFR7, NFR8), `contract-summary.md` (C1, C3, C4, C5, C6), và [Q1]–[Q2].

## Mô hình mối đe dọa của U2

Tài sản: khóa TOTP, mã khôi phục, vé chờ và phiên. Kẻ tấn công: người đoán mã (khóa tài khoản và giới hạn tần suất thuộc U3 nên U2 chưa được mở ra production), người đọc bản sao CSDL (bí mật chỉ ở dạng mã hóa hoặc HMAC), người phát lại mã đã bắt được, hai request song song cùng mã hoặc vé, và người đọc log.

## Yêu cầu

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR1.10 | Khóa TOTP lưu dạng AES-256-GCM (nonce 12 byte ngẫu nhiên, AAD `totp-secret:<accountId>`, tiền tố `v1.`); khóa 32 byte từ `AdminAuth__EncryptionKey` (base64); khóa rõ không có trong repo, ảnh Docker, CSDL hay log (BR17.1). | Test đơn vị mã hóa/giải mã, AAD sai, dữ liệu bị sửa; quét secret |
| NFR1.11 | Khi `AdminAuth__Enabled` bật, khóa thiếu, sai base64 hoặc không đủ 32 byte thì API không khởi động và thông báo không chứa giá trị khóa; `reset-admin-2fa` và `seed-admin` không cần khóa (BR17.2). | Test khởi động |
| NFR1.12 | Mã khôi phục lưu HMAC-SHA256 với khóa dẫn xuất từ khóa mã hóa bằng HKDF-SHA256 (không salt, info = `portfolio-admin/recovery-code/v1`, đầu ra 32 byte); mã vé băm SHA-256; mã rõ không lưu (BR13.2, BR11.1). | Test đơn vị |
| NFR1.13 | Mã khôi phục sinh bằng bộ sinh số mật mã, 10 ký tự từ 31 ký tự, mười mã khác nhau từng đôi (BR13.1). | Test đơn vị về độ dài và bộ chữ |
| NFR1.14 | TOTP đúng RFC 6238 (SHA-1, 6 chữ số, 30 giây, ±1 bước), so sánh bằng `FixedTimeEquals` trên cả ba bước; kiểm bằng vector chuẩn RFC 6238 và Base32 RFC 4648 (BR12.1) [Q1]. | Test vector chuẩn |
| NFR1.15 | Chống phát lại và song song: `lastUsedStep` và `usedAt` cập nhật có điều kiện, vé xóa có điều kiện đúng một hàng, cùng giao dịch với chèn phiên (BR11.4, BR12.2, BR13.3). | Test tích hợp song song |
| NFR1.16 | Cookie `pf_pending`: `HttpOnly`, `SameSite=Strict`, `Path=/api/admin/auth`, không `Domain`, `Secure` theo `AdminAuth__SecureCookie` (mặc định bật) (BR11.1). | Test API về cờ cookie |
| NFR1.17 | Mã sai, mã đã dùng, sai hình dạng cho cùng `invalid_code` và cùng thân; mã sai hình dạng của `kind=recovery` thoát sớm không tra CSDL nên chênh lệch thời gian giữa các trường hợp không được coi là kênh bảo mật (không cần so sánh thời gian ở Unit này); vé thiếu, lạ, hết hạn, sai mục đích cùng `session_expired` (BR11.2, BR12.3, BR13.4). | Test so sánh phản hồi |
| NFR1.18 | Các endpoint `2fa/*` kiểm CSRF, giới hạn thân 4 KB, `no-store`, `code` ≤ 64 ký tự và `kind` hợp lệ (BR12.3). | Test API |
| NFR1.20 | Cho tới khi U3 xong, `AdminAuth__Enabled` giữ tắt ở production (mặc định tắt, cổng deploy của Unit); README và `.env.example` ghi rõ; rollback về SHA U1 sau khi bật 2FA bị cấm trên môi trường có dữ liệu thật (ghi trong README, không có cơ chế tự động). | Review README và Compose |
| NFR2.2 | Không ghi mật khẩu, mã TOTP, mã khôi phục, khóa TOTP, mã vé, khóa mã hóa hay cookie vào log, audit hay Seq; đầu ra `reset-admin-2fa` chỉ là một dòng cố định (BR16.3). | Test log với giá trị đánh dấu |
| NFR3.2 | Mã U2 chạy được trên container API `read_only`: khóa mã hóa đến từ biến môi trường, không ghi tệp, không key ring; vé, khóa, mã khôi phục nằm trong PostgreSQL. | E2E trên `docker-compose.e2e.yml` |
| NFR5.5 | Có test bảo mật ở mức API cho U2: cờ cookie `pf_pending`, vé sai mục đích, phát lại mã TOTP, mã khôi phục dùng hai lần, CSRF của `2fa/*`. Test khóa và giới hạn tần suất thuộc U3. | Bộ test API |
| NFR6.7 | Mật mã dùng thư viện chuẩn của .NET (AesGcm, HMAC, HKDF, RandomNumberGenerator); chỉ Base32 và cắt TOTP tự viết, kiểm bằng vector chuẩn [Q1]. | Review mã, test vector |
| NFR8.7 | Migration của U2 chỉ thêm ba bảng và một cột có giá trị mặc định (`used_recovery_code` false) để image trước vẫn chạy; rollback về U1 sau khi bật 2FA khôi phục đường chỉ-mật-khẩu nên bị cấm trên môi trường có dữ liệu thật. | Review migration; test migration lên và xuống |

## Ngoài phạm vi U2

Khóa tài khoản, giới hạn tần suất, SecurityEvent (U3); quy trình đổi khóa mã hóa (chưa có: dùng `reset-admin-2fa`).

## Assumptions & Open Questions

### Assumptions

- Rủi ro khi chưa có U3 (thử mã không giới hạn trong hạn vé; ai nhập đúng mật khẩu trước tự đăng ký TOTP) được chấp nhận nhờ cổng deploy. [assumption]

### Open questions

None.

## Sources

- `construction/u2-two-factor/functional-design/rules.md`
- `construction/u1-password-login/nfr-requirements/security-requirements.md`
- `inception/requirements-analysis/requirements.md`
- `inception/contract-design/contract-summary.md`
