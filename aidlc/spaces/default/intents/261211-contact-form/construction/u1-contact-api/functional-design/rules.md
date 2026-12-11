# Rules – u1-contact-api

Đầu vào: `requirements.md` (FR2, FR3, NFR1, NFR7), `stories.md`, `contract-summary.md` (C1, C3–C7), `entities.md` (cùng thư mục) và [Q1]–[Q4] trong `functional-design-questions.md`.

```yaml
rules:
  - id: BR1.1
    statement: Khi cờ FEATURE_CONTACT tắt, endpoint công khai trả 404 trước mọi kiểm tra khác và không tăng bộ đếm.
    category: policy
    applies_to: POST /api/public/contact
    trigger: mọi yêu cầu tới endpoint
    logic: IF cờ tắt THEN trả 404 not_found, bỏ qua mọi bước sau.
    violation: không áp dụng (đây là cách từ chối)
    source: FR2.7
  - id: BR1.2
    statement: Body lớn hơn 32 KB bị từ chối trước bộ đếm tần suất; không lưu gì.
    category: validation
    applies_to: POST /api/public/contact
    trigger: sau BR1.1
    logic: IF kích thước body > 32 KB THEN trả 413 request_too_large. 5000 ký tự tiếng Việt có dấu cộng token Turnstile 2048 ký tự vẫn dưới giới hạn.
    violation: 413, không tăng bộ đếm
    source: FR2.1a
  - id: BR1.3
    statement: JSON sai định dạng bị từ chối trước bộ đếm tần suất; không lưu gì.
    category: validation
    applies_to: POST /api/public/contact
    trigger: sau BR1.2
    logic: IF body không phải JSON hợp lệ THEN trả 400 bad_request. JSON hợp lệ nhưng sai hình dạng hoặc kiểu trường (thiếu trường bắt buộc, trường không phải chuỗi) được coi là lỗi hợp lệ và trả 422 validation_failed ở BR4.1, sau bộ đếm.
    violation: 400, không tăng bộ đếm
    source: FR2.1a
  - id: BR2.1
    statement: Chỉ dùng IP tin cậy lấy từ header CF-Connecting-IP khi cấu hình bật; không có IP tin cậy thì từ chối và không dùng chung một bộ đếm.
    category: policy
    applies_to: POST /api/public/contact
    trigger: yêu cầu vượt BR1.3
    logic: Dùng cơ chế IP tin cậy sẵn có của API (ClientAddress với danh sách proxy tin cậy): header CF-Connecting-IP chỉ được tin khi kết nối đến từ một proxy tin cậy. IF header được tin AND là một địa chỉ IP phân tích được THEN IP là khóa của bộ đếm (IPv6 được gộp theo tiền tố /64); ELSE trả 400 untrusted_client. Ở test, nguồn IP là một header giả lập cấu hình được, cũng đi qua điều kiện proxy tin cậy.
    violation: 400 untrusted_client
    source: FR2.4
  - id: BR2.2
    statement: Mỗi IP được tối đa 3 yêu cầu mỗi cửa sổ cố định 1 giờ; mọi yêu cầu vượt BR1.3 đều được tính, kể cả yêu cầu sau đó bị honeypot, hợp lệ sai hoặc Turnstile từ chối.
    category: constraint
    applies_to: bộ đếm RateLimitWindow
    trigger: yêu cầu có IP tin cậy
    logic: Cửa sổ của một IP bắt đầu ở yêu cầu đầu tiên của IP đó và kéo dài 1 giờ. Thao tác kiểm tra và tăng là nguyên tử theo IP (yêu cầu đồng thời không vượt hạn mức). IF count trong cửa sổ hiện tại >= hạn mức THEN trả 429 rate_limited kèm Retry-After (số giây còn lại của cửa sổ, làm tròn lên, ít nhất 1); ELSE tăng count và tiếp tục. Cửa sổ đã hết hạn được dọn khỏi bộ nhớ. Ngoại lệ duy nhất cho việc "mọi yêu cầu đã qua BR1.3 đều được tính": yêu cầu bị từ chối vì hết chỗ gọi Turnstile (NFR5.5) được hoàn lại lượt đã đếm, vì lỗi nằm ở phía máy chủ chứ không phải người gửi.
    violation: 429
    source: FR2.4
  - id: BR2.3
    statement: Hạn mức và nguồn IP cấu hình được qua biến môi trường; mặc định production đúng 3 yêu cầu mỗi giờ và nguồn IP là CF-Connecting-IP.
    category: policy
    applies_to: cấu hình API
    trigger: khởi động API
    logic: IF môi trường E2E đặt hạn mức cao hơn hoặc nguồn IP giả lập THEN dùng giá trị đó; ELSE dùng mặc định production. Khai báo policy trong cấu hình ứng dụng. Ở môi trường production, hạn mức khác 3 hoặc nguồn IP giả lập bị từ chối khi khởi động (API không chạy với cấu hình đó), và có test chứng minh điều này (AC2.1.5).
    violation: không áp dụng
    source: FR2.4, AC2.1.5
  - id: BR2.4
    statement: Giới hạn tần suất được kiểm tra trước honeypot, nên yêu cầu honeypot vượt hạn mức nhận 429 chứ không nhận phản hồi giả thành công.
    category: policy
    applies_to: POST /api/public/contact
    trigger: thứ tự xử lý
    logic: Thứ tự cố định: BR1.1, BR1.2, BR1.3, BR2.1, BR2.2, BR3.1, BR4.1, BR5.1, BR6.1.
    violation: không áp dụng
    source: FR2.4a
  - id: BR3.1
    statement: Khi ô honeypot có giá trị, trả phản hồi giống thành công và không lưu gì, kể cả khi các ô còn lại sai định dạng.
    category: policy
    applies_to: POST /api/public/contact
    trigger: yêu cầu chưa vượt hạn mức
    logic: IF trường website có giá trị sau khi cắt khoảng trắng THEN trả 202 không nội dung, không kiểm tra hợp lệ, không gọi Turnstile, không lưu.
    violation: không áp dụng
    source: FR2.6
  - id: BR4.1
    statement: Dữ liệu gửi phải hợp lệ theo giới hạn trường; mọi lỗi trường trả cùng một lần với danh sách { field, code }.
    category: validation
    applies_to: name, email, body, turnstileToken
    trigger: sau BR3.1
    logic: Độ dài tính theo ký tự Unicode (điểm mã) ở cả trình duyệt và API. Cắt khoảng trắng hai đầu name, email, body rồi kiểm tra name 1–100 ký tự, email tối đa 254 ký tự và đúng BR4.2, body 10–5000 ký tự, turnstileToken không rỗng và tối đa 2048 ký tự. IF sai THEN 422 validation_failed.
    violation: 422 validation_failed
    source: FR2.2
  - id: BR4.2
    statement: Quy tắc email đơn giản và giống nhau ở trình duyệt và API.
    category: validation
    applies_to: email
    trigger: BR4.1
    logic: Email hợp lệ khi có đúng một dấu @, phần trước và phần sau không rỗng, phần tên miền có ít nhất một dấu chấm không ở đầu hay cuối, và không có khoảng trắng. Hợp lệ: a@b.co. Không hợp lệ: a@b, a b@c.co, @c.co. Hai bên cài đặt riêng, dùng chung bộ ca này làm test.
    violation: 422 validation_failed, trường email
    source: FR2.2, AC1.3.2
  - id: BR5.1
    statement: Token Turnstile được xác minh ở máy chủ; token thiếu, sai hoặc hết hạn bị từ chối và không lưu tin.
    category: validation
    applies_to: turnstileToken
    trigger: sau BR4.1
    logic: Gửi token tới endpoint xác minh của Cloudflare (không gửi IP người gửi, để giữ quyền riêng tư); IF Cloudflare trả lời bình thường rằng token thiếu, sai, hết hạn hoặc đã dùng THEN 403 turnstile_failed. Lỗi do khóa bí mật sai hoặc lỗi nội bộ của Cloudflare thuộc BR5.2, không thuộc quy tắc này.
    violation: 403 turnstile_failed
    source: FR2.3
  - id: BR5.2
    statement: Khi dịch vụ xác minh không trả lời trong 5 giây hoặc báo lỗi, từ chối đóng (không bỏ qua xác minh) và không lưu tin.
    category: constraint
    applies_to: lệnh gọi Turnstile
    trigger: BR5.1
    logic: IF quá thời gian chờ 5 giây OR lỗi mạng OR HTTP không phải 2xx OR Cloudflare báo khóa bí mật không hợp lệ hoặc lỗi nội bộ THEN 503 verification_unavailable. Nếu FEATURE_CONTACT bật mà thiếu khóa bí mật Turnstile thì API từ chối khởi động; khi cờ tắt thì không cần khóa.
    violation: 503 verification_unavailable
    source: FR2.3, AC1.4.5
  - id: BR6.1
    statement: Tin hợp lệ được lưu với hash IP có salt riêng và không có IP thô.
    category: constraint
    applies_to: ContactMessage
    trigger: sau BR5.1 đạt
    logic: Tạo salt ngẫu nhiên riêng cho tin; ip_hash = SHA-256(salt nối với IP chuẩn hóa), lưu dạng chuỗi thập lục phân; lưu name, email, body đã cắt khoảng trắng, ip_hash, ip_salt, received_at, read_at rỗng (tin chưa đọc). Hai tin từ cùng IP có hash khác nhau. Lưu ý: vì salt nằm cùng bản ghi, ip_hash chỉ bảo đảm không lưu IP thô, không chống dò ngược bằng cách thử mọi IP.
    violation: không áp dụng
    source: FR2.5, FR3.1
  - id: BR6.2
    statement: Lỗi lưu trữ trả 503 và không để lại tin dở dang.
    category: constraint
    applies_to: lưu ContactMessage
    trigger: BR6.1
    logic: IF lưu thất bại THEN 503 storage_unavailable và không có bản ghi.
    violation: 503 storage_unavailable
    source: FR2.1, AC1.4.5
  - id: BR6.3
    statement: Tin lưu thành công trả HTTP 202 không nội dung và không lộ mã tin hay IP.
    category: policy
    applies_to: POST /api/public/contact
    trigger: sau BR6.1
    logic: Trả 202 không body.
    violation: không áp dụng
    source: FR2.1, [Q1] của Contract Design
  - id: BR6.4
    statement: Thay đổi schema tương thích ngược.
    category: constraint
    applies_to: migration bảng contact_messages
    trigger: tạo migration
    logic: Migration chỉ thêm bảng; image của SHA trước vẫn chạy đúng trên schema mới.
    violation: không áp dụng
    source: NFR7
  - id: BR7.1
    statement: Không ghi tên, email, nội dung hay IP vào log, audit hay Seq ở endpoint và tác vụ xóa.
    category: constraint
    applies_to: mọi log của Unit này
    trigger: mọi yêu cầu và mỗi lần chạy tác vụ
    logic: Log chỉ chứa mã kết quả, đường dẫn, thời gian và số tin đã xóa; lỗi phân tích body không bao giờ kèm đoạn nội dung của body.
    violation: không áp dụng
    source: NFR1
  - id: BR8.1
    statement: Mã lỗi mới của Unit có trong danh sách mã lỗi chung, OpenAPI và client sinh ra, và các mã có sẵn được dùng lại.
    category: constraint
    applies_to: hợp đồng API
    trigger: sinh lại hợp đồng
    logic: Mã mới: untrusted_client, verification_unavailable, storage_unavailable; dùng lại: request_too_large, bad_request, validation_failed, turnstile_failed, rate_limited, not_found. Chạy scripts/update-contract.ps1.
    violation: test hợp đồng thất bại
    source: FR2.8
  - id: BR9.1
    statement: Tác vụ nền chạy cố định mỗi ngày lúc 01:00 giờ UTC+7 (18:00 UTC) và không chạy khi API khởi động; nó xóa vĩnh viễn tin quá 6 tháng lịch.
    category: policy
    applies_to: ContactMessage
    trigger: đồng hồ 01:00 UTC+7
    logic: cutoff = thời điểm chạy (UTC) trừ 6 tháng lịch (nếu ngày không tồn tại ở tháng đích thì lấy ngày cuối tháng đó); xóa mọi tin có received_at < cutoff, nên không có dải mơ hồ: tin cũ hơn cutoff luôn bị xóa và tin mới hơn cutoff luôn còn, thỏa dung sai 1 ngày của AC4.1.4. Hệ quả được chấp nhận của Q3: nếu API ngừng qua 01:00 UTC+7 thì lần chạy đó bị lỡ và tin quá hạn được xóa ở lần chạy hôm sau, trễ thêm tối đa một ngày.
    violation: không áp dụng
    source: FR3.2
  - id: BR9.2
    statement: Tác vụ xóa an toàn khi chạy lặp và khi một lần chạy lỗi.
    category: constraint
    applies_to: tác vụ nền
    trigger: mỗi lần chạy
    logic: Chạy lặp không gây thêm tác dụng; lỗi một lần được bắt và ghi nhận (chỉ mã lỗi), không dừng API, và lần chạy sau xóa đúng các tin quá hạn.
    violation: không áp dụng
    source: FR3.3
  - id: BR9.3
    statement: Tác vụ xóa chạy trong container API chỉ đọc với quyền DB hiện có.
    category: constraint
    applies_to: tác vụ nền
    trigger: triển khai
    logic: Không ghi file cục bộ, không cần quyền DB cao hơn, không publish port mới, không thêm dịch vụ.
    violation: không áp dụng
    source: FR3.2, NFR10
reverse: []
```

