## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-11T07:51:58Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Critical | src/Portfolio.Infrastructure/Admin/TurnstileVerifier.cs > CheckHostname (dùng bởi src/Portfolio.Application/Contact/ContactSubmissionService.cs > VerifyAsync) | Form liên hệ dùng chung `ITurnstileVerifier` và `TurnstileSettings.ExpectedHostname` với đăng nhập admin. Hướng dẫn production đặt `TURNSTILE_EXPECTED_HOSTNAME=portfolio-admin.tienanh2709.id.vn` (deploy/.env.example dòng 67, deploy/README.md mục 1.10; release.sh còn cảnh báo khi để trống). Widget của trang liên hệ chạy trên `tienanh2709.id.vn`, nên Cloudflare trả hostname đó, `CheckHostname` ghi `hostname-mismatch` và trả `Rejected`: mọi người gửi thật nhận 403 `turnstile_failed`, không tin nào được lưu. Test không bắt được vì test API dùng `FakeTurnstileVerifier`, còn test cô lập đặt `ExpectedHostname` là null. | Cho form liên hệ một hostname mong đợi riêng (ví dụ cấu hình `Contact:ExpectedHostname`, hoặc `VerifyAsync` nhận hostname mong đợi theo nơi gọi, hoặc danh sách hostname cho phép theo từng luồng). Cập nhật docker-compose, .env.example, README. Thêm test dùng `TurnstileVerifier` thật với `ExpectedHostname` của admin, chứng minh token từ hostname công khai được nhận ở form và vẫn bị từ chối ở đăng nhập admin. | New |
| R-02 | Major | aidlc/spaces/default/intents/261211-contact-form/construction/u1-contact-api/code-generation/traceability.json > coverage NFR5.4 | NFR5.4 được ghi `OK` với đích là ContactStartupAndIsolationTests.cs. Test đó chỉ gửi 30 yêu cầu đồng thời; không có 200 yêu cầu/giây trong 30 giây, không đo p95 của `/health/ready`, không đo bộ nhớ. Chính code-summary.md (mục "Chưa làm / lưu ý") ghi test tải NFR5.4 chưa làm. Build and Test sẽ coi yêu cầu này đã được phủ. | Viết test tải theo đúng tiêu chí NFR5.4, hoặc đổi dòng này sang trạng thái không phải `OK` (`Deferred` nếu chủ dự án đồng ý hoãn) và ghi rõ nơi sẽ thực hiện. | New |
| R-03 | Minor | src/Portfolio.Application/Contact/ContactRequestValidator.cs > Validate | Ký tự NUL (`u0000`) trong `name`, `email` hoặc `body` qua được kiểm tra hợp lệ (`Trim` không bỏ nó). PostgreSQL không lưu được NUL trong cột văn bản, nên sau khi Turnstile đạt, lỗi dữ liệu đầu vào trả 503 `storage_unavailable` (mời thử lại) thay vì 422, và làm nhiễu cảnh báo lỗi lưu trữ. | Từ chối NUL (và nên cả các ký tự điều khiển không phải xuống dòng/tab) bằng 422 `invalid_format`; thêm ca test. | New |
| R-04 | Minor | src/Portfolio.Application/Contact/ContactSettings.cs > Load | Khi form bật mà đăng nhập admin tắt, `TurnstileSettings.Load` không kiểm tra khóa test, và `ContactSettings.Load` chỉ kiểm tra khóa khác rỗng. Production có thể chạy với khóa test công bố `1x000...AA`, khi đó bước chống bot luôn đạt. | Khi form bật ở production, từ chối khóa nằm trong `TurnstileSettings.PublishedTestSecretKeys`; thêm test khởi động. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u1-contact-api/code-generation/code-summary.md > Sai khác so với kế hoạch | BR2.3, security-design (NFR2.3) và unit-of-work.md yêu cầu U1 làm "nguồn IP tin cậy giả lập" cấu hình được và production từ chối nó. Mã không có thiết lập này (`ContactClientResolver` luôn đọc `CF-Connecting-IP`) và không có test từ chối, trong khi traceability.json ghi BR2.3, NFR2.3 là `OK`. Sai khác này không được ghi lại, nên U3 có thể tìm một thiết lập không tồn tại. | Ghi sai khác vào code-summary.md và nói rõ U3 giả lập IP bằng gì (`ClientAddress__TrustedProxies` cùng header `CF-Connecting-IP`, hoặc chỉ tăng `Contact__PermitLimit`), hoặc cài thiết lập đó. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u1-contact-api/code-generation/code-summary.md > Kết quả test | Mục này chỉ trỏ tới "báo cáo cuối của lượt build": không có số test, độ phủ hay kết quả `scripts/verify.ps1` (bước 14 của kế hoạch yêu cầu xanh). Lần chạy của tôi: đơn vị (Contact và TurnstileVerifierTests) 127/127 đạt, tích hợp Contact 58/58 đạt. Tôi không chạy `verify.ps1` và không đo độ phủ (phạm vi đợt review chỉ đọc), nên hai điều này chưa được kiểm chứng. | Ghi kết quả test, độ phủ của mã mới và kết quả `verify.ps1` thực tế vào code-summary.md. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| dotnet test Portfolio.UnitTests, filter Contact và TurnstileVerifierTests | Passed: 127, Failed: 0 | Test đơn vị của Unit đạt |
| dotnet test Portfolio.IntegrationTests, filter Contact | Passed: 58, Failed: 0 | Test tích hợp đạt; không test nào phủ trường hợp hostname ở phát hiện Critical |
| scripts/verify.ps1 | Không chạy | Để người duyệt cân nhắc |

### Summary

Thứ tự xử lý, bộ đếm tần suất, lưu tin và tác vụ xóa khớp thiết kế, và test chạy xanh. Tuy vậy, với cấu hình Turnstile production theo hướng dẫn hiện có, form sẽ từ chối mọi tin thật vì kiểm hostname của admin, nên chưa thể duyệt.
