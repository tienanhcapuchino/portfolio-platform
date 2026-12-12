# Reliability Design – u5-media

Đầu vào: `reliability-requirements.md`, `tech-stack-decisions.md` (nfr-requirements), `functional-spec.md`, `rules.md` (BR3.4, BR3.5), `contract-summary.md` và [Q2] trong `nfr-design-questions.md`.

## Khi RustFS lỗi (NFR13.6, NFR13.7)

- Lệnh gọi S3 có thời gian chờ ngắn (10 giây) và thử lại tối đa 2 lần với chờ tăng dần cho thao tác đọc, thao tác ghi thử lại đúng 1 lần (tối đa 2 lần gọi); tổng thời gian chờ của một lần tải xem `performance-design.md`; lỗi kho trả `503` kèm mã ổn định cho giao diện hiện thông báo.
- Chỉ tải và xóa ảnh bị ảnh hưởng. Danh sách ảnh và các endpoint khác vẫn chạy vì dữ liệu nằm trong PostgreSQL. Ảnh trên public hiện nền trung tính khi không tải được (BR6.4).
- RustFS không thuộc `/health/ready` (Q3 của NFR Requirements); trạng thái RustFS có chỉ số và log riêng.

## Nhất quán dữ liệu (NFR13.8)

- Đặt, gỡ ảnh bìa và xóa ảnh: giao dịch PostgreSQL, khóa dòng ảnh trước rồi dự án (ADR-002).
- Xóa: kiểm tra chỗ dùng, xóa bản ghi, commit, rồi mới xóa tệp trong kho. Xóa tệp lỗi sau commit vẫn trả thành công (BR3.5).
- Tải: lưu tệp trước, ghi bản ghi sau; ghi bản ghi lỗi thì cố xóa tệp vừa lưu. Có thể còn tệp mồ côi nếu tiến trình dừng giữa chừng.

## Dọn tệp mồ côi (Q2, BR3.5)

Tác vụ nền (hosted service) chạy hằng đêm trong API: liệt kê khóa trong bucket theo trang, so với `storage_key` trong bảng `media`, xóa khóa không có bản ghi và có thời gian sửa đổi cũ hơn 24 giờ, ghi log số lượng và danh sách khóa. Một lần chạy lỗi thì bỏ qua và thử lại đêm sau; có công tắc cấu hình để tắt. Chỉ xóa khi chắc chắn không có bản ghi (đọc bản ghi sau khi liệt kê để tránh đua với tải).

## Dữ liệu và rollback (NFR12.1, NFR13.9)

- Migration tạo bảng `media` và chỗ dùng chỉ thêm (additive); cột `cover_media_id` của `projects` đã có, thêm ràng buộc khóa ngoại sau khi dữ liệu hiện tại sạch. Image của SHA trước vẫn chạy trên schema mới.
- Ảnh chỉ nằm trên VPS đến Operation; sao lưu volume lên R2 và thử phục hồi làm ở Operation (rủi ro đã chấp nhận).

## Hợp đồng (NFR12.2)

OpenAPI cập nhật và client TypeScript sinh lại trong cùng commit; kiểm tra hợp đồng của `verify.ps1` bắt lệch.

## Sources

- `nfr-requirements/reliability-requirements.md`, `tech-stack-decisions.md`
- `functional-spec.md`, `rules.md`, `contract-summary.md`
- `nfr-design-questions.md` ([Q2])

## Assumptions & Open Questions

None.
