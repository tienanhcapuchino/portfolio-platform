# Observability Design – u5-media

Đầu vào: `observability-requirements.md`, `reliability-requirements.md` (nfr-requirements), `functional-spec.md`, `contract-summary.md` (mã lỗi C10), `technology-stack.md` (Seq) và `operation.md` của giai đoạn Operation.

## Log có cấu trúc (NFR13.10, NFR6.7)

Mỗi lần tải ghi một dòng cấu trúc tới Seq: kết quả hoặc mã lỗi, kích thước vào và ra, số điểm ảnh, thời gian xử lý, thời gian chờ cổng, `traceId`; mức cảnh báo khi vượt 5 giây. Không ghi cookie, khóa truy cập RustFS, nội dung ảnh hay tên file chưa làm sạch. Mỗi lần dọn tệp mồ côi ghi số lượng và khóa (NFR13.13). `traceId` của lỗi khớp phản hồi problem+json.

## Chỉ số (NFR13.11)

| Chỉ số | Loại | Ý nghĩa |
|---|---|---|
| Số ảnh tải theo kết quả và mã lỗi | Đếm | Lỗi `unsupported_media_type`, `file_too_large`, `image_too_large_to_process`, `rate_limited` |
| Số lần `media_in_use` | Đếm | Thao tác xóa bị chặn |
| Số lỗi kết nối RustFS | Đếm (chỉ số lỗi) | Sức khỏe kho |
| Số ảnh và dung lượng volume | Đo (chỉ số sức khỏe) | Hạn mức 2 GB |
| Thời gian xử lý ảnh | Phân bố | p95 mục tiêu 5 giây |

Chỉ số ghi bằng sự kiện cấu trúc vào Seq (không thêm hệ thống đo mới); truy vấn và bảng điều khiển trong Seq.

## Cảnh báo (NFR13.12)

Cảnh báo qua Seq: RustFS lỗi liên tục (ví dụ 5 lỗi trong 10 phút), volume đạt 80% (1,6 GB), p95 xử lý ảnh vượt 5 giây trong ngày. Ngưỡng đặt thấp hơn mức hỏng để còn thời gian xử lý.

## Đo RAM RustFS (NFR9.1)

Ghi kết quả `docker stats` trong Bolt và trên VPS vào `docs/u5-media/` ở Build and Test và Operation.

## Sources

- `nfr-requirements/observability-requirements.md`, `reliability-requirements.md`
- `functional-spec.md`, `contract-summary.md`, `technology-stack.md`

## Assumptions & Open Questions

None.
