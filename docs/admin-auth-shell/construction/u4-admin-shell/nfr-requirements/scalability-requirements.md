# Scalability Requirements – u4-admin-shell

Đầu vào: `functional-spec.md` (U4), `entities.md`, `requirements.md` (NFR9).

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR9.24 | Quy mô: một người dùng; U4 không thêm bảng, cột, chỉ mục hay tác vụ nền, và dữ liệu phía trình duyệt chỉ là hai khóa nhỏ (`sessionStorage`, `localStorage`). | Ghi chú thiết kế |
| NFR9.25 | Giới hạn 20 lời gọi `siteverify` đồng thời là trạng thái trong bộ nhớ của một bản API; nhiều bản API thì giới hạn tính riêng từng bản (chấp nhận được, ghi rõ). | Ghi chú thiết kế |

Không thêm dịch vụ, bộ nhớ đệm hay hàng đợi (NFR9).

## Assumptions & Open Questions

### Assumptions

- Chỉ chạy một bản API ở production; tính riêng theo bản chỉ là hệ quả lý thuyết. [assumption]

### Open questions

None.

## Sources

- `construction/u4-admin-shell/functional-design/entities.md`
- `inception/requirements-analysis/requirements.md`
