# Contract Design – Câu hỏi làm rõ

Đầu vào: `unit-of-work.md` và `unit-of-work-dependency.md` (Units Generation đã duyệt), `components.md` và `decisions.md` (Domain Design), `requirements.md`, `team-practices.md`. Các điều đã chốt không hỏi lại: API là REST mô tả bằng OpenAPI và client TypeScript được sinh lại từ đó (NFR12, US4.9); backend là một API duy nhất (một image `api`), nên các Unit backend nói chuyện với nhau trong cùng một tiến trình, không qua mạng; sự kiện "đã tải CV" là sự kiện trong tiến trình (ADR-003); mọi endpoint quản trị dùng chính sách `RequireAdmin` của U4; không publish port, mọi truy cập đi qua Cloudflare Tunnel.

Vì không có ranh giới mạng giữa các Unit backend, hợp đồng thực sự cần chốt gồm: giao diện giữa web hoặc admin và API (hai bề mặt: public và quản trị), cách API báo cho web làm mới cache, và vài giao diện trong tiến trình mà các Unit khác nhau xây ở hai đầu.

## Q1. [Kiến trúc] API được truy cập từ trình duyệt qua địa chỉ nào
Trang public gọi API cho form liên hệ và tải CV từ trình duyệt; admin gọi API cho mọi thao tác. Cookie phiên admin phải bị giới hạn đúng chỗ, và endpoint quản trị không được với tới từ địa chỉ public.

- A. Cùng nguồn gốc cho từng ứng dụng: host public chuyển các đường `/api/public/*` tới API, host admin (`portfolio-admin...`) chuyển `/api/admin/*` tới API, qua quy tắc của Cloudflare Tunnel. Không cần CORS, cookie admin chỉ gắn với host admin và đứng sau Cloudflare Access; endpoint quản trị không tới được từ host public.
- B. Một host API riêng (ví dụ `api.tienanh2709.id.vn`) cho cả hai ứng dụng, dùng CORS và cookie xuyên nguồn gốc. Một địa chỉ để theo dõi, nhưng phải cấu hình CORS, cookie `SameSite=None` và để endpoint quản trị cùng host với public.
- X. Other (please specify)

[Answer]: A

## Q2. [Kiến trúc] Có đánh số phiên bản trên đường dẫn API không
Chỉ có hai nơi gọi API là web và admin, cùng nằm trong một monorepo, cùng được build và deploy với cùng một commit (SHA). Bản rollback chạy lại image của SHA trước trên schema mới (NFR12).

- A. Không đánh số phiên bản trên đường dẫn (`/api/public/...`, `/api/admin/...`). Hợp đồng đổi cùng lúc với client sinh lại trong cùng commit; thay đổi cho phép thêm trường, chỉ phá vỡ khi sửa cả hai phía trong một Pull Request. Ít cấu hình nhất.
- B. Đặt `/api/v1/...` ngay từ đầu để sau này có đường ra khi cần giữ hai phiên bản song song. Thêm một tầng đường dẫn mà hiện chưa có người dùng nào cần.
- X. Other (please specify)

[Answer]: A

## Q3. [Kiến trúc] Định dạng lỗi chuẩn của API
US4.8 đòi lỗi API theo một định dạng thống nhất, để cụ thể cho bước này. Giao diện public hiện thông báo song ngữ và admin hiện tiếng Việt, nên máy chủ không nên quyết định câu chữ hiển thị.

- A. `application/problem+json` theo RFC 9457, mỗi lỗi có mã ổn định (ví dụ `slug_taken`, `version_conflict`, `rate_limited`), `traceId` khớp với log trong Seq, và danh sách lỗi theo trường cho form; client tự dịch mã ra thông báo song ngữ. Chuẩn công khai, .NET hỗ trợ sẵn.
- B. Phong bì JSON tự đặt (`{ "error": { "code", "message", "fields" } }`) với `message` do máy chủ trả sẵn bằng tiếng Việt hoặc tiếng Anh theo header ngôn ngữ. Client đỡ phải dịch nhưng câu chữ nằm ở backend.
- X. Other (please specify)

[Answer]: A

## Q4. [Kiến trúc] Cách API báo cho web làm mới trang sau khi lưu (≤ 10 giây)
Web là Next.js có cache. Khi chủ site lưu hoặc bài đến giờ đặt lịch, trang public, RSS và sitemap phải cập nhật trong ≤ 10 giây (NFR2, FR8.1). Hợp đồng này giữa U6, U7 (ghi) và U3 (hiển thị) mà U6 phụ thuộc U3 để kiểm thử.

- A. Làm mới theo yêu cầu: sau khi lưu thành công, API gọi một endpoint nội bộ của web kèm khóa bí mật chung, nêu đường dẫn hoặc thẻ cache cần làm mới. Cập nhật gần như tức thì; cần cấu hình khóa chung và xử lý khi web tạm không nhận được (có thời gian sống cache ngắn làm lưới an toàn).
- B. Chỉ dùng thời gian sống ngắn: web làm mới lại mỗi 5 giây khi có request, API không gọi gì. Đơn giản nhất và không có bí mật chung, nhưng tải API cao hơn và độ trễ có thể gần 10 giây.
- C. Không cache nội dung: web dựng mỗi request từ API. Luôn mới nhất, nhưng mất lợi ích cache và khó đạt Lighthouse Performance ≥ 95.
- X. Other (please specify)

[Answer]: A

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

- Ngưỡng giới hạn tần suất, danh sách header bảo mật và thời gian chờ cụ thể của lệnh gọi Umami thuộc NFR Design; hợp đồng chỉ nêu mã lỗi `rate_limited` và hành vi suy giảm khi Umami không trả lời.
- Chi tiết từng trường (kiểu, ràng buộc) của mỗi endpoint thuộc Functional Design của từng Unit; stage này chỉ pin hình dạng ở mức hợp đồng.

## Sources

- `inception/units-generation/unit-of-work.md`
- `inception/units-generation/unit-of-work-dependency.md`
- `inception/domain-design/components.md`
- `inception/domain-design/decisions.md`
- `inception/requirements-analysis/requirements.md`
- `inception/practices-discovery/team-practices.md`

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
