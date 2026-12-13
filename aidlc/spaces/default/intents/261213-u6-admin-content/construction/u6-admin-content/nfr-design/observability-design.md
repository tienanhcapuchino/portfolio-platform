# Observability Design – u6-admin-content

Đầu vào: `nfr-requirements/observability-requirements.md`, `nfr-design-questions.md` ([Q2] xem tay trên Seq), `technology-stack.md` (Serilog, Seq). Không thêm hệ thống giám sát mới.

## Quyết định thiết kế

| ID | Giải pháp | Yêu cầu | Lý do |
|---|---|---|---|
| D-O1 | Một sự kiện Serilog có cấu trúc cho mỗi thao tác ghi, mẫu thông điệp cố định `ContentWrite {ContentKind} {Operation} {Outcome}` kèm các thuộc tính trong bảng dưới; ghi sau khi biết kết quả, mức thông tin cho thành công và từ chối thông thường, mức cảnh báo cho lỗi hệ thống | NFR6.9 | Tìm được trong Seq theo thuộc tính |
| D-O2 | Làm mới site: `HttpRevalidationNotifier` ghi mức thông tin khi thành công kèm số lần thử, mức cảnh báo khi thất bại cuối kèm loại nội dung và slug | NFR2.5 | Theo FR6H.1 |
| D-O3 | Từ chối do kích thước (413), độ dài (422), hạn mức xem trước (429) và xung đột phiên bản (409) ghi mức thông tin kèm mã lỗi và loại nội dung; không có nội dung văn bản | NFR17.13 | Đếm được từng loại |
| D-O4 | Chỉ báo sức khỏe: thuộc tính `DurationMs` trên sự kiện ghi và xem trước dùng để tính p95 trong Seq; số 429 và số làm mới thất bại đếm bằng truy vấn trên các sự kiện trên; không thêm bộ đo riêng | NFR17.14 | Một chỉ báo sức khỏe và một chỉ báo tỷ lệ lỗi theo phase operation |
| D-O5 | Hai tìm kiếm đã lưu và hai biểu đồ trong Seq, mô tả trong runbook: (1) làm mới thất bại liên tiếp, (2) p95 lưu theo 15 phút; chủ dự án xem tay, không có cảnh báo tự động ([Q2]) | NFR2.6 | Theo quyết định |
| D-O6 | Bộ lọc thuộc tính bị chặn của Serilog (password, totp, recovery, session, cookie, body, content, markdown) ở cấu hình chung; test quét log trong E2E | NFR6.10 | Lưới an toàn |
| D-O7 | Lỗi giao diện admin của U6 chỉ ghi vào console của trình duyệt và không gửi nội dung đang soạn lên máy chủ | NFR20.2 | Giữ riêng tư nội dung |
| D-O8 | Vi phạm CSP gửi về một tuyến báo cáo của web; tuyến này giới hạn kích thước và tần suất, ghi sự kiện mức thông tin kèm chỉ thị bị vi phạm và nguồn bị chặn, không ghi nội dung trang | NFR6.11 | Phát hiện CSP làm vỡ trang |
| D-O9 | Tương quan: mã yêu cầu của ASP.NET (`TraceIdentifier`) gắn vào mọi sự kiện của yêu cầu; không dùng truy vết phân tán vì một tiến trình API | NFR6.9 | Đủ cho quy mô |

## Thuộc tính sự kiện ghi

| Thuộc tính | Ý nghĩa |
|---|---|
| ContentKind | project, experience, skill, profile, sitepage |
| ContentId | định danh nội dung |
| Operation | create, update, publish, unpublish, soft-delete, restore, permanent-delete, reorder, preview |
| VersionBefore, VersionAfter | version trước và sau |
| Outcome | ok hoặc mã lỗi của hợp đồng |
| DurationMs | thời gian xử lý ở API |
| TraceId | mã yêu cầu |

## Sources

- `nfr-requirements/observability-requirements.md`
- `nfr-design-questions.md` ([Q2])
- `aidlc/spaces/default/memory/phases/operation.md`

## Assumptions & Open Questions

None.
