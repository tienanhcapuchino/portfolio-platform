# Performance Design – u2-content-api

Đầu vào: `performance-requirements.md`, `scalability-requirements.md`, `security-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md`.

## Truy vấn (NFR1.6, NFR1.7, NFR1.8)

| Thao tác | Số truy vấn | Ghi chú |
|---|---|---|
| Danh sách dự án, danh sách bài | 1 | Chỉ chọn cột cần trả; việc có thân bài hay không được tính trong database, không tải cột thân bài |
| Chi tiết dự án, bài, trang | 1 | Lọc theo slug và điều kiện công khai |
| Profile | 3 cố định | profile, kinh nghiệm, kỹ năng |

- Tag, số liệu, link và thành tích lưu JSONB trong bản ghi chứa chúng nên không phát sinh truy vấn con.
- Truy vấn chỉ đọc, không theo dõi thay đổi.
- Thứ tự (BR4.1) làm ngay trong truy vấn theo ngày xuất bản hiệu lực rồi slug; slug so theo thứ tự byte để không đổi theo cấu hình ngôn ngữ của database.
- Ở quy mô NFR9.10 chỉ cần khóa chính và chỉ mục duy nhất trên slug; thêm chỉ mục khi phép đo cho thấy cần.
- Chuỗi rỗng hoặc chỉ có khoảng trắng được đối tượng miền lưu thành `null`, database có ràng buộc kiểm tra tương ứng; nhờ vậy điều kiện "có bản ngôn ngữ" (BR2.1) là phép kiểm `null` rẻ.

## Không cache nội dung và `ETag` (NFR2.1, NFR1.9, NFR1.10)

- api không dùng HybridCache, Output Caching hay cache trong bộ nhớ cho nội dung. **Thay thế** so với `docs/technical-environment.md` (có liệt kê hai thành phần này) và ghi chú "cache nội dung thêm ở U2" trong thiết kế hiệu năng của U1: ở quy mô NFR9.10, truy vấn trực tiếp đủ đạt ngân sách và nội dung mới thấy ngay. Unit sau có thể thêm khi phép đo cần.
- `ETag` là mã băm SHA-256 của đúng thân phản hồi đã tuần tự hóa. Cùng dữ liệu cho cùng thân vì thứ tự mọi danh sách là xác định.
- Phản hồi 200 có `ETag` và `Cache-Control: no-cache`. `If-None-Match` khớp thì trả 304 không thân. Phản hồi lỗi có `Cache-Control: no-store`.
- 304 vẫn đọc database; lợi ích là bớt truyền dữ liệu.

## Ngân sách thời gian

| Chặng | Ngân sách |
|---|---|
| Mục tiêu p95 tại máy chủ | 300 ms |
| Hạn chót một yêu cầu đọc ở api (xem `reliability-design.md`) | 1,5 giây |
| web chờ api (U1) | 2 giây |

## Phép đo (NFR1.6, NFR9.10, NFR9.11, NFR9.12)

- Script PowerShell dùng chung điều khiển một container sinh tải nằm trong mạng Compose (không publish port): 50 yêu cầu mỗi giây trong 60 giây, chia đều sáu đường dẫn, sau 10 giây làm nóng không tính. Lời gọi đi thẳng tới api nên không bị giới hạn tần suất.
- p95 tính từ trường thời lượng trong log request có cấu trúc của api, riêng cho từng đường dẫn; đường dẫn nào vượt 300 ms hoặc có lỗi 5xx là không đạt.
- Bộ dữ liệu quy mô: 50 dự án và 200 bài đã xuất bản, đủ hai ngôn ngữ, thân bài khoảng 10.000 ký tự mỗi ngôn ngữ, tiêu đề khoảng 100 ký tự, tóm tắt 500 ký tự, 5 tag mỗi mục, 3 số liệu mỗi dự án; 50 kinh nghiệm, 200 kỹ năng.
- Cùng lần chạy: phản hồi danh sách lớn nhất không quá 1 MB chưa nén; bộ nhớ đỉnh của container api (`docker stats`) không quá 80% giới hạn 448 MB của U1 và container không bị khởi động lại.
- Chạy ở checkpoint của U2 và trước khi merge PR của U2; không nằm trong `verify.ps1` vì số đo phụ thuộc máy. Database là một PostgreSQL 17 tạm trong container, chỉ bật khi đo, không publish port và bị xóa sau khi đo, nên dữ liệu của máy dev không bị đụng. Chi tiết ở thiết kế hạ tầng của U2.

## Assumptions & Open Questions

### Assumptions

- Thông số phép đo, kích thước bộ dữ liệu và ngưỡng 80% bộ nhớ là đề xuất của bước này theo mặc định đã xác nhận. [assumption]
- Ước tính phản hồi danh sách 200 bài ở quy mô trên dưới 1 MB khi chữ tiếng Việt giữ dạng UTF-8; chưa đo. [assumption]

### Open questions

None.
