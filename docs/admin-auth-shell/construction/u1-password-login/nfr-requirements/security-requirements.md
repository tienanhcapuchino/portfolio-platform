# Security Requirements – u1-password-login

Đầu vào: `functional-spec.md` và `rules.md` (U1), `requirements.md` (NFR1–NFR3, NFR5, NFR7), `contract-summary.md` (C1, C2, C6), và [Q1]–[Q4] trong `nfr-requirements-questions.md`.

## Mô hình mối đe dọa của U1

Tài sản: tài khoản admin duy nhất và phiên của nó. Kẻ tấn công cần cân nhắc: người đoán mật khẩu qua internet (Cloudflare Access là lớp ngoài, đăng nhập của ứng dụng là lớp thứ hai), kẻ cướp cookie phiên, trang web khác ép trình duyệt chủ site gửi request (CSRF), và người đọc log, ảnh Docker hay CSDL. Chống đoán mật khẩu bằng khóa và giới hạn tần suất thuộc U3; U1 vì vậy không được mở ra production (cổng deploy).

## Yêu cầu

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR1.1 | Email và mật khẩu seed chỉ đến từ biến môi trường của lệnh; không có trong repo, ảnh Docker, CSDL (dạng rõ) hay log. | Quét secret của `verify.ps1`; test lệnh seed kiểm đầu ra và dữ liệu |
| NFR1.2 | Mật khẩu chỉ lưu dạng hash PBKDF2-HMAC-SHA512 với salt ngẫu nhiên 16 byte, ít nhất 210.000 vòng, số vòng nằm trong 210.000–5.000.000 và lưu kèm hash (BR1.1); so sánh hash bằng phép so sánh thời gian cố định; cấu hình dưới sàn làm API và lệnh seed từ chối khởi động. | Test đơn vị cho hash, biên số vòng, hash hỏng |
| NFR1.3 | Mã phiên là 32 byte ngẫu nhiên từ bộ sinh mật mã, chỉ lưu SHA-256 trong CSDL; mỗi lần đăng nhập tạo mã mới (chống session fixation). | Test đơn vị và test tích hợp |
| NFR1.4 | Cookie `pf_session` có `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api/`, không `Domain` (BR4.1); môi trường E2E chạy HTTP nên cờ `Secure` bật qua cấu hình và test API kiểm bản production. | Test API về cờ cookie |
| NFR1.5 | CSRF: request POST của admin cần `X-Portfolio-Admin: 1` và `Origin` khớp chính xác `AdminAuth__AllowedOrigin`, nếu không thì 403; thiếu `Origin` cũng bị từ chối; origin không suy từ `Host` hay `X-Forwarded-*` (BR4.2). | Test API với origin sai, thiếu, `null` và có cổng |
| NFR1.6 | Không có lỗi nào phân biệt email không tồn tại với mật khẩu sai: cùng mã `invalid_credentials`, cùng thân và độ trễ xấp xỉ (BR2.2). | Test so sánh phản hồi và thời gian |
| NFR1.7 | Khi `AdminAuth__Enabled` bật (mặc định tắt, quyết định ở Infrastructure Design), cấu hình `AdminAuth__AllowedOrigin` thiếu thì API không khởi động ngoài môi trường phát triển. | Test khởi động |
| NFR1.8 | Phản hồi `/api/admin/` có `Cache-Control: no-store` (BR4.3). | Test API |
| NFR2.1 | Không ghi mật khẩu, cookie, mã phiên, thân request hoặc phản hồi của `/api/admin/auth/*` vào log, audit hay Seq; redact `Cookie` và `Set-Cookie` (BR8.1, BR1.6). | Test log: gọi các endpoint với giá trị đánh dấu rồi kiểm đầu ra log không chứa chúng |
| NFR3.1 | Mã U1 chạy được trên container API `read_only` (chỉ `/tmp` ghi được): không ghi tệp, không cần key ring; phiên và tài khoản nằm trong PostgreSQL. | E2E trên `docker-compose.e2e.yml` với container chỉ đọc |
| NFR5.2 | Có test bảo mật ở mức API cho phần U1: cờ cookie, CSRF (thiếu header, origin sai), mã `session_expired` và `unauthenticated`, đăng xuất hủy phiên. Các test khóa và giới hạn tần suất thuộc U3. | Bộ test API |
| NFR1.9 | `login` giới hạn thân request ở 4 KB (vượt thì `413 request_too_large`), email ≤ 254 ký tự và mật khẩu ≤ 1024 ký tự (vượt thì `422 validation_failed`), cả hai trước khi băm để một thân lớn không bị đọc và băm; `logout` với cookie hỏng hoặc phiên không tồn tại vẫn trả 204 và xóa cookie. | Test API |
| NFR6.2 | Mã hóa, băm và so sánh dùng thư viện chuẩn của nền tảng; không tự viết thuật toán mật mã. | Review mã |

## Ngoài phạm vi U1

Khóa tài khoản, giới hạn tần suất, SecurityEvent (U3); TOTP, mã khôi phục, khóa mã hóa (U2).

## Assumptions & Open Questions

### Assumptions

- Cloudflare Access vẫn đứng trước admin ở production; môi trường test không có nó nên test đăng nhập đi thẳng. [assumption]

### Open questions

None.

## Sources

- `construction/u1-password-login/functional-design/functional-spec.md`
- `construction/u1-password-login/functional-design/rules.md`
- `inception/requirements-analysis/requirements.md`
- `inception/contract-design/contract-summary.md`
- `construction/u1-password-login/nfr-requirements/nfr-requirements-questions.md` ([Q1]–[Q4])
