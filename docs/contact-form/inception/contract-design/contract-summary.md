# Contract Summary – U8 Liên hệ

Đầu vào: `unit-of-work.md` và `unit-of-work-dependency.md` (u1-contact-api, u2-admin-inbox, u3-contact-page), `requirements.md` (FR2–FR4, NFR1–NFR3, NFR7), `stories.md`, hợp đồng đã duyệt của chương trình lớn (`docs/inception/contract-design/contract-summary.md`: C2, C7, C10, C14) và [Q1]–[Q3] trong `contract-design-questions.md`. Tài liệu này làm chặt các hợp đồng đó cho U8 và thay thế chúng khi lệch. Chi tiết từng trường (kiểu, ràng buộc) thuộc Functional Design của từng Unit; ở đây pin hình dạng ở mức hợp đồng.

## Quy ước chung

- **Cùng nguồn gốc cho từng ứng dụng:** host public chuyển `/api/public/*` tới API; host admin chuyển `/api/admin/*` tới API; không cần CORS. Ở E2E và Lighthouse, web bật proxy công khai (`PROXY_PUBLIC_API`) để `POST /api/public/contact` tới được API.
- **Không đánh số phiên bản trên đường dẫn:** hợp đồng đổi cùng commit với client sinh lại từ OpenAPI (`scripts/update-contract.ps1`); file sinh ra không sửa tay.
- **Lỗi chuẩn:** mọi lỗi là `application/problem+json` theo RFC 9457 (hợp đồng C4 bên dưới kế thừa C10 cũ).
- **Phiên admin và chống CSRF:** cookie phiên `HttpOnly`, `Secure`, `SameSite=Strict`; thao tác ghi (POST, DELETE) gửi kèm header `X-Portfolio-Admin: 1` và `Origin` bằng origin của admin, do `AdminRequestFilter` kiểm tra (theo mã hiện có, không phải `X-Requested-With`).
- **Mã lỗi dùng lại:** dùng đúng mã đã có trong `ErrorCodes`: `request_too_large` (413), `bad_request` (400), `unauthenticated` và `session_expired` (401), `validation_failed`, `turnstile_failed`, `rate_limited`, `not_found`; chỉ thêm mã mới khi chưa có mã tương đương (C4).
- **Cờ tính năng:** khi `FEATURE_CONTACT` tắt, mọi endpoint công khai của liên hệ trả 404 `not_found`.

## Bảng hợp đồng

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|
| C1 | u1-contact-api | u3-contact-page; External: trình duyệt người xem | REST/HTTP, OpenAPI | u1 |
| C2 | u2-admin-inbox | External: AdminApp trong trình duyệt | REST/HTTP, OpenAPI | u2 |
| C3 | u1-contact-api | u2-admin-inbox | Shared schema (thực thể và bảng `ContactMessage`) | u1 |
| C4 | u1-contact-api | u3; AdminApp (u2) | Shared schema (mã lỗi mới) | u1 |
| C5 | External: Cloudflare Turnstile | u1-contact-api | REST/HTTP (client phía API) | u1 |
| C6 | u1-contact-api (cấu hình) | u3-contact-page (môi trường test) | Biến môi trường (shared schema) | u1 |
| C7 | u1-contact-api (tác vụ nền) | Cơ sở dữ liệu `ContactMessage` | Tác vụ nền trong tiến trình | u1 |

## C1 – Gửi tin nhắn liên hệ (u1 → u3, trình duyệt)

