# Observability Requirements – u1-contact-api

Đầu vào: `requirements.md` (NFR1), `rules.md` (BR7.1, BR9.2), codekb (log có cấu trúc đẩy về Seq).

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR1.4 | Log có cấu trúc đã có của API được dùng lại; mỗi yêu cầu tới endpoint chỉ ghi đường dẫn, mã kết quả (mã HTTP và mã lỗi), trường `outcome` (NFR1.6) và thời gian xử lý; không ghi nội dung body, tên, email hay IP | Test log theo từng nhánh phản hồi |
| NFR1.5 | Mỗi lần chạy tác vụ xóa ghi đúng một dòng với số tin đã xóa; lỗi của lần chạy ghi mã lỗi và không kèm dữ liệu tin | Test log của tác vụ |
| NFR1.6 | Có thể đếm theo mã kết quả (202, 400, 403, 404, 413, 422, 429, 503) và theo trường `outcome` (ví dụ `stored`, `honeypot`, `rate_limited`, `turnstile_rejected`, `turnstile_unavailable`, `turnstile_capacity`, `storage_unavailable`) trong Seq để phân biệt cả honeypot (vốn trả 202 như thành công); `outcome` không chứa dữ liệu cá nhân. Không cần thêm bảng điều khiển hay hệ giám sát mới | Xem trong Seq bằng truy vấn trên các trường đã có |
| NFR1.7 | Mỗi giờ ghi một dòng log về bộ đếm tần suất: số khóa đang giữ và số lần phải bỏ cửa sổ sớm nhất do chạm trần (NFR5.7); không ghi khóa IP | Test log của bộ đếm |

Chỉ báo sức khỏe: tỉ lệ 503 trên endpoint (lỗi Turnstile hoặc lưu trữ) và số tin xóa mỗi lần chạy; chưa đặt ngưỡng cảnh báo riêng vì dự án chưa có hệ cảnh báo (xem giai đoạn Operation của chương trình lớn).

## Sources

- `requirements.md` NFR1; `rules.md` BR7.1, BR9.2.

## Assumptions & Open Questions

### Assumptions

- Dùng lại hạ tầng log hiện có; không thêm công cụ quan sát mới.

### Open questions

None.
