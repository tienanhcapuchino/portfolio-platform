## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-10
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/Portfolio.Infrastructure/Admin/AdminIdentityService.cs > BeginPendingAsync | Khi hai `login` cùng tài khoản đụng khóa duy nhất `ix_pending_logins_account_id`, chỉ thử lại đúng một lần. Với ba request đồng thời trở lên, lần thử lại thứ hai vẫn có thể gặp 23505 và lỗi này lọt ra thành 500. Test `Two_logins_at_once_end_with_one_ticket_and_no_error` chạy 4 request nhưng đây là tranh chấp theo thời điểm nên có thể chập chờn. | Cho vòng thử lại tối đa 3 lần, hoặc ghi rõ trong mã và test rằng giới hạn chỉ đảm bảo cho hai request đồng thời. Nếu giữ một lần thì nới lỏng test về đúng hai request song song. | New |
| R-02 | Minor | deploy/README.md > mục 1.8 (dòng "Không rollback về SHA của U1", các bước bật đăng nhập, đoạn "Quay lui") | Tài liệu mâu thuẫn nhau. Bước 3 hướng dẫn đặt `ADMIN_AUTH_ENABLED=true`, nhưng câu cuối mục 1.8 nói giữ `false` ở production tới khi "U3" xong. "U3" ở đây là Unit của intent admin, còn mục 1.7 cũng ghi "(U3)" cho trang công khai nên dễ nhầm. Đoạn "Quay lui" vẫn nói image của SHA trước chạy bình thường, trong khi quy tắc mới cấm rollback về SHA của U1 vì image đó có đường đăng nhập chỉ bằng mật khẩu. Hiện không có chốt nào trong mã hay Compose ngăn bật cờ trước khi có khóa tài khoản và giới hạn tần suất (BR11.3 cho thử mã không giới hạn trong hạn vé). | Viết lại cho thống nhất: nêu rõ "U3 của intent admin-auth-shell" và đặt điều kiện bật cờ thành bước có chặn trong runbook. Sửa đoạn "Quay lui" để loại trừ rollback về U1 sau khi bật 2FA. Cân nhắc `preflight` cảnh báo khi cờ bật mà chưa có xác nhận của U3. | New |
| R-03 | Minor | apps/admin/src/features/auth/SetupTwoFactorPage.tsx > confirm() nhánh `unreachable` | Nếu `setup/confirm` đã ghi băm mã khôi phục ở máy chủ nhưng phản hồi bị mất (mạng), nút thử lại gửi lại và nhận 422 `validation_failed` (đã xác nhận, BR14.2). Mười mã khôi phục không bao giờ hiện ra, và màn hình không chỉ đường để làm lại. | Khi `confirm` trả `rejected` sau một lần `unreachable`, gọi lại `setupStart` (nó xóa bước xác nhận cũ theo BR14.1) và báo người dùng quét lại khóa mới. Hoặc ghi rõ hành vi này ở BR18.4 và thêm một test Vitest cho tình huống đó. | New |
| R-04 | Minor | src/Portfolio.Application/Admin/TwoFactor/RecoveryCodes.cs > RecoveryCodeHasher.Normalize | Chuẩn hóa dùng `char.ToUpperInvariant` trên mọi ký tự Unicode. Một số ký tự ngoài ASCII (ví dụ chữ s dài) có thể được đổi thành ký tự thuộc bộ chữ rồi được chấp nhận. Mã khôi phục vẫn có 49,5 bit nên không giảm an toàn, nhưng lệch với BR13.2 ("mã không thể tồn tại thì bị từ chối không truy vấn"). | Chỉ chuẩn hóa chữ ASCII a-z thành A-Z, mọi ký tự khác ngoài `-` và khoảng trắng giữ nguyên để bị loại. Thêm một dòng test cho ký tự ngoài ASCII. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261209-admin-auth-shell/construction/u2-two-factor/code-generation/code-summary.md > Verify và Khoảng trống đã biết | Tóm tắt khẳng định `verify.ps1` xanh và các mức coverage (94,32%, 94,68%, 96,07%), nhưng reviewer không được chạy lại nên không kiểm chứng độc lập. Ba spec E2E mới chưa chạy, và có hai chỗ chập chờn đã ghi nhận (test "database down" của Content, treo khi container PostgreSQL paused). | Ở Build and Test, chạy `verify.ps1` và `scripts/e2e.ps1` rồi ghi số liệu thật. Nếu test "database down" chập chờn lặp lại thì mở việc sửa riêng, không để lọt vào cổng của U2. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| verify.ps1 / test / Docker | Không chạy theo yêu cầu (đang có một lần chạy nền dùng chung Docker) | Chỉ đọc mã và test. Kết quả xanh trong code-summary.md là lời khai của builder, chưa được kiểm chứng (xem finding Minor cuối). |
| Vector RFC 6238 trong TotpTests.cs | Đối chiếu tay: sáu vector SHA-1 (59, 1111111109, 1111111111, 1234567890, 2000000000, 20000000000) khớp RFC khi cắt còn 6 chữ số | Test có giá trị thật, không phải test luôn qua. |
| Truy vết traceability.json | Mọi BR11 tới BR19 trong rules.md đều có dòng; mọi đường dẫn mã và test liệt kê đều tồn tại | Truy vết trung thực. E2E được ghi rõ là chưa chạy. |
| Ngưỡng coverage (scripts/lib/coverage.ps1) | Chỉ mở rộng mẫu lớp 90% để phủ `ResetAdmin2faCommand`; sàn 80% và 90% không đổi | Không hạ ngưỡng. |

### Summary

Không có Critical hay Major. Mã bám sát thiết kế bảo mật. TOTP đúng RFC 6238, cửa sổ ±1, `FixedTimeEquals` tính đủ ba bước, chống phát lại bằng `UPDATE` có điều kiện `last_used_step < S`. AES-256-GCM có AAD `totp-secret:<accountId>`, nonce 12 byte, tiền tố `v1.`. Mã khôi phục dùng HKDF rồi HMAC. Cổng một lần chạy đúng thứ tự trong một giao dịch: xóa vé, ghi bước hoặc `used_at`, chèn phiên, và vé được giữ lại khi mã sai nhờ rollback. Cookie `pf_pending` HttpOnly, SameSite=Strict, Path=/api/admin/auth. Các endpoint `2fa/*` là AllowAnonymous nhưng vẫn qua bộ lọc CSRF, `login` không bao giờ cấp phiên, và log không chứa bí mật. Migration cộng thêm, có `Down`, tên snake_case, ràng buộc duy nhất đủ, tương thích ngược với image U1. `release.sh` (`gen-admin-key`, `reset-admin-2fa`) đúng các điều kiện về đường dẫn, umask, ghi một lần và không nhận khóa qua tham số. `ADMIN_ENCRYPTION_KEY` chỉ vào service `api`. Các test đua song song (TOTP, mã khôi phục, `complete`, `confirm`) thật sự khẳng định kết quả. Mười một điểm lệch trong code-summary.md đều chấp nhận được, kể cả `ConfigurationException`, `IResetAdminTwoFactor`, `CancelPendingAsync`, `ExecuteUpdate` và việc chọn thư viện QR không qua Context7 (đã ghim bản 2.0.4 có tích phân trong lockfile). Ghi chú "thay thế bởi U2" và đổi dấu hiệu test của U1 là hợp lý và không làm yếu khẳng định nào. Còn năm điểm Minor, phần lớn về tài liệu vận hành và độ chắc của cạnh tranh hiếm gặp.
