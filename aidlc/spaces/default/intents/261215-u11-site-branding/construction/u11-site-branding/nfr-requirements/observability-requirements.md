# Observability Requirements – u11-site-branding

Đầu vào: `functional-design/rules.md`, `requirements.md` (NFR2, NFR22, NFR23), `nfr-requirements-questions.md` ([Q1], [Q2]), `technology-stack.md` (Serilog, Seq). Một VPS dùng chung nên chỉ dùng Seq và health endpoint hiện có, không thêm hệ thống giám sát mới.

| ID | Yêu cầu | Mục tiêu | Cách kiểm tra | Nguồn |
|---|---|---|---|---|
| NFR23.13 | Mỗi lần lưu cài đặt ghi một sự kiện có cấu trúc: thao tác, version trước và sau, kết quả (ok hoặc mã lỗi), thời gian xử lý, nhóm đã đổi (logo, favicon, theme, tên site và bản quyền); không ghi nội dung chuỗi tên site hay bản quyền | Sự kiện tìm được trong Seq theo thao tác và kết quả | Test cấu hình Serilog | NFR23, project.md |
| NFR2.11 | Làm mới site thất bại sau 3 lần thử ghi cảnh báo kèm thẻ `branding`, không kèm dữ liệu nhạy cảm; thành công ghi mức thông tin kèm số lần thử | Cảnh báo tìm được trong Seq theo thẻ | Test với site giả không trả lời | NFR2, NFR2.5 |
| NFR22.14 | Public site ghi cảnh báo khi dùng mặc định vì không đọc được cài đặt (lỗi, quá hạn, không phải JSON), kèm lý do và thời gian chờ; không ghi nội dung phản hồi | Đếm được số lần dùng mặc định trong Seq | Test log của web | NFR22, BR27.2 |
| NFR22.15 | Mỗi yêu cầu bị từ chối ở endpoint ghi (409, 413, 422) ghi mức thông tin kèm mã lỗi và `field` của lỗi (nếu có); 429 của endpoint đọc công khai ghi riêng kèm số đếm, không có `field`; không ghi giá trị người dùng nhập | Đếm được từng loại lỗi | Test log | NFR22, rules.md |
| NFR22.16 | Số liệu sức khỏe: thời gian xử lý lưu và đọc công khai (p95), số lần Public site dùng mặc định, số lần làm mới thất bại, số 429 của endpoint công khai | Có ở sự kiện log hoặc số đếm; một chỉ báo sức khỏe (endpoint công khai trả 200 trong hạn) và một chỉ báo tỷ lệ lỗi (tỷ lệ phải dùng mặc định) | Kiểm tra sự kiện và số đếm | operation.md |
| NFR22.17 | Ngưỡng cảnh báo trước khi vi phạm mục tiêu: nhiều hơn 3 lần Public site dùng mặc định liên tiếp trong 10 phút, hoặc nhiều hơn 3 làm mới thất bại liên tiếp trong 10 phút | Ghi trong runbook; chủ dự án xem qua Seq (không có thiết bị nhận cảnh báo) | Tài liệu runbook ở Operation | operation.md |
| NFR23.14 | Log không chứa mật khẩu, mã TOTP, mã khôi phục, mã phiên hay cookie ở bất kỳ mức nào, kể cả khi lỗi | Quét log trong E2E không thấy các giá trị này | Test quét log | project.md, NFR6.10 |
| NFR24.2 | Lỗi giao diện của A7 không gửi giá trị đang soạn (tên site, bản quyền) lên máy chủ log | Không có yêu cầu báo lỗi chứa chữ người dùng nhập | Test giao diện | NFR23 |

## Bảng sự kiện (trường chung)

| Trường | Ý nghĩa |
|---|---|
| operation | save, public-read-fallback, revalidate |
| versionBefore, versionAfter | version trước và sau của lần lưu |
| outcome | ok hoặc mã lỗi của hợp đồng |
| groupsChanged | các nhóm đổi: logo, favicon, theme, textAndCopyright |
| durationMs | thời gian xử lý |

## Sources

- `inception/requirements-analysis/requirements.md` (NFR2, NFR22, NFR23)
- `functional-design/rules.md` (BR21.6, BR27.2)
- `aidlc/spaces/default/memory/phases/operation.md` (chỉ báo sức khỏe và lỗi, ngưỡng cảnh báo)

## Assumptions & Open Questions

None.
