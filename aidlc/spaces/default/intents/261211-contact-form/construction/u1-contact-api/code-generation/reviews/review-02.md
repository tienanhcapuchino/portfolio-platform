## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-11T08:22:50Z
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Critical | src/Portfolio.Infrastructure/Admin/TurnstileVerifier.cs > CheckHostname (dùng bởi src/Portfolio.Application/Contact/ContactSubmissionService.cs > VerifyAsync) | Form liên hệ dùng chung `ITurnstileVerifier` và `TurnstileSettings.ExpectedHostname` với đăng nhập admin. Hướng dẫn production đặt `TURNSTILE_EXPECTED_HOSTNAME=portfolio-admin.tienanh2709.id.vn` (deploy/.env.example dòng 67, deploy/README.md mục 1.10; release.sh còn cảnh báo khi để trống). Widget của trang liên hệ chạy trên `tienanh2709.id.vn`, nên Cloudflare trả hostname đó, `CheckHostname` ghi `hostname-mismatch` và trả `Rejected`: mọi người gửi thật nhận 403 `turnstile_failed`, không tin nào được lưu. Test không bắt được vì test API dùng `FakeTurnstileVerifier`, còn test cô lập đặt `ExpectedHostname` là null. | Cho form liên hệ một hostname mong đợi riêng (ví dụ cấu hình `Contact:ExpectedHostname`, hoặc `VerifyAsync` nhận hostname mong đợi theo nơi gọi, hoặc danh sách hostname cho phép theo từng luồng). Cập nhật docker-compose, .env.example, README. Thêm test dùng `TurnstileVerifier` thật với `ExpectedHostname` của admin, chứng minh token từ hostname công khai được nhận ở form và vẫn bị từ chối ở đăng nhập admin. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261211-contact-form/construction/u1-contact-api/code-generation/traceability.json > coverage NFR5.4 | NFR5.4 được ghi `OK` với đích là ContactStartupAndIsolationTests.cs. Test đó chỉ gửi 30 yêu cầu đồng thời; không có 200 yêu cầu/giây trong 30 giây, không đo p95 của `/health/ready`, không đo bộ nhớ. Chính code-summary.md (mục "Chưa làm / lưu ý") ghi test tải NFR5.4 chưa làm. Build and Test sẽ coi yêu cầu này đã được phủ. | Viết test tải theo đúng tiêu chí NFR5.4, hoặc đổi dòng này sang trạng thái không phải `OK` (`Deferred` nếu chủ dự án đồng ý hoãn) và ghi rõ nơi sẽ thực hiện. | Resolved (reviewer) |
| R-03 | Minor | src/Portfolio.Application/Contact/ContactRequestValidator.cs > Validate | Ký tự NUL (`u0000`) trong `name`, `email` hoặc `body` qua được kiểm tra hợp lệ (`Trim` không bỏ nó). PostgreSQL không lưu được NUL trong cột văn bản, nên sau khi Turnstile đạt, lỗi dữ liệu đầu vào trả 503 `storage_unavailable` (mời thử lại) thay vì 422, và làm nhiễu cảnh báo lỗi lưu trữ. | Từ chối NUL (và nên cả các ký tự điều khiển không phải xuống dòng/tab) bằng 422 `invalid_format`; thêm ca test. | Resolved (reviewer) |
| R-04 | Minor | src/Portfolio.Application/Contact/ContactSettings.cs > Load | Khi form bật mà đăng nhập admin tắt, `TurnstileSettings.Load` không kiểm tra khóa test, và `ContactSettings.Load` chỉ kiểm tra khóa khác rỗng. Production có thể chạy với khóa test công bố `1x000...AA`, khi đó bước chống bot luôn đạt. | Khi form bật ở production, từ chối khóa nằm trong `TurnstileSettings.PublishedTestSecretKeys`; thêm test khởi động. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u1-contact-api/code-generation/code-summary.md > Sai khác so với kế hoạch | BR2.3, security-design (NFR2.3) và unit-of-work.md yêu cầu U1 làm "nguồn IP tin cậy giả lập" cấu hình được và production từ chối nó. Mã không có thiết lập này (`ContactClientResolver` luôn đọc `CF-Connecting-IP`) và không có test từ chối, trong khi traceability.json ghi BR2.3, NFR2.3 là `OK`. Sai khác này không được ghi lại, nên U3 có thể tìm một thiết lập không tồn tại. | Ghi sai khác vào code-summary.md và nói rõ U3 giả lập IP bằng gì (`ClientAddress__TrustedProxies` cùng header `CF-Connecting-IP`, hoặc chỉ tăng `Contact__PermitLimit`), hoặc cài thiết lập đó. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u1-contact-api/code-generation/code-summary.md > Kết quả test | Mục này chỉ trỏ tới "báo cáo cuối của lượt build": không có số test, độ phủ hay kết quả `scripts/verify.ps1` (bước 14 của kế hoạch yêu cầu xanh). Lần chạy của tôi: đơn vị (Contact và TurnstileVerifierTests) 127/127 đạt, tích hợp Contact 58/58 đạt. Tôi không chạy `verify.ps1` và không đo độ phủ (phạm vi đợt review chỉ đọc), nên hai điều này chưa được kiểm chứng. | Ghi kết quả test, độ phủ của mã mới và kết quả `verify.ps1` thực tế vào code-summary.md. | Resolved (reviewer) |
| R-07 | Minor | src/Portfolio.Api/Endpoints/ContactEndpoints.cs > Map (`.Accepts<ContactRequest>("application/json")`) | Khi form tắt, `POST /api/public/contact` với `Content-Type: text/plain` hoặc `application/x-www-form-urlencoded` trả 415 `unsupported_media_type`, không phải 404, vì bị chặn trước khi vào handler. Đã chạy API trên loopback để xác nhận (JSON và không có Content-Type trả 404). Điều này trái BR1.1 (cờ tắt thì 404 trước mọi kiểm tra khác) và để lộ route khi form đang tắt. Mã 415 cũng không có trong danh sách phản hồi của hợp đồng sinh ra. Trang web gửi JSON nên người dùng thật không bị ảnh hưởng. | Giữ mô tả body trong OpenAPI nhưng không để metadata chặn theo Content-Type (ví dụ chỉ khai báo body qua phần mô tả OpenAPI), rồi thêm test: form tắt với `text/plain` trả 404. Hoặc ghi nhận 415 là hành vi chấp nhận được trong `code-summary.md` và hợp đồng. | New |

