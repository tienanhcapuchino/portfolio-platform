# Functional Spec – u3-contact-page

Căn cứ: `unit-of-work.md` (U3), `unit-of-work-story-map.md`, `stories.md`, `requirements.md` (FR1, NFR3–NFR5, NFR9), `contract-summary.md` (C1, C6), `mockups.md` (P7), `interaction-spec.md`, `functional-design-questions.md` (Q1 = A, Q2 = B). Unit này triển khai US1.1 và phần trang của US1.2, US1.3, US1.4, US2.2.

Unit không có thực thể hay quy tắc phía máy chủ: dữ liệu và quy tắc nhận tin thuộc `u1-contact-api`. Chi tiết thành phần giao diện ở `frontend-components.md`.

## 1. Khi nào tính năng được coi là bật

| `FEATURE_CONTACT` | Site key Turnstile của web | Kết quả trên web |
|---|---|---|
| tắt | bất kỳ | tắt |
| bật | trống, hoặc có ký tự ngoài `0-9 A-Z a-z _ -` | tắt, và ghi một lỗi vào log khi web khởi động (nêu tên biến, không in giá trị) (Q1) |
| bật | hợp lệ | bật |

Một giá trị "bật" duy nhất này quyết định mọi thứ dưới đây, để không có chỗ nào lệch nhau:

| | Bật | Tắt |
|---|---|---|
| `/{locale}/contact` | trang P7, cho phép lập chỉ mục | 404 |
| Mục Liên hệ trên dock | hiện | ẩn |
| Nút "Liên hệ với tôi" ở trang chủ và trang CV | hiện | ẩn |
| Sitemap | có `/contact` cho cả vi và en | không có |
| CSP của web | thêm `https://challenges.cloudflare.com` vào `script-src` và `frame-src` | như hiện nay |

CSP được thêm cho mọi trang khi bật, không chỉ `/contact`: người xem chuyển trang phía trình duyệt vẫn giữ CSP của tài liệu đầu tiên. Không thêm nguồn nào khác (`connect-src`, `style-src` giữ nguyên).

API đọc cờ riêng của nó (`u1-contact-api`). Trường hợp web tắt vì thiếu site key trong khi API bật là chấp nhận được: không có đường vào form, và API vẫn tự bảo vệ.

## 2. Luồng gửi tin

1. Trang được dựng ở máy chủ: tiêu đề, mô tả, form ba ô trống, chỗ giữ sẵn cho widget, nút Gửi, ghi chú quyền riêng tư. Nút Gửi bị vô hiệu cho tới khi trang sẵn sàng tương tác, để form không bao giờ được gửi kiểu mặc định của trình duyệt (dữ liệu lọt lên URL). Không có JavaScript thì hiện một dòng báo form cần JavaScript.
2. Khi sẵn sàng, focus vào ô Tên. Chưa có yêu cầu nào tới Cloudflare.
3. Lần đầu giá trị của một ô thay đổi (gõ, dán, trình duyệt tự điền), script Turnstile được tải và widget được dựng vào chỗ đã giữ (Q2). Chỉ nhận focus thì không tải, vì ô Tên được focus ngay khi mở trang.
4. Người xem bấm Gửi (hoặc Enter ở ô một dòng).
5. Trình duyệt kiểm tra ba ô theo quy tắc ở mục 3. Có lỗi: hiện lỗi dưới từng ô, focus ô lỗi đầu tiên, không gọi API, dừng.
6. Chưa có token: toast lỗi "chưa xác minh xong", không gọi API, nội dung giữ nguyên; nếu widget đã hỏng thì tải lại script, dựng lại widget. Dừng.
7. Chuyển sang trạng thái đang gửi: nút vô hiệu, nhãn "Đang gửi…", các lần bấm tiếp bị bỏ qua.
8. Gọi `POST /api/public/contact` (cùng nguồn gốc) với `name`, `email`, `body`, `turnstileToken`, `website`, qua kiểu dữ liệu của client sinh từ hợp đồng. Quá 20 giây không có phản hồi thì hủy và coi như mất mạng.
9. Xử lý kết quả theo bảng dưới, rồi trở về trạng thái sẵn sàng.

