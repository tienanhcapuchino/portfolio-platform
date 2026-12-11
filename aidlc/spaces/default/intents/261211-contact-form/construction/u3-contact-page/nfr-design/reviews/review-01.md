## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-11T09:58:17Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261211-contact-form/construction/u3-contact-page/nfr-design/security-design.md > Vòng đời Turnstile (NFR3.2) | Đồng hồ 10 giây chuyển "đang tải" sang "hỏng" mà không phân biệt widget không tải được với widget đã hiện và đang chờ người xem bấm ô xác minh. Việc tải bắt đầu ngay ký tự đầu tiên, khi người xem còn đang gõ, nên rất dễ quá 10 giây. Khi đó hiện toast lỗi không tự ẩn "không tải được phần xác minh" (functional-spec mục 4) dù widget đang ở trên màn hình, và bấm Gửi sẽ dựng lại widget, xóa thử thách đang làm dở. | Ghi rõ đồng hồ 10 giây chỉ đo tới khi script tải xong và widget dựng được (hoặc dừng khi widget chuyển sang chế độ chờ tương tác). Khi widget đang chờ tương tác, bấm Gửi chỉ báo "chưa xác minh xong", không dựng lại. Nói rõ toast lỗi được gỡ khi token đến muộn, và thêm ca test cho trạng thái chờ tương tác. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u3-contact-page/nfr-design/security-design.md > Liên kết quyền riêng tư | Quy tắc mới (chỉ hiện liên kết khi trang tồn tại) trái với frontend-components.md ("PrivacyNote: Luôn hiện, kể cả khi /privacy chưa có nội dung"), tài liệu mà logical-components.md vẫn dẫn làm căn cứ. Hàm `getPage` mà trang /privacy dùng còn ném `ApiUnavailableError` khi API lỗi và có thể mất tới 4,5 giây, nên việc dựng trang liên hệ giờ phụ thuộc vào API; thiết kế không nói phải bắt lỗi ở đâu. | Ghi rằng ContactPage bắt lỗi của `getPage` (chỉ ẩn liên kết, không ra trang 503), nói rõ "có trang" là kết quả khác `not-found` kể cả khi thiếu bản dịch, và sửa dòng PrivacyNote trong frontend-components.md cho khớp FR1.1. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u3-contact-page/nfr-design/security-design.md > Môi trường test (C6) | Mỗi lần chạy E2E "gửi thành công" thêm một tin vào DB mà inbox của admin cũng đọc, và seed không dọn. Trên DB dùng lại ở máy dev, sau khoảng 20 tin mới thì "Sample sender 01" rời trang 1 và `admin-u5-inbox.spec.ts` sẽ đỏ. CI dùng DB mới nên không bị. | Quy định cách dọn tin do E2E tạo (ví dụ spec tự xóa, hoặc script E2E xóa trước khi seed), hoặc sửa spec inbox để không phụ thuộc vào việc tin mẫu nằm ở trang 1. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u3-contact-page/nfr-design/traceability.json > dòng NFR4.1 và NFR4.2 | NFR4.1 (Lighthouse Accessibility từ 95, axe sáng và tối) và NFR4.2 trỏ tới logical-components.md, nơi chỉ ghi mã NFR cạnh "404, metadata, liên kết" và "luồng gửi, trạng thái, toast", không có giải pháp trợ năng nào (nhãn, `aria-invalid`, vùng aria-live). | Thêm vài dòng giải pháp trợ năng vào logical-components.md, hoặc dẫn rõ tới mục Trợ năng của frontend-components.md. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| traceability (đối chiếu tay, không chạy lệnh) | 15 mã NFR trong nfr-requirements, 15 dòng "OK" trong traceability.json | Đủ mã; nội dung của dòng NFR4.x còn mỏng (xem phát hiện ở trên). |

Đã đối chiếu với mã nguồn: yêu cầu đi qua proxy của web tới API không bị `untrusted_client` (chỉ 172.30.0.10 là proxy tin cậy); môi trường E2E không phải production nên hạn mức 1000 và khóa thử được chấp nhận; khóa thử được miễn kiểm hostname; `check-bundle-size` tự đo mọi trang, kể cả `/contact`.

### Summary

Thiết kế dựng được và khớp với mã hiện có ở các điểm tích hợp đã kiểm. Điểm nên cân nhắc trước khi duyệt là đồng hồ 10 giây của Turnstile có thể báo hỏng nhầm khi widget đang chờ người xem tương tác.
