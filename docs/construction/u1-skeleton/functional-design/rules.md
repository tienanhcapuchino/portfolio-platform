# Business Rules – u1-skeleton

Đầu vào: `unit-of-work.md`, `unit-of-work-story-map.md`, `requirements.md`, `components.md`, `contract-summary.md`, `stories.md` và câu trả lời trong `functional-design-questions.md` ([Q1]–[Q6]).

## Rules (source of truth)

```yaml
rules:
  - id: BR1.1
    statement: API có kiểm tra liveness `/health`, không phụ thuộc dịch vụ ngoài.
    category: policy
    applies_to: HealthReport
    trigger: GET /health
    logic: IF tiến trình API đang phục vụ request THEN trả 200 healthy, kể cả khi database hoặc Seq không tới được.
    violation: Smoke test thất bại.
    source: NFR10
  - id: BR1.2
    statement: API có kiểm tra readiness `/health/ready` phản ánh khả năng phục vụ thật.
    category: validation
    applies_to: HealthReport, SchemaMigration
    trigger: GET /health/ready
    logic: IF database của portfolio kết nối được bằng user của portfolio AND mọi migration mà bản build này biết đều đã áp dụng THEN 200 ELSE 503. Migration có trong database mà bản build không biết thì bỏ qua, để rollback về SHA cũ vẫn ready. Seq không ảnh hưởng readiness.
    violation: 503 với tên check thất bại, không kèm chi tiết nội bộ.
    source: FR12.3, NFR10, NFR12
  - id: BR1.3
    statement: Mỗi dịch vụ chạy lâu dài trong Compose có cách kiểm tra sức khỏe.
    category: policy
    applies_to: web, admin, api, seq
    trigger: Cấu hình Compose
    logic: web có `/api/health`, admin có `/healthz`, api có `/health` và `/health/ready`, seq có healthcheck của container. migrator chạy một lần và báo kết quả bằng mã thoát.
    violation: Kiểm tra cấu hình thất bại.
    source: NFR10
  - id: BR2.1
    statement: Mọi phản hồi lỗi của API là một ProblemDetails duy nhất theo hợp đồng C10.
    category: policy
    applies_to: ProblemDetails
    trigger: Bất kỳ request nào kết thúc bằng mã 4xx hoặc 5xx
    logic: IF phản hồi là lỗi THEN media type `application/problem+json` với type, title, status, code, traceId; type luôn là `urn:portfolio:error:<code>`; lỗi theo trường dùng 422 `validation_failed` kèm errors. Lỗi do khung API tự sinh dùng mã ở bảng "Ánh xạ lỗi của khung"; mã cụ thể của endpoint (ví dụ `invalid_credentials`, `session_expired`, `turnstile_failed`) được ưu tiên hơn mã chung. Ngoại lệ là phản hồi của endpoint health.
    violation: Test hợp đồng lỗi thất bại.
    source: NFR10
  - id: BR2.2
    statement: Lỗi không lường trước không lộ chi tiết nội bộ.
    category: constraint
    applies_to: ProblemDetails, LogEvent
    trigger: Ngoại lệ không được xử lý
    logic: IF có ngoại lệ THEN trả 500 `internal_error` không kèm stack, truy vấn hay cấu hình; ghi LogEvent mức error có đầy đủ ngoại lệ và cùng traceId.
    violation: Lộ thông tin; test thất bại.
    source: NFR6, NFR10
  - id: BR2.3
    statement: Đường dẫn không tồn tại và vượt giới hạn tần suất cũng dùng định dạng lỗi chuẩn.
    category: policy
    applies_to: ProblemDetails
    trigger: Route không khớp, hoặc bị giới hạn tần suất
    logic: Route không khớp trả 404 `not_found`; bị giới hạn trả 429 `rate_limited` luôn kèm header Retry-After.
    violation: Test hợp đồng lỗi thất bại.
    source: NFR10, FR10.3
  - id: BR3.1
    statement: Mỗi request tạo log có cấu trúc gắn mã tương quan trùng với traceId trong phản hồi lỗi.
    category: policy
    applies_to: LogEvent
    trigger: Request tới API
    logic: IF request kết thúc THEN ghi phương thức, đường dẫn, mã trạng thái, thời lượng, traceId; gửi về Seq và console.
    violation: Không tìm được log theo traceId.
    source: NFR10
  - id: BR3.2
    statement: Log không chứa dữ liệu nhạy cảm.
    category: constraint
    applies_to: LogEvent
    trigger: Ghi log
    logic: Không ghi mật khẩu, token, cookie, chuỗi kết nối, thân request hay địa chỉ IP thô.
    violation: Rò rỉ dữ liệu; coi là lỗi phải sửa.
    source: NFR6, NFR7
  - id: BR3.3
    statement: Seq không tới được không làm hỏng request.
    category: policy
    applies_to: LogEvent
    trigger: Gửi log thất bại
    logic: IF Seq không phản hồi THEN request vẫn xử lý bình thường, log vẫn ra console.
    violation: Dịch vụ phụ làm sập đường chính.
    source: NFR3, NFR10
  - id: BR4.1
    statement: API cung cấp khung giới hạn tần suất theo chính sách có tên; endpoint tự chọn tham gia.
    category: policy
    applies_to: RateLimitPolicy, RateLimitCounter
    trigger: Request tới endpoint có gắn chính sách
    logic: Unit sau gắn một chính sách vào endpoint bằng tên chính sách. Đếm theo (chính sách, endpoint, địa chỉ client), nên hai endpoint dùng chung chính sách vẫn đếm riêng. IF used đã bằng permitLimit trong cửa sổ hiện tại THEN từ chối theo BR2.3 với Retry-After bằng thời gian còn lại (làm tròn lên giây); khi hết cửa sổ, request được nhận lại. Bộ đếm hết cửa sổ được loại bỏ định kỳ. U1 kiểm thử khung bằng endpoint chỉ tồn tại trong host test tích hợp, không có endpoint thử trong image deploy.
    violation: 429 `rate_limited`.
    source: FR3.3, FR10.3
  - id: BR4.2
    statement: Địa chỉ client chỉ lấy từ header của Cloudflare khi request đến từ proxy tin cậy.
    category: authorization
    applies_to: RateLimitCounter
    trigger: Xác định clientKey
    logic: IF kết nối đến từ proxy tin cậy đã cấu hình AND có `CF-Connecting-IP` THEN dùng giá trị đó ELSE dùng địa chỉ kết nối.
    violation: Header giả mạo bị bỏ qua.
    source: FR10.3, NFR6
  - id: BR4.3
    statement: Ngưỡng giới hạn và danh sách proxy tin cậy là cấu hình được kiểm tra khi khởi động.
    category: validation
    applies_to: RateLimitPolicy
    trigger: API khởi động
    logic: IF chính sách thiếu giá trị, permitLimit nhỏ hơn 1 hoặc window không dương THEN dừng khởi động với thông báo nêu tên chính sách. IF một mục proxy tin cậy không đọc được thành địa chỉ hoặc dải địa chỉ THEN dừng khởi động. IF danh sách proxy tin cậy trống THEN ở môi trường production dừng khởi động, ở môi trường khác ghi cảnh báo và dùng địa chỉ kết nối. Giá trị production do Infrastructure Design chốt. Endpoint health không bị giới hạn.
    violation: API không khởi động.
    source: FR10.3
  - id: BR5.1
    statement: Portfolio dùng database và user PostgreSQL riêng, quyền tối thiểu.
    category: authorization
    applies_to: SchemaMigration
    trigger: api và migrator kết nối database
    logic: User không phải superuser, không có CREATEDB hay CREATEROLE, và chỉ được cấp quyền trên database của portfolio; mọi script chuẩn bị database chỉ tạo hoặc sửa database và user đó. PostgreSQL mặc định cho PUBLIC quyền CONNECT vào database khác, nên việc chặn user này kết nối tới database khác (gồm của Odoo) làm bằng cấu hình xác thực của host, chỉ thêm dòng cho user portfolio, không sửa database Odoo; chi tiết chốt ở Infrastructure Design. migrator kiểm tra vai trò trước khi áp migration và readiness kiểm tra lại.
    violation: IF user là superuser THEN migrator thoát khác 0 mà không áp gì và `/health/ready` trả 503.
    source: FR12.2, NFR9
  - id: BR5.2
    statement: Schema chỉ thay đổi bằng migrator; api không tự migrate khi khởi động.
    category: policy
    applies_to: SchemaMigration
    trigger: Lệnh chạy migrator
    logic: migrator áp các migration còn thiếu theo thứ tự rồi thoát 0; chạy lại khi không còn gì cũng thoát 0; lỗi thì thoát khác 0 và bước khởi động api không được tiến hành.
    violation: Dừng chuỗi khởi động.
    source: FR12.3, NFR12
  - id: BR5.3
    statement: Migration phải tương thích ngược.
    category: constraint
    applies_to: SchemaMigration
    trigger: Thêm migration mới
    logic: Image của SHA trước phải chạy đúng trên schema mới.
    violation: Không được merge.
    source: NFR12
  - id: BR5.4
    statement: Nơi đặt database là cấu hình, không nằm trong mã.
    category: policy
    applies_to: api, migrator
    trigger: Khởi động trong Compose
    logic: Máy dev nối tới PostgreSQL 17 cài trên Windows qua `host.docker.internal` [Q2]; E2E nối tới PostgreSQL của runner qua `host-gateway` với cùng tên host [Q6]; production nối tới PostgreSQL của host VPS. Thiếu biến cấu hình bắt buộc thì dừng ngay, nêu tên biến, không in giá trị.
    violation: Dịch vụ không khởi động.
    source: FR12.2, NFR6
  - id: BR6.1
    statement: Không file Compose nào publish port.
    category: constraint
    applies_to: mọi file compose
    trigger: Chạy kiểm tra chất lượng
    logic: IF bất kỳ service nào khai báo `ports` THEN kiểm tra thất bại. Không có ngoại lệ cục bộ [Q1].
    violation: verify thất bại.
    source: FR12.1, NFR9
  - id: BR6.2
    statement: Repository không chứa secret.
    category: constraint
    applies_to: repository
    trigger: Kiểm tra chất lượng và PR
    logic: Secret chỉ nằm trong `.env` quyền 600 hoặc GitHub Environments; repo chỉ có file mẫu với giá trị giữ chỗ. Quét secret là một bước của `verify.ps1` (quét working tree, bỏ qua file git bỏ qua như `.env`) và của `ci.yml` (quét lịch sử commit của PR). IF có bất kỳ phát hiện nào chưa nằm trong danh sách ngoại lệ đã commit kèm lý do THEN cổng thất bại. Công cụ quét chốt ở Code Generation.
    violation: verify thất bại và chặn merge; secret lộ thì phải đổi.
    source: NFR6
  - id: BR6.3
    statement: Stack portfolio tách biệt với các dịch vụ khác trên máy.
    category: constraint
    applies_to: file compose
    trigger: Khởi động hoặc dừng stack
    logic: Dùng tên project Compose riêng; lệnh trong script chỉ tác động project đó, không dọn dẹp toàn cục.
    violation: Script không được chấp nhận.
    source: NFR9
  - id: BR7.1
    statement: `pwsh -File scripts/verify.ps1` là cổng chất lượng chung.
    category: policy
    applies_to: repository
    trigger: Trước khi đề nghị duyệt
    logic: Chạy kiểm tra BR6.1, quét secret (BR6.2), build `-warnaserror`, kiểm tra hợp đồng (BR7.4), test backend, lint, typecheck, test UI và coverage (BR7.2); bước nào lỗi thì dừng và thoát khác 0. Chạy được trên Windows và runner Ubuntu.
    violation: Không được đề nghị duyệt.
    source: NFR5
  - id: BR7.2
    statement: Line coverage tối thiểu 80% cho toàn bộ backend và từng ứng dụng UI.
    category: constraint
    applies_to: backend, web, admin
    trigger: Chạy test trong verify
    logic: IF coverage của backend, web hoặc admin dưới 80% THEN thất bại.
    violation: verify thất bại.
    source: NFR5
  - id: BR7.3
    statement: PR vào `main` chỉ merge được khi `ci.yml` xanh.
    category: policy
    applies_to: repository
    trigger: Mở hoặc cập nhật PR
    logic: ci.yml chạy kiểm tra BR6.1, quét secret (BR6.2), build `-warnaserror`, kiểm tra hợp đồng (BR7.4), lint, kiểm tra định dạng và typecheck; chủ dự án bật branch protection yêu cầu check này.
    violation: Chặn merge.
    source: NFR5
  - id: BR7.4
    statement: Lệch hợp đồng giữa API và client TypeScript phải bị phát hiện.
    category: validation
    applies_to: OpenAPI, client TypeScript
    trigger: Bước của `verify.ps1` (BR7.1) và `ci.yml` (BR7.3)
    logic: Tài liệu OpenAPI được sinh từ bản build của API, không cần database hay API đang chạy. Tài liệu OpenAPI và client TypeScript được commit trong một gói client dùng chung của monorepo mà web và admin cùng dùng. Sinh lại cả hai vào chỗ tạm trong repo; IF nội dung khác bản đã commit hoặc typecheck lỗi THEN thất bại.
    violation: verify thất bại và chặn merge.
    source: NFR12
  - id: BR7.5
    statement: Smoke test chứng minh stack chạy xuyên suốt mà không cần publish port.
    category: validation
    applies_to: stack Compose
    trigger: Chạy smoke trên máy dev
    logic: Một container smoke trong mạng Compose kiểm tra `/health` 200, `/health/ready` 200, trang chủ 200 có dòng trạng thái báo API hoạt động. Request thử là một đường dẫn API không tồn tại; smoke lấy traceId từ ProblemDetails 404, rồi hỏi API truy vấn của Seq trong mạng Compose theo traceId, thử lại tối đa 30 giây; nếu Seq bật xác thực, khóa đọc lấy từ `.env`. Bất kỳ kiểm tra nào thất bại thì thoát khác 0 [Q1].
    violation: Checkpoint skeleton không đạt.
    source: FR12.1, FR12.3, NFR10
  - id: BR8.1
    statement: Trang chủ hiển thị trạng thái API lấy ở phía máy chủ, và API lỗi không làm hỏng trang.
    category: policy
    applies_to: web
    trigger: Request trang chủ
    logic: web gọi `/health/ready` trong mạng nội bộ với thời gian chờ 2 giây; IF 200 THEN hiện "operational" ELSE (lỗi, quá giờ, mã khác) hiện "unavailable"; trang vẫn trả 200. Trạng thái được đánh giá lúc phục vụ, không bị đóng cứng lúc build image [Q4].
    violation: Trang lỗi hoặc trạng thái sai.
    source: NFR10
  - id: BR8.2
    statement: Dòng trạng thái không lộ thông tin nội bộ.
    category: constraint
    applies_to: web
    trigger: Dựng trang chủ
    logic: Chỉ hiện một trong hai trạng thái; không hiện địa chỉ nội bộ, mã lỗi hay thông điệp ngoại lệ.
    violation: Lộ thông tin; test thất bại.
    source: NFR6
  - id: BR9.1
    statement: web và admin lấy token thiết kế từ một gói dùng chung.
    category: policy
    applies_to: DesignToken
    trigger: Cấu hình giao diện
    logic: Breakpoint xs 0, sm 480, md 768, lg 1024, xl 1280; nền trung tính và font của template, thêm màu nhấn xanh dương ở vai trò accent và vòng focus [Q5]; mọi màu có giá trị sáng và tối.
    violation: Giá trị trùng lặp ngoài gói token phải được gỡ.
    source: FR1.3, FR1.4
  - id: BR9.2
    statement: Mọi cặp màu trong gói token đạt tương phản bắt buộc ở cả sáng và tối.
    category: validation
    applies_to: DesignToken
    trigger: Test gói token
    logic: Chữ thường ≥ 4.5 trên 1; chữ lớn, thành phần giao diện và vòng focus ≥ 3 trên 1.
    violation: Test thất bại.
    source: NFR8
  - id: BR9.3
    statement: Trang chủ của U1 không tràn ngang ở các breakpoint đã chốt.
    category: validation
    applies_to: web
    trigger: Kiểm thử giao diện
    logic: Ở chiều rộng 360 px và mỗi breakpoint, trang chủ không có thanh cuộn ngang và không cắt nội dung.
    violation: E2E thất bại.
    source: FR1.4
  - id: BR10.1
    statement: Header bảo mật của public được đặt tại một chỗ cấu hình trong web và api.
    category: policy
    applies_to: web, api
    trigger: Mọi phản hồi public
    logic: Cơ chế áp danh sách header cho mọi phản hồi; U1 áp `X-Content-Type-Options` và `Referrer-Policy`, danh sách đầy đủ do NFR Design chốt.
    violation: Test header thất bại.
    source: NFR6
  - id: BR11.1
    statement: Điểm mở rộng làm mới cache mặc định không làm gì và không bao giờ làm hỏng thao tác lưu.
    category: policy
    applies_to: RevalidationRequest
    trigger: Gọi IRevalidationNotifier trước khi U3 gắn bản gọi thật
    logic: Nhận yêu cầu, ghi log mức debug, trả thành công.
    violation: Unit ghi nội dung bị phụ thuộc U3.
    source: FR8.1
```

