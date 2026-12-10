# Observability Design – u3-lockout-limits

Đầu vào: `nfr-requirements/observability-requirements.md` (NFR2.8–NFR2.11), `observability-design.md` của U1 và U2.

## Thiết kế

- **Sự kiện khóa** (NFR2.8): sau khi giao dịch khóa commit, ghi một dòng Serilog mức Information với thuộc tính `AdminAuthEvent = account_locked`, `AccountId` và mã tương quan; không IP, email, số lần sai hay bí mật. Dòng log ghi sau commit nên không có log "khóa" mà bảng không có.
- **423 và 429** (NFR2.9): xuất hiện trong dòng tóm tắt request hiện có của `RequestSummaryMiddleware` (method, đường dẫn, mã trạng thái, thời gian); U3 không thêm trường và không ghi IP bị giới hạn.
- **Lệnh vận hành** (NFR2.10): `seed-admin` và `reset-admin-2fa` ghi SecurityEvent và một dòng log cùng loại (`admin_seeded`, `two_factor_reset`) với `AccountId`; stdout giữ dòng cố định như U1 và U2, không email hay mật khẩu.
- **Tra cứu** (NFR2.11): lần khóa tra bằng truy vấn Seq theo `AdminAuthEvent = account_locked` hoặc đọc bảng `security_events`; `deploy/README.md` (cập nhật ở Code Generation) ghi cách tra. Không thêm cảnh báo, số đo hay bảng điều khiển.
- **Redact**: bộ lọc của U1 và U2 giữ nguyên; test với giá trị đánh dấu kiểm log không chứa email hay IP.

## Assumptions & Open Questions

### Assumptions

- Đọc log trong Seq theo `AdminAuthEvent` là đủ cho một người dùng. [assumption]

### Open questions

None.

## Sources

- `construction/u3-lockout-limits/nfr-requirements/observability-requirements.md`
- `construction/u2-two-factor/nfr-design/observability-design.md`
- `construction/u3-lockout-limits/nfr-design/nfr-design-questions.md`
