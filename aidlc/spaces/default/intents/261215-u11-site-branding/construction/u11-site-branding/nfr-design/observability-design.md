# Observability Design – u11-site-branding

Đầu vào: `nfr-requirements/observability-requirements.md`, `functional-design/rules.md`, `nfr-design-questions.md` ([Q3]), `technology-stack.md` (Serilog, Seq) và `phases/operation.md`. Một VPS dùng chung nên chỉ dùng Seq và health endpoint hiện có.

## Quyết định thiết kế

| ID | Giải pháp | Đáp ứng | Lý do |
|---|---|---|---|
| D-O1 | Mỗi lần lưu cài đặt ghi một sự kiện có cấu trúc (xem bảng thuộc tính) ở API qua Serilog; không ghi nội dung tên site hay bản quyền | NFR23.13 | Theo dõi được ai đổi gì mà không rò chữ người dùng |
| D-O2 | Làm mới thất bại sau 3 lần: cảnh báo kèm thẻ `branding`; thành công: mức thông tin kèm số lần thử | NFR2.11 | Như U6 |
| D-O3 | Public site ghi cảnh báo khi dùng mặc định vì không đọc được cài đặt, tối đa một dòng mỗi phút trong tiến trình web, kèm lý do, thời gian chờ và số lần đã bỏ qua kể từ dòng trước; không ghi nội dung phản hồi [Q3] | NFR22.14 | Nhật ký gọn mà vẫn đếm được; không tràn Seq khi API chết |
| D-O4 | Yêu cầu bị từ chối ở endpoint ghi (409, 413, 422) ghi mức thông tin kèm mã lỗi và `field`; 429 của endpoint đọc công khai ghi riêng kèm số đếm | NFR22.15 | Đếm được từng loại lỗi |
| D-O5 | Số liệu sức khỏe: thời gian lưu và đọc công khai (p95), số lần dùng mặc định, số lần làm mới thất bại, số 429 của endpoint công khai; nằm trong sự kiện log hoặc số đếm; chỉ báo sức khỏe là endpoint công khai trả 200 trong hạn, chỉ báo lỗi là tỷ lệ phải dùng mặc định | NFR22.16 | Đủ một chỉ báo sức khỏe và một chỉ báo lỗi |
| D-O6 | Ngưỡng cảnh báo trong runbook: hơn 3 lần dùng mặc định liên tiếp trong 10 phút hoặc hơn 3 làm mới thất bại liên tiếp trong 10 phút; chủ dự án xem qua Seq | NFR22.17 | Cảnh báo trước khi vi phạm mục tiêu |
| D-O7 | Cấu hình Serilog không ghi mật khẩu, mã TOTP, mã khôi phục, mã phiên, cookie; E2E quét log | NFR23.14 | Theo project.md |
| D-O8 | Lỗi giao diện của A7 không gửi giá trị đang soạn lên máy chủ log | NFR24.2 | Không rò chữ người dùng |

## Thuộc tính sự kiện ghi

| Trường | Ý nghĩa |
|---|---|
| operation | save, public-read-fallback, revalidate |
| versionBefore, versionAfter | version trước và sau của lần lưu |
| outcome | ok hoặc mã lỗi của hợp đồng |
| groupsChanged | logo, favicon, theme, textAndCopyright |
| durationMs | thời gian xử lý |
| suppressedCount | số cảnh báo đã bỏ qua kể từ dòng trước (D-O3) |

## Sources

- `nfr-requirements/observability-requirements.md`; `functional-design/rules.md` (BR21.6, BR27.2)
- `aidlc/spaces/default/memory/phases/operation.md`; `nfr-design-questions.md` ([Q3])

## Assumptions & Open Questions

None.
