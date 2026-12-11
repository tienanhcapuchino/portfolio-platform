# Scalability Design – u2-admin-inbox

Đầu vào: `scalability-requirements.md`.

Một bản API, không mở rộng ngang (NFR10.1). Phân trang theo số trang, cố định 20, không có thao tác tải toàn bộ (NFR10.2). Với 10 000 tin, phân trang theo vị trí bỏ qua vẫn đủ. Dữ liệu tự giảm nhờ tác vụ xóa 6 tháng.

## Sources

- `scalability-requirements.md`.

## Assumptions & Open Questions

None.
