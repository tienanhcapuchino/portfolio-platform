# Security Requirements – u2-content-api

Đầu vào: `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` và [Q1]–[Q2] trong `nfr-requirements-questions.md`. Các yêu cầu bảo mật của U1 (NFR6.1–NFR6.15, NFR7.1–NFR7.2) vẫn áp dụng.

## Xác thực và phân quyền

API đọc của U2 là ẩn danh. U2 không có endpoint ghi, không có đăng nhập. Quyền duy nhất cần bảo vệ là nội dung chưa công khai (BR1.1, BR1.2).

## Yêu cầu

| ID | Yêu cầu | Cách kiểm chứng |
|---|---|---|
| NFR6.16 | Các đường dẫn `/api/public/` của U2 chỉ đọc; phương thức khác bị từ chối theo lỗi chuẩn và không đổi dữ liệu | Test hợp đồng |
| NFR6.17 | Nội dung không công khai không lộ qua bất kỳ đường nào của API đọc: nháp, chưa tới lịch, trong thùng rác, thiếu cả hai bản ngôn ngữ và slug không tồn tại cho cùng phản hồi 404, chỉ khác `traceId` (BR1.2) | Test tích hợp cho từng lý do, cả chi tiết và danh sách |
| NFR6.18 | Phản hồi public không chứa trường quản trị (BR4.4) | Test hợp đồng so khóa trả về với danh sách khóa đã khai |
| NFR6.19 | Slug và tham số từ bên ngoài được kiểm tra trước khi dùng; truy vấn database luôn tham số hóa; slug sai định dạng trả 404 | Test với slug và tham số bất thường |
| NFR6.20 | Khách gọi API đọc từ internet bị giới hạn 120 yêu cầu mỗi phút cho mỗi địa chỉ IP, tính tổng cả sáu đường dẫn đọc; lời gọi nội bộ từ web không bị giới hạn [Q1]. Vượt giới hạn trả 429 `rate_limited` kèm `Retry-After` (C10) | Test tích hợp: yêu cầu qua proxy tin cậy, trải trên nhiều đường dẫn, bị chặn ở yêu cầu thứ 121 trong cửa sổ; gọi nội bộ vượt 120 vẫn thành công |
| NFR6.21 | Khách bên ngoài không tự nhận được là lời gọi nội bộ bằng cách gửi hoặc bỏ header. Yêu cầu đi qua proxy mà không xác định được địa chỉ khách vẫn bị giới hạn. Địa chỉ khách chỉ lấy theo quy tắc proxy tin cậy của U1 (NFR6.8) | Test giả mạo và thiếu header |
| NFR6.22 | Markdown và MDX trả nguyên văn dưới dạng dữ liệu JSON với `X-Content-Type-Options: nosniff`; API không dựng HTML từ nội dung. Làm sạch khi hiển thị thuộc web (U3, U7) | Test header và kiểu nội dung |
| NFR6.23 | Đường dẫn ngoài chỉ nhận giao thức cho phép ở BR5.1 trước khi được lưu | Test với `javascript:` và `data:` |
| NFR6.24 | Lệnh nạp dữ liệu mẫu và bộ dữ liệu quy mô (NFR9.10) từ chối chạy khi môi trường không được khai là Development, Testing hoặc E2E (BR6.1) | Test với môi trường Production và không khai |
| NFR7.3 | U2 không thu thập hay lưu dữ liệu của khách xem. Địa chỉ IP chỉ nằm trong bộ nhớ của khung giới hạn tần suất. Dữ liệu cá nhân trong profile là thông tin chủ site tự công bố | Rà soát mô hình dữ liệu và log |

## Mối đe dọa chính

| Mối đe dọa | Biện pháp |
|---|---|
| Dò slug để đọc nội dung chưa công khai | NFR6.17 |
| Chèn mã qua tham số | NFR6.19 |
| Cào hoặc gây tải API đọc từ internet | NFR6.20, NFR6.21 |
| Mã độc trong nội dung hoặc đường dẫn | NFR6.22, NFR6.23 |
| Dữ liệu mẫu lọt vào production | NFR6.24 |

## Assumptions & Open Questions

### Assumptions

- NFR6.16, NFR6.19, NFR6.21 đến NFR6.23 là đề xuất của bước này, cụ thể hóa NFR6 và BR1.2, BR4.4, BR5.1. [assumption]

### Open questions

- Cơ chế phân biệt lời gọi nội bộ với khách từ internet chốt ở NFR Design, dựa trên địa chỉ proxy tin cậy của `cloudflared` mà U1 đã cấu hình trong Compose.
- C1 trong `contract-summary.md` chưa khai phản hồi 429, 422 và 500 cho API đọc; đây là phần bổ sung vào hợp đồng.
