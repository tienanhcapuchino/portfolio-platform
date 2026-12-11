# Observability Requirements – u2-admin-inbox

Đầu vào: `requirements.md` (NFR1), `rules.md` BR6.2.

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR1.8 | Endpoint inbox dùng log yêu cầu hiện có (đường dẫn, mã trạng thái, thời lượng); lỗi lưu trữ ghi loại lỗi và SQLSTATE, không ghi dữ liệu | Test log |
| NFR1.9 | Xóa một tin ghi một sự kiện log gồm mã tin và kết quả, không có dữ liệu cá nhân | Test log |

Không thêm dashboard hay cảnh báo mới; dùng Seq hiện có.

## Sources

- `requirements.md` NFR1; `rules.md`.

## Assumptions & Open Questions

### Assumptions

- Sự kiện log khi xóa (NFR1.9) là đề xuất của bước này.

### Open questions

None.
