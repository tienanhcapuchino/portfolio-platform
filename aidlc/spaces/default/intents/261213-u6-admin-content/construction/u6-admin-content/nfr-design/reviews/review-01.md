**Reviewer:** aidlc-architecture-reviewer-agent

### Review

**Verdict:** READY

**Verdict Dictated:** no

**Date:** 2026-12-13

**Iteration:** 1

### Prior findings

None.

### New findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | Major | aidlc/spaces/default/intents/261213-u6-admin-content/construction/u6-admin-content/nfr-design/security-design.md D-S3 (with D-S4 admin CSP) | Khung xem trước không dùng được như mô tả. (1) iframe sandbox không có allow-same-origin và allow-scripts có nguồn gốc mờ, trang cha không đo được chiều cao nội dung, nên "tự cao theo nội dung bằng thuộc tính do trang cha đo" là không thể. (2) Tài liệu srcdoc thừa hưởng CSP của trang cha (`style-src 'self'`, `default-src 'self'`), nên thẻ `<style>` hay style nội tuyến trong srcdoc bị chặn; thiết kế không nói xem trước lấy CSS ở đâu. | Chọn cơ chế khả thi: khung chiều cao cố định có cuộn, hoặc chiều cao do API trả kèm HTML. Ghi rõ xem trước nạp CSS qua `<link>` tới một tệp cùng nguồn trong danh sách `style-src 'self'`, và thêm E2E kiểm tra khung hiển thị đúng kiểu dưới CSP admin. | Open |
| - | Major | aidlc/spaces/default/intents/261213-u6-admin-content/construction/u6-admin-content/nfr-design/security-design.md D-S4 (web CSP) | CSP của web thiếu và chưa nói cách giao nonce. Chỉ có `script-src`, `object-src` và `base-uri`; không có `default-src`, `img-src`, `connect-src`, `frame-ancestors` hay `style-src`, nên ảnh và nguồn ngoài vẫn mở, trái NFR6.11 ("chặn nguồn ngoài không cần thiết"). Nonce theo từng yêu cầu chỉ chạy khi trang dựng động; tài liệu không ghi ràng buộc này. Mã hiện có đặt `layout.tsx` là `force-dynamic` và dùng `proxy.ts`, không có `middleware.ts`, mà thiết kế lại nói "middleware". Admin CSP cũng không có `report-uri` hay `report-to`, nên vi phạm ở admin không vào log (D-O8 chỉ cho web). | Viết đủ chính sách web (`default-src`, `img-src`, `connect-src`, `frame-ancestors`, `style-src` hoặc nonce cho style của Next). Ghi rằng nonce phụ thuộc `force-dynamic` ở layout và cấm trang tĩnh/ISR không nonce. Gọi đúng tên `proxy.ts` và nói nonce được chuyển cho Next qua header yêu cầu. Quyết định báo cáo vi phạm CSP admin về đâu, hoặc ghi rõ không báo cáo. | Open |
| - | Major | aidlc/spaces/default/intents/261213-u6-admin-content/construction/u6-admin-content/nfr-design/reliability-design.md D-R1, D-R2, D-R3 | Rollback chỉ an toàn một chiều. Khi chạy lại bản trước, bản đó ghi chỉ trạng thái chung cũ, nên các cột `vi_visible`, `en_visible` và `*_first_published_at` lệch. Khi triển khai lại U6, ghi kép không đồng bộ lại, và D-R4 chỉ kiểm tra lúc migration. Ngoài ra D-R1 bước (2) "thay chỉ mục duy nhất" là bỏ chỉ mục cũ, trái cam kết "không xóa", và chưa chứng minh bản trước còn chạy đúng (ví dụ ON CONFLICT hay thao tác cover dựa vào chỉ mục cũ). | Thêm bước đồng bộ lại cột theo ngôn ngữ từ trạng thái chung khi triển khai lại sau rollback (hoặc chạy lại D-R4 làm cổng triển khai). Ghi đường chỉ mục cũ và mới cùng tồn tại, hoặc chứng minh bằng test chạy image bản trước trên schema mới. | Open |
| - | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/construction/u6-admin-content/nfr-design/performance-design.md D-P4 vs scalability-design.md D-C6 | Hai tài liệu mô tả đồng bộ chỗ dùng ảnh khác nhau: D-P4 "xóa theo role body rồi chèn hàng loạt", D-C6 "so với dòng đang có, thêm và xóa theo hiệu". D-C6 còn đặt trần 500 ảnh (422) mà NFR17.12 ghi không giới hạn cứng và thử với 200 ảnh; mã lỗi mới chưa nêu. | Chọn một cách (nên là theo hiệu), sửa cả hai tài liệu. Hoặc bỏ trần 500, hoặc ghi nguồn yêu cầu và mã lỗi trong `ErrorCodes.All`. | Open |
| - | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/construction/u6-admin-content/nfr-design/security-design.md D-S2 | Danh sách giao thức cho liên kết cho phép "đường dẫn tương đối" nhưng không loại URL tương đối theo giao thức (`//evil.example`), vốn đi tới nguồn ngoài. Khoảng hở nhỏ trong cả hai bộ làm sạch. | Ghi rõ đường dẫn tương đối phải bắt đầu bằng một dấu `/` duy nhất (hoặc `#`, `?`) và thêm mẫu `//host` vào bộ mẫu chung. | Open |
| - | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/construction/u6-admin-content/nfr-design/security-design.md D-S8 | Phân vùng hạn mức xem trước ghi "theo phiên (hoặc theo người dùng)" nên chưa chốt. Với giới hạn 1 yêu cầu/giây của giao diện và 60/phút ở cửa sổ cố định, biên rất sát, không có chỗ cho jitter hay yêu cầu bị hủy mà API vẫn đếm. | Chốt khóa phân vùng (phiên). Cân nhắc cửa sổ trượt hoặc cho dư hạn mức nhỏ để giao diện không tự dính 429. | Open |

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
