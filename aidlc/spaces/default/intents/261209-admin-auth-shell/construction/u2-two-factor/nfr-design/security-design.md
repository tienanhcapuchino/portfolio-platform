# Security Design – u2-two-factor

Đầu vào: `nfr-requirements/security-requirements.md`, `functional-design/rules.md` (BR11–BR19), `contract-summary.md`, `nfr-design/security-design.md` của U1, và [Q1]–[Q2] trong `nfr-design-questions.md`.

## 1. Thành phần mật mã (`Portfolio.Application.Admin.TwoFactor`)

| Thành phần | Thiết kế | NFR |
|---|---|---|
| `Base32` | Mã hóa/giải mã RFC 4648 không đệm, chỉ chữ hoa `A-Z2-7`; kiểm bằng vector chuẩn | NFR1.14 |
| `TotpGenerator` | Nhận khóa 20 byte và bước thời gian; HMAC-SHA1 của .NET, cắt động 31 bit, 6 chữ số; `Validate(key, code, now, long? lastUsedStep)` trả `long?` là bước khớp: thử ba bước T-1, T, T+1 **không dừng sớm**, so từng mã bằng `CryptographicOperations.FixedTimeEquals`; khi `lastUsedStep` là null (xác nhận thiết lập) không áp điều kiện phát lại, còn lại chỉ nhận bước lớn hơn `lastUsedStep`; bước khớp là `confirmedStep` ở thiết lập hoặc `last_used_step` ở đăng nhập (kiểu `bigint`, `long` trong mã); dùng `TimeProvider` được tiêm để test | NFR1.14 |
| `SecretProtector` | `Protect(plain, accountId)` / `Unprotect(stored, accountId)` ra `v1.<base64(nonce12‖ciphertext‖tag16)>`; AES-256-GCM (`AesGcm`), nonce 12 byte ngẫu nhiên mỗi lần, AAD = `totp-secret:<accountId>`; `Unprotect` ném `SecretProtectionException` khi sai khóa, sai AAD, sai tiền tố hoặc dữ liệu bị sửa | NFR1.10 |
| `RecoveryCodeHasher` | Khóa con = HKDF-SHA256 (không salt, info `portfolio-admin/recovery-code/v1`, 32 byte) từ khóa mã hóa; `Hash(normalized) = hex(HMAC-SHA256(khóa con, normalized))`; chuẩn hóa theo BR13.2; so sánh hash bằng truy vấn đẳng thức trên cột duy nhất | NFR1.12 |
| `RecoveryCodeGenerator` | `RandomNumberGenerator.GetInt32(31)` cho từng ký tự (không thiên lệch modulo), 10 ký tự, định dạng `XXXXX-XXXXX`, loại trùng trong một bộ | NFR1.13 |
| `PendingTicketCodec` | Mã vé 32 byte ngẫu nhiên, base64url; lưu SHA-256 | NFR1.16 |

Khóa mã hóa đọc một lần ở khởi động từ `AdminAuth__EncryptionKey` (`AdminAuthSettings`): base64 hợp lệ, đúng 32 byte, nếu không thì `OptionsValidationException` với thông báo không chứa giá trị khóa; chỉ kiểm khi `AdminAuth__Enabled` bật (NFR1.11). Khóa nằm trong bộ nhớ tiến trình và biến môi trường của container; không ghi tệp nên chạy được trên container `read_only` (NFR3.2).

## 2. Giao dịch và cổng một-lần (NFR1.15, NFR8.8)

**Sở hữu giao dịch.** `IAdminIdentity` và `IAdminSessions` đều Scoped và dùng chung một `DbContext` trong request, nên một `IDbContextTransaction` mở trong `AdminIdentityService` bao cả `SaveChanges` của kho phiên mà không cần phương thức mới nhận `DbContext`; U1 không bật `EnableRetryOnFailure` nên không cần execution strategy. Thay đổi duy nhất ở C4: `IAdminSessions.Create(accountId, usedRecoveryCode)` chỉ chèn và lưu phiên; việc dọn phiên hết hạn tách thành `PurgeExpiredAsync`, endpoint gọi sau khi giao dịch đã commit. C3 `VerifySecondFactor` và `CompleteSetup` vì vậy trả `Ok` kèm mã phiên mới sau khi đã chèn phiên và commit. Mức cô lập mặc định (Read Committed) đủ vì mọi cổng là câu lệnh có điều kiện.

