# Logical Components – u5-media

Đầu vào: bốn tài liệu `*-design.md` cùng thư mục, `functional-spec.md`, `contract-summary.md`, `tech-stack-decisions.md` và `components.md`. Tài liệu này là cầu nối sang Infrastructure Design.

| Thành phần | Vai trò | Vùng lỗi | Bán kính ảnh hưởng nếu hỏng |
|---|---|---|---|
| `Media` (module trong API) | Tải, xử lý, danh sách, xóa, alt, đăng ký chỗ dùng | Container API | Chỉ phần ảnh; endpoint khác vẫn chạy |
| `ImageProcessor` | ImageSharp: kiểm tra, thu nhỏ, mã hóa WebP | Trong API, có cổng 2 chỗ | Hết bộ nhớ có thể ảnh hưởng cả API, nên có giới hạn điểm ảnh và `mem_limit` 448m |
| `ConcurrencyGate` | Semaphore xử lý ảnh | Trong API | Khi đầy trả 429 |
| `MediaStore` | Giao diện S3 qua `AWSSDK.S3` | API → RustFS | Lỗi kho trả 503 chỉ cho tải/xóa |
| RustFS (service Compose) | Lưu tệp WebP, volume 2 GB, không publish port | Container riêng | Mất ảnh phục vụ; trang public hiện nền trung tính |
| `OrphanCleaner` | Tác vụ nền hằng đêm dọn khóa mồ côi | Trong API | Chỉ ảnh hưởng dung lượng |
| `MediaMetricsReporter` | Tác vụ nền định kỳ (15 phút) ghi số ảnh, tổng dung lượng, lỗi RustFS gần đây vào Seq; kiểm soát hạn mức 2 GB dựa trên bảng `media` | Trong API | Chỉ mất chỉ số và cảnh báo |
| `MediaUsageRegistrar` | Đăng ký chỗ dùng trong giao dịch của Content (C9) | Trong API và PostgreSQL | Lỗi thì đặt ảnh bìa thất bại, không hỏng dữ liệu |
| PostgreSQL | Bảng `media`, chỗ dùng, `projects.cover_media_id` | Dịch vụ chung | Không có dữ liệu ảnh |
| Đường đọc ảnh công khai (C16) | Hostname hoặc cùng origin qua Tunnel/nginx tới RustFS, chỉ đọc | Tunnel, nginx | Ảnh không hiện, phần còn lại của site vẫn chạy |
| Web (`ProjectCover`) | Hiển thị ảnh bìa | Container web | Chỉ phần ảnh |

## Tài nguyên dùng chung

PostgreSQL và VPS dùng chung với `odoo-school` (không được ảnh hưởng); ngân sách RAM 448 MB chung cho RustFS và Umami; mạng nội bộ Compose.

## Đầu vào cho Infrastructure Design

Service RustFS trong Compose (image phiên bản cố định, volume, `mem_limit`, kiểm tra sức khỏe, bí mật); tạo bucket khi khởi động; hostname hay cùng origin cho ảnh công khai, Cache-Control, CSP; giới hạn body của nginx admin và Cloudflare; hạn mức volume 2 GB.

## Sources

- `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`
- `functional-spec.md`, `contract-summary.md`, `tech-stack-decisions.md`, `components.md`

## Assumptions & Open Questions

None.
