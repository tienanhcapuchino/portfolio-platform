# Security Design – u1-contact-api

Đầu vào: `security-requirements.md`, `rules.md`, `contract-summary.md`.

## Phòng thủ nhiều lớp cho endpoint công khai

1. **Cổng vào (BR1.x):** cờ tính năng, giới hạn body 32 KB, JSON hợp lệ, trước mọi xử lý tốn kém.
2. **IP tin cậy (NFR2.3):** chỉ tin `CF-Connecting-IP` khi kết nối đến từ proxy tin cậy theo cơ chế `ClientAddress` hiện có; IPv6 gộp theo /64; không có IP tin cậy thì 400, không dùng chung bộ đếm.
3. **Giới hạn tần suất (NFR2.1):** 3 yêu cầu mỗi giờ mỗi IP, kiểm tra trước honeypot.
4. **Honeypot (NFR2.1):** ô `website` có giá trị thì trả 202 và không làm gì thêm.
5. **Kiểm tra hợp lệ:** làm sạch và giới hạn dữ liệu; nội dung được coi là chuỗi thuần, không diễn giải ở bất kỳ đâu trong Unit.
6. **Turnstile phía máy chủ (NFR2.1, NFR2.4):** token kiểm ở máy chủ, đóng khi lỗi; không gửi IP cho Cloudflare: lời gọi xác minh của endpoint liên hệ phải truyền `remoteIp` rỗng (bộ xác minh hiện có nhận tham số này), và có test kiểm tra không có `remoteip` trong yêu cầu gửi đi.
7. **Lưu (NFR2.2):** chỉ lưu khi mọi lớp trên đạt.

## Dữ liệu cá nhân

- **IP (NFR1.3):** `ip_hash = SHA-256(salt nối IP chuẩn hóa)` với salt ngẫu nhiên riêng cho từng tin; chỉ bảo đảm không lưu IP thô, không chống dò ngược vì salt nằm cùng bản ghi (đã được chấp nhận ở Functional Design).
- **Log (NFR1.1):** thiết kế log chỉ nhận các trường cho phép (đường dẫn, mã kết quả, `outcome`, thời gian, số tin đã xóa); không bao giờ truyền đối tượng yêu cầu hoặc body vào bộ ghi log; lỗi phân tích body không kèm đoạn nội dung.
- **Giữ dữ liệu (NFR9.1):** tác vụ xóa theo lịch; không có bản sao ở nơi khác (không bộ đệm, không hàng đợi).

## Bí mật và cấu hình

- **Khóa Turnstile bí mật (NFR1.2):** chỉ qua biến môi trường; thiếu khóa khi cờ bật thì API từ chối khởi động; không commit.
- **Cấu hình production an toàn (NFR2.3):** khi khởi động ở production, kiểm tra hạn mức bằng 3 và nguồn IP không phải giả lập; sai thì từ chối khởi động (có test).

## Sources

- `security-requirements.md`; `rules.md` BR1.x–BR9.x.

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

None.