Mọi chuyển trạng thái dùng một `IDbContextTransaction` ngắn (không giữ qua lời gọi mạng). `ExecuteUpdate` không đi qua `AuditingInterceptor` nên mỗi câu cập nhật tự đặt `updated_at = now()`:

1. `verify` TOTP: đọc vé (khớp băm, chưa hết hạn, purpose verify) → mở giao dịch → `DELETE FROM pending_logins WHERE id = @id AND expires_at > @now` (đúng 1 hàng, nếu không thì rollback và `session_expired`) → **sau đó** đọc `TotpCredential`, giải mã khóa và kiểm mã để tính bước khớp S (mã sai hoặc khóa không giải mã được thì không commit, giao dịch rollback trả vé lại) → `UPDATE totp_credentials SET last_used_step = @s, updated_at = now() WHERE account_id = @a AND last_used_step < @s` (đúng 1 hàng, nếu không thì rollback và `invalid_code`) → chèn `AdminSession` → commit. Xóa vé đứng trước, và việc đọc credential cùng kiểm mã nằm sau nó, để một request đến muộn gặp vé đã mất (`session_expired`, BR11.4) thay vì đọc `last_used_step` mà bên thắng vừa ghi rồi nhận `invalid_code` (lỗi này đã làm test song song đỏ trên CI và được sửa sau checkpoint).
2. `verify` mã khôi phục: tương tự (xóa vé trước), thay bước điều kiện bằng `UPDATE recovery_codes SET used_at = @now WHERE code_hash = @h AND account_id = @a AND used_at IS NULL`; phiên có `used_recovery_code = true`.
3. `setup/complete`: đọc vé purpose setup đã confirm → chèn `TotpCredential` và 10 `RecoveryCode` → xóa vé có điều kiện → chèn phiên; vi phạm khóa duy nhất của `TotpCredential` (hai `complete` song song) được nhận ra bằng `PostgresException.SqlState = "23505"` kèm tên ràng buộc của `totp_credentials` hoặc `pending_logins` và đổi thành `session_expired`; ràng buộc khác vẫn ra 500.
3a. `setup/start` và `setup/confirm`: cập nhật vé bằng một câu có điều kiện (`confirm`: `UPDATE pending_logins SET pending_recovery_code_hashes = ..., confirmed_step = ... WHERE id = @id AND expires_at > @now AND purpose = 'setup' AND pending_totp_secret = @đã-đọc AND pending_recovery_code_hashes IS NULL`, đúng 1 hàng; `start` ghi đè mọi cột chờ và xóa `confirmed_step` trong cùng một câu). Hai `confirm` song song chỉ một bên ghi hash và trả mười mã, bên kia nhận `422 validation_failed` (BR14.2); `start` chen vào giữa không để `confirmed_step` của khóa cũ sót lại vì điều kiện khóa chờ không còn khớp.
3b. `login`/`BeginPending` (BR11.1): giao dịch xóa vé cũ của tài khoản rồi chèn vé mới; hai `login` đồng thời đụng khóa duy nhất `pending_logins(account_id)` thì thử lại (tối đa 8 lần; mỗi lần thua nghĩa là một login khác đã thắng, nên số vòng bị chặn bởi số login chạy cùng lúc).
4. `reset-admin-2fa`: một giao dịch xóa `TotpCredential`, `RecoveryCode`, `PendingLogin` và đặt `revoked_at` cho phiên chưa thu hồi.

Việc dọn phiên hết hạn của U1 chạy sau commit qua `PurgeExpiredAsync`, bắt và ghi log lỗi (NFR8.9).

## 3. Phản hồi không lộ thông tin (NFR1.17)

