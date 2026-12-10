# Security Design – u3-lockout-limits

Đầu vào: `nfr-requirements/security-requirements.md` (NFR1.21–NFR1.28, NFR3.3, NFR5.7), `functional-spec.md` và `rules.md` (U3), `security-design.md` của U1 và U2.

## 1. Thứ tự xử lý một request đăng nhập (NFR1.25, BR21.1)

1. **Giới hạn tần suất** là middleware `UseRateLimiter` của ASP.NET, chạy trước các bộ lọc endpoint, nên 429 đến trước CSRF, giới hạn thân và JSON (NFR1.25). Năm endpoint khai báo `RequireRateLimiting("admin-login")`; chính sách này là mục mới trong `RateLimiting:Policies` (PermitLimit 10, Window 00:01:00, Scope `PerEndpoint`, Subjects `All`) nên đọc qua đường cấu hình hiện có và được kiểm tra lúc khởi động (NFR1.28).
2. **Bảo vệ chung** (bộ lọc endpoint của U1 và U2): CSRF, giới hạn thân, JSON, kiểm đầu vào.
3. **Cổng khóa** ở đầu handler: một lần đọc `AdminAccount.lockedUntil` không theo dõi (`AsNoTracking`) của hàng tài khoản duy nhất, không lọc theo email hay vé; chưa có tài khoản thì cho qua; `lockedUntil` > `TimeProvider.GetUtcNow()` thì trả 423 ngay, trước kiểm vé và trước băm mật khẩu (NFR1.26). Thời điểm so sánh là tham số, không phải `now()` của CSDL (NFR8.19).
4. Kiểm vé hoặc băm mật khẩu như U1 và U2.

Địa chỉ đếm giới hạn là `ClientAddress.Resolve(RemoteIpAddress, CF-Connecting-IP, TrustedProxies)` (NFR1.24); không đổi mã. Test cấu hình kiểm `ClientAddress__TrustedProxies` trong `docker-compose.yml`.

## 2. Bộ đếm lỗi nguyên tử (NFR1.21, BR20.2, BR20.3)

Logic nằm trong lớp riêng `LoginAttemptGuard` ([Q1]). Một câu lệnh SQL có điều kiện `UPDATE ... RETURNING` ([Q2]), chạy bằng `Database.SqlQuery` (cạnh `ExecuteSqlInterpolated` đã dùng ở `AdminIdentityService` và `AdminSessionStore`), tham số hóa đầy đủ:

```
-- next = CASE WHEN locked_until <= @now THEN 1 ELSE failed_attempts + 1 END  (khóa đã hết: bắt đầu lại từ 1)
UPDATE admin_account
SET failed_attempts = LEAST(@max, next),
    locked_until    = CASE WHEN next >= @max THEN @now + @duration END,
    updated_at      = @now
WHERE id = @id AND (locked_until IS NULL OR locked_until <= @now)
RETURNING failed_attempts, locked_until
```

(`next` là biểu thức ở dòng chú thích, viết lặp ở cả hai chỗ vì vế phải của `UPDATE` đọc giá trị cũ; cột trả về có alias.) Hai ghi chú cài đặt: (1) `Database.SqlQuery` có thể bọc câu lệnh thành truy vấn con mà PostgreSQL không cho với `UPDATE ... RETURNING`; khi đó dùng dạng `WITH u AS (UPDATE ... RETURNING ...) SELECT ... FROM u` hoặc chạy bằng `DbCommand` gắn giao dịch hiện tại. (2) Không có hàng nào có hai nghĩa (đang khóa hoặc không có tài khoản): `LoginAttemptGuard` đọc lại hàng tài khoản duy nhất, và nếu không có tài khoản thì kết quả là "chưa khóa" (không có gì để đếm, BR21.2). Kết quả: không có hàng nào là "đang khóa" (không đổi gì, đọc `locked_until` cho `Retry-After`); có hàng với `locked_until` rỗng là "chưa khóa"; có hàng với `locked_until` bằng `@now + @duration` là "vừa khóa". Cột `failed_attempts` không bao giờ vượt `@max`.

## 3. Giao dịch khóa và giao dịch tạo phiên, thứ tự khóa hàng (NFR1.22, BR21.8)

Thứ tự cố định cho mọi giao dịch chạm cả tài khoản và vé: `admin_account` trước, `pending_logins` sau, rồi `totp_credentials`, rồi `recovery_codes`.

