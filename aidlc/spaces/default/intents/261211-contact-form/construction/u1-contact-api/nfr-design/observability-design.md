# Observability Design – u1-contact-api

Đầu vào: `observability-requirements.md`, `rules.md` (BR7.1), `nfr-design-questions.md` Q2 và codekb (log có cấu trúc về Seq).

## Log có cấu trúc

- Dùng bộ ghi log và `RequestSummaryMiddleware` hiện có của API; endpoint chỉ bổ sung trường `outcome` (NFR1.6) và không đưa tên, email, nội dung, IP hay body vào bất kỳ trường nào (NFR1.1, NFR1.4).
- Giá trị `outcome`: `stored`, `honeypot`, `rate_limited`, `turnstile_rejected`, `turnstile_unavailable`, `turnstile_capacity`, `storage_unavailable`, `validation_failed`, `rejected_early` (cờ tắt 404, 413 và 400 `bad_request`), `untrusted_client` (400 không có IP tin cậy). `outcome` được gắn vào cơ chế sự kiện yêu cầu hiện có của API (`RequestEvent`/`EventCode`) thay vì thêm bộ ghi log mới.
- Tác vụ xóa ghi một dòng mỗi lần chạy với số tin đã xóa; lỗi chỉ kèm mã lỗi (NFR1.5).
- Bộ đếm ghi mỗi giờ số khóa đang giữ và số lần bỏ cửa sổ sớm, không ghi khóa IP (NFR1.7).

## Chỉ báo (SLI) và cảnh báo

- SLI: tỉ lệ `turnstile_unavailable`, `storage_unavailable` và `turnstile_capacity` trên tổng yêu cầu; số tin xóa mỗi lần chạy.
- Mục tiêu (SLO) và cảnh báo: không đặt ngưỡng và không cảnh báo tự động ([Q2] = A); chủ site xem Seq khi cần. Phù hợp quy mô một site cá nhân.

## Truy vết

- Dùng `traceId` có sẵn của phản hồi lỗi chuẩn để khớp log; không thêm hệ truy vết phân tán.

## Bảng điều khiển

- Không tạo bảng điều khiển; truy vấn Seq theo `outcome` là đủ (NFR1.6).

## Sources

- `observability-requirements.md`; `nfr-design-questions.md` Q2.

## Assumptions & Open Questions

### Assumptions

- Giá trị `rejected_early` là tên gộp do bước thiết kế đề xuất cho các nhánh từ chối trước bộ đếm.

### Open questions

None.
