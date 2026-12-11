# Scalability Design – u1-contact-api

Đầu vào: `scalability-requirements.md`, `rules.md` (BR2.2), `nfr-design-questions.md`.

## Kiến trúc mở rộng

Không mở rộng ngang (NFR5.6): một bản API, trạng thái bộ đếm nằm trong bộ nhớ. Thiết kế tập trung vào việc chịu đỉnh ngắn 200 yêu cầu mỗi giây mà không ảnh hưởng phần còn lại của API (NFR5.4).

## Bộ đếm giới hạn tần suất (NFR5.7)

- Bảng băm theo khóa IP (IPv6 gộp /64) kèm hàng đợi theo thứ tự thời điểm bắt đầu cửa sổ.
- Mỗi lần truy cập: dọn các cửa sổ ở đầu hàng đợi đã quá 1 giờ (chi phí phân bổ O(1)); kiểm tra và tăng nguyên tử. Chiến lược khóa duy nhất: một khóa loại trừ lẫn nhau bao toàn bộ bảng băm và hàng đợi (các thao tác đều là O(1) trong bộ nhớ và chỉ kéo dài micro giây, đủ cho 200 yêu cầu mỗi giây); mục hàng đợi cũ do cửa sổ bị tạo lại được nhận biết bằng mã thế hệ và bỏ qua. Có test đồng thời cho tăng, hoàn lượt và bỏ cửa sổ.
- Trần mặc định 100 000 khóa (khoảng 10 MB): chạm trần thì sau khi dọn vẫn đầy thì bỏ cửa sổ ở đầu hàng đợi (sớm nhất); không bao giờ trả 429 cho IP mới.
- Ghi log mỗi giờ số khóa đang giữ và số lần bỏ sớm (NFR1.7).

## Trần đồng thời cho Turnstile (NFR5.5)

- Bộ xác minh Turnstile hiện có của API đã có trần đồng thời 20 và dùng chung với đăng nhập admin; thiết kế KHÔNG thêm một cổng thứ hai chồng lên. Thay vào đó: (1) bộ xác minh trả thêm kết quả phân biệt `Capacity` (khác `Unavailable` do lỗi hay hết giờ); (2) endpoint liên hệ có cổng riêng nhỏ hơn trần chung (mặc định 10 chỗ, cấu hình được) để một đợt tràn ở form liên hệ không bao giờ chiếm hết chỗ của đăng nhập admin (NFR5.4, NFR10.6). Yêu cầu không lấy được chỗ ngay thì trả ngay 503 `verification_unavailable`, không xếp hàng. Test cô lập: trong lúc form liên hệ bị tràn, đăng nhập admin vẫn xác minh được.
- Khi bị trần từ chối (cổng riêng hoặc kết quả `Capacity`), lượt đã đếm ở bộ đếm của IP được hoàn lại và `outcome` là `turnstile_capacity`. Ngoại lệ này được ghi ở BR2.2. Khi người gửi hủy yêu cầu giữa chừng lúc gọi Turnstile thì không hoàn lượt (coi như đã dùng).
- Hoàn lượt gắn với danh tính cửa sổ: mỗi cửa sổ có một mã thế hệ; yêu cầu giữ mã thế hệ lúc đếm, và việc hoàn chỉ có tác dụng nếu cửa sổ của IP vẫn mang đúng mã đó và đếm lớn hơn 0; nếu cửa sổ đã hết hạn, bị bỏ hay tạo lại thì không làm gì.
- Chỗ luôn được trả lại (kể cả khi lỗi hoặc hết giờ) để không rò rỉ chỗ.
- Nhờ trần này số kết nối ra ngoài tối đa 20 và số lệnh ghi cơ sở dữ liệu bị chặn bởi số yêu cầu qua được Turnstile.

## Dữ liệu (NFR10.3)

- Bảng `contact_messages` nhỏ (tối đa 3 tin mỗi giờ mỗi IP, giữ 6 tháng); chỉ mục theo `received_at` phục vụ tác vụ xóa theo lô; không phân vùng.

## Ngưỡng và đo

| Chỉ số | Ngưỡng | Hành động |
|---|---|---|
| Số khóa của bộ đếm | gần trần 100 000 | Ghi log (NFR1.7); xem xét tăng trần ở Operation |
| Số lần bỏ cửa sổ sớm | > 0 liên tục | Dấu hiệu bị tấn công nhiều IP |
| `outcome = turnstile_capacity` | tăng | Dấu hiệu quá tải hoặc tấn công |

## Sources

- `scalability-requirements.md` NFR5.4–NFR5.7, NFR10.3.

## Assumptions & Open Questions

### Assumptions

- Cổng đồng thời và trần khóa là cơ chế trong bộ nhớ của một tiến trình, phù hợp một bản API.

### Open questions

None.
