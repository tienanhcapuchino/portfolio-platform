## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-16T14:20:00Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/construction/u11-site-branding/nfr-requirements/security-requirements.md > NFR23.8, bảng "Mối đe dọa chính" (dòng quá tải API) và Assumptions | Mô tả `public-read` chưa khớp mã hiện có. `appsettings.json` đặt `public-read` là `Scope: Shared`, `Subjects: TrustedProxyOnly`, 120/phút, tính theo địa chỉ client (không theo endpoint như Q4 viết). `ClientAddress__TrustedProxies` trong `deploy/docker-compose.yml` chỉ là cloudflared (172.30.0.10). Hạn mức vì vậy chỉ áp cho lượt đi qua Tunnel (trang đăng nhập Admin). Lời gọi dựng trang của Public site đi thẳng trong mạng Compose, không qua proxy tin cậy, nên không bị giới hạn. Bảng đe dọa lại coi NFR23.8 là biện pháp chống quá tải cho cả hai đường. Mã cũng chưa có `InternalClients`. | Sửa NFR23.8 và bảng đe dọa: nói rõ hạn mức chỉ áp cho đường Tunnel (theo IP khách, dùng chung với các endpoint `public-read` khác), còn đường Public site được bảo vệ bằng cache 5 phút và thời hạn chờ 1 giây. Thêm test hạn mức đi qua proxy tin cậy giả (có `CF-Connecting-IP`). Bỏ chữ "và endpoint" khỏi mô tả. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/construction/u11-site-branding/nfr-requirements/performance-requirements.md > NFR23.1 và NFR2.7; scalability-requirements.md > "Cách tăng khi vượt quy mô" | Không có yêu cầu nào nêu độ tươi của trang đăng nhập Admin sau khi lưu. NFR2.7 (≤ 10 giây) chỉ áp cho Public site. Phản hồi C11 là `public, max-age=60` (các endpoint công khai hiện có dùng `no-cache`, xem `PublicJson.cs`), nên trình duyệt có thể giữ giá trị cũ tới 60 giây. NFR23.1 cũng nói "Cloudflare giữ tối đa 60 giây", nhưng mặc định Cloudflare không cache JSON, nên câu này là giả định chưa kiểm. Mục "cách tăng" lại gợi ý để Cloudflare cache C11, việc này sẽ phá bảo đảm 10 giây nếu không có purge. | Thêm một dòng nêu rõ: trang đăng nhập Admin có thể thấy giá trị cũ tới 60 giây và điều đó chấp nhận được (nêu lý do). Ghi việc Cloudflare có cache C11 hay không là giả định cần kiểm khi deploy. Ghi mục "cách tăng" là cần thiết kế purge theo thẻ trước khi bật. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/construction/u11-site-branding/nfr-requirements/security-requirements.md > NFR23.12 | Yêu cầu "không gửi cookie phiên" cho lời gọi C11 của trang đăng nhập Admin chưa nêu cơ chế. `fetch` cùng origin mặc định gửi cookie, và Admin cùng origin với `/api` qua Tunnel. Mục tiêu đo được nhưng không có chỉ thị cách làm. | Ghi rõ lời gọi dùng `credentials: 'omit'`. Cách kiểm tra: test giao diện khẳng định yêu cầu không có `Cookie`. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/construction/u11-site-branding/nfr-requirements/observability-requirements.md > NFR22.15 và NFR22.16 | NFR22.15 liệt kê 429 là lỗi của endpoint ghi `/api/admin/branding`. Hợp đồng C12 không có 429 (C12 có 413). Codekb ghi endpoint ghi admin không có chính sách tần suất riêng. 429 chỉ có ở C11, bị chặn trong middleware nên không có `field`. | Bỏ 429 khỏi NFR22.15, hoặc nêu nguồn (chính sách nào áp cho C12). Chuyển việc đếm 429 của C11 sang NFR22.16, không kèm `field`. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/construction/u11-site-branding/nfr-requirements/performance-requirements.md > NFR22.1; reliability-requirements.md > NFR22.10 | Cách kiểm tra chỉ chứng minh cache dữ liệu theo thẻ `branding` không lưu kết quả mặc định. Nó không chứng minh trang đã dựng (HTML) chứa giao diện mặc định không bị giữ lại. NFR22.18 nói layout dựng theo từng yêu cầu, nên rủi ro thấp, nhưng chưa có kiểm tra trên trang. | Thêm vào cách kiểm tra: sau lần lỗi, yêu cầu trang kế tiếp (không chờ hết hạn) trả HTML với theme và logo cấu hình. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/construction/u11-site-branding/nfr-requirements/traceability.json | `upstream_ids` chỉ có NFR21 đến NFR25, trong khi các file định nghĩa NFR2.7 đến NFR2.11, NFR5.3, NFR5.4 và viện dẫn NFR8. NFR2.x dùng chung tiền tố với phần của U6 (NFR2.2 đến NFR2.5), nên khó thấy chúng thuộc U11. | Thêm NFR2, NFR5 và NFR8 vào `upstream_ids` và `coverage` (trỏ tới NFR2.7 đến NFR2.11, NFR5.3 và NFR5.4, NFR24.1 hoặc NFR21.1). Ghi chú rằng NFR2.7 đến NFR2.11 là ID mới của U11. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Đối chiếu ID: NFR21.1-5, NFR22.1-19, NFR23.1-16, NFR24.1-2, NFR25.1-7 | PASS | Mọi ID trong `traceability.json` có định nghĩa, không trùng, không thiếu. NFR2.x và NFR5.x là ngoại lệ (xem Minor cuối). |
| Đối chiếu mã: `appsettings.json`, `RateLimitingRegistration.cs`, `ClientAddress.cs`, `deploy/docker-compose.yml` | Chính sách `public-read` tồn tại, chỉ áp cho lượt qua proxy tin cậy | Xác nhận một phần Assumption. Lượt SSR của Public site được miễn (xem Minor đầu). |
| Đối chiếu CSP: `SecurityHeadersMiddleware.cs`, test header của web và admin | `img-src 'self' data:` ở cả hai site | Khớp NFR23.6. Ảnh logo và favicon cùng origin nên không cần đổi CSP. |

### Summary

NFR21 đến NFR25 đều có yêu cầu định lượng và cách kiểm tra. Các con số Q1 đến Q4 nhất quán giữa các file. Cache 5 phút kết hợp `max-age=60` không vi phạm NFR2 (10 giây), vì Public site gọi API trực tiếp. Hướng xử lý XSS, ảnh ngoài, SVG, CSRF và CSP đều có cơ sở. Chỉ còn các điểm Minor, chủ yếu là mô tả `public-read` chưa chính xác với mã và chuyện độ tươi của trang đăng nhập Admin. Không có Critical hay Major nên verdict là READY.
