# Monitoring Design – u3-lockout-limits

Đầu vào: `infrastructure-specification.md` (U3), `observability-design.md` (U3), `monitoring-design.md` của U1 và U2.

## Thiết kế

- **Log** (NFR2.8–NFR2.10): dùng Serilog và Seq hiện có; sự kiện `AdminAuthEvent` = `account_locked`, `admin_seeded`, `two_factor_reset` kèm `AccountId` và mã tương quan; không IP, email hay bí mật. Seq giữ log 7 ngày nên **bản ghi bền của lần khóa là bảng `security_events`**, không phải Seq.
- **Dòng tóm tắt request**: 423 và 429 xuất hiện sẵn trong `RequestSummaryMiddleware`; U3 không thêm trường.
- **Health**: `/health` và `/health/ready` không đổi và không phụ thuộc cấu hình khóa hay giới hạn.
- **Cảnh báo**: không thêm cảnh báo, số đo hay bảng điều khiển; một người dùng và sự kiện hiếm. Chủ site tra bằng truy vấn Seq hoặc bảng `security_events` theo `deploy/README.md` (NFR2.11). Hiển thị trạng thái bảo mật trong admin thuộc U4.
- **Tín hiệu bất thường tự quan sát**: nhiều dòng 429 liên tiếp trong log request hoặc `account_locked` lặp lại sau mỗi 60 phút là dấu hiệu bị tấn công; chủ site mở khóa bằng `seed-admin` khi cần.

## Assumptions & Open Questions

### Assumptions

- Không đặt ngưỡng cảnh báo ở U3 (xem `observability-requirements.md`). [assumption]

### Open questions

None.

## Sources

- `construction/u3-lockout-limits/infrastructure-design/infrastructure-specification.md`
- `construction/u3-lockout-limits/nfr-design/observability-design.md`
- `construction/u2-two-factor/infrastructure-design/monitoring-design.md`
