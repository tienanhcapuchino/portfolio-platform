# Observability Requirements – u6-admin-content

Đầu vào: `functional-design/rules.md`, `requirements.md`, `nfr-requirements-questions.md` ([Q4]), `technology-stack.md` (Serilog, Seq). Một VPS dùng chung nên chỉ dùng Seq và health endpoint hiện có, không thêm hệ thống giám sát mới.

| ID | Yêu cầu | Mục tiêu | Cách kiểm tra | Nguồn |
|---|---|---|---|---|
| NFR6.9 | Mỗi thao tác ghi nội dung (tạo, sửa, xuất bản, gỡ, xóa mềm, khôi phục, xóa hẳn, đổi thứ tự) ghi một sự kiện có cấu trúc: loại nội dung, id, thao tác, version trước và sau, kết quả, mã lỗi nếu có, thời gian xử lý | Một sự kiện cho mỗi thao tác, không kèm nội dung văn bản, không kèm bí mật | Test log trong tích hợp | [Q4], NFR6 |
| NFR2.5 | Làm mới site thất bại sau 3 lần thử ghi cảnh báo kèm loại nội dung và slug, không kèm dữ liệu nhạy cảm; thành công ghi mức thông tin kèm số lần thử | Cảnh báo tìm được trong Seq bằng loại và slug | Test log | BR12.2, FR6H.1 |
| NFR17.13 | Mỗi yêu cầu bị từ chối vì kích thước (413), độ dài (422), hạn mức xem trước (429) hoặc xung đột phiên bản (409) ghi mức thông tin kèm mã lỗi và loại nội dung; không ghi nội dung | Đếm được từng loại từ chối trong Seq | Test log | NFR17, BR9.1 |
| NFR17.14 | Số liệu sức khỏe: thời gian xử lý lưu và xem trước (p95), số lần làm mới thất bại, số 429 của xem trước | Có ở sự kiện log hoặc số đếm; một chỉ báo sức khỏe và một chỉ báo tỷ lệ lỗi cho U6 theo phase operation | Kiểm tra sự kiện có trường thời gian xử lý | operation.md, NFR17.4, NFR17.5 |
| NFR2.6 | Ngưỡng cảnh báo trước khi vi phạm mục tiêu: nhiều hơn 3 làm mới thất bại liên tiếp trong 10 phút, hoặc p95 lưu vượt 1 giây trong 15 phút | Ghi trong runbook, chủ dự án xem qua Seq (không có thiết bị nhắn tin riêng ở U6) | Mục trong tài liệu vận hành | NFR2.1, NFR17.5 |
| NFR6.10 | Log không chứa mật khẩu, mã TOTP, mã khôi phục, mã phiên hay cookie ở bất kỳ mức nào, kể cả khi lỗi | Quét log trong E2E không thấy các giá trị này | Test quét log | NFR6, BR14.4 |
| NFR20.2 | Lỗi giao diện admin của U6 không gửi nội dung đang soạn lên máy chủ log | Không có yêu cầu báo lỗi chứa chữ nội dung | Test giao diện | NFR19 |

## Bảng sự kiện (trường chung)

| Trường | Ý nghĩa |
|---|---|
| contentKind | project, experience, skill, profile, sitepage |
| contentId | định danh nội dung |
| operation | create, update, publish, unpublish, soft-delete, restore, permanent-delete, reorder |
| versionBefore, versionAfter | version trước và sau |
| outcome | ok hoặc mã lỗi của hợp đồng |
| durationMs | thời gian xử lý ở API |

## Sources

- `inception/requirements-analysis/requirements.md` (NFR2, NFR6, NFR17, NFR19, FR6H.1)
- `construction/u6-admin-content/functional-design/rules.md` (BR9.1, BR12.2, BR14.4)
- `aidlc/spaces/default/memory/phases/operation.md` (chỉ báo sức khỏe và lỗi, ngưỡng cảnh báo)
- `nfr-requirements-questions.md` ([Q4])

## Assumptions & Open Questions

None.
