# Observability Requirements – u2-two-factor

Đầu vào: `functional-spec.md` và `rules.md` (U2), `requirements.md` (NFR2), `contract-summary.md`.

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR2.3 | Log có cấu trúc (Serilog/Seq) cho kết quả bước 2 chỉ ghi loại sự kiện (`verify_succeeded`, `verify_invalid_code`, `setup_completed`, `ticket_expired`) kèm mã tương quan; không có mã, khóa, vé, email hay cookie. | Test log với giá trị đánh dấu |
| NFR2.4 | Lỗi giải mã khóa (verify totp, confirm, complete) ghi một lỗi hệ thống không chứa khóa hay dữ liệu giải mã (BR17.3). | Test log |
| NFR2.5 | `reset-admin-2fa` in một dòng cố định ra stdout; không ghi log chứa email; SecurityEvent do U3 thêm. | Test lệnh |
| NFR2.6 | Health check hiện có (`/health`, `/health/ready`) không đổi và không phụ thuộc khóa mã hóa admin [Q2]. | Test smoke |

Chưa có cảnh báo hay bảng điều khiển riêng: một người dùng; SLO không áp dụng cho Unit này.

## Assumptions & Open Questions

### Assumptions

- Đếm sự kiện `verify_invalid_code` chỉ để chẩn đoán khi cần; ngưỡng cảnh báo thuộc U3. [assumption]

### Open questions

None.

## Sources

- `construction/u2-two-factor/functional-design/rules.md`
- `inception/requirements-analysis/requirements.md`
