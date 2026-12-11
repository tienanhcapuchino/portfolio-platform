# Reliability Design – u2-admin-inbox

Đầu vào: `reliability-requirements.md`, `contract-summary.md` C2.

| Quyết định | Thiết kế | Yêu cầu |
|---|---|---|
| Lỗi lưu trữ | Handler inbox đổi lỗi cơ sở dữ liệu thành 503 `storage_unavailable`, như endpoint liên hệ | NFR10.3 |
| Lỗi ở bước xác thực phiên | Giữ cơ chế hiện có; màn hình coi mọi 5xx là lỗi tạm thời | NFR10.4 |
| Thử lại | Do người dùng bấm; không tự thử lại | NFR10.3 |
| Lặp thao tác | Đánh dấu là cập nhật có điều kiện; xóa là xóa một dòng theo mã và trả 404 khi không còn | NFR10.5 |
| Migration chỉ mục | Chỉ tạo thêm chỉ mục; image của SHA trước không bị ảnh hưởng; bảng nhỏ nên thời gian khóa không đáng kể | NFR7.1 |
| Vận hành chung | Không thêm port, dịch vụ hay quyền cơ sở dữ liệu; không đụng Odoo | NFR10 |

Thêm chỉ mục là thay đổi cộng thêm so với hợp đồng C3 ("u2 không đổi schema"); chủ dự án đã chọn việc này ở Q1.

## Sources

- `reliability-requirements.md`; Q1.

## Assumptions & Open Questions

None.