## Ánh xạ lỗi của khung (BR2.1)

| Tình huống | Status | code |
|---|---|---|
| Thân hoặc tham số không đọc được (ví dụ JSON hỏng) | 400 | `bad_request` |
| Chưa xác thực, endpoint không có mã riêng | 401 | `unauthenticated` |
| Không được phép, endpoint không có mã riêng | 403 | `forbidden` |
| Route không khớp | 404 | `not_found` |
| Sai phương thức | 405 | `method_not_allowed` |
| Thân request quá lớn (file dùng `file_too_large`) | 413 | `request_too_large` |
| Sai kiểu nội dung | 415 | `unsupported_media_type` |
| Vượt giới hạn tần suất | 429 | `rate_limited` |
| Status 4xx khác chưa liệt kê | giữ nguyên | `bad_request` |
| Ngoại lệ không xử lý, hoặc status 5xx khác | giữ nguyên (ngoại lệ: 500) | `internal_error` |

`bad_request`, `unauthenticated`, `forbidden`, `method_not_allowed` và `request_too_large` là mã U1 thêm vào C10 (thay đổi cộng thêm theo quy tắc của hợp đồng; U1 là chủ C10).

## Rules summary

| Nhóm | Rule | Nội dung |
|---|---|---|
| Sức khỏe | BR1.1–BR1.3 | Liveness, readiness, health cho từng dịch vụ |
| Lỗi | BR2.1–BR2.3 | Một định dạng lỗi, không lộ nội bộ |
| Log | BR3.1–BR3.3 | Mã tương quan, không dữ liệu nhạy cảm, Seq không chặn |
| Giới hạn tần suất | BR4.1–BR4.3 | Chính sách có tên, IP tin cậy, cấu hình hợp lệ |
| Database | BR5.1–BR5.4 | User riêng, migrator, tương thích ngược, cấu hình host |
| Hạ tầng trong repo | BR6.1–BR6.3 | Không publish port, không secret, tách biệt |
| Chất lượng | BR7.1–BR7.5 | verify, coverage, ci, hợp đồng, smoke |
| Trang chủ | BR8.1–BR8.2 | Dòng trạng thái API |
| Token và bố cục | BR9.1–BR9.3 | Token chung, tương phản, không tràn ngang |
| Khác | BR10.1, BR11.1 | Header bảo mật, làm mới cache no-op |