## Tóm tắt

| Nhóm | Quy tắc | Ý chính |
|---|---|---|
| Cổng vào | BR1.1–BR1.3 | Cờ tắt 404; body quá 32 KB 413; JSON sai 400; đều trước bộ đếm |
| Giới hạn tần suất | BR2.1–BR2.4 | CF-Connecting-IP; 3/giờ/IP trong bộ nhớ; cấu hình test; kiểm tra trước honeypot |
| Chống bot | BR3.1, BR5.1, BR5.2 | Honeypot 202 âm thầm; Turnstile 403 hoặc 503 đóng |
| Hợp lệ | BR4.1, BR4.2 | Giới hạn trường và quy tắc email |
| Lưu | BR6.1–BR6.4 | Hash IP có salt; 202; 503 lưu trữ; migration tương thích ngược |
| Cắt ngang | BR7.1, BR8.1 | Không PII trong log; mã lỗi và hợp đồng |
| Xóa | BR9.1–BR9.3 | 01:00 UTC+7 mỗi ngày, không chạy khi khởi động; 6 tháng lịch; an toàn khi lặp |

## Sources

- `requirements.md` FR2–FR3, NFR1, NFR7, NFR10; `stories.md`; `contract-summary.md`; `functional-design-questions.md` Q1–Q4.

## Assumptions & Open Questions

### Assumptions

- Việc gộp IPv6 theo /64, không gửi IP cho Cloudflare, từ chối khởi động khi cấu hình production sai hoặc thiếu khóa Turnstile là bổ sung của bước thiết kế sau review, không phải câu trả lời Q1–Q4.
- Tên trường honeypot `website` và hành vi cắt khoảng trắng của honeypot là mặc định đề xuất ở Contract Design và bước này.

### Open questions

None.
