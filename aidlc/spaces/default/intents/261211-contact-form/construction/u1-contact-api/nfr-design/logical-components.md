# Logical Components – u1-contact-api

Đầu vào: các tài liệu NFR Design cùng thư mục, `functional-spec.md` và `rules.md`. Mô tả ở mức thành phần logic, bám bố cục Api/Application/Domain/Infrastructure hiện có.

| Thành phần | Tầng | Vai trò | Mẫu NFR áp dụng |
|---|---|---|---|
| Endpoint liên hệ công khai | Api | Nhận `POST /api/public/contact`, điều phối luồng FR2.4a, ánh xạ route theo cờ | Từ chối sớm, thứ tự xử lý |
| Bộ giải quyết IP tin cậy | Api (dùng lại) | Lấy IP từ `CF-Connecting-IP` qua proxy tin cậy, chuẩn hóa IPv6 /64 | NFR2.3 |
| Bộ đếm giới hạn tần suất | Application | Cửa sổ cố định theo IP trong bộ nhớ, nguyên tử, có trần khóa, hoàn lượt | NFR5.3, NFR5.7 |
| Cổng đồng thời Turnstile | Application | Semaphore 20 chỗ, từ chối ngay khi hết chỗ | NFR5.5 |
| Bộ xác minh Turnstile | Infrastructure (bọc bộ hiện có) | Gọi Cloudflare với thời gian chờ 5 giây, trả ba trạng thái, không gửi IP | NFR8.4, BR5.x |
| Dịch vụ lưu tin | Application | Kiểm tra hợp lệ, tạo salt và hash IP, tạo `ContactMessage` | BR4.x, BR6.1 |
| Kho tin liên hệ | Infrastructure | Ghi và xóa `ContactMessage` qua EF Core; chỉ mục theo `received_at` | BR6.x, BR9.x |
| Tác vụ xóa theo lịch | Infrastructure (dịch vụ nền) | 01:00 UTC+7 mỗi ngày, xóa theo lô, thử lại theo giờ, hủy êm | NFR8.3, NFR10.4 |
| Cấu hình liên hệ | Api/Infrastructure | Hạn mức, trần, nguồn IP, khóa Turnstile; kiểm tra cấu hình production lúc khởi động | NFR2.3, NFR1.2 |

## Miền lỗi và bán kính ảnh hưởng

| Miền | Sự cố | Ảnh hưởng | Cô lập |
|---|---|---|---|
| Cloudflare Turnstile | Chậm hoặc ngừng | Chỉ endpoint liên hệ trả 503 | Trần đồng thời, thời gian chờ 5 giây |
| PostgreSQL | Lỗi ghi | Endpoint liên hệ trả 503; phần còn lại của API theo trạng thái DB chung | Một lệnh ghi nguyên tử |
| Bộ nhớ bộ đếm | Đầy trần | Cửa sổ cũ nhất bị bỏ; không từ chối IP mới | Trần 100 000 khóa |
| Tác vụ xóa | Lỗi | Tin quá hạn tồn tại thêm; API không ảnh hưởng | Bắt lỗi, thử lại, chạy ngày sau |

Tài nguyên dùng chung: container API, kết nối cơ sở dữ liệu, `HttpClient`, bộ ghi log. Không thêm dịch vụ hay port mới.

## Sources

- `functional-spec.md`, `rules.md`, các tài liệu NFR Design.

## Assumptions & Open Questions

### Assumptions

- Tên các thành phần là tên logic để Code Generation ánh xạ vào mã; có thể gộp hoặc tách nếu giữ nguyên trách nhiệm.

### Open questions

None.