Một bộ ánh xạ lỗi duy nhất: mọi lý do mã không được chấp nhận (sai, đã dùng, phát lại, sai hình dạng, mã khôi phục không tồn tại) → `401 invalid_code` cùng thân; vé thiếu/lạ/hết hạn/sai mục đích/đã bị thay → `401 session_expired` kèm xóa `pf_pending`. Không có thông điệp nào mô tả lý do. Đường mã khôi phục sai hình dạng thoát sớm (không tra CSDL) nên có thể nhanh hơn; không coi chênh lệch thời gian là kênh bảo mật ở Unit này (ghi ở NFR1.17).

## 4. Cookie và CSRF (NFR1.16, NFR1.18)

`pf_pending` đặt bằng cùng helper cookie của `pf_session` (U1) với `Path=/api/admin/auth`, `Max-Age` tới hạn vé, `Secure` theo `AdminAuth__SecureCookie`. Các endpoint `2fa/*` nằm trong nhóm `/api/admin` (CSRF `X-Portfolio-Admin` + `Origin`, 4 KB, `no-store`) nhưng khai báo `AllowAnonymous` vì xác thực bằng vé; handler tự kiểm vé trước khi làm gì khác. Kiểm `kind` và độ dài `code` trước mọi truy cập CSDL.

## 5. Quyền riêng tư log (NFR2.2)

Không ghi thân request, mã, khóa, mã vé, email hay cookie của `/api/admin/auth/*` (mở rộng bộ lọc redact của U1 sang `2fa/*` và `pf_pending`). `SecretProtectionException` được ghi chỉ với loại lỗi và mã tương quan. Đầu ra `reset-admin-2fa` là một dòng hằng.

## 6. Giới hạn đã chấp nhận (NFR1.20) [Q2]

Chưa có bộ đếm thử sai ở U2: trong hạn vé có thể thử mã không giới hạn; U3 thêm khóa tài khoản và giới hạn tần suất. `AdminAuth__Enabled` giữ tắt ở production tới khi U3 xong (cổng deploy, ghi README và `.env.example`); không rollback về SHA U1 sau khi bật 2FA trên môi trường có dữ liệu thật.

## 7. Migration tương thích ngược (NFR8.7)

Một migration additive: ba bảng mới (`totp_credentials`, `recovery_codes`, `pending_logins`) và cột `admin_session.used_recovery_code boolean NOT NULL DEFAULT false`; khóa chính Guid v7, `created_at`/`updated_at` theo interceptor; ràng buộc duy nhất `totp_credentials(account_id)`, `pending_logins(account_id)`, `pending_logins(token_hash)`, `recovery_codes(code_hash)`; khóa ngoại `ON DELETE CASCADE` về `admin_account` (bảng của U1 đặt tên số ít: `admin_account`, `admin_session`); `recovery_codes` có thêm `updated_at` do interceptor. Không đổi hay xóa cột cũ nên image SHA trước vẫn chạy.

## Assumptions & Open Questions

### Assumptions

- HKDF có sẵn trong .NET (`System.Security.Cryptography.HKDF`) nên không cần gói ngoài. [assumption]
- Tách `PurgeExpiredAsync` khỏi `CreateAsync` là thay đổi nhỏ trong mã U1 đã merge (C4); kiểm ở Code Generation. [assumption]

### Open questions

None.

## Sources

- `construction/u2-two-factor/nfr-requirements/security-requirements.md`
- `construction/u2-two-factor/functional-design/rules.md`
- `construction/u1-password-login/nfr-design/security-design.md`
- `construction/u2-two-factor/nfr-design/nfr-design-questions.md`

## Bổ sung bởi U3 (u3-lockout-limits)

Thứ tự trong giao dịch tạo phiên (`verify` TOTP, `verify` mã khôi phục, `setup/complete`) đã đổi: **bước đầu tiên** là cập nhật có điều kiện hàng `admin_account` (bộ đếm về 0, chỉ khi tài khoản không đang khóa; 0 hàng thì `423`), rồi mới xóa vé (`SpendTicketAsync`), rồi kiểm mã. Mã sai vẫn hủy cả giao dịch; lần sai được cộng trong một giao dịch riêng sau đó. Thứ tự khóa hàng của mọi giao dịch chạm nhiều bảng: `admin_account`, `pending_logins`, `totp_credentials`, `recovery_codes`. Chi tiết: `construction/u3-lockout-limits/nfr-design/security-design.md` mục 3.
