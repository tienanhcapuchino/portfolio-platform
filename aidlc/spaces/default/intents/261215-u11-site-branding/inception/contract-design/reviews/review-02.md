## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-16T13:47:33Z
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261215-u11-site-branding/inception/contract-design/contract-summary.md > "Quy ước kế thừa" (câu về trang đăng nhập Admin) và contract-design-questions.md > Q1 | Tiền đề của Q1 sai so với mã. `deploy/admin/nginx.conf` không có `location /api/`: nó chỉ có `/healthz`, `/config.js`, `/assets/` và `location / { try_files $uri /index.html; }`. Chỉ `deploy/admin/nginx.e2e.conf` mới chuyển `/api/` sang API. Ở production, `/api/` của host admin do route 4 của Cloudflare Tunnel đảm nhận, và route đó chỉ khớp `^/api/(admin\|public/media)/` (`deploy/README.md` mục 3.4, dòng 382). Vì vậy `GET /api/public/branding` qua host admin rơi vào nginx và nhận `index.html` với mã 200. Câu "không đổi nginx hay Cloudflare" sai, và trang đăng nhập không bao giờ nhận được logo hay theme cấu hình (FR27.1). Việc đăng nhập vẫn không bị chặn nhờ giá trị mặc định (FR27.2), nhưng tính năng sẽ hỏng âm thầm. Client còn phải coi phản hồi HTML là lỗi, không phải JSON hợp lệ. | Sửa phần quy ước kế thừa và Q1: C11 qua host admin cần mở rộng route 4 của Tunnel thành `^/api/(admin\|public/(media\|branding))/` (không đổi nginx production), và việc này thuộc kế hoạch deploy và runbook (`deploy/README.md` mục 3.4, Operation). Ghi rõ client của trang đăng nhập phải coi phản hồi không phải `application/json` hoặc không parse được là lỗi và dùng mặc định. Thêm một dòng vào bảng Open questions nêu người sở hữu việc đổi route. Ghi nhận thêm: `nginx.e2e.conf` đã chuyển `/api/` nên e2e sẽ không bắt được lỗi này. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261215-u11-site-branding/inception/contract-design/contract-summary.md > "C9b" | C9b chỉ thêm giá trị loại và vai trò cùng `GetDimensionsAsync`, nhưng bỏ sót đường truy vấn "chỗ dùng" ở phía đọc. `MediaQueries.UsagesOfAsync` (`src/Portfolio.Infrastructure/Media/MediaRepository.cs` dòng 182-214) chỉ join bảng Project, SitePage và Profile. Hàng `sitesettings` sẽ không có join nào, nên thư viện Media không trả được "Cài đặt giao diện" trong danh sách nơi dùng. Mockups S2 và components.md (Media behaviour) yêu cầu thông báo chặn xóa nêu tên chỗ dùng này. Giá trị `kind` mới còn nằm trong phản hồi của API admin Media (`MediaUsageItem.kind`) mà AdminApp đọc, và đó là một thay đổi hợp đồng của U5. | Bổ sung vào C9b: danh sách nơi dùng của Media trả thêm một mục `kind: sitesettings` (không cần tên bản ghi, hoặc nhãn cố định), và `kind` của `MediaUsageItem` có thêm giá trị này. Ghi rõ phần giá trị nào của `usedById` dùng cho bản ghi duy nhất (id cố định của SiteSettings), và nêu rõ chặn xóa dựa vào `media_usages` chứ không dựa vào bản ghi nơi dùng còn tồn tại. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/inception/contract-design/contract-summary.md > "C12" mã lỗi `422` | Bảng mã lỗi chưa nói về `LogoSet` chỉ có `dark` mà thiếu `light`. C11 `ThemedLogo` bắt buộc `light`, nên server không có gì để trả cho bản tối. Chưa rõ đây là lỗi `422` hay `dark` bị bỏ qua. Bảng cũng chưa có mã cho `If-Match` quá lớn hoặc không phải số (hiện chung `400 validation_failed`, khớp U6 nhưng nên nêu). | Thêm mã (ví dụ `dark_without_light` ở `sharedLogo`, `publicLogo` và `adminLogo`) hoặc ghi rõ quy tắc bỏ qua. Định ở Functional Design. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/inception/contract-design/contract-summary.md > "C12" khối OpenAPI | `PUT` chưa liệt kê `401`; `MediaRef` dùng chung cho đầu vào và đầu ra, nên đầu vào chấp nhận `path`, `width` và `height` dù chúng chỉ có trong phản hồi (cần ghi "bị bỏ qua khi nhận" và không được tin cậy cho kiểm tra favicon). Ngoài ra `Image.alt` của C11 lấy từ `altVi` hoặc `altEn` của Media nhưng hợp đồng không nói `lang` cũng chọn ngôn ngữ của `alt`. | Thêm `401` cho `PUT`, ghi `path`, `width` và `height` là chỉ-đọc (server tự lấy từ Media), và ghi `lang` quyết định cả `alt`. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/inception/contract-design/contract-summary.md > "C11" Quy tắc ("Không trả mã ảnh nội bộ") | Câu này chưa khớp hoàn toàn: `Image.path` có dạng `/api/public/media/{id}.webp` nên chứa mã Media. Đây là đường công khai nên chấp nhận được, nhưng câu văn dễ khiến người cài đặt nghĩ đến chuyện loại bỏ nó. | Sửa câu thành "không trả mã nội bộ ngoài đường dẫn công khai của ảnh". | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/inception/contract-design/contract-summary.md > "C8b" | Hợp đồng nói thứ tự phát hành không gây lỗi vì thẻ lạ bị bỏ qua (đúng: `isKnownTag` trong `apps/web/src/lib/revalidation.ts` lọc thẻ không có trong `STATIC_TAGS`). Nhưng nếu API phát hành trước web thì `branding` bị bỏ âm thầm và FR21.4 (≤ 10 giây) không đạt cho tới hết TTL cache, và không có tín hiệu nào báo. Thêm nữa, `profile` đã có trong `STATIC_TAGS` và `RevalidationTags.Profile` nên không cần việc gì thêm cho thẻ này. | Ghi vào C8b rằng web (thêm `branding` vào `STATIC_TAGS`) phải phát hành cùng hoặc trước API, và thêm một test hợp đồng cho `isKnownTag('branding')`. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/inception/contract-design/contract-summary.md > "C11" `429` và Open questions | An ninh endpoint ẩn danh: chưa nói rõ nhóm giới hạn tần suất. Nên dùng chính sách `ContentEndpoints.RateLimitPolicyName` (đếm theo chính sách, endpoint và địa chỉ client), và dưới host admin phía sau Cloudflare Tunnel thì địa chỉ client phải đọc từ `CF-Connecting-IP` để tránh mọi người dùng chung một bộ đếm. Mỗi lần mở trang đăng nhập đều gọi endpoint này. | Thêm một câu vào C11 hoặc vào Open questions (NFR Requirements): dùng chính sách giới hạn của nhóm `/api/public` và xác nhận địa chỉ client đúng sau Tunnel. | Resolved (reviewer) |