```yaml
openapi: 3.1.0
paths:
  /api/public/contact:
    post:
      summary: Gửi tin nhắn liên hệ
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [name, email, body, turnstileToken]
              properties:
                name: { type: string, minLength: 1, maxLength: 100 }
                email: { type: string, maxLength: 254 }
                body: { type: string, minLength: 10, maxLength: 5000 }
                turnstileToken: { type: string, maxLength: 2048 }
                website: { type: string, description: Ô honeypot; người thật luôn để trống }
      responses:
        "202": { description: Đã nhận; không có nội dung phản hồi, cũng dùng khi tin bị honeypot loại âm thầm }
        "400": { description: JSON sai định dạng (code bad_request, mã có sẵn) hoặc yêu cầu không có IP tin cậy (code untrusted_client), content: { application/problem+json: {} } }
        "403": { description: Xác minh bot thất bại, code turnstile_failed }
        "404": { description: Cờ FEATURE_CONTACT tắt, code not_found }
        "413": { description: Body lớn hơn 32 KB, code request_too_large (mã có sẵn) }
        "422": { description: Lỗi hợp lệ theo trường, code validation_failed, errors là danh sách { field, code } }
        "429": { description: Vượt 3 yêu cầu mỗi giờ mỗi IP, code rate_limited, headers: { Retry-After: { schema: { type: integer } } } }
        "503": { description: Dịch vụ xác minh không khả dụng (code verification_unavailable) hoặc lỗi lưu trữ (code storage_unavailable) }
```

- **Thứ tự xử lý (FR2.4a):** cờ tính năng, rồi giới hạn body và JSON, rồi giới hạn tần suất, rồi honeypot, rồi kiểm tra hợp lệ, rồi Turnstile, rồi lưu; lớp từ chối trước quyết định mã phản hồi.
- **Cơ chế bảo đảm thứ tự (ràng buộc cho Functional Design):** vì middleware giới hạn tần suất hiện có chạy trước mã của endpoint, endpoint liên hệ không dùng `RequireRateLimiting` gắn vào route; thay vào đó (1) chỉ ánh xạ route khi cờ bật để cờ tắt trả 404 trước mọi bộ đếm, (2) giới hạn kích thước body đặt ở cấp endpoint để 413 xảy ra trước bộ đếm, và (3) handler gọi bộ giới hạn tần suất (partitioned limiter theo IP) sau khi đọc và phân tích JSON thành công. Hệ quả: yêu cầu 413 hoặc JSON sai không tính vào hạn mức. Test bắt buộc: cờ tắt, body quá lớn và JSON sai đều không làm tăng bộ đếm; yêu cầu thứ 4 hợp lệ trong một giờ nhận 429.
- **Phản hồi thành công [Q1]:** HTTP 202 không có nội dung, không lộ mã tin cho người gửi.
- **Quy tắc email:** đúng một dấu `@`, hai phần không rỗng, tên miền có ít nhất một dấu chấm, không có khoảng trắng, tối đa 254 ký tự; cùng một quy tắc ở trình duyệt và API.
- **Thất bại:** trang giữ nguyên nội dung và hiện thông báo; mã không nhận diện riêng hiện thông báo lỗi tạm thời chung; mọi lần gửi lỗi sau khi gọi API làm mới Turnstile (token dùng một lần).
- **Riêng tư:** API không bao giờ lưu IP thô, không trả lại IP; log không chứa tên, email, nội dung hay IP.
- **Không chống trùng phía máy chủ:** gửi lại có thể tạo tin thứ hai (chấp nhận, FR1.4).

## C2 – Inbox của admin (u2 → AdminApp)

```yaml
openapi: 3.1.0
paths:
  /api/admin/messages:
    get:
      summary: Danh sách tin, mới nhất trước, 20 tin mỗi trang
      parameters:
        - { name: page, in: query, schema: { type: integer, minimum: 1, default: 1 } }
      responses:
        "200": { description: "{ items: [{ id, name, excerpt (tối đa 120 ký tự), receivedAt, read }], page, pageSize: 20, total }" }
        "401": { description: Không có phiên, code unauthenticated hoặc session_expired }
        "422": { description: page không phải số nguyên từ 1 trở lên, code validation_failed }
        "503": { description: Lỗi lưu trữ, code storage_unavailable }
  /api/admin/messages/unread-count:
    get:
      summary: Số tin chưa đọc cho huy hiệu ở thanh bên
      responses:
        "200": { description: "{ count }" }
        "401": { description: Không có phiên, code unauthenticated hoặc session_expired }
  /api/admin/messages/{id}:
    parameters:
      - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
    get:
      summary: Chi tiết một tin
      responses:
        "401": { description: Không có phiên }
        "200": { description: "{ id, name, email, body, receivedAt, read }" }
        "404": { description: Không có tin, code not_found }
    delete:
      summary: Xóa vĩnh viễn một tin
      responses:
        "204": { description: Đã xóa }
        "404": { description: Không có tin, code not_found }
  /api/admin/messages/{id}/read:
    post:
      summary: Đánh dấu đã đọc
      responses:
        "204": { description: OK }
        "404": { description: Không có tin, code not_found }
  /api/admin/messages/{id}/unread:
    post:
      summary: Đánh dấu chưa đọc
      responses:
        "204": { description: OK }
        "404": { description: Không có tin, code not_found }
```

