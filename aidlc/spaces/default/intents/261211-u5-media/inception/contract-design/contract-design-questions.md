# Câu hỏi Contract Design – U5 Media

Hợp đồng chung của chương trình đã duyệt ở `docs/inception/contract-design/contract-summary.md`: quy ước chung (cùng nguồn gốc, không đánh số phiên bản, lỗi chuẩn `application/problem+json`, cookie phiên và header `X-Requested-With`), C6 (API Media), C9 (`IMediaUsageRegistrar`), C10 (lỗi chuẩn, đã có `media_in_use`, `unsupported_media_type`, `file_too_large`) và C1 (trường `cover` công khai). U5 dùng lại và chi tiết hóa. Quy ước, cơ chế và chủ sở hữu (U5) không hỏi lại. Các câu dưới chỉ chốt hình dạng mới của U5.

Ranh giới hợp đồng của U5 (một Unit, không có cạnh liên Unit): C6 Media (AdminApp), C5-ảnh bìa (Content ghi, AdminApp), C9 (Content gọi Media trong tiến trình), C1 (trường `cover` công khai, web). Endpoint đặt và gỡ ảnh bìa nằm ở Content (ADR-001).

## Q1. [Kiến trúc] Tải nhiều ảnh gửi lên API theo cách nào?

A. Mỗi ảnh một yêu cầu `POST /api/admin/media` riêng (trình duyệt tự tải lần lượt hoặc song song): tiến độ và lỗi từng file tự nhiên, giới hạn body áp cho từng ảnh (5 MB), một ảnh lỗi không ảnh hưởng ảnh khác
B. Một yêu cầu multipart chứa nhiều file, API trả kết quả từng file: ít yêu cầu hơn nhưng giới hạn body lớn hơn, khó báo tiến độ riêng và khó phục hồi khi đứt giữa chừng
X. Other (please specify)

[Answer]: A

## Q2. [Kiến trúc] Danh sách nơi đang dùng của một ảnh lấy bằng cách nào?

A. Danh sách `GET /api/admin/media` trả mỗi ảnh kèm `usageCount`; chi tiết nơi dùng (loại, id, tên) lấy riêng bằng `GET /api/admin/media/{id}/usages` khi cần (hộp chặn xóa, hộp gỡ ảnh bìa); lỗi `409 media_in_use` cũng kèm danh sách này
B. Danh sách ảnh luôn trả đầy đủ các nơi dùng của từng ảnh: một yêu cầu nhưng phản hồi lớn hơn khi có nhiều ảnh
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Mỗi ảnh gửi bằng một yêu cầu `POST /api/admin/media` riêng; tiến độ và lỗi theo từng file, giới hạn body áp cho từng ảnh.
- Q2: Danh sách ảnh chỉ trả `usageCount`; chi tiết nơi đang dùng lấy bằng `GET /api/admin/media/{id}/usages`, và lỗi `409 media_in_use` cũng kèm danh sách nơi dùng.

- Looks correct
- Request changes

[Answer]: Looks correct