> R-01 Reviewer note: Mục "Quy ước kế thừa" nêu đúng: nginx admin production chỉ phục vụ tệp tĩnh, route 4 của Tunnel phải mở rộng thành `^/api/(admin\|public/(media\|branding))/`, chủ dự án làm, ghi vào runbook và Operation, xong trước hoặc cùng lần deploy. Client coi phản hồi không phải JSON là lỗi và dùng mặc định. Lưu ý e2e nginx đã có. Bảng Open questions có hàng mới cho route này.

> R-02 Reviewer note: C9b có `usedById`, `readSide` (nhánh `sitesettings` trong `MediaQueries.UsagesOfAsync`, giá trị `kind` mới của `MediaUsageItem` ghi là thay đổi cộng thêm của C5c).

> R-03 Reviewer note: Bảng mã lỗi 422 có `logo_light_required` cho các trường `*.dark`.

> R-04 Reviewer note: PUT có `401`; `MediaRef.path`, `width`, `height` là `readOnly` và server bỏ qua khi nhận.

> R-05 Reviewer note: Quy tắc C11 nêu rõ `lang` cũng chọn `alt`; mã ảnh chỉ nằm trong `path` công khai.

> R-06 Reviewer note: C8b yêu cầu web phát hành `branding` trong `STATIC_TAGS` trước hoặc cùng lúc với API, có kiểm thử hợp đồng hai phía; `profile` đã có sẵn.

> R-07 Reviewer note: Chính sách giới hạn tần suất được gọi tên (`ContentEndpoints.RateLimitPolicyName`); việc xác nhận địa chỉ client sau Tunnel chuyển cho NFR Requirements.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Không chạy công cụ kiểm tra | Stage không liệt kê công cụ; chỉ đọc lại `contract-summary.md` | Các sửa đổi được xác nhận bằng cách đối chiếu nội dung tài liệu, không đối chiếu lại mã nguồn `deploy/` |

### Summary

Cả bảy phát hiện trước (R-01 đến R-07) đã được sửa đúng trong `contract-summary.md`; không có phát hiện mới. Hợp đồng đủ để Functional Design và NFR Requirements tiếp tục, còn việc đổi route Tunnel nằm trong Open questions với chủ sở hữu rõ ràng.