- **Xác thực:** mọi endpoint dùng chính sách `RequireAdmin`; không có phiên thì `401` (`unauthenticated` hoặc `session_expired`); thao tác ghi (POST, DELETE) cần header `X-Portfolio-Admin: 1` và `Origin` của admin, nếu thiếu thì bị từ chối như các endpoint admin hiện có, và qua giới hạn body 4 KB của nhóm admin; mọi thao tác theo `{id}` cũng trả `401` khi không có phiên và `503 storage_unavailable` khi lỗi lưu trữ.
- **Phân trang [Q2]:** theo số trang, kích thước cố định 20; `total` là tổng số tin; trang vượt quá cuối trả danh sách rỗng.
- **Huy hiệu [Q3]:** endpoint riêng, nhẹ, không tải danh sách; trang cập nhật huy hiệu khi mở màn Tin nhắn hoặc đổi trạng thái đọc.
- **Đã đọc:** mở một tin chưa đọc thì client gọi `.../read`; GET chi tiết không tự đổi trạng thái.
- **Nội dung:** `name`, `email`, `body` là chuỗi thuần; client hiển thị như chữ thuần (FR4.5); `excerpt` do máy chủ cắt từ `body`, chỉ dùng cho danh sách.
- **Xóa:** xóa vĩnh viễn; xóa hai lần trả `404 not_found`.
- **Suy giảm:** lỗi lưu trữ trả `503 storage_unavailable`; client hiện toast lỗi không tự ẩn và cho thử lại.

## C3 – Thực thể `ContactMessage` (u1 → u2, shared schema)

```yaml
shared-schema:
  name: ContactMessage
  owner: u1-contact-api
  table: contact_messages
  fields:
    id: Guid v7
    name: chuỗi 1–100 ký tự
    email: chuỗi tối đa 254 ký tự
    body: chuỗi 10–5000 ký tự
    ip_hash: SHA-256 của IP kèm salt riêng của tin
    ip_salt: salt ngẫu nhiên riêng của từng tin (bổ sung so với component Contact đã duyệt chỉ có ipHash; theo câu trả lời Q3 của Requirements Analysis, nên thêm thuộc tính này)
    received_at: thời điểm nhận (UTC)
    read_at: thời điểm đánh dấu đã đọc, null nếu chưa đọc
    created_at, updated_at: do interceptor EF Core thiết lập
  rules:
    - không có cột nào chứa IP thô
    - migration tương thích ngược (image của SHA trước vẫn chạy trên schema mới)
    - xóa là xóa vật lý (không xóa mềm)
```

- u1 tạo bảng và migration; u2 chỉ đọc, đổi `read_at` và xóa bản ghi, không đổi schema.

## C4 – Mã lỗi mới (shared schema, mở rộng C10)

