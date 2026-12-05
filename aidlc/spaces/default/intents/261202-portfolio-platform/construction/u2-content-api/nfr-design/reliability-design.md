# Reliability Design – u2-content-api

Đầu vào: `reliability-requirements.md`, `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md`.

## Hạn chót và lỗi (NFR3.7, NFR3.8)

- Mỗi yêu cầu đọc có một hạn chót 1,5 giây, gồm cả chờ kết nối, mở kết nối, truy vấn và lần thử lại. Hết hạn hoặc người gọi bỏ đi thì truy vấn bị hủy.
- Hủy truy vấn chưa đủ khi database không còn trả lời: thư viện database còn chờ phản hồi hủy, mặc định 2 giây. Kết nối của api đặt thời gian chờ hủy (`Cancellation Timeout`) là 200 ms, nên phản hồi lỗi tới sau tối đa khoảng 1,7 giây, dưới 2 giây web chờ. Giá trị này áp cho mọi kết nối của api, gồm readiness; migrator giữ mặc định.
- Phép thử NFR3.8 làm database ngừng trả lời ở mức tiến trình (tạm dừng container PostgreSQL của test), không chỉ dùng truy vấn chậm, và khẳng định phản hồi 500 tới trong 2 giây.
- Truy vấn đọc đi qua chính sách thử lại lỗi kết nối tạm thời của U1; hủy và hết giờ không được thử lại.
- Hết hạn hoặc database không dùng được: 500 `internal_error`, nguyên nhân chỉ vào log. Không có đường nào đổi lỗi database thành danh sách rỗng hoặc 404.
- Thời gian chờ kết nối 3 giây và lệnh 10 giây của U1 giữ nguyên cho migrator và các đường khác; hạn chót 1,5 giây chặt hơn chỉ áp cho API đọc.
- Database trở lại thì pool kết nối tự mở lại; không cần khởi động lại api. U2 không thêm ngắt mạch.

## Phụ thuộc và suy giảm (NFR3.9)

| Hỏng | Ảnh hưởng tới API đọc |
|---|---|
| PostgreSQL | 500; readiness 503 (U1); web phục vụ bản cache cuối (C1, do U3 làm) |
| Seq | Không ảnh hưởng; log vẫn ra console |
| web, admin, `cloudflared` | API đọc vẫn phục vụ trong mạng Compose |

## Migration (NFR12.9, NFR4.1)

- Một migration mới sau baseline của U1, chỉ tạo bảng Content, ràng buộc và chỉ mục; không sửa bảng đã có.
- Bảng: profile (ràng buộc tối đa một bản ghi), experiences, skills, projects, posts, site_pages. Khóa chính Guid v7; slug duy nhất trên mỗi bảng có slug, tính cả bản ghi đã xóa mềm.
- Trường song ngữ là hai cột (`_vi`, `_en`); tag, số liệu, link, thành tích là JSONB; khối "hệ thống đang chạy" là tám cột trên bảng projects. Ảnh là cột định danh cho phép null, chưa có khóa ngoại vì Media chưa tồn tại.
- Mọi dữ liệu nằm trong database portfolio, nên backup database bao hết (NFR4.1).
- Rollback ứng dụng: image cũ chạy trên schema mới vì chỉ có bảng thêm.

## Nạp dữ liệu mẫu (NFR12.10)

Một giao dịch cho cả lần nạp. Đọc khóa đã có (slug, định danh cố định, sự tồn tại của profile) trong giao dịch đó, chỉ thêm bản thiếu (BR6.2). Trùng khóa do chạy đồng thời làm cả giao dịch thất bại và không đổi gì. Lỗi trả mã thoát khác 0.

## Assumptions & Open Questions

### Assumptions

- Hạn chót 1,5 giây theo mặc định đã xác nhận; cách chia cột là đề xuất của bước này. [assumption]

### Open questions

None.
