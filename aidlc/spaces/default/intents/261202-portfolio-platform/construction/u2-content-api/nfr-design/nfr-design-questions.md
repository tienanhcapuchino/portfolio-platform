# Câu hỏi NFR Design – u2-content-api

Phạm vi: thiết kế cách đáp ứng yêu cầu phi chức năng của API đọc nội dung. Chỉ hỏi hai điểm mà yêu cầu đã duyệt chưa khớp với hệ thống đang có.

## Q1. [Chủ sản phẩm] Hạn mức 120 yêu cầu mỗi phút được đếm thế nào

Khung giới hạn tần suất của U1 đếm riêng cho từng đường dẫn. API đọc có sáu đường dẫn, nên nếu giữ nguyên thì một địa chỉ IP bên ngoài gọi được khoảng 720 yêu cầu mỗi phút.

A. Đếm chung cho cả sáu đường dẫn: một IP tối đa 120 yêu cầu mỗi phút tính tổng; cần mở rộng khung của U1 (đề xuất)
B. Giữ cách đếm của U1: 120 yêu cầu mỗi phút cho mỗi đường dẫn
X. Other (please specify)

[Answer]: A

## Q2. [Lập trình viên] Dữ liệu mẫu cho stack kiểm thử đầu cuối

Thiết kế chỉ cho nạp dữ liệu mẫu khi môi trường là Development hoặc Testing, nhưng stack kiểm thử đầu cuối (E2E) đang khai môi trường tên E2E và cần dữ liệu cố định.

A. Cho nạp ở Development, Testing và E2E; mọi môi trường khác vẫn bị từ chối (đề xuất)
B. Giữ hai môi trường và đổi stack E2E sang khai Testing
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

Câu trả lời của bạn:

- Hạn mức 120 yêu cầu mỗi phút được đếm chung cho cả sáu đường dẫn đọc theo địa chỉ IP bên ngoài; khung của U1 được mở rộng để làm việc đó (Q1).
- Dữ liệu mẫu nạp được ở Development, Testing và E2E; mọi môi trường khác, kể cả không khai, bị từ chối. Quy tắc và yêu cầu đã viết trước đó được sửa cho khớp (Q2).

Mặc định mình tự chọn cho những điểm nhỏ (sửa được nếu bạn muốn khác):

- Chỉ đếm yêu cầu đi qua proxy tin cậy (`cloudflared`); web gọi thẳng trong mạng nên không bị đếm. Qua proxy mà thiếu địa chỉ khách thì đếm chung theo địa chỉ proxy.
- API không lưu đệm nội dung (không dùng HybridCache hay Output Caching dù tài liệu môi trường kỹ thuật có liệt kê); `ETag` tính từ nội dung phản hồi.
- Trường song ngữ lưu thành hai cột; tag, số liệu, link và thành tích lưu dạng JSONB trong bản ghi chứa chúng.
- Mỗi yêu cầu đọc có hạn chót 1,5 giây và hủy truy vấn khi hết giờ, trả 500 `internal_error`, để ngắn hơn 2 giây web chờ.
- Dữ liệu mẫu và bộ dữ liệu quy mô để đo được nạp bằng lệnh riêng chạy tay từ image của api, cùng một chốt môi trường.
- Đo tốc độ bằng script gửi 50 yêu cầu/giây trong 60 giây, chia đều sáu đường dẫn, trên stack Docker Compose; chạy ở checkpoint của U2 và trước khi merge.

- Looks correct
- Request changes

[Answer]: Looks correct