| Giao dịch | Các bước theo thứ tự |
|---|---|
| Lần sai | Mở giao dịch riêng; câu lệnh của mục 2; nếu "vừa khóa": `DELETE pending_logins WHERE account_id`, `INSERT security_events (account_locked)`; commit |
| Giao dịch tạo phiên (`verify` TOTP, `verify` mã khôi phục, `setup/complete`) | Mở giao dịch; **bước đầu tiên, trước `SpendTicketAsync` và trước khi kiểm mã**: `UPDATE admin_account SET failed_attempts = 0, locked_until = NULL, updated_at = @now WHERE id AND (locked_until IS NULL OR locked_until <= @now)` (0 hàng thì hủy và 423); rồi xóa vé có điều kiện (0 hàng thì 401 `session_expired`); rồi đọc credential và kiểm mã (sai thì hủy cả giao dịch, kể cả cập nhật tài khoản; `setup/complete` không có mã người dùng nhập); đúng thì cập nhật `lastUsedStep` hoặc `usedAt` (chỉ verify), chèn phiên (và ở `setup/complete` chèn credential và mã khôi phục như U2); commit. Thứ tự này thay thứ tự "xóa vé, kiểm mã" của mã U2 hiện có (`VerifyTotpAsync`, `VerifyRecoveryAsync`, `TryCompleteSetupAsync` phải đổi) |
| `setup/start`, `setup/confirm` | Không dùng giao dịch tạo phiên: giữ nguyên cập nhật có điều kiện duy nhất trên `pending_logins` như U2 (`confirm` chỉ ghi khóa và hash mã khôi phục vào vé để `complete` dùng); không xóa vé, không đặt bộ đếm về 0, không tạo phiên (BR20.5 chỉ áp dụng cho verify và complete). Chỉ có cổng khóa ở đầu handler, và `confirm` gọi `LoginAttemptGuard` ở giao dịch riêng khi mã sai |
| `login` đúng mật khẩu | `UPDATE admin_account SET updated_at = @now WHERE id AND không khóa` (0 hàng thì 423); xóa vé cũ; chèn vé mới; commit |
| `reset-admin-2fa` | `UPDATE admin_account SET updated_at = @now`; xóa vé; hủy `admin_sessions` của tài khoản (BR16.1 của U2); xóa `totp_credentials`; xóa mã khôi phục; chèn `two_factor_reset`; commit (giữ thứ tự xóa của mã U2, chỉ thêm cập nhật tài khoản lên đầu) |
| `seed-admin` | Tạo hoặc đổi mật khẩu và hủy phiên như U1, cộng `failed_attempts = 0, locked_until = NULL` và `INSERT admin_seeded`; một giao dịch |

Giao dịch bước 2 hủy khi mã sai nên cập nhật bộ đếm về 0 và việc xóa vé không bao giờ commit trong đường sai. Lần sai luôn dùng giao dịch riêng, do `VerifySecondFactorAsync`, `ConfirmSetupAsync` hoặc `LoginAsync` gọi `LoginAttemptGuard` **sau khi** giao dịch bước 2 đã hủy và đã đóng (không gọi từ bên trong các hàm `Verify*Async` còn giữ giao dịch, vì `DbContext` chỉ cho một giao dịch mở); sau `ChangeTracker.Clear` thì mở giao dịch mới (BR21.5). Hai giao dịch (bước 2 và lần sai) đều bắt đầu bằng cập nhật `admin_account`, nên chúng nối đuôi ở hàng tài khoản và không khóa chéo; test song song (mã sai và mã đúng và lần khóa đồng thời) kiểm điều này.

**Deadlock** (NFR8.17): `IsDeadlock(Exception)` kiểm cả `PostgresException` có `SqlState = "40P01"` trực tiếp lẫn bọc trong `DbUpdateException`/`InvalidOperationException`; vòng thử lại đúng một lần đặt trong `LoginAttemptGuard` (và quanh giao dịch bước 2 trong `AdminIdentityService`), sau đó 500. `EnableRetryOnFailure` không bật (`PortfolioDbOptions`), nên `BeginTransactionAsync` thủ công hợp lệ.

## 4. Ánh xạ kết quả sang phản hồi (NFR1.23)

| Kết quả | Phản hồi |
|---|---|
| Đang khóa, hoặc "vừa khóa", hoặc cập nhật tài khoản không khớp vì khóa | `423 account_locked`, `Retry-After` = số giây còn lại làm tròn lên (tối thiểu 1), `Cache-Control: no-store`, `Set-Cookie` xóa `pf_pending` |
| Chưa khóa, mật khẩu hoặc mã sai | `401 invalid_credentials` hoặc `401 invalid_code` như U1 và U2 |
| Xóa vé không khớp khi tài khoản không khóa | `401 session_expired` |
| Vượt giới hạn | `429 rate_limited` kèm `Retry-After` (do `OnRejected` hiện có) |

`ErrorMap` thêm 423 sang `account_locked` (`ErrorCodes.AccountLocked` đã có). `AdminProblem` không mang được header, nên thêm hàm trợ giúp `Locked(http, retryAfter)` cạnh `Expired` trong `AdminAuthEndpoints`: đặt `Retry-After` và `Cache-Control: no-store`, gọi `AdminPendingCookie.Clear`, rồi trả `AdminProblem(423, ErrorCodes.AccountLocked)`; thân lỗi không có trường mới; không có email, số lần sai hay lý do trong thân.

## 5. Dữ liệu và log (NFR1.27)

`security_events` có đúng bốn cột `id`, `type` (ba giá trị), `occurred_at`, `account_id`; không có cột văn bản tự do. Log có cấu trúc dùng cùng ba trường và mã tương quan; bộ lọc redact của U1 và U2 giữ nguyên.

## 6. Cấu hình (NFR1.28)

`AdminAuthSettings` thêm `MaxFailedAttempts` (mặc định 5, hợp lệ 1 đến 20) và `LockDuration` (mặc định 60 phút, hợp lệ 1 phút đến 24 giờ), kiểm lúc khởi động như các cấu hình khác. Không phải bí mật và không cần biến môi trường mới ở production.

## Assumptions & Open Questions

### Assumptions

- Câu lệnh SQL ở mục 2 chỉ là phác thảo hợp lệ về logic; Code Generation chốt cú pháp và kiểm bằng test song song. [assumption]
- `Subjects = All` cho `admin-login` để request đến thẳng cổng API cũng bị giới hạn (E2E và môi trường không có proxy). [assumption]

### Open questions

None.

## Sources

- `construction/u3-lockout-limits/nfr-requirements/security-requirements.md`
- `construction/u3-lockout-limits/functional-design/rules.md` (BR20–BR25)
- `construction/u2-two-factor/nfr-design/security-design.md`
- `src/Portfolio.Api/RateLimiting/RateLimitingRegistration.cs`
- `construction/u3-lockout-limits/nfr-design/nfr-design-questions.md` ([Q1], [Q2])