```yaml
shared-schema:
  name: ProblemDetails
  media_type: application/problem+json
  new_codes:
    - { code: untrusted_client, status: 400, owner: u1, why_new: không có mã có sẵn nào diễn tả "không xác định được IP tin cậy"; bad_request dùng cho JSON sai }
    - { code: verification_unavailable, status: 503, owner: u1, why_new: tách khỏi turnstile_failed (403) vì lỗi do dịch vụ xác minh chứ không do người gửi }
    - { code: storage_unavailable, status: 503, owner: u1, also_used_by: u2, why_new: lỗi lưu trữ có thể thử lại, khác internal_error }
  reused_codes: [request_too_large, bad_request, unauthenticated, session_expired, validation_failed, turnstile_failed, rate_limited, not_found]
```

- Mã mới khai báo trong danh sách mã lỗi chung và trong OpenAPI; thêm mã là thay đổi cộng thêm, client xử lý mã lạ như lỗi chung.
- `429` luôn có `Retry-After`.

## C5 – Cloudflare Turnstile (API → Cloudflare)

- **Cách dùng:** u1 gửi `turnstileToken` tới endpoint xác minh của Cloudflare từ máy chủ; khóa bí mật qua biến môi trường, chỉ bắt buộc khi tính năng liên hệ bật.
- **Thời gian chờ:** 5 giây.
- **Thất bại:** token sai hoặc hết hạn → `403 turnstile_failed`; Cloudflare không trả lời hoặc báo lỗi → `503 verification_unavailable`; không bỏ qua xác minh (đóng khi lỗi).

## C6 – Cấu hình cho môi trường test (u1 → u3)

```yaml
shared-schema:
  name: ContactRuntimeConfig
  owner: u1-contact-api
  settings:
    - nguồn IP tin cậy (đặt giả lập ở test)
    - hạn mức tần suất (mặc định production: 3 yêu cầu mỗi giờ mỗi IP)
    - khóa Turnstile (khóa test của Cloudflare ở test)
    - cờ FEATURE_CONTACT
```

- u3 chỉ đặt giá trị trong `docker-compose.e2e.yml` và môi trường Lighthouse; cấu hình production giữ mặc định và có test riêng chứng minh hạn mức 3/giờ.
- Web đọc khóa công khai (site key) của Turnstile qua biến môi trường của container web (u3 sở hữu).

## C7 – Tác vụ xóa sau 6 tháng (trong tiến trình)

- Tác vụ nền trong API chạy mỗi ngày, xóa vật lý mọi `ContactMessage` có `received_at` sớm hơn 6 tháng lịch so với lúc chạy (dung sai 1 ngày).
- Chạy lặp an toàn; lỗi một lần không dừng API; chỉ ghi số tin đã xóa vào log; dùng quyền DB hiện có của API.

## Quy tắc sở hữu và thay đổi hợp đồng

- Mỗi hợp đồng do Unit provider sở hữu (bảng trên); u1 và u2 cùng chạy `scripts/update-contract.ps1` khi đổi hợp đồng; nếu hai Unit làm trên hai bản sao riêng thì Unit gộp sau chạy lại script trên kết quả đã gộp.
- Thay đổi phá vỡ (đổi tên trường, đổi nghĩa mã lỗi, đổi mã HTTP) cần chủ dự án đồng ý và sửa cả client sinh ra trong cùng commit; thay đổi cộng thêm an toàn vì client bỏ qua trường lạ.
- `verify.ps1` kiểm tra hợp đồng: OpenAPI sinh lại phải khớp file đã commit.

## Open questions

| Contract | Question | Blocks |
|---|---|---|
| Không có | Không có câu hỏi mở | Không có |

## Sources

- `unit-of-work.md`, `unit-of-work-dependency.md`, `requirements.md`, `stories.md`, `contract-design-questions.md` Q1–Q3, `docs/inception/contract-design/contract-summary.md`

## Assumptions & Open Questions

### Assumptions

- Tên trường honeypot `website` và `excerpt` do máy chủ cắt từ nội dung là mặc định do bước thiết kế đề xuất, không phải câu trả lời Q1–Q3; Functional Design có thể đổi tên mà không đổi ý nghĩa.
- Mã lỗi mới và mã HTTP của chúng theo requirements (FR2.1a, FR2.3, FR2.4); tên mã là đề xuất của bước này.

### Open questions

None.
