## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-16T15:00:00Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261215-u11-site-branding/construction/u11-site-branding/nfr-design/performance-design.md > D-P3 (và reliability-design.md > D-R1, D-R2) | Thiết kế không nói lớp đọc C11 có đi qua `apiFetch` hiện có hay không, mà `apps/web/src/lib/api/api-fetch.ts` mâu thuẫn với D-P3, D-R1 và Q1 = A. `apiFetch` mỗi lần thử chờ 2 giây (`ATTEMPT_TIMEOUT_MS`), thử lại một lần, tổng hạn 4,5 giây, không phải 1 giây. Nó có bộ ngắt mạch (`BREAKER_FAILURES = 5`, mở 10 giây) với biến `failures` dùng chung cả tiến trình, nên lỗi C11 sẽ làm mở bộ ngắt của mọi lời gọi nội dung và ngược lại. Khi lỗi nó trả bản `lastGood` cũ (`stale: true`) thay vì mặc định, hoặc ném `ApiUnavailableError` (trang 503) nếu chưa có bản nào. Một layout gốc dùng nguyên `apiFetch` sẽ vi phạm cả "trang luôn 200 với mặc định" lẫn "không bộ ngắt mạch". Dòng giả định ở cuối performance-design.md chỉ hoãn việc "tách hàm có cache khỏi hàm mặc định" mà không giải quyết điểm này. | Ghi rõ trong D-P3 và D-R2 rằng C11 dùng một hàm đọc riêng (hoặc `apiFetch` tham số hóa) với thời hạn chờ 1 giây, không thử lại, không tính vào `failures` và bộ ngắt dùng chung, không trả `lastGood`, và mọi lỗi rơi về mặc định ở lớp ngoài. Nếu chọn tái dùng `apiFetch`, phải sửa Q1 và D-P3 cho khớp hành vi thật. Nêu luôn cache dựa trên `fetch` với `next.tags` hay `unstable_cache`. | New |
| R-02 | Major | aidlc/spaces/default/intents/261215-u11-site-branding/construction/u11-site-branding/nfr-design/traceability.json > upstream_ids và coverage | Tệp truy vết bỏ sót toàn bộ yêu cầu của observability-design.md: NFR23.13, NFR2.11, NFR22.14, NFR22.15, NFR22.16, NFR22.17, NFR23.14, NFR24.2. Các ID này có trong `nfr-requirements/observability-requirements.md` và được D-O1 đến D-O8 nêu ở cột "Đáp ứng". `upstream_ids` có 44 ID và `coverage` không có dòng nào cho chúng, nên kiểm tra phủ yêu cầu không thấy cả một tài liệu thiết kế. Cột `target` cũng chỉ mô tả bằng chữ, không khớp hẳn với ID D-x. | Thêm 8 ID trên vào `upstream_ids` và `coverage`, mỗi ID trỏ tới D-O tương ứng (NFR23.13 tới D-O1, NFR2.11 tới D-O2, NFR22.14 tới D-O3, NFR22.15 tới D-O4, NFR22.16 tới D-O5, NFR22.17 tới D-O6, NFR23.14 tới D-O7, NFR24.2 tới D-O8). Nên ghi ID D-x ở đầu mỗi `target`. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/construction/u11-site-branding/nfr-design/reliability-design.md > D-R6 (và D-R7) | D-R6 nói "nếu có ràng buộc kiểm tra thì nới", nhưng ràng buộc này có thật. `src/Portfolio.Infrastructure/Media/MediaModelConfiguration.cs` đặt `ck_media_usages_kind` (`'project','sitepage','profile'`) và `ck_media_usages_role` (`'cover','body','avatar'`). Không nới thì lệnh ghi dòng đăng ký ảnh của U11 (loại chỗ dùng mới, vai trò logo và favicon) sẽ bị cơ sở dữ liệu từ chối. Cột `role` giới hạn 10 ký tự, `used_by_kind` 20 ký tự. | Viết D-R6 thành khẳng định: migration thay hai ràng buộc trên bằng bản có thêm giá trị mới, và đặt tên giá trị trong khoảng độ dài cột. Với D-R7, ghi rõ ảnh bản trước đọc được các dòng mới. Ghi chú `Down` của migration sẽ vấp dòng mới nếu đã có dữ liệu. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/construction/u11-site-branding/nfr-design/reliability-design.md > D-R2 | D-R2 nói mặc định không bao giờ nằm dưới thẻ `branding`. Điều đó chỉ đúng với đối tượng mặc định. Bộ nhớ đệm dữ liệu của Next.js lưu mọi phản hồi 2xx ở tầng `fetch` trước khi mã phân tích JSON hay kiểm tra lược đồ. Phản hồi 200 không phải JSON hoặc JSON sai lược đồ (D-R1 liệt kê hai trường hợp này) vẫn được cache dưới thẻ `branding` tối đa 60 giây. Lỗi kết nối, hạn chờ và 5xx thì không bị cache, nên phần này đúng. | Ghi nhận giới hạn trong D-R2: 200 sai nội dung có thể nằm trong cache tối đa 60 giây (đáp ứng NFR22.10 vì lần lưu kế tiếp làm mới theo thẻ). Hoặc kiểm tra lược đồ ngay trong hàm có cache và ném lỗi để không lưu. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/construction/u11-site-branding/nfr-design/performance-design.md > D-P5 | D-P5 nói "hai việc nhỏ" cho NFR22.3, nhưng ở cùng dòng lại đọc thêm tên Hồ sơ khi Tên site trống, tức tới ba truy vấn. Mục tiêu p95 ≤ 50 ms chỉ nêu hai truy vấn. | Ghi rõ truy vấn Hồ sơ nằm trong ngân sách 50 ms, hoặc gộp vào một lần đọc, và để test tích hợp NFR22.3 phủ cả nhánh Tên site trống. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Đối chiếu mã: `apps/web/src/lib/api/api-fetch.ts` | `SAFE_REVALIDATE_SECONDS = 60` đúng như D-P2. Có thử lại, bộ ngắt và `lastGood` | Cơ sở của finding Major thứ nhất |
| Đối chiếu mã: `RateLimitingRegistration.cs` và `appsettings.json` | `public-read` là Shared, `TrustedProxyOnly`, 120 mỗi phút. Lượt không qua proxy tin cậy dùng `GetNoLimiter` | D-S7 đúng, kể cả phạm vi chỉ áp cho lượt qua Tunnel |
| Đối chiếu mã: `apps/web/src/lib/revalidation.ts` | `STATIC_TAGS` chưa có `branding` | Phù hợp với D-R10, việc thêm thẻ nằm ở Code Generation |
| Đối chiếu mã: `MediaModelConfiguration.cs` | Có `ck_media_usages_kind` và `ck_media_usages_role` | D-R6 phải là khẳng định, không phải điều kiện |
| Đối chiếu `traceability.json` với D-ID đã định nghĩa | Thiếu 8 ID NFR của observability | Finding Major thứ hai |

### Summary

Các quyết định D-P, D-S, D-C, D-R, D-O nhìn chung cụ thể và nhất quán. D-S7 và D-P2 khớp mã hiện có. Hai điểm Major là: chưa chốt cách lớp đọc C11 tách khỏi `apiFetch` (đang có bộ ngắt mạch, thử lại và bản cũ), và `traceability.json` thiếu toàn bộ nhóm yêu cầu observability. Hai điểm này nên sửa trước khi sang Infrastructure Design. Theo quy tắc, hai điểm Major chưa chặn nên verdict là READY.
