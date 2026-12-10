# Scalability Requirements – u3-lockout-limits

Đầu vào: `functional-spec.md` (U3), `entities.md`, `requirements.md` (NFR9).

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR9.22 | Quy mô: một tài khoản, hai cột mới có kích thước cố định; bảng `SecurityEvent` chỉ tăng vài dòng mỗi lần khóa, seed hoặc đặt lại 2FA và không có tác vụ xóa ([Q4] của Functional Design), nên không cần chỉ mục ngoài khóa chính và một chỉ mục `(accountId, occurredAt)` nếu cần đọc về sau. | Review migration |
| NFR9.23 | Khóa tài khoản đúng khi chạy nhiều bản API vì nằm ở CSDL; giới hạn tần suất theo IP tính riêng cho từng bản (ghi rõ, không cần dùng chung ở quy mô một bản). | Ghi chú thiết kế |

Không thêm dịch vụ, bộ nhớ đệm hay hàng đợi.

## Assumptions & Open Questions

### Assumptions

- Chỉ chạy một bản API ở production; tính riêng theo bản chỉ là hệ quả lý thuyết. [assumption]

### Open questions

None.

## Sources

- `construction/u3-lockout-limits/functional-design/entities.md`
- `inception/requirements-analysis/requirements.md`
