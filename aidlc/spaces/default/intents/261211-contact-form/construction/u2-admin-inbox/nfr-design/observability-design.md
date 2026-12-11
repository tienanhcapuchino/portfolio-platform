# Observability Design – u2-admin-inbox

Đầu vào: `observability-requirements.md`.

- Dùng log yêu cầu và Seq hiện có; không thêm metric, dashboard hay cảnh báo (NFR1.8).
- Xóa thành công ghi một sự kiện gồm mã tin; xóa không thấy tin ghi cùng sự kiện với kết quả "không còn" (NFR1.9).
- Lỗi lưu trữ ghi loại lỗi và SQLSTATE.
- Test log kiểm không có tên, email, nội dung, hash, salt hay IP.

## Sources

- `observability-requirements.md`.

## Assumptions & Open Questions

None.
