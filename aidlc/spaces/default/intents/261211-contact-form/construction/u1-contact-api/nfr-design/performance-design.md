# Performance Design – u1-contact-api

Đầu vào: `performance-requirements.md`, `scalability-requirements.md`, `rules.md`, `functional-spec.md`. Ở mức kiến trúc, không có mã.

## Ngân sách thời gian cho một yêu cầu hợp lệ (phần API, không tính Cloudflare)

| Bước | Ngân sách | Ghi chú |
|---|---|---|
| Cờ, kích thước body, phân tích JSON (BR1.x) | < 5 ms | Chỉ trong bộ nhớ |
| Xác định IP và kiểm tra, tăng bộ đếm (BR2.x) | < 1 ms | O(1) theo khóa IP (NFR5.3) |
| Honeypot, kiểm tra hợp lệ (BR3.1, BR4.x) | < 5 ms | Chỉ trong bộ nhớ |
| Lệnh gọi Turnstile (BR5.x) | ngoài ngân sách; tối đa 5 giây | Giả lập trả ngay trong test (NFR5.1) |
| Ghi một dòng vào cơ sở dữ liệu (BR6.x) | < 50 ms | Một lệnh ghi, kết nối từ nhóm kết nối có sẵn |

Tổng phần API thấp hơn nhiều so với mục tiêu p95 dưới 200 ms (NFR5.1).

## Quyết định

- **Từ chối sớm rẻ (NFR5.2):** các nhánh từ chối trước Turnstile không gọi dịch vụ ngoài và không chạm cơ sở dữ liệu; thứ tự xử lý theo FR2.4a làm cho chi phí của yêu cầu lạm dụng thấp nhất.
- **Không bộ nhớ đệm:** endpoint chỉ ghi, không có dữ liệu đọc lặp lại nên không cần cache.
- **Nhóm kết nối:** dùng nhóm kết nối cơ sở dữ liệu và `HttpClient` dùng chung (nhà máy HttpClient) có sẵn; không tạo kết nối mới cho mỗi yêu cầu.
- **Không xử lý bất đồng bộ nền:** yêu cầu được xử lý và lưu ngay trong chính yêu cầu (người gửi cần biết kết quả); không dùng hàng đợi.
- **Cổng giới hạn:** bộ đếm theo IP có chi phí O(1) (NFR5.3) và trần đồng thời Turnstile (xem `scalability-design.md`).

## Sources

- `performance-requirements.md` NFR5.1–NFR5.3; `scalability-requirements.md`.

## Assumptions & Open Questions

### Assumptions

- Các ngân sách theo bước là mục tiêu thiết kế để đạt NFR5.1, không phải yêu cầu riêng; đo ở mức tổng như NFR5.1.

### Open questions

None.
