# Performance Requirements – u1-skeleton

Đầu vào: `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` và [Q1]–[Q5] trong `nfr-requirements-questions.md`.

## Mục tiêu

| ID | Yêu cầu | Cách đo |
|---|---|---|
| NFR1.1 | Trang chủ của U1 đạt Lighthouse ≥ 95 ở cả bốn hạng mục (Performance, Accessibility, Best Practices, SEO); dòng trạng thái dựng ở máy chủ, không thêm script phía trình duyệt cho nó (BR8.1) | Lighthouse CI chạy trên image sẽ deploy trong mạng Compose, không publish port. U1 giao cấu hình và script chạy; cùng script đó được `test.yml` dùng. Phải đạt tại checkpoint U1 và trước khi merge PR của U1 (team practices) |
| NFR1.2 | Request đọc của API: p95 ≤ 300 ms đo tại máy chủ ở tải đỉnh NFR9.3 [Q2] | Thời lượng trong log có cấu trúc (BR3.1) |
| NFR1.3 | `/health` p95 ≤ 100 ms; `/health/ready` p95 ≤ 300 ms khi database hoạt động | Cùng cách đo |
| NFR1.4 | Khi API không phản hồi, trang chủ trả về sau tối đa thời gian chờ 2 giây cộng thời gian dựng trang (BR8.1) | Test giao diện với API giả bị treo |

## Ngân sách tài nguyên

| ID | Yêu cầu | Cách đo |
|---|---|---|
| NFR9.1 | Tổng RAM của mọi container portfolio ≤ 2,5 GB, kể cả các service thêm ở Unit sau (Umami, RustFS) [Q1] | `docker stats` sau smoke test; mỗi service trong Compose khai báo giới hạn RAM và tổng giới hạn không vượt 2,5 GB |
| NFR9.2 | Mỗi service trong Compose có giới hạn CPU; không service nào được quá 2 vCPU | Kiểm tra cấu hình; chia theo service ở Infrastructure Design |

PostgreSQL chạy trên host nên không tính vào 2,5 GB (ADR-002).

## Thông lượng

Tải thiết kế: khoảng 10.000 lượt xem trang mỗi ngày, đỉnh khoảng 50 request HTTP mỗi giây vào web và api cộng lại, không tính file tĩnh [Q3]. U1 chưa có request đọc nghiệp vụ; mục tiêu được kiểm chứng đầy đủ từ U2 và U3.

## Assumptions & Open Questions

### Assumptions

- Ngưỡng riêng của `/health` (100 ms), trần 2 vCPU mỗi service và cách hiểu đơn vị tải là đề xuất của bước này. [assumption]

### Open questions

- Chia 2,5 GB cho từng service chốt ở NFR Design và Infrastructure Design.
