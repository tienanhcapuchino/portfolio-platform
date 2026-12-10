# Monitoring Design – u2-two-factor

Đầu vào: `nfr-design/observability-design.md` và `reliability-design.md` (U2), `monitoring-design.md` (U1).

## Metrics & KPIs

Không thêm số đo hay bảng điều khiển: một người dùng, không có SLO riêng. Chẩn đoán bằng log Seq theo thuộc tính `AdminAuthEvent` (`verify_succeeded`, `verify_invalid_code`, `setup_started`, `setup_confirmed`, `setup_completed`, `ticket_expired`).

## Alerts

Không có cảnh báo mới. Ngưỡng cảnh báo cho lỗi đăng nhập đi cùng khóa tài khoản và SecurityEvent ở U3. Lỗi triển khai (API không khởi động vì khóa mã hóa thiếu hoặc sai khi `AdminAuth__Enabled` bật, `/health/ready` lỗi) được smoke test của `deploy.yml` bắt và dẫn tới rollback theo quy trình hiện có; vì `/health/ready` không kiểm khóa admin (quyết định của NFR Requirements [Q2]), khóa **sai nhưng đúng định dạng** chỉ lộ ra khi `verify` trả 500.

## SLIs / SLOs

Không áp dụng cho Unit này.

## Logs & Tracing

Dùng lại Serilog và Seq; không ghi mã, khóa, mã vé, email hay cookie (NFR2.2); `SecretProtectionException` chỉ ghi loại lỗi và mã tương quan. Lệnh `reset-admin-2fa` và `gen-admin-key` chỉ in dòng cố định (riêng `gen-admin-key` in khóa một lần ra terminal của chủ site khi vừa tạo, không ghi log).

## Kiểm sau khi bật (thủ công, sau U3)

Khi `AdminAuth__Enabled` bật ở production: đăng nhập, thiết lập 2FA, đăng xuất, đăng nhập lại bằng TOTP; kiểm `docker logs` của `api` không chứa mã hay khóa; kiểm route 4 vẫn đứng trước route 5.

## Assumptions & Open Questions

### Assumptions

- Smoke test hiện có đủ phát hiện lỗi khởi động; không thêm kiểm tra đăng nhập tự động trong smoke test vì cần mã TOTP thật. [assumption]

### Open questions

None.

## Sources

- `construction/u2-two-factor/nfr-design/observability-design.md`
- `construction/u2-two-factor/nfr-design/reliability-design.md`
- `construction/u1-password-login/infrastructure-design/monitoring-design.md`
