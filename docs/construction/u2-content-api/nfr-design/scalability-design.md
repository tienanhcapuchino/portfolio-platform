# Scalability Design – u2-content-api

Đầu vào: `scalability-requirements.md`, `performance-requirements.md`, `security-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md`.

## Mô hình mở rộng

Giữ một instance api (U1). API đọc không giữ trạng thái giữa các yêu cầu, trừ bộ đếm giới hạn tần suất trong bộ nhớ.

## Tài nguyên

| NFR | Thiết kế |
|---|---|
| NFR9.3, NFR9.10 | Mỗi yêu cầu dùng một kết nối trong thời gian ngắn; 50 yêu cầu mỗi giây ở ngân sách 300 ms cần xấp xỉ 15 kết nối đồng thời trong trường hợp xấu, dưới trần 20 của U1 |
| NFR9.5, NFR9.12 | Dùng chung pool kết nối và giới hạn RAM, CPU của api đã khai ở U1; không thêm service |
| NFR9.11 | Chưa phân trang; danh sách không mang thân bài nên kích thước tăng chậm theo số mục |
| NFR9.6, NFR9.13 | Phân vùng của `public-read` nằm trong cùng cơ chế loại phân vùng hết cửa sổ của U1; số phân vùng tối đa bằng số địa chỉ khách trong một cửa sổ |

## Khi vượt quy mô

Dấu hiệu cần làm lại: số bài vượt 200, phản hồi danh sách gần 1 MB, hoặc p95 gần 300 ms. Bước đầu là phân trang (U7 quyết định cho bài), sau đó mới tính chỉ mục hoặc cache.

## Assumptions & Open Questions

### Assumptions

- Ước tính số kết nối đồng thời là tính toán trên giấy, được kiểm bằng phép đo trong `performance-design.md`. [assumption]

### Open questions

None.
