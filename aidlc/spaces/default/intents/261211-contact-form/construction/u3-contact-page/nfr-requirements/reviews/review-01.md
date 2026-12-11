## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-11T09:54:40Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261211-contact-form/construction/u3-contact-page/nfr-requirements/performance-requirements.md > Mục tiêu, NFR5.1 (kéo theo security-requirements.md NFR4.1) | NFR5.1 ghi đo bằng Lighthouse "cấu hình hiện có", nhưng cấu hình đó không đo trang liên hệ: `LIGHTHOUSE_URLS` trong `deploy/docker-compose.yml` chỉ có `/`, `/vi`, `/projects`, `/projects/sample-full`, `/cv`, nên hai ngưỡng ≥ 95 của `/contact` sẽ "xanh" mà không hề được đo. Ngoài ra URL `/en/contact` không phải một trang: `apps/web/src/proxy.ts` chuyển 308 `/en/x` về `/x`, tiếng Anh là `/contact`, tiếng Việt là `/vi/contact`. | Sửa hai URL thành `/contact` và `/vi/contact`; ghi rõ Unit này phải thêm cả hai vào `LIGHTHOUSE_URLS` và bật `FEATURE_CONTACT` cùng site key thử cho stack đo (hiện `docker-compose.e2e.yml` chưa có); bỏ chữ "cấu hình hiện có". | New |
| R-02 | Major | aidlc/spaces/default/intents/261211-contact-form/construction/u3-contact-page/nfr-requirements/performance-requirements.md > Mục tiêu, NFR5.4 | Lighthouse không thể đo yêu cầu này: theo NFR5.3 và functional-spec bước 3, widget Turnstile chỉ được tải sau khi người xem đổi giá trị một ô, mà Lighthouse chỉ tải trang, không gõ. CLS của Lighthouse sẽ đạt kể cả khi widget làm xê dịch toàn bộ form. | Đổi cách đo, ví dụ E2E ghi vị trí và chiều cao của nút Gửi hoặc chỗ giữ sẵn trước khi gõ và sau khi widget hiện (khóa thử), yêu cầu không đổi; hoặc nêu kích thước cố định của chỗ giữ sẵn và kiểm bằng test đó. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u3-contact-page/nfr-requirements/security-requirements.md > Kiểm thử, NFR6.1 | `scripts/checks/coverage.ps1` chỉ kiểm sàn 80% trên tổng line coverage của cả app web, không tách code mới. Code mới của Unit có thể dưới 80% mà vẫn qua. | Nêu cách đo cho riêng code mới (đọc báo cáo coverage theo từng tệp mới ở Build and Test), hoặc đổi yêu cầu thành sàn 80% của toàn bộ web theo `team.md`. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u3-contact-page/nfr-requirements/security-requirements.md > Dữ liệu cá nhân và bí mật, NFR9.1 | Yêu cầu gồm "form không dùng localStorage" nhưng cách đo chỉ là liệt kê cookie, nên phần localStorage không được kiểm. | Thêm vào E2E hoặc test component một kiểm tra rằng localStorage và sessionStorage không chứa tên, email, nội dung hay token sau khi gõ và gửi. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261211-contact-form/construction/u3-contact-page/nfr-requirements/security-requirements.md > Chính sách nội dung và lạm dụng | functional-spec mục 1 (Q1) yêu cầu site key trống hoặc có ký tự ngoài `0-9 A-Z a-z _ -` thì tắt tính năng và ghi lỗi nêu tên biến, không in giá trị. Đây là kiểm tra đầu vào cấu hình trước khi giá trị được đưa xuống trang, nhưng không có dòng NFR hay cách đo nào. | Thêm một yêu cầu (ví dụ NFR1.4) cho quy tắc này, đo bằng test cấu hình: key sai thì 404, CSP như cũ, log không chứa giá trị. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `node scripts/lib/bundle-size.mjs apps/web/.next` (trên bản build sẵn có) | PASS: mọi trang 132,2–139,3 KB, trong ngưỡng 150 KB | Xác nhận con số 138–140 KB và ngân sách khoảng 10 KB trong performance-requirements.md |
| Các sensor của stage (required-sections, upstream-coverage, linter, type-check, traceability) | Không chạy trong lượt review này | Đã đối chiếu `traceability.json` bằng mắt: NFR1–NFR10 đều có dòng, các ID đích đều tồn tại |

### Summary

Các yêu cầu bám đúng functional-spec và hợp đồng C1, C6, và không thêm phụ thuộc. Điểm cần cân nhắc trước khi duyệt là hai chỉ tiêu hiệu năng và trợ năng ghi cách đo không đo được thật (Lighthouse chưa trỏ tới trang liên hệ, và không thể thấy widget tải trễ), nên nếu không sửa, chúng sẽ qua cổng mà không được kiểm.