| Kết quả | Trang làm gì |
|---|---|
| 202 | Toast cảm ơn, xóa ba ô, focus ô Tên, làm mới Turnstile |
| 422 có lỗi cho `name`, `email` hoặc `body` | Lỗi hiện dưới đúng ô, focus ô lỗi đầu tiên, giữ nội dung, làm mới Turnstile |
| 422 chỉ có lỗi cho trường khác, hoặc không đọc được danh sách lỗi | Toast lỗi tạm thời chung |
| 429 | Toast "gửi quá nhiều lần", kèm số phút phải chờ nếu có `Retry-After` (làm tròn lên) |
| 400, 403, 404, 413, 500, 503, mã lạ | Toast lỗi tạm thời chung |
| Mất mạng, quá thời gian | Toast lỗi tạm thời chung |

Mọi nhánh không thành công đều giữ nguyên nội dung và làm mới Turnstile (token chỉ dùng một lần). Mã thành công là 202 theo hợp đồng C1; chỗ ghi "201" trong `interaction-spec.md` được thay bằng 202.

## 3. Kiểm tra hợp lệ ở trình duyệt

Giống hệt `u1-contact-api`: cắt khoảng trắng hai đầu; độ dài đếm theo ký tự Unicode (code point), không theo đơn vị UTF-16.

| Ô | Quy tắc | Lỗi |
|---|---|---|
| Tên | 1–100 | `required`, `too_long` |
| Email | 1–254; đúng một `@`, hai phần không rỗng, tên miền có dấu chấm không ở đầu hay cuối, không khoảng trắng | `required`, `too_long`, `invalid_format` |
| Nội dung | 10–5000 | `required`, `too_short`, `too_long` |

Cả ba ô: ký tự điều khiển ngoài xuống dòng và tab là `invalid_format`. Mỗi ô hiện một lỗi (lỗi đầu tiên). Các ô không đặt giới hạn độ dài của trình duyệt, để nội dung dán vào không bị cắt âm thầm. Sau khi một ô đã báo lỗi, lỗi được kiểm lại khi người xem sửa ô đó và biến mất khi hợp lệ.

## 4. Trạng thái

| Form | Chuyển sang | Khi |
|---|---|---|
| chưa sẵn sàng | sẵn sàng | trang tương tác được |
| sẵn sàng | đang gửi | bấm Gửi, qua bước 5 và 6 |
| đang gửi | sẵn sàng | có kết quả bất kỳ |

| Turnstile | Chuyển sang | Khi |
|---|---|---|
| chưa tải | đang tải | giá trị một ô thay đổi lần đầu |
| đang tải | có token | widget cấp token |
| đang tải | hỏng | script không tải được, hoặc widget báo lỗi |
| có token | đang tải | token hết hạn, sau một lần gọi API không thành công, sau khi gửi thành công, hoặc đổi sáng/tối |
| hỏng | đang tải | bấm Gửi |

Khi chuyển sang "hỏng", hiện toast lỗi "không tải được phần xác minh".

## 5. Cấu hình và đường đi

| Nơi | Cấu hình |
|---|---|
| Production | Container web nhận thêm `TURNSTILE_SITE_KEY` (cùng biến mà admin đang dùng). Tunnel đưa `/api/public/*` thẳng tới API (không đổi). `FEATURE_CONTACT` vẫn mặc định `false` trong Compose; chủ site bật trong `.env` khi triển khai U8. |
| E2E và Lighthouse | `docker-compose.e2e.yml`: `FEATURE_CONTACT=true`, khóa thử Turnstile cho web và API, nguồn IP tin cậy và hạn mức nâng cao theo các thiết lập của U1; `PROXY_PUBLIC_API` đã bật sẵn. Giá trị cụ thể chốt ở NFR Design. |
| Không đổi | Không publish port; không dịch vụ mới. |

Site key được đọc lúc chạy ở máy chủ web và truyền xuống trang, không đóng vào bundle khi build (cùng một ảnh dùng cho mọi môi trường).

## 6. Quyền riêng tư và log

- Trang không dùng cookie, localStorage hay analytics của riêng nó cho form; nội dung đã gõ mất khi rời trang hoặc đổi ngôn ngữ.
- Không ghi tên, email, nội dung hay token vào console hay log của web.
- Trang `/privacy` là nội dung do chủ site soạn trong DB. Trước khi bật tính năng ở production, chủ site cần kiểm trang đó đã nói về tin nhắn liên hệ (thu gì, giữ 6 tháng).

## 7. Ngoài phạm vi

Màn admin (U2), endpoint và lưu trữ (U1), nội dung trang chính sách riêng tư, gửi email thông báo.
