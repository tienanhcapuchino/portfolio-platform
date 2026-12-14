# Performance Design – u5-media

Đầu vào: `performance-requirements.md`, `scalability-requirements.md`, `tech-stack-decisions.md` (nfr-requirements), `functional-spec.md`, `contract-summary.md` và [Q1], [Q3] trong `nfr-design-questions.md`.

## Đường xử lý một ảnh (NFR13.1, NFR13.2)

1. Nhận multipart theo luồng, không đọc cả thân vào bộ nhớ trước khi kiểm tra giới hạn 5 MB cộng phần đệm.
2. Vào cổng đồng thời (semaphore, mục dưới); không có chỗ trong 30 giây thì `429 rate_limited` kèm `Retry-After` (NFR13.15).
3. Đọc thông tin ảnh (loại, kích thước) trước khi giải mã đầy đủ; vượt 40 triệu điểm ảnh thì từ chối `image_too_large_to_process` ngay, không giải mã (NFR13.2).
4. Dùng ImageSharp: giải mã, thu nhỏ cạnh dài còn tối đa 2000 điểm ảnh (không phóng to), xóa metadata, mã hóa WebP chất lượng khoảng 80 vào bộ đệm bộ nhớ, giải phóng ảnh giải mã ngay sau khi mã hóa.
5. Ghi tệp vào RustFS qua S3 với khóa mới, rồi ghi bản ghi.

## Cổng đồng thời (NFR13.2, NFR13.14, NFR13.15)

Một semaphore trong tiến trình API, chờ tối đa 30 giây (Q3). Số chỗ đọc từ cấu hình `Media:MaxConcurrentProcessing`, **giá trị khởi đầu là 1** vì hai ảnh 40 triệu điểm ảnh (khoảng 160 MB mỗi ảnh giải mã RGBA, trần heap .NET khoảng 336 MB trong `mem_limit` 448m) rất khó vừa; chỉ nâng lên 2 (mục tiêu của Q2) khi test đo đạt dưới `mem_limit` 448m (NFR13.14). Cấu hình đặt riêng cho từng môi trường qua biến môi trường. Phòng vệ OOM trong tiến trình: trước khi giải mã ước lượng bộ nhớ cần (số điểm ảnh nhân 4 byte cộng bộ đệm) và từ chối nếu vượt phần dành cho xử lý ảnh; bắt `OutOfMemoryException` quanh bước giải mã và trả `422 image_too_large_to_process` cho ảnh đó mà không làm hỏng request khác; Build and Test kiểm tra cả hai trường hợp (ảnh sát ngưỡng và ảnh làm tràn bộ nhớ). Ngưỡng 40 triệu điểm ảnh giữ nguyên.

## Thời gian chờ tổng của một lần tải

Chờ cổng tối đa 30 giây, xử lý ảnh mục tiêu 5 giây, ghi S3 tối đa 10 giây và thử lại ghi 1 lần (tức tối đa 2 lần gọi ghi, tổng 20 giây). Tổng tối đa một lần tải khoảng 55 giây. Semaphore chỉ giữ trong phần xử lý ảnh (giải mã đến mã hóa), nhả trước khi ghi S3. Thời gian chờ của client, nginx admin và Cloudflare đặt lớn hơn 60 giây. Mục tiêu 5 giây p95 cho một ảnh và 10 giây khi 2 ảnh đồng thời (NFR13.15).

## Phục vụ ảnh công khai và làm mới (NFR13.3, NFR2.1)

Ảnh bất biến theo định danh nên phản hồi có `Cache-Control` dài hạn và `immutable`; cấu hình cụ thể thuộc Infrastructure Design. Việc làm mới trong 10 giây (NFR2.1) áp cho tham chiếu ảnh bìa trong dữ liệu dự án: sau khi đặt hoặc gỡ ảnh bìa, API gọi lệnh làm mới của web (C8) cho trang dự án và danh sách; đường dẫn ảnh mới khác đường dẫn cũ nên không cần xóa cache ảnh. Dùng lại `HttpRevalidationNotifier` (thử lại 200 ms và 500 ms, có thời gian chờ từng lần); lỗi làm mới không làm hỏng việc đặt hoặc gỡ ảnh bìa và được ghi log. Chấp nhận việc ảnh đã xóa còn hiện từ cache trình duyệt cho đến khi hết hạn vì ảnh đã xóa không còn được tham chiếu.

## Phân trang (NFR13.5)

Danh sách ảnh theo trang (24 mặc định, tối đa 100), sắp mới nhất trước, `usageCount` tính bằng một truy vấn gộp thay vì từng ảnh một. Từ U6, mỗi ảnh còn mang `usages` (tên và id từng dự án, trang chính sách, hồ sơ đang dùng nó) để thư viện ảnh liên kết tới nơi sửa: các nơi dùng của cả trang lấy bằng đúng ba truy vấn (dự án, trang, hồ sơ) trong cùng một snapshot, không phụ thuộc số ảnh. Danh sách vì vậy chạy 5 câu lệnh (đếm tổng, trang ảnh kèm số lần dùng, ba truy vấn nơi dùng); test `The_list_uses_five_statements_however_many_images_there_are` giữ ngân sách này.

## Giới hạn body (NFR14.1)

Endpoint tải ảnh khai `AdminBodyLimit` bằng 5 MB cộng phần đệm multipart (khoảng 64 KB); nginx admin `client_max_body_size` và quy tắc Cloudflare cho cùng mức. Test tải đúng 5 MB và 5 MB cộng 1 byte.

## Trợ năng giao diện (NFR16.1)

Dùng thành phần shadcn/ui sẵn có (Dialog của Radix xử lý khóa focus, Esc, trả focus); tiến độ và lỗi qua vùng `aria-live`; axe trong Playwright chạy trên màn hình Media và từng hộp thoại.

## Sources

- `nfr-requirements/performance-requirements.md`, `scalability-requirements.md`, `tech-stack-decisions.md`
- `functional-spec.md`, `contract-summary.md`
- `nfr-design-questions.md` ([Q1], [Q3])

## Assumptions & Open Questions

None.
