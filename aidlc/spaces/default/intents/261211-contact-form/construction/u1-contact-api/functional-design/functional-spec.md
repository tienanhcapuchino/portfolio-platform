# Functional Spec – u1-contact-api

Đầu vào: `entities.md` và `rules.md` (cùng thư mục), `unit-of-work.md`, `contract-summary.md` và `stories.md`. Unit này triển khai các story US1.2, US1.3, US1.4 (phần máy chủ), US2.1, US2.2 (phần máy chủ), US2.3, US2.4 và US4.1. Phần giao diện của US1.2–US1.4 và US2.2 thuộc Unit u3-contact-page.

## Luồng 1 – Nhận một tin liên hệ

Đây là nguồn chuẩn cho thứ tự xử lý; lớp từ chối trước quyết định mã phản hồi.

1. Nhận `POST /api/public/contact`. Nếu cờ `FEATURE_CONTACT` tắt thì trả 404 `not_found` và dừng (BR1.1).
2. Nếu body lớn hơn 32 KB thì trả 413 `request_too_large` (BR1.2).
3. Nếu body không phải JSON hợp lệ thì trả 400 `bad_request` (BR1.3).
4. Xác định IP tin cậy từ `CF-Connecting-IP`; không có thì trả 400 `untrusted_client` (BR2.1).
5. Kiểm tra bộ đếm của IP; nếu đã đủ hạn mức thì trả 429 `rate_limited` kèm `Retry-After`; nếu chưa, tăng bộ đếm (BR2.2). Từ đây yêu cầu đã được tính.
6. Nếu ô `website` (honeypot) có giá trị thì trả 202 không nội dung, không lưu, không gọi Turnstile (BR3.1).
7. Cắt khoảng trắng và kiểm tra hợp lệ; nếu sai thì trả 422 `validation_failed` kèm danh sách `{ field, code }` (BR4.1, BR4.2).
8. Gửi token tới Cloudflare với thời gian chờ 5 giây. Token không đạt thì 403 `turnstile_failed` (BR5.1); không trả lời hoặc lỗi thì 503 `verification_unavailable` (BR5.2).
9. Tạo salt ngẫu nhiên, tính hash IP, lưu `ContactMessage`; lỗi lưu thì 503 `storage_unavailable` (BR6.1, BR6.2).
10. Trả 202 không nội dung (BR6.3). Ở mọi bước không ghi tên, email, nội dung hay IP vào log (BR7.1).

## Luồng 2 – Xóa tin quá hạn hằng ngày

1. Đồng hồ tới 01:00 giờ UTC+7 (18:00 UTC) mỗi ngày; không chạy khi API khởi động (BR9.1).
2. Tính cutoff bằng thời điểm hiện tại trừ 6 tháng lịch; xóa vĩnh viễn mọi tin có `received_at` sớm hơn cutoff (BR9.1).
3. Ghi log số tin đã xóa và không ghi gì khác về nội dung tin (BR7.1).
4. Nếu lần chạy lỗi thì bắt lỗi, ghi mã lỗi, API vẫn chạy; lần chạy sau xóa đúng các tin quá hạn (BR9.2).

## Vòng đời của `ContactMessage` trong Unit này

```mermaid
stateDiagram-v2
    [*] --> Stored: Luồng 1 bước 9
    Stored --> Deleted: Luồng 2 (quá 6 tháng lịch)
    Stored --> Deleted: Admin xóa (Unit u2)
    Deleted --> [*]
```

Trạng thái đã đọc/chưa đọc (`read_at`) do Unit u2 điều khiển; Unit này luôn tạo tin chưa đọc.

## Bảng mã phản hồi

| Điều kiện | HTTP | Mã | Quy tắc |
|---|---|---|---|
| Cờ tắt | 404 | `not_found` | BR1.1 |
| Body > 32 KB | 413 | `request_too_large` | BR1.2 |
| JSON sai | 400 | `bad_request` | BR1.3 |
| Không có IP tin cậy | 400 | `untrusted_client` | BR2.1 |
| Vượt hạn mức | 429 | `rate_limited` | BR2.2 |
| Honeypot có giá trị | 202 | không | BR3.1 |
| Dữ liệu sai | 422 | `validation_failed` | BR4.1 |
| Token Turnstile không đạt | 403 | `turnstile_failed` | BR5.1 |
| Turnstile không khả dụng | 503 | `verification_unavailable` | BR5.2 |
| Lỗi lưu trữ | 503 | `storage_unavailable` | BR6.2 |
| Thành công | 202 | không | BR6.3 |

## Sơ đồ quan hệ thực thể (dẫn xuất từ `entities.md`)

```mermaid
erDiagram
    ContactMessage {
        identifier id
        text name
        text email
        text body
        text ip_hash
        bytes ip_salt
        timestamp received_at
        timestamp read_at
    }
```

`RateLimitWindow` chỉ nằm trong bộ nhớ nên không có trong sơ đồ.

## Tóm tắt quy tắc (dẫn xuất từ `rules.md`)

BR1.x cổng vào; BR2.x giới hạn tần suất; BR3.1 honeypot; BR4.x hợp lệ; BR5.x Turnstile; BR6.x lưu; BR7.1 không PII trong log; BR8.1 hợp đồng; BR9.x xóa theo lịch.

## Sources

- `entities.md`, `rules.md`, `unit-of-work.md`, `contract-summary.md`, `stories.md`.

## Assumptions & Open Questions

### Assumptions

- Các giả định về tên trường honeypot `website`, cắt khoảng trắng của honeypot, gộp IPv6 theo /64 và từ chối khởi động khi cấu hình sai được ghi ở `rules.md`.

### Open questions

None.