> R-01 Reviewer note: Form so hostname riêng (`Contact:ExpectedHostname`, biến `CONTACT_TURNSTILE_HOSTNAME`) qua `VerifyForHostAsync`; đăng nhập admin vẫn so `Turnstile:ExpectedHostname`. Compose, `.env.example` và README đã cập nhật. Test `The_form_and_the_admin_login_each_compare_their_own_host_name` dùng `TurnstileVerifier` thật, phủ cả hai chiều và đạt.

> R-02 Reviewer note: `ContactLoadTests` gửi 6000 yêu cầu theo nhịp 200 yêu cầu/giây, Turnstile giả chậm 5 giây, đo p95 `/health/ready` và mức tăng bộ nhớ. Test đạt trong lượt chạy lại; giới hạn của phép đo đã ghi trong `code-summary.md`.

> R-03 Reviewer note: `HasForbiddenControl` từ chối NUL và ký tự điều khiển khác xuống dòng và tab ở `name`, `email`, `body` bằng 422 `invalid_format`.

> R-04 Reviewer note: `ContactSettings.Load` từ chối khóa thử Cloudflare công bố ở production khi form bật; test khởi động đạt.

> R-05 Reviewer note: `code-summary.md` mục Sai khác số 5 ghi rõ không có thiết lập IP giả lập và cách u3 giả lập IP.

> R-06 Reviewer note: `code-summary.md` đã ghi số test, độ phủ và kết quả `verify.ps1`.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `dotnet test tests/Portfolio.UnitTests` (filter `Portfolio.UnitTests.Contact` và `TurnstileVerifierTests`) | Passed 143, Failed 0, Total 143 | Khớp số 143/143 trong `code-summary.md`. |
| `dotnet test tests/Portfolio.IntegrationTests` (filter `Portfolio.IntegrationTests.Contact`) | Passed 62, Failed 0, Total 62 | Khớp số 62/62; gồm test tải NFR5.4 và test hostname. |
| `pwsh -NoProfile -File scripts/checks/compose-rules.ps1` | `ok` cho cả 4 tổ hợp compose | Biến `CONTACT_TURNSTILE_HOSTNAME` được phân loại đúng. |
| `pwsh -File scripts/verify.ps1` | Không chạy lại trong lượt review này | Số test toàn bộ và độ phủ trong `code-summary.md` chưa được kiểm chứng độc lập. |

### Summary

Sáu phát hiện của lượt trước đã được sửa và các test của Unit chạy xanh. Chỉ còn một điểm nhỏ: khi form tắt, yêu cầu không phải JSON nhận 415 thay vì 404; điểm này không chặn duyệt.
