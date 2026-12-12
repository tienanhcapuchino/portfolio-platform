# Observability Requirements – u5-media

Đầu vào: `functional-spec.md`, `rules.md`, `requirements.md` (NFR6, NFR13), `contract-summary.md` (mã lỗi C10), `technology-stack.md` (Seq, log có cấu trúc) và phase `operation.md`.

| ID | Yêu cầu | Nguồn |
|---|---|---|
| NFR13.10 | Log có cấu trúc cho mỗi lần tải: kết quả (thành công hoặc mã lỗi), kích thước vào và ra, số điểm ảnh, thời gian xử lý, `traceId`; ghi cảnh báo khi vượt 5 giây | NFR13.1 |
| NFR13.11 | Chỉ số lỗi: số lỗi tải theo mã (`unsupported_media_type`, `file_too_large`, `image_too_large_to_process`), số `media_in_use`, số lỗi kết nối RustFS; chỉ số sức khỏe: số ảnh và dung lượng volume | Operation guardrails |
| NFR13.12 | Cảnh báo khi RustFS lỗi liên tục hoặc volume vượt 80%; ngưỡng đặt dưới mức cạn để còn thời gian xử lý | Operation guardrails |
| NFR13.13 | Log tệp mồ côi được dọn (số lượng, khóa) để theo dõi cơ chế dọn | BR3.5 |
| NFR6.7 | Log và Seq không chứa cookie, khóa truy cập RustFS, nội dung ảnh hay tên file chưa làm sạch | project.md (Forbidden) |

## Sources

- `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md`, `technology-stack.md`

## Assumptions & Open Questions

None.
