## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-11T08:45:02Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261211-contact-form/construction/u2-admin-inbox/nfr-requirements/reliability-requirements.md > NFR7.1 (cùng performance-requirements.md > NFR5.2) | NFR5.2 buộc đọc số chưa đọc phải dùng chỉ mục, nhưng bảng `contact_messages` hiện chỉ có chỉ mục trên `received_at` (`src/Portfolio.Infrastructure/Contact/ContactModelConfiguration.cs`), không có chỉ mục nào trên `read_at`. NFR7.1 để u2 tự thêm migration chỉ mục "nếu cần", trong khi contract-summary C3 ghi "u1 tạo bảng và migration; u2 chỉ đọc, đổi `read_at` và xóa bản ghi, không đổi schema". Người viết code không biết ai được thêm chỉ mục, và thực tế là chắc chắn cần chứ không phải "nếu". | Quyết định rõ và ghi vào NFR7.1: hoặc u1 thêm chỉ mục cho tin chưa đọc vào migration `AddContactMessages` (chưa commit, chưa deploy), hoặc u2 được thêm một migration chỉ cộng chỉ mục và C3 được sửa cho khớp. Nêu luôn chỉ mục nào phục vụ đếm chưa đọc và thứ tự `received_at`, `id` của BR2.1. | New |
| R-02 | Major | aidlc/spaces/default/intents/261211-contact-form/construction/u2-admin-inbox/nfr-requirements/security-requirements.md > NFR1.7 | NFR1.7 cấm mọi "endpoint hay cờ seed" trong image production, nhưng E2E chạy trên chính image sẽ deploy, và cách nạp dữ liệu mẫu hiện có là lệnh `seed-sample` nằm trong `Portfolio.Api.dll` của image đó, chỉ bị chặn bằng `ASPNETCORE_ENVIRONMENT` (`src/Portfolio.Api/Commands/SeedSampleCommand.cs`, `scripts/e2e.ps1` dòng 48). Theo câu chữ, không được mở rộng lệnh này cho tin nhắn, mà yêu cầu cũng không nói cách nào thay thế để tạo hơn 20 tin (functional-spec, "Dữ liệu mẫu cho E2E"). Cách kiểm "cấu hình Compose và test khởi động" cũng không chứng minh được điều NFR1.7 đòi. | Chọn một cơ chế và ghi vào NFR1.7: (a) mở rộng `seed-sample` và đổi câu chữ thành "chỉ chạy khi môi trường là Development, Testing hoặc E2E, môi trường khác từ chối và không ghi gì", kiểm bằng test từ chối của lệnh; hoặc (b) `scripts/e2e.ps1` nạp bằng SQL vào database test, không có mã seed trong image. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u2-admin-inbox/nfr-requirements/traceability.json > coverage NFR10 | NFR10 trong requirements là: không publish port mới, không ảnh hưởng Odoo, tác vụ nền không cần quyền DB cao hơn. Các dòng NFR10.1 đến NFR10.5 nói về quy mô 10 000 tin, phân trang và xử lý lỗi, không dòng nào nêu ba ràng buộc đó, nên trạng thái `OK` không đúng nội dung. | Thêm một dòng NFR10.x (không port mới, không service mới, dùng quyền DB hiện có) kèm cách kiểm bằng kiểm tra Compose của `verify.ps1`; đánh lại số các yêu cầu quy mô và xử lý lỗi theo NFR gốc phù hợp, hoặc ghi rõ lý do xếp chúng dưới NFR10. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u2-admin-inbox/nfr-requirements/performance-requirements.md > NFR5.2, NFR5.3 | Cách kiểm dễ không ổn định: PostgreSQL có thể chọn quét tuần tự dù có chỉ mục (nhất là khi phần lớn tin chưa đọc, hoặc khi đếm `total`, vốn phải đếm mọi dòng), và kế hoạch truy vấn không cho thấy "không đọc nội dung đầy đủ". p95 dưới 500 ms không nêu số lần đo, làm nóng hay máy đo, trong khi test này chạy trong `verify.ps1`. | Nêu dữ liệu seed (tỷ lệ chưa đọc, độ dài nội dung), số lần đo và làm nóng. Thu hẹp NFR5.2 thành điều kiểm được, ví dụ truy vấn danh sách chỉ lấy tối đa 20 dòng bằng LIMIT ở phía database và kế hoạch dùng chỉ mục thứ tự; nói rõ `total` được phép đếm toàn bảng. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u2-admin-inbox/nfr-requirements/tech-stack-decisions.md > NFR6.1 | "Độ phủ dòng code mới ≥ 80%" không có cách kiểm: `scripts/checks/coverage.ps1` đo tổng riêng cho backend, web, admin chứ không đo code mới. Nó còn áp sàn 90% của đăng nhập cho mọi namespace khớp `Portfolio.<lớp>.Admin`, nên chỗ đặt mã inbox ảnh hưởng tới sàn này. | Ghi cách kiểm cho NFR6.1 (ví dụ đọc coverage của thư mục inbox trong báo cáo, hoặc chấp nhận sàn tổng hiện có) và nói mã inbox của backend có nằm trong namespace `*.Admin` hay không. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u2-admin-inbox/nfr-requirements/security-requirements.md > NFR1.3 | Ba thao tác ghi (đã đọc, chưa đọc, xóa) không đọc body. `AdminRequestFilter` chỉ trả 413 khi `Content-Length` lớn hơn 4 KB; body gửi theo chunked mà không ai đọc thì không bị từ chối. Test "body quá lớn" không nói rõ trường hợp nào. | Ghi rõ giới hạn được kiểm bằng yêu cầu có `Content-Length` lớn hơn 4 KB, và body chunked không được đọc là chấp nhận được (hoặc yêu cầu từ chối mọi body ở các thao tác này). | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| sensor-traceability và các sensor khác của stage | Không chạy | Brief chỉ cho phép ghi đúng một file review, nên không chạy lệnh có thể ghi thêm. Đã đối chiếu tay: đủ NFR1 đến NFR10 trong `traceability.json`, mọi ID `NFRx.y` được trỏ tới đều tồn tại; riêng nội dung NFR10 có phát hiện ở trên. |
| Đối chiếu tay với mã nguồn | Xong | Xác nhận đúng: giới hạn body 4 KB và chống CSRF của `AdminRequestFilter`; lỗi DB ở bước xác thực phiên ra 500; log yêu cầu không chứa địa chỉ IP; giới hạn admin 250 KB nằm trong `verify.ps1`. |

### Summary

Không tìm thấy lỗi Critical; các yêu cầu bảo mật chính khớp với cơ chế đang có. Hai điểm Major nên sửa trước khi viết code: ai thêm chỉ mục cho đếm chưa đọc (NFR7.1 lệch C3) và cách tạo dữ liệu mẫu E2E mà NFR1.7 cho phép.
