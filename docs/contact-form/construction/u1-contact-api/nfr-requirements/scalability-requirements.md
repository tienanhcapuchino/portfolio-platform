# Scalability Requirements – u1-contact-api

Đầu vào: `nfr-requirements-questions.md` Q2 và diễn giải kèm theo, `rules.md` (BR2.2), `requirements.md` NFR5, NFR10.

| ID | Yêu cầu | Cách đo |
|---|---|---|
| NFR5.4 | Ở mức đỉnh ngắn 200 yêu cầu mỗi giây trong 30 giây tới `/api/public/contact`, kể cả khi mỗi yêu cầu đến từ một IP khác nhau (trường hợp xấu nhất, đều qua cổng tần suất): API không sập hay khởi động lại, một endpoint khác (ví dụ `/health/ready`) vẫn có p95 dưới 500 ms, và bộ nhớ của tiến trình tăng không quá 100 MB | Test tải với Turnstile giả trả lời chậm 5 giây; đo một endpoint khác song song |
| NFR5.5 | Số lệnh gọi Turnstile đồng thời trên toàn API có trần cấu hình được (mặc định 20); yêu cầu vượt trần được trả ngay 503 `verification_unavailable` thay vì xếp hàng, nên số kết nối ra ngoài và số kết nối cơ sở dữ liệu không tăng theo tải. Trần này không làm đổi kết quả của lớp từ chối trước đó. Yêu cầu bị trần từ chối được hoàn lại lượt đã đếm ở BR2.2 (người dùng thật không mất một trong 3 lượt mỗi giờ), có `outcome` riêng `turnstile_capacity`; đánh đổi được chấp nhận: kẻ tấn công dùng nhiều IP có thể làm form tạm trả 503 trong lúc tấn công, nhưng không ảnh hưởng phần còn lại của API | Test với 200 yêu cầu đồng thời: tối đa 20 lệnh gọi Turnstile cùng lúc, và bộ đếm của IP bị trần từ chối không tăng |
| NFR5.7 | Bộ đếm giới hạn tần suất có trần số khóa (mặc định 100 000, khoảng 10 MB). Cài đặt dùng cấu trúc dữ liệu có thứ tự theo thời điểm bắt đầu cửa sổ (ví dụ hàng đợi theo thứ tự thời gian) để dọn và bỏ cửa sổ sớm nhất không phải quét toàn bộ khóa. Cửa sổ hết hạn được dọn trước; chỉ khi vẫn chạm trần mới bỏ cửa sổ bắt đầu sớm nhất để nhường chỗ. Đây là đánh đổi được chấp nhận so với FR2.4: chỉ kẻ tấn công dùng hơn 100 000 IP khác nhau trong một giờ mới làm quên được bộ đếm của IP cũ, và việc này không bao giờ biến thành 429 cho IP mới | Test với 150 000 IP giả lập: bộ nhớ có trần và IP mới vẫn được phục vụ |
| NFR5.6 | Không mở rộng ngang: chỉ một bản API, bộ đếm trong bộ nhớ chấp nhận mất khi khởi động lại | Ghi trong thiết kế; không có yêu cầu thêm |
| NFR10.3 | Dữ liệu tăng theo số tin được chấp nhận (tối đa 3 tin mỗi giờ mỗi IP) và giữ tối đa 6 tháng nên bảng nhỏ; không cần phân vùng hay chỉ mục đặc biệt ngoài chỉ mục theo `received_at` cho tác vụ xóa | Xem xét ở Code Generation |

## Sources

- `nfr-requirements-questions.md` Q2; `rules.md` BR2.2.

## Assumptions & Open Questions

### Assumptions

- 200 yêu cầu mỗi giây được hiểu là mức đỉnh ngắn, không phải tải bền vững (đã xác nhận ở bước tổng kết).
- Trần 20 lệnh gọi Turnstile đồng thời, trần 100 000 khóa IP và tiêu chí đạt của NFR5.4 là đề xuất của bước này sau review, không phải câu trả lời Q1–Q2; hai trần cấu hình được.

### Open questions

None.
