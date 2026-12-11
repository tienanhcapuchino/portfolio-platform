# Scalability Requirements – u2-admin-inbox

Đầu vào: `requirements.md` (NFR9, NFR10), `functional-spec.md`, Q1.

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR10.1 | Inbox dùng tốt tới 10 000 tin được giữ lại; một người dùng đồng thời (chủ site) | Test ở NFR5.2, NFR5.3 |
| NFR10.2 | Phân trang phía máy chủ cố định 20 tin; không có thao tác nào tải toàn bộ danh sách | Test API |

Không cần mở rộng ngang: một bản API duy nhất. Dữ liệu tự giảm nhờ tác vụ xóa 6 tháng của u1.

## Sources

- `requirements.md`; Q1.

## Assumptions & Open Questions

None.
