# Unit of Work Story Map – U8 Liên hệ

Căn cứ: `unit-of-work.md`, `unit-of-work-dependency.md`, `stories.md`, `mockups.md`, `interaction-spec.md`. Mỗi Unit nêu trên một hàng sẽ truy toàn bộ tiêu chí chấp nhận của hàng đó trong Functional Design, nên chỉ nêu Unit nào làm một phần của câu chuyện.

## Bảng story → Unit

| Story | Unit | Directory |
|---|---|---|
| US1.1 | U3 | u3-contact-page |
| US1.2 | U1; U3 | u1-contact-api; u3-contact-page |
| US1.3 | U1; U3 | u1-contact-api; u3-contact-page |
| US1.4 | U1; U3 | u1-contact-api; u3-contact-page |
| US2.1 | U1 | u1-contact-api |
| US2.2 | U1; U3 | u1-contact-api; u3-contact-page |
| US2.3 | U1 | u1-contact-api |
| US2.4 | U1 | u1-contact-api |
| US3.1 | U2 | u2-admin-inbox |
| US3.2 | U2 | u2-admin-inbox |
| US3.3 | U2 | u2-admin-inbox |
| US3.4 | U2 | u2-admin-inbox |
| US4.1 | U1 | u1-contact-api |

## Câu chuyện nằm ở nhiều Unit

- US1.2, US1.3, US1.4, US2.2: U1 làm phần máy chủ (kiểm tra, lưu, phản hồi, honeypot), U3 làm phần trang (form, thông báo, ô ẩn).
- US2.1 chỉ ở U1 vì giới hạn tần suất là hành vi của máy chủ; U3 chỉ hiện thông báo 429 theo US1.4.

## Thứ tự thực hiện bên trong từng Unit

Chỉ là thứ tự việc trong nội bộ mỗi Unit; thứ tự giữa các Unit thuộc Delivery Planning.

- U1: thực thể và migration, rồi hash và lưu, rồi endpoint cùng thứ tự xử lý chống lạm dụng, rồi tác vụ xóa, rồi hợp đồng và mã lỗi.
- U2: endpoint admin, rồi bố cục hai khung và danh sách, rồi chi tiết và đánh dấu, rồi xóa và trạng thái, rồi huy hiệu và bố cục hai bước dưới 1024 px.
- U3: form và kiểm tra hợp lệ, rồi Turnstile, rồi thông báo và trạng thái lỗi, rồi lối vào, cờ, sitemap, CSP.

## Màn hình, điều khiển và lệnh của mockup

| Mục của mockup | Unit |
|---|---|
| Lối vào (mục Liên hệ, nút "Liên hệ với tôi") | U3 |
| P7 Trang Liên hệ (`ContactForm`, `TurnstileField`, honeypot, toast, ghi chú quyền riêng tư) | U3 |
| Khung admin: mục Tin nhắn và `UnreadBadge` | U2 |
| A4 Tin nhắn (`MessageList`, `MessageDetail`, `DeleteMessageDialog`, hai bố cục theo 1024 px) | U2 |
| Toast lỗi và thành công ở admin | U2 |
| Endpoint công khai `POST /api/public/contact` | U1 |
| Endpoint admin của inbox | U2 |
| Cấu hình môi trường test (E2E, Lighthouse): khóa Turnstile test, nguồn IP, hạn mức, `PROXY_PUBLIC_API`, biến site key của web | U3 (U1 làm các thiết lập cấu hình được ở máy chủ) |
| Dữ liệu tin mẫu cho E2E của màn Tin nhắn | U2 |
| Liên kết tới `/privacy` dưới form | U3 |
| Tác vụ nền xóa sau 6 tháng | U1 |

## Reached through

Reached through: mọi câu chuyện có Unit kiểu `ui` hoặc `service` đều đã có Unit dựng màn hình hoặc endpoint của nó (U3 cho trang công khai, U2 cho màn Tin nhắn, U1 cho endpoint công khai và tác vụ nền).

## Kiểm tra phủ

- Mọi story US1.1–US4.1 được gán ít nhất một Unit.
- Mỗi Unit có ít nhất một hàng: U1 (US1.2–US1.4, US2.1–US2.4, US4.1), U2 (US3.1–US3.4), U3 (US1.1–US1.4, US2.2).

## Assumptions & Open Questions

None.
