# Câu hỏi Infrastructure Design – u2-content-api

U2 không thêm service, mạng, cổng hay secret cho production; các câu dưới đây chỉ về phần còn phải quyết.

## Q1. Dữ liệu quy mô để đo tốc độ đặt ở đâu?

Bộ dữ liệu đo (50 dự án, 200 bài) được nạp thêm và không tự mất. Hiện E2E và máy dev dùng chung database `portfolio`. Phép kiểm cách ly của U1 không cho role `portfolio` vào database nào khác.

- A. PostgreSQL 17 tạm trong container, chỉ bật khi đo, không publish port, xóa sau khi đo. Không đụng dữ liệu máy dev; khác với thiết kế NFR đang ghi "PostgreSQL của máy chạy phép đo". (Recommended)
- B. Vẫn dùng database `portfolio`; lệnh nạp thêm chế độ xóa bộ quy mô và script đo tự xóa sau khi đo.
- C. Thêm database `portfolio_load` trên PostgreSQL của máy; phải nới phép kiểm cách ly và script tạo database, và chủ dự án chạy lại bằng tài khoản admin.
- X. Other (please specify)

[Answer]: A

## Q2. Hai điểm lớn còn lại của lần review thiết kế NFR xử lý thế nào?

(1) Khi database treo, phản hồi lỗi có thể tới sau khoảng 3,5 giây, quá 2 giây web chờ, vì thư viện database còn chờ thêm 2 giây sau khi hủy. (2) Cách chạy lệnh nạp dữ liệu mẫu đã ghi không chạy được khi stack đang bật, do trùng địa chỉ cố định của api.

- A. Sửa luôn tài liệu thiết kế NFR: đặt thời gian chờ hủy ngắn để tổng dưới 2 giây; chạy lệnh nạp bên trong container api đang chạy (`docker compose exec`). (Recommended)
- B. Giữ nguyên tài liệu NFR, chỉ ghi cách xử lý trong thiết kế hạ tầng và kế hoạch sinh mã.
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Production không thêm service, mạng, cổng, secret hay biến môi trường; giới hạn RAM và CPU giữ nguyên. Cấu hình giới hạn tần suất mới nằm trong file cấu hình đi kèm image api. Bảng mới được tạo bởi bước migrator sẵn có.
- Phép đo chạy bằng một file Compose phụ: PostgreSQL 17 tạm (không mật khẩu, không publish port, dữ liệu mất khi dừng) và container sinh tải dùng image công cụ sẵn có. Luật Compose được thêm profile cho phép đo.
- Script đo chỉ chạy ở máy dev: từ chối khi file biến môi trường là Production hoặc bật `cloudflared`, để không bao giờ thay api thật trên VPS. Đo xong script dừng stack (giữ volume); muốn dùng tiếp thì bật lại.
- Script E2E nạp dữ liệu mẫu sau khi stack sẵn sàng. Deploy không bao giờ nạp dữ liệu.
- CI không thêm workflow; phép đo không chạy trong CI hay `verify.ps1`, mà chạy ở checkpoint U2 và trước khi merge PR.
- Giám sát: không thêm cảnh báo hay dashboard; xem p95, lỗi 5xx và số 429 bằng truy vấn log trong Seq. Ngưỡng cảnh báo đặt ở bước Observability.
- Đã sửa thiết kế NFR: thời gian chờ hủy truy vấn 200 ms; lệnh nạp chạy bên trong container api đang chạy; phép đo dùng PostgreSQL tạm.

- Looks correct
- Request changes

[Answer]: Looks correct
