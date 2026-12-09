## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-09
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | deploy/admin/nginx.e2e.conf > location /api/ (proxy_pass http://api:8080); deploy/docker-compose.e2e.yml > service admin | Nginx phân giải tên `api` ngay lúc nạp cấu hình, mà service `admin` không có `depends_on` api và cũng không có `resolver`. Nếu container admin khởi động trước khi container api tồn tại trong mạng Compose thì nginx thoát với "host not found in upstream"; chỉ `restart: unless-stopped` mới cứu. Đây là rủi ro flaky cho stack E2E (chưa được chạy ở stage này). | Thêm `depends_on: api` (service_started) cho admin trong `docker-compose.e2e.yml`, hoặc dùng `resolver 127.0.0.11` kèm biến trong `proxy_pass`; xác nhận khi chạy E2E ở Build and Test. | New |
| R-02 | Minor | src/Portfolio.Infrastructure/Admin/AdminModelConfiguration.cs > ConfigureSession; migration 20261209063633_AddAdminAuthTables.cs > admin_session | `admin_session.account_id` không có khóa ngoại tới `admin_account`, nên về lý thuyết có thể có session mồ côi (truy vấn xác thực dùng inner join nên session mồ côi không bao giờ hợp lệ, và chỉ có một tài khoản không bị xóa). Thiết kế không nêu rõ FK. | Ghi quyết định "không FK" vào code-summary hoặc thêm FK (additive) ở migration; không chặn. | New |
| R-03 | Minor | src/Portfolio.Infrastructure/Admin/SeedAdminService.cs > TrySeedAsync | Thiết kế nói "giao dịch được tuần tự hóa"; code dùng giao dịch mặc định (read committed) cộng khóa duy nhất `singleton_key` và thử lại một lần khi 23505. Kết quả đúng (không bao giờ có hai bản ghi; test tích hợp đạt) nhưng cách làm khác chữ của thiết kế. | Ghi rõ trong code-summary rằng tuần tự hóa đạt được nhờ khóa duy nhất và thử lại, không nhờ mức cô lập. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261209-admin-auth-shell/construction/u1-password-login/code-generation/traceability.json > BR3.7, BR3.5 | BR3.7 (route `/api/admin` chỉ được ánh xạ khi bật) trỏ tới `AdminAuthRegistration.cs` (đăng ký scheme xác thực), còn logic thật nằm ở `Program.cs` (đăng ký `AdminAuthEndpoints` có điều kiện); BR3.5 (nội dung phản hồi session) trỏ tới `AdminSessionStore.cs` thay vì `AdminAuthEndpoints.cs`. Các file đều tồn tại và có test tương ứng, nhưng mục tiêu hơi lệch. | Đổi target BR3.7 thành `src/Portfolio.Api/Program.cs` (hoặc test `The_login_flag_off_makes_the_whole_admin_path_a_json_404`) và BR3.5 thành `src/Portfolio.Api/Admin/AdminAuthEndpoints.cs`. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261209-admin-auth-shell/construction/u1-password-login/code-generation/code-summary.md > "Đã viết nhưng chưa chạy" | code-summary trung thực: Playwright E2E, `docker-compose.e2e.yml`, `nginx.e2e.conf`, `e2e.ps1` và `release.sh seed-admin` trên VPS chưa được chạy. Toàn bộ bằng chứng hành vi đầu-cuối (cookie qua nginx, nhận diện "chưa bật" trong SPA thật, `seed-admin` trong container) vẫn chưa có. | Bắt buộc chạy `scripts/e2e.ps1` và `test.yml` ở Build and Test trước khi duyệt; không coi unit/integration đạt là thay thế. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `dotnet test tests/Portfolio.UnitTests ... --filter Portfolio.UnitTests.Admin` | PASS: 69/69 | Khớp số liệu code-summary (69). |
| `dotnet test tests/Portfolio.IntegrationTests ... --filter Portfolio.IntegrationTests.Admin` | PASS: 56/56 (Testcontainers) | Khớp code-summary (56); gồm 413, 403 CSRF/Origin, 422 trước hash, cờ cookie, 404 JSON khi tắt, AllowedOrigin bắt buộc, log không lộ bí mật, seed-admin. |
| `pnpm --filter ./apps/admin exec vitest run` | PASS: 66/66 | Khớp code-summary (66); không chạy coverage. |
| `git diff` vitest.config.ts, scripts/lib/coverage.ps1, scripts/checks/coverage.ps1, bundle-size.mjs | Không hạ ngưỡng nào | Sàn 80% giữ nguyên; thêm 90% cho `src/features/auth/**` và 90% cho backend login; ngân sách admin 250 KB là ngân sách mới, ngân sách web 150 KB giữ nguyên. |
| Đối chiếu traceability.json với đĩa | Mọi target `OK` tồn tại; mọi `upstream_ids` có dòng | Mục tiêu có ý nghĩa, trừ hai mục lệch nhẹ nêu ở trên. |
| Playwright E2E, `release.sh seed-admin` trên VPS, `verify.ps1` | Không chạy trong review này | Xem finding Minor cuối. |

Đối chiếu thiết kế (đã đọc mã): PBKDF2-HMAC-SHA512, định dạng `v1.rounds.salt.hash`, cận 210k đến 5M, salt 16 byte, so sánh `FixedTimeEquals`, băm giả cho email lạ (cùng số vòng); token 32 byte base64url, lưu SHA-256 hex, kiểm tra `IsWellFormed` trước khi truy vấn; cookie `pf_session` HttpOnly, SameSite=Strict, Path=/api/, Secure theo cấu hình (mặc định true); 8h idle, 7d tuyệt đối, chỉ ghi `last_seen_at` khi qua 1 phút bằng UPDATE có điều kiện, dọn tối đa 100 dòng trong câu lệnh riêng không làm hỏng đăng nhập; CSRF cần đúng một header `X-Portfolio-Admin: 1` và đúng một `Origin` khớp chuỗi cấu hình (đóng khi thiếu cấu hình); thân giới hạn 4 KB (ContentLength, giới hạn Kestrel và đếm khi đọc), 254/1024 trả 422 trước khi băm, login tự đọc thân; 401 `unauthenticated` so với `session_expired` (xóa cookie, `no-store` nhờ ProblemWriter và middleware lỗi); scheme `AdminSession` không phải mặc định (mặc định là `Nobody`), nên request công khai không chạm DB; `AdminAuth__Enabled` mặc định false thì không đăng ký `AdminAuthEndpoints` (404 JSON, có test); SPA phân biệt 404 JSON (chưa bật) với phản hồi HTML (không kết nối); `AllowedOrigin` bắt buộc chỉ khi bật ngoài Development; `seed-admin` mã thoát 0/1/2/3, không in hay log mật khẩu (chỉ ghi loại lỗi), đổi mật khẩu thu hồi mọi session trong cùng giao dịch; `release.sh seed-admin` dùng `read -s`, chỉ truyền tên biến cho `docker exec -e`, từ chối tham số; migration chỉ thêm bảng và khớp snapshot; không thấy bí mật thật bị commit (mật khẩu E2E là giá trị test cố định, đã khai báo). Không tìm thấy lỗi bảo mật về timing, liệt kê tài khoản, open redirect (chỉ `Navigate to="/login"`), lộ log hay vượt CSRF.

### Summary

Cài đặt khớp thiết kế ở mọi điểm được yêu cầu kiểm tra, các bộ test unit/integration/Vitest chạy lại đều đạt đúng số liệu code-summary, không ngưỡng coverage hay bundle nào bị hạ và code-summary trung thực về phần chưa chạy. Chỉ có năm điểm Minor (rủi ro thứ tự khởi động của nginx E2E, không có FK session, tuần tự hóa seed bằng khóa duy nhất, hai target traceability lệch nhẹ, E2E chưa chạy); không Critical, không Major nên READY.
