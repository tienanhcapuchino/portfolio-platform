# Câu hỏi NFR Requirements – u2-content-api

Phạm vi: yêu cầu phi chức năng cho API đọc nội dung public, migration và dữ liệu mẫu. Các mục tiêu đã chốt ở U1 (p95 ≤ 300 ms cho request đọc, đỉnh khoảng 50 request/giây, RAM ≤ 2,5 GB, uptime ≥ 99,5%, log và lỗi chuẩn) được kế thừa, không hỏi lại.

## Q1. [Chủ sản phẩm] Giới hạn tần suất cho API đọc public

Đường dẫn `/api/public/*` mở ra internet qua Cloudflare Tunnel, đồng thời web gọi API từ bên trong mạng nên mọi khách xem trang đi qua cùng một địa chỉ. Cần chọn cách giới hạn để chống lạm dụng mà không chặn nhầm web.

A. Khách gọi từ internet bị giới hạn theo địa chỉ IP (120 yêu cầu/phút); lời gọi nội bộ từ web không bị giới hạn (đề xuất)
B. Không giới hạn API đọc trong ứng dụng; dựa vào Cloudflare
C. Giới hạn cả hai: khách theo IP, web có hạn mức riêng cao (3.000 yêu cầu/phút)
X. Other (please specify)

[Answer]: A

## Q2. [Chủ sản phẩm] Quy mô nội dung cần chịu được

U2 trả cả danh sách, chưa phân trang. Quy mô này quyết định dữ liệu dùng để kiểm mục tiêu tốc độ p95 ≤ 300 ms.

A. Tới 50 dự án và 200 bài viết (đề xuất)
B. Tới 200 dự án và 1.000 bài viết
C. Tới 20 dự án và 50 bài viết
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

Câu trả lời của bạn:

- API đọc public chỉ giới hạn tần suất với khách gọi từ internet, 120 yêu cầu/phút theo địa chỉ IP; lời gọi nội bộ từ web không bị giới hạn (Q1).
- Quy mô cần chịu được là tới 50 dự án và 200 bài viết (Q2).

Mặc định mình tự chọn cho những điểm nhỏ (sửa được nếu bạn muốn khác):

- Giữ các mục tiêu của U1: 95% yêu cầu đọc xong trong 300 ms ở tải đỉnh khoảng 50 yêu cầu/giây; đo trên stack Docker Compose với bộ dữ liệu đúng quy mô trên.
- Vượt giới hạn trả lỗi 429 `rate_limited` kèm `Retry-After`; đây là điểm bổ sung vào hợp đồng C1.
- API không tự lưu đệm nội dung: mỗi yêu cầu đọc database, phản hồi có `ETag` và yêu cầu kiểm tra lại, nên nội dung mới thấy ngay.
- API đọc là ẩn danh, chỉ đọc, không nhận dữ liệu cá nhân của khách; lỗi không lộ chi tiết nội bộ.
- Thời gian chờ database, log mỗi request, health check, ngân sách RAM giữ như U1; U2 không thêm cảnh báo hay dịch vụ mới.
- Dùng công nghệ đã chốt (.NET 10, EF Core, PostgreSQL); migration chỉ thêm bảng để vẫn rollback được; độ phủ test backend giữ sàn 80%.

- Looks correct
- Request changes

[Answer]: Looks correct
