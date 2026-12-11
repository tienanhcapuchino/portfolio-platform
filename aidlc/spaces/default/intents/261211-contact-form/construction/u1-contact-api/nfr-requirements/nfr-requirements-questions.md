# NFR Requirements – Câu hỏi (u1-contact-api)

Căn cứ: `requirements.md` (NFR1, NFR2, NFR7, NFR9, NFR10), `functional-spec.md` và `rules.md` của u1, `contract-summary.md`, codekb. Bảo mật, quyền riêng tư, migration, vận hành và thời gian chờ Turnstile 5 giây đã được chốt ở các bước trước; chỉ hỏi hai mục cần con số.

## Q1. [Hỏi người dùng] Mục tiêu thời gian phản hồi của `POST /api/public/contact`

Phần lớn thời gian là lần gọi Turnstile (tối đa 5 giây, ngoài tầm kiểm soát).

- A. Phần xử lý của API (không tính lần gọi Cloudflare) có p95 dưới 200 ms trong test; không đặt mục tiêu cho tổng thời gian
- B. Tổng thời gian có p95 dưới 3 giây ở production
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q2. [Hỏi người dùng] Mức tải mà Unit này phải chịu

Site cá nhân, một bản API trên VPS dùng chung với Odoo.

- A. Không quá 1 yêu cầu mỗi giây ở mức đỉnh, bộ đếm tần suất giữ tối đa khoảng 10 000 IP khác nhau trong một giờ; không cần mở rộng ngang
- B. Chịu được 10 yêu cầu mỗi giây ở mức đỉnh
- C. Not yet defined
- X. Other (please specify)

[Answer]: X. Tải cao hơn: 200 yêu cầu mỗi giây ở mức đỉnh

## Diễn giải của Q2 (cần xác nhận ở bước tổng kết)

200 yêu cầu mỗi giây là mức đỉnh ngắn (đợt tăng đột biến hoặc lạm dụng), không phải tải bền vững. Vì hạn mức 3 yêu cầu mỗi giờ mỗi IP, phần lớn yêu cầu ở mức này bị từ chối rất sớm (413, 400, 429, 404); chỉ tối đa 3 yêu cầu mỗi IP mỗi giờ đi tới Turnstile và cơ sở dữ liệu. Yêu cầu của Unit: ở 200 yêu cầu/giây, các endpoint khác của API vẫn đáp ứng bình thường, thời gian xử lý phần API vẫn theo Q1, và bộ nhớ của bộ đếm bị chặn trên (không tăng vô hạn theo số IP khác nhau).

## Consolidated Summary Confirmation

Does this all look correct?

- Looks correct
- Request changes

[Answer]: Looks correct
