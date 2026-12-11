# NFR Design – Câu hỏi (u3-contact-page)

Căn cứ: `performance-requirements.md`, `security-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md`, các góp ý của hai lượt review trước. Không có câu hỏi mới; các điểm review được xử lý theo bản tóm tắt dưới đây.

## Consolidated Summary Confirmation

- Liên kết Chính sách riêng tư chỉ hiện khi trang `/privacy` đã tồn tại (đúng FR1.1), để không dẫn tới 404.
- Turnstile không còn đường cụt: bấm Gửi khi chưa tải thì bắt đầu tải; quá 10 giây không có kết quả thì coi là hỏng và cho thử lại; token đến muộn vẫn được nhận. Ba ô chỉ đọc khi đang gửi.
- Môi trường E2E và Lighthouse bật tính năng liên hệ với khóa thử, hạn mức nâng lên 1000; Lighthouse đo thêm `/contact` và `/vi/contact`; ảnh chuẩn E2E phải tạo lại vì dock, trang chủ và trang CV có thêm lối vào.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
