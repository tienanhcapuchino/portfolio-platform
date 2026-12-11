# Performance Requirements – u2-admin-inbox

Đầu vào: `requirements.md` (NFR5), `functional-spec.md`, `rules.md`, `nfr-requirements-questions.md` Q1 (10 000 tin).

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR5.1 | Gói JavaScript của ứng dụng admin vẫn nằm trong giới hạn của `verify.ps1` (250 KB) | `scripts/verify.ps1` |
| NFR5.2 | Với 10 000 tin, đọc một trang danh sách và đọc số chưa đọc dùng chỉ mục, không đọc nội dung đầy đủ của tin ngoài 20 dòng của trang | Test tích hợp xem kế hoạch truy vấn |
| NFR5.3 | Với 10 000 tin, p95 của hai thao tác trên dưới 500 ms trong test tích hợp | Test tích hợp đo trên dữ liệu seed |

## Sources

- `requirements.md` NFR5; Q1.

## Assumptions & Open Questions

### Assumptions

- Ngưỡng 500 ms ở NFR5.3 là đề xuất của bước này; Requirements không đặt mục tiêu độ trễ API.

### Open questions

None.
