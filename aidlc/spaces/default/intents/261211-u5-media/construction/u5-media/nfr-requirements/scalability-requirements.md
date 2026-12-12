# Scalability Requirements – u5-media

Đầu vào: `functional-spec.md`, `rules.md`, `requirements.md` (NFR9, NFR13), `contract-summary.md`, `technology-stack.md` (VPS dùng chung, ngân sách 2240/2560 MB) và [Q2] trong `nfr-requirements-questions.md`.

Quy mô: một người quản trị, ảnh cho một portfolio cá nhân; không có mục tiêu tải đồng thời cao.

| ID | Yêu cầu | Nguồn |
|---|---|---|
| NFR9.1 | RustFS cùng Umami nằm trong ngân sách 448 MB RAM dành riêng; đo RAM thật cục bộ trong Bolt (`docker stats` khi tải ảnh) và đo lại trên VPS trước khi mở cho dùng; vượt thì dùng lối thoát (Garage hoặc R2 bằng cách đổi endpoint) | NFR9, feasibility Q3, Q4 |
| NFR9.2 | Không ảnh hưởng Odoo `odoo-school` trên VPS; đặt giới hạn bộ nhớ và CPU cho container RustFS | project.md |
| NFR13.4 | Hạn mức dung lượng: ước lượng 200 ảnh, mỗi ảnh tối đa khoảng 1 MB sau xử lý, tổng khoảng 200 MB; hạn mức volume RustFS đặt 2 GB để ngưỡng cảnh báo 80% (1,6 GB) có ý nghĩa; chủ sở hữu: chủ site, xác nhận ở Infrastructure Design | giả định, đo thật |
| NFR13.5 | Danh sách ảnh phân trang (mặc định 24, tối đa 100 mỗi trang) để không tải toàn bộ khi có nhiều ảnh | contract-summary C6 |

## Mở rộng sau này

Không có kế hoạch mở rộng ngang; khi cần, đổi endpoint sang R2 hoặc Garage mà không đổi hợp đồng (S3 chuẩn).

## Sources

- `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md`, `technology-stack.md`
- `nfr-requirements-questions.md` ([Q2])

## Assumptions & Open Questions

- Ước lượng 200 ảnh, khoảng 200 MB là giả định cho đến khi có dữ liệu thật. [assumption]
