# Performance Design – u1-skeleton

Đầu vào: `performance-requirements.md`, `scalability-requirements.md`, `security-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md`.

## Ngân sách độ trễ

| Đường đi | Ngân sách | Thiết kế |
|---|---|---|
| `/health` (NFR1.3) | p95 ≤ 100 ms | Không gọi gì ngoài tiến trình |
| `/health/ready` (NFR1.3) | p95 ≤ 300 ms | Kết quả giữ 3,5 giây (NFR9.9) |
| Request đọc của API (NFR1.2) | p95 ≤ 300 ms | Xử lý bất đồng bộ, pool kết nối, không truy vấn trong vòng lặp; cache nội dung thêm ở U2 |
| Trang chủ khi API treo (NFR1.4) | 2 giây cộng thời gian dựng | Thời gian chờ 2 giây ở lời gọi phía máy chủ, quá giờ thì dựng "unavailable" |

Đo NFR1.3 trong smoke: sau khi stack sẵn sàng, gọi tuần tự 200 request tới `/health`, và 20 request tới `/health/ready` cách nhau 4 giây để mỗi request là một lần kiểm tra thật (không trúng cache); tính p95 cho từng loại; vượt ngưỡng thì smoke thất bại. NFR1.2 được đo ở tải đỉnh tại stage Performance Validation.

## Readiness có cache

api giữ kết quả readiness 3,5 giây tính từ lúc lần kiểm tra bắt đầu, và chỉ cho một lần kiểm tra chạy tại một thời điểm. Request đến khi đang kiểm tra chờ chính kết quả đó. Cả lần kiểm tra có giới hạn 1,5 giây (ngắn hơn 2 giây của web); quá giờ là không sẵn sàng. Vì vậy trạng thái đổi trong tối đa 5 giây sau khi database mất hoặc trở lại (NFR9.9).

## Trang chủ và Lighthouse (NFR1.1)

- Cả trang dựng ở máy chủ theo từng request (vì CSP dùng nonce, xem `security-design.md`); không thêm script phía trình duyệt cho dòng trạng thái.
- Asset tĩnh có tên theo hash và cache dài hạn; ảnh và font phục vụ từ chính web.
- Lighthouse chạy trong container dùng chung không gian mạng của web và gọi `localhost`, để trình duyệt coi là nguồn an toàn mà không cần publish port. Cùng script này dùng ở checkpoint U1 và `test.yml`.

## Tài nguyên (NFR9.1, NFR9.2)

| Service | RAM tối đa | CPU tối đa |
|---|---|---|
| api | 448 MB | 2 |
| web | 448 MB | 1,5 |
| admin | 64 MB | 0,25 |
| seq | 704 MB | 1 |
| migrator (chạy một lần) | 256 MB | 1 |
| khởi tạo Seq (chạy một lần) | 64 MB | 0,25 |
| dự phòng cloudflared nếu chạy trong container | 64 MB | 0,25 |
| dành cho Umami và RustFS (Unit sau) | 448 MB | đặt khi thêm |
| Tổng | 2.496 MB (≤ 2,5 GB) | – |

Tổng tính cả giới hạn của container chạy một lần. Container smoke, Lighthouse và phép thử cách ly chỉ chạy khi kiểm chứng, không nằm trong stack deploy.

## Assumptions & Open Questions

### Assumptions

- Cách chia RAM, CPU, số mẫu đo và giới hạn 1,5 giây là đề xuất của bước này. [assumption]

### Open questions

- Điểm Lighthouse của template chưa được đo; nếu dưới 95 phải sửa template ở Code Generation.
- 448 MB cho Umami và RustFS là phần còn lại; Unit thêm chúng phải xác nhận đủ hoặc chia lại.
