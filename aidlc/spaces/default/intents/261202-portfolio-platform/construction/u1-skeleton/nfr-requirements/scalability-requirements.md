# Scalability Requirements – u1-skeleton

Đầu vào: `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` và [Q1]–[Q5] trong `nfr-requirements-questions.md`.

## Tải và dung lượng

| ID | Yêu cầu | Cách đo |
|---|---|---|
| NFR9.3 | Chịu được khoảng 10.000 lượt xem trang mỗi ngày, đỉnh khoảng 50 request HTTP mỗi giây vào web và api cộng lại (không tính file tĩnh), trong ngân sách NFR9.1 [Q3]. Ở U1 mỗi lượt xem trang chủ sinh một request readiness tới api | Test tải ở stage Performance Validation |
| NFR9.9 | api giữ kết quả readiness trong tối đa 5 giây, nên các kiểm tra database của readiness chạy nhiều nhất một lần mỗi 5 giây, không phụ thuộc lưu lượng. web vẫn hỏi lúc phục vụ (BR8.1) và trạng thái đổi trong tối đa 5 giây khi database mất hoặc trở lại | Test tích hợp: 100 lần gọi liên tiếp chỉ sinh một lần kiểm tra; sau 5 giây trạng thái cập nhật |
| NFR9.4 | Một instance cho mỗi service; không yêu cầu scale ngang trên một VPS | Kiểm tra cấu hình Compose |
| NFR9.5 | api dùng tối đa 20 kết nối tới PostgreSQL của host (cấu hình được, Infrastructure Design có thể hạ). Hết trần thì request chờ tối đa thời gian của NFR3.6 rồi trả lỗi theo C10, không mở thêm kết nối | Test tích hợp với trần nhỏ; kiểm tra cấu hình |
| NFR9.6 | Bộ đếm giới hạn tần suất hết cửa sổ được loại bỏ, bộ nhớ không tăng theo tổng số địa chỉ từng truy cập (BR4.1) | Test dọn bộ đếm |
| NFR9.7 | Dung lượng log của Seq: giữ 7 ngày (NFR7.2); volume của Seq không vượt 2 GB. Retention được đặt tự động bởi bước khởi tạo chạy lại được trong stack Compose, không đặt tay | Smoke hoặc test đọc lại chính sách retention của Seq; ngưỡng cảnh báo đĩa ở Observability Setup |

## Khả năng mở rộng về sau

API không giữ trạng thái phiên trong bộ nhớ ngoài bộ đếm giới hạn tần suất (mất khi khởi động lại là chấp nhận được). Unit sau thêm endpoint, chính sách giới hạn và service mà không đổi khung của U1; hợp đồng API theo `contract-summary.md`.

## Assumptions & Open Questions

### Assumptions

- Tải thiết kế là mức dự phòng chủ site chọn, không phải số đo thật. [assumption]

### Open questions

- Cách thực thi trần đĩa của Seq trên VPS chốt ở Infrastructure Design.

Ghi chú: các số 5 giây (NFR9.9), 20 kết nối (NFR9.5) và 2 GB (NFR9.7) là đề xuất của bước này. [assumption]
