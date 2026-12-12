# Scalability Design – u5-media

Đầu vào: `scalability-requirements.md`, `performance-requirements.md` (nfr-requirements), `functional-spec.md`, `contract-summary.md` và [Q3] trong `nfr-design-questions.md`.

Quy mô là một quản trị viên, khoảng 200 ảnh; thiết kế thẳng, không mở rộng ngang.

| Hạng mục | Thiết kế | NFR |
|---|---|---|
| RAM RustFS | Container RustFS có `mem_limit` nằm trong ngân sách 448 MB chung với Umami (`compose-rules.ps1`); đo bằng `docker stats` khi tải ảnh cục bộ và lại trên VPS trước khi mở cho dùng; vượt thì dùng lối thoát sang Garage hoặc R2 bằng cách đổi endpoint cấu hình | NFR9.1 |
| Không ảnh hưởng Odoo | Không công bố cổng, giới hạn bộ nhớ và CPU, không đụng tới container và mạng của `odoo-school` | NFR9.2 |
| Dung lượng | Hạn mức 2 GB kiểm soát ở tầng ứng dụng (Docker volume không có quota mặc định): tổng `size_bytes` trong bảng `media` cộng ảnh sắp lưu vượt 2 GB thì từ chối tải bằng `422 storage_quota_exceeded` (mã mới, cộng thêm vào C10); cảnh báo ở 80% (1,6 GB). Thành phần `MediaMetricsReporter` (`BackgroundService` theo mẫu `ContactRateLimiterReporter`, chu kỳ 15 phút) ghi số ảnh và tổng dung lượng từ bảng `media` vào Seq | NFR13.4 |
| Phân trang | 24 ảnh mỗi trang mặc định, tối đa 100; chỉ mục theo `uploaded_at` giảm dần | NFR13.5 |
| Đồng thời xử lý | Semaphore 2 chỗ trong API, chỉnh bằng cấu hình | NFR13.2 |

## Lối thoát lưu trữ

Mã chỉ dùng giao diện S3 chuẩn qua cấu hình endpoint, vùng, bucket và khóa; đổi sang Garage hoặc R2 chỉ đổi cấu hình và di chuyển dữ liệu (công cụ sao chép S3), không đổi hợp đồng hay `publicPath`.

## Sources

- `nfr-requirements/scalability-requirements.md`, `performance-requirements.md`
- `functional-spec.md`, `contract-summary.md`
- `nfr-design-questions.md` ([Q3])

## Assumptions & Open Questions

None.
