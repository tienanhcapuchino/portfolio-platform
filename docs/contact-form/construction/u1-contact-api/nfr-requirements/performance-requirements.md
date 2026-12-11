# Performance Requirements – u1-contact-api

Đầu vào: `requirements.md` (NFR5), `functional-spec.md`, `rules.md`, `nfr-requirements-questions.md` Q1–Q2 và codekb. Phần Lighthouse và dung lượng bundle của NFR5 thuộc Unit `u3-contact-page`.

| ID | Yêu cầu | Cách đo |
|---|---|---|
| NFR5.1 | Thời gian xử lý của `POST /api/public/contact` ở phía API (không tính lần gọi Cloudflare Turnstile) có p95 dưới 200 ms trong test, với Turnstile được giả lập trả lời ngay | Ít nhất 200 yêu cầu hợp lệ, mức đồng thời 10, máy chủ test chạy trong tiến trình cùng cơ sở dữ liệu Testcontainers; đo từ lúc nhận đến lúc trả phản hồi ở phía máy chủ; không đặt mục tiêu cho tổng thời gian vì phụ thuộc Cloudflare (tối đa 5 giây, BR5.2) |
| NFR5.2 | Yêu cầu bị từ chối sớm (BR1.1 tới BR2.2: cờ tắt, body quá lớn, JSON sai, không có IP tin cậy, vượt hạn mức) được trả lời mà không gọi Turnstile và không chạm cơ sở dữ liệu, nên rẻ hơn nhiều so với yêu cầu đi hết luồng | Test cho thấy ở các nhánh từ chối này không có lệnh gọi Turnstile và không có lệnh ghi |
| NFR5.3 | Cổng giới hạn tần suất có chi phí O(1) cho mỗi yêu cầu | Thiết kế bộ đếm theo khóa IP trong bộ nhớ (BR2.2) |

## Sources

- `requirements.md` NFR5; `nfr-requirements-questions.md` Q1.

## Assumptions & Open Questions

### Assumptions

- Ngưỡng 200 ms áp cho môi trường test, không phải cam kết ở production.

### Open questions

None.
